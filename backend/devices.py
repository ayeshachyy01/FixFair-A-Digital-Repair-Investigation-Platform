
from flask import Blueprint, request, jsonify, g

from database import db
from models import Device, Brand, PhoneModel, RebootListing, User
from auth import role_required


# create the devices blueprint
devices = Blueprint("devices", __name__)


# register a new phone
@devices.route("/api/my-devices", methods=["POST"])
@role_required("user")
def register_device():

    data = request.get_json(silent=True) or {}

    brand_id = data.get("brand_id")
    model_id = data.get("model_id")
    nickname = data.get("nickname", "").strip()

    # check required information
    if not brand_id or not model_id:
        return jsonify({
            "message": "Phone brand and model are required."
        }), 400

    # validate the IDs
    try:
        brand_id = int(brand_id)
        model_id = int(model_id)

    except (ValueError, TypeError):
        return jsonify({
            "message": "Invalid brand or model."
        }), 400

    # verify the selected brand
    brand = db.session.get(Brand, brand_id)

    if brand is None:
        return jsonify({
            "message": "Selected phone brand was not found."
        }), 404

    # verify the model belongs to the selected brand
    phone_model = PhoneModel.query.filter_by(
        id=model_id,
        brand_id=brand_id
    ).first()

    if phone_model is None:
        return jsonify({
            "message": "Selected phone model was not found."
        }), 404

    # create the registered device
    new_device = Device(
        user_id=g.current_user.id,
        brand_id=brand.id,
        model_id=phone_model.id,
        nickname=nickname if nickname else None
    )

    try:
        db.session.add(new_device)
        db.session.commit()

    except Exception:
        db.session.rollback()

        return jsonify({
            "message": "Could not register your device."
        }), 500

    return jsonify({
        "message": "Device registered successfully.",
        "device": {
            "id": new_device.id,
            "brand": brand.name,
            "model": phone_model.model_name,
            "nickname": new_device.nickname,
            "created_at": new_device.created_at.isoformat()
        }
    }), 201


# get all devices registered by the logged-in customer
@devices.route("/api/my-devices", methods=["GET"])
@role_required("user")
def get_my_devices():

    # sold or donated phones are only included on the My Devices page
    include_sold = request.args.get("include_sold") == "1"

    registered_devices = Device.query.filter_by(
        user_id=g.current_user.id
    ).order_by(
        Device.created_at.desc()
    ).all()

    device_list = []

    for device in registered_devices:

        sold_listing = RebootListing.query.filter_by(
            device_id=device.id,
            status="Sold"
        ).first()

        if sold_listing is not None and not include_sold:
            continue

        device_list.append({
            "id": device.id,
            "brand": device.brand.name,
            "model": device.model.model_name,
            "nickname": device.nickname,
            "created_at": device.created_at.isoformat(),

            # whether the phone was sold or donated on Reboot
            "is_sold": sold_listing is not None,
            "sold_label": (
                "Donated"
                if sold_listing is not None
                and sold_listing.listing_type == "Reuse/Donate"
                else "Sold"
            )
        })

    return jsonify({
        "devices": device_list
    }), 200


# get repair history of a registered device (DeviceDNA)
@devices.route(
    "/api/my-devices/<int:device_id>/history",
    methods=["GET"]
)
@role_required("user")
def get_device_history(device_id):

    # find the device belonging to the logged-in customer
    device = Device.query.filter_by(
        id=device_id,
        user_id=g.current_user.id
    ).first()

    if device is None:
        return jsonify({
            "message": "Device not found."
        }), 404

    # get all repair requests associated with this device
    repair_requests = sorted(
        device.repair_requests,
        key=lambda item: item.created_at,
        reverse=True
    )

    repair_history = []

    for repair in repair_requests:

        repair_history.append({
            "report_id": repair.report_id,
            "category": repair.category,
            "description": repair.description,
            "problems": [
                item.problem.problem_name
                for item in repair.problems
            ],
            "status": repair.status,
            "created_at": repair.created_at.isoformat()
        })

    timeline, summary = build_device_timeline(device)

    return jsonify({
        "device": {
            "id": device.id,
            "brand": device.brand.name,
            "model": device.model.model_name,
            "nickname": device.nickname,
            "registered_at": device.created_at.isoformat()
        },
        "repair_history": repair_history,

        # full DeviceDNA lifecycle timeline
        "timeline": timeline,
        "summary": summary
    }), 200


# repair stages that count as a finished repair
COMPLETED_STATUSES = ["Repair Completed", "Device Returned"]


# build the DeviceDNA timeline for a device
def build_device_timeline(device):

    events = []

    def add_event(event_type, title, date, details=None, sort_date=None):

        events.append({
            "type": event_type,
            "title": title,
            "date": date.isoformat() if date else None,
            "details": details or [],
            "sort_date": sort_date or date
        })

    # device registration
    add_event(
        "registered",
        "Registered on FixFair",
        device.created_at,
        [device.nickname] if device.nickname else []
    )

    total_cost = 0
    completed_repairs = 0
    last_repair_date = None

    for repair in device.repair_requests:

        problems = [
            item.problem.problem_name
            for item in repair.problems
            if item.problem is not None
        ]

        details = [f"Report ID: {repair.report_id}"]
        details.append(f"Category: {repair.category}")

        if problems:
            details.append(f"Problems: {', '.join(problems)}")

        # problem reported
        add_event(
            "reported",
            "Problem reported",
            repair.created_at,
            details
        )

        # accepted repairer and agreed cost
        accepted_proposal = next(
            (
                proposal for proposal in repair.proposals
                if proposal.status == "Accepted"
            ),
            None
        )

        stage_dates = {
            update.status: update.updated_at
            for update in repair.status_updates
        }

        if accepted_proposal is not None:

            repairer = db.session.get(User, accepted_proposal.repairer_id)
            profile = repairer.repairer_profile if repairer else None

            repairer_name = (
                profile.business_name
                if profile and profile.business_name
                else repairer.full_name if repairer else "Repairer"
            )

            total_cost += float(accepted_proposal.estimated_cost)

            add_event(
                "accepted",
                "Repairer selected",
                stage_dates.get("Accepted"),
                [
                    f"Repairer: {repairer_name}",
                    f"Agreed cost: ৳{float(accepted_proposal.estimated_cost):,.2f}",
                    f"Estimated time: {accepted_proposal.estimated_days} day(s)"
                ],
                sort_date=stage_dates.get("Accepted") or repair.created_at
            )

        # repair stages with their recorded dates
        for update in repair.status_updates:

            if update.status == "Accepted":
                continue

            add_event(
                "completed" if update.status in COMPLETED_STATUSES else "status",
                update.status,
                update.updated_at,
                [f"Report ID: {repair.report_id}"]
            )

        # older repairs without recorded stage dates
        if (
            not repair.status_updates
            and repair.status not in ["Submitted", "Accepted"]
        ):

            add_event(
                "completed" if repair.status in COMPLETED_STATUSES else "status",
                f"Current stage: {repair.status}",
                None,
                [f"Report ID: {repair.report_id}"],
                sort_date=repair.created_at
            )

        if repair.status in COMPLETED_STATUSES:

            completed_repairs += 1

            finished_date = (
                stage_dates.get("Repair Completed")
                or stage_dates.get("Device Returned")
                or repair.created_at
            )

            if last_repair_date is None or finished_date > last_repair_date:
                last_repair_date = finished_date

    # Reboot marketplace activity
    listings = RebootListing.query.filter_by(
        device_id=device.id
    ).all()

    for listing in listings:

        add_event(
            "listed",
            f"Listed on Reboot ({listing.listing_type})",
            listing.created_at,
            [f"Condition: {listing.condition}"]
        )

        if listing.status == "Sold":

            add_event(
                "sold",
                "Donated on Reboot"
                if listing.listing_type == "Reuse/Donate"
                else "Sold on Reboot",
                listing.sold_at,
                [],
                sort_date=listing.sold_at or listing.created_at
            )

        if listing.status == "Withdrawn":

            add_event(
                "withdrawn",
                "Withdrawn from Reboot",
                listing.withdrawn_at,
                [],
                sort_date=listing.withdrawn_at or listing.created_at
            )

    # oldest events first
    events.sort(
        key=lambda event: event["sort_date"] or device.created_at
    )

    for event in events:
        del event["sort_date"]

    summary = {
        "total_repairs": len(device.repair_requests),
        "completed_repairs": completed_repairs,
        "total_repair_cost": total_cost,
        "last_repair_date": (
            last_repair_date.isoformat()
            if last_repair_date else None
        )
    }

    return events, summary



# delete a registered device
@devices.route(
    "/api/my-devices/<int:device_id>",
    methods=["DELETE"]
)
@role_required("user")
def delete_my_device(device_id):

    # find the device belonging to the logged-in customer
    device = Device.query.filter_by(
        id=device_id,
        user_id=g.current_user.id
    ).first()

    if device is None:
        return jsonify({
            "message": "Device not found."
        }), 404

    # prevent deletion if the device has repair history
    if device.repair_requests:

        return jsonify({
            "message": "This device cannot be deleted because it has repair history."
        }), 400

    # prevent deletion if the device has a Reboot listing
    has_listing = RebootListing.query.filter_by(
        device_id=device.id
    ).first()

    if has_listing:

        return jsonify({
            "message": "This device cannot be deleted because it has a Reboot Marketplace listing."
        }), 400

    try:
        db.session.delete(device)
        db.session.commit()

    except Exception:
        db.session.rollback()

        return jsonify({
            "message": "Could not delete your device."
        }), 500

    return jsonify({
        "message": "Device deleted successfully."
    }), 200
