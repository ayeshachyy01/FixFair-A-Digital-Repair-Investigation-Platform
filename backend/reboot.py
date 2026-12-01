
import os
import uuid
from decimal import Decimal, InvalidOperation
from datetime import datetime, timedelta

from flask import (
    Blueprint,
    request,
    jsonify,
    g,
    current_app,
    send_from_directory,
    session
)

from werkzeug.utils import secure_filename

from database import db
from models import (
    RebootListing,
    RebootListingPhoto,
    RebootInterest,
    RebootMessage,
    Device,
    Brand,
    PhoneModel
)
from auth import role_required, login_required
from functools import wraps


# create the Reboot marketplace blueprint
reboot = Blueprint("reboot", __name__)


ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}

MAX_PHOTO_SIZE = 5 * 1024 * 1024

MIN_PHOTOS = 3
MAX_PHOTOS = 4

# days a withdrawn listing is kept before deletion
WITHDRAWAL_RETENTION_DAYS = 30

# days a sold listing stays visible in Explore Listings
SOLD_VISIBLE_DAYS = 7

ALLOWED_CONDITIONS = [
    "Like New",
    "Good",
    "Fair",
    "Poor"
]

ALLOWED_USAGE_UNITS = [
    "Days",
    "Months",
    "Years"
]


# customers and approved repairers can contact sellers
def buyer_required(view_function):

    @wraps(view_function)
    @login_required
    def wrapped(*args, **kwargs):

        user = g.current_user

        if user.role == "user":
            return view_function(*args, **kwargs)

        if (
            user.role == "repairer"
            and user.verification_status == "Approved"
        ):
            return view_function(*args, **kwargs)

        return jsonify({
            "message": "Only customers and approved repairers can contact sellers."
        }), 403

    return wrapped


# get the folder used for Reboot listing photos
def get_reboot_upload_folder():

    upload_folder = current_app.config.get(
        "UPLOAD_FOLDER",
        os.path.join(current_app.root_path, "uploads")
    )

    folder = os.path.join(upload_folder, "reboot_listings")

    os.makedirs(folder, exist_ok=True)

    return folder


# check whether a photo has an allowed extension
def allowed_photo(filename):

    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )


# get the public URL for a listing photo
def get_photo_url(filename):

    return f"/api/reboot/listing-photos/{filename}"


# prepare DeviceDNA history for a listing
def get_device_history(device):

    repairs = sorted(
        device.repair_requests,
        key=lambda item: item.created_at.timestamp()
        if item.created_at else 0,
        reverse=True
    )

    history = []

    for repair in repairs:

        # Submitted is an internal request status.
        # It should not appear in public DeviceDNA history.
        if (repair.status or "").strip().lower() == "submitted":
            continue

        history.append({
            "status": repair.status,
            "category": repair.category,
            "date": (
                repair.created_at.isoformat()
                if repair.created_at else None
            ),
            "problems": [
                item.problem.problem_name
                for item in repair.problems
                if item.problem is not None
            ]
        })

    return history


# convert the entered duration into years for the old years_used column
# The exact entered duration is stored separately.
def convert_duration_to_years(duration, unit):

    if unit == "Days":
        return duration / Decimal("365")

    if unit == "Months":
        return duration / Decimal("12")

    return duration


# permanently delete withdrawn listings older than 30 days
def delete_expired_listings():

    cutoff = datetime.now() - timedelta(
        days=WITHDRAWAL_RETENTION_DAYS
    )

    expired_listings = RebootListing.query.filter(
        RebootListing.status == "Withdrawn",
        RebootListing.withdrawn_at.isnot(None),
        RebootListing.withdrawn_at < cutoff
    ).all()

    if not expired_listings:
        return

    upload_folder = get_reboot_upload_folder()
    photo_paths = []

    for listing in expired_listings:

        for photo in listing.photos:
            photo_paths.append(
                os.path.join(upload_folder, photo.image_filename)
            )

        # photo records are removed through the cascade
        db.session.delete(listing)

    try:

        db.session.commit()

    except Exception:

        db.session.rollback()

        current_app.logger.exception(
            "Could not delete expired Reboot listings."
        )

        return

    # remove photo files only after the database delete succeeds
    for photo_path in photo_paths:

        if os.path.exists(photo_path):
            os.remove(photo_path)


# get the number of days left before a withdrawn listing is deleted
def get_days_left(listing):

    if listing.status != "Withdrawn" or listing.withdrawn_at is None:
        return None

    expires_at = listing.withdrawn_at + timedelta(
        days=WITHDRAWAL_RETENTION_DAYS
    )

    remaining = expires_at - datetime.now()

    days_left = remaining.days + (1 if remaining.seconds else 0)

    return max(0, days_left)


# get the conversation for an interest request
# The buyer's first message is shown first, followed by the replies.
def get_interest_thread(interest, current_user_id):

    thread = [{
        "id": f"request-{interest.id}",
        "sender_name": interest.buyer.full_name,
        "body": interest.message,
        "is_mine": interest.buyer_id == current_user_id,
        "created_at": (
            interest.created_at.isoformat()
            if interest.created_at else None
        )
    }]

    for reply in interest.messages:

        thread.append({
            "id": reply.id,
            "sender_name": reply.sender.full_name,
            "body": reply.body,
            "is_mine": reply.sender_id == current_user_id,
            "created_at": (
                reply.created_at.isoformat()
                if reply.created_at else None
            )
        })

    return thread


# get all active marketplace listings
@reboot.route("/api/reboot/listings", methods=["GET"])
def get_listings():

    # remove expired withdrawn listings first
    delete_expired_listings()

    query =RebootListing.query.join(
        Device,
        RebootListing.device_id == Device.id
    ).join(
        Brand,
        Device.brand_id == Brand.id
    ).join(
        PhoneModel,
        Device.model_id == PhoneModel.id
    ).filter(
        db.or_(
            RebootListing.status == "Active",

            # recently sold listings stay visible for 7 days
            db.and_(
                RebootListing.status == "Sold",
                RebootListing.sold_at >= datetime.now() - timedelta(
                    days=SOLD_VISIBLE_DAYS
                )
            )
        )
    )

    # search by brand
    brand = request.args.get("brand", "").strip()

    if brand:
        query = query.filter(
            Brand.name.ilike(f"%{brand}%")
        )

    # search by model
    model = request.args.get("model", "").strip()

    if model:
        query = query.filter(
            PhoneModel.model_name.ilike(f"%{model}%")
        )

    # search by city
    city = request.args.get("city", "").strip()

    if city:
        query = query.filter(
            RebootListing.city.ilike(f"%{city}%")
        )

    # search by address
    address = request.args.get("address", "").strip()

    if address:
        query = query.filter(
            RebootListing.address.ilike(f"%{address}%")
        )

    # filter by condition
    condition = request.args.get("condition", "").strip()

    if condition:

        if condition not in ALLOWED_CONDITIONS:
            return jsonify({
                "message": "Invalid device condition."
            }), 400

        query = query.filter(
            RebootListing.condition == condition
        )

    # filter by usage duration
    usage_duration = request.args.get(
        "usage_duration",
        ""
    ).strip()

    usage_unit = request.args.get(
        "usage_unit",
        ""
    ).strip()

    if usage_duration:

        try:
            duration_value = Decimal(usage_duration)

            if (
                not duration_value.is_finite()
                or duration_value < 0
            ):
                raise InvalidOperation()

            query = query.filter(
                RebootListing.usage_duration == duration_value
            )

        except (InvalidOperation, ValueError):
            return jsonify({
                "message": "Please enter a valid usage duration."
            }), 400

    if usage_unit:

        if usage_unit not in ALLOWED_USAGE_UNITS:
            return jsonify({
                "message": "Please select a valid usage unit."
            }), 400

        query = query.filter(
            RebootListing.usage_unit == usage_unit
        )

    listings = query.order_by(
        RebootListing.created_at.desc()
    ).all()

    # logged-in visitor, if any
    current_user_id = session.get("user_id")

    listing_data = []

    for listing in listings:

        device = listing.device

        listing_data.append({
            "id": listing.id,
            "device_id": listing.device_id,

            "brand": device.brand.name,
            "model": device.model.model_name,
            "nickname": device.nickname,

            "listing_type": listing.listing_type,
            "condition": listing.condition,

            "usage_duration": float(listing.usage_duration),
            "usage_unit": listing.usage_unit,

            # kept for compatibility with older frontend code
            "years_used": float(listing.years_used),

            "description": listing.description,

            "city": listing.city,
            "address": listing.address,

            "price": (
                float(listing.price)
                if listing.price is not None else None
            ),

            # do not expose the seller's personal phone number
            "seller": listing.user.full_name,

            "photos": [
                get_photo_url(photo.image_filename)
                for photo in listing.photos
            ],

            # public DeviceDNA history
            "device_history": get_device_history(device),

            # Active or Sold
            "status": listing.status,

            "sold_at": (
                listing.sold_at.isoformat()
                if listing.sold_at else None
            ),

            # whether the visitor owns this listing
            "is_owner": listing.user_id == current_user_id,

            # whether the visitor already sent an interest request
            "interest_sent": any(
                interest.buyer_id == current_user_id
                for interest in listing.interests
            ) if current_user_id else False,

            "created_at": (
                listing.created_at.isoformat()
                if listing.created_at else None
            )
        })

    return jsonify({
        "listings": listing_data
    }), 200


# create a marketplace listing
@reboot.route("/api/reboot/listings", methods=["POST"])
@role_required("user")
def create_listing():

    data = request.form

    device_id = data.get("device_id")
    listing_type = data.get("listing_type")
    condition = data.get("condition")

    usage_duration = data.get("usage_duration")
    usage_unit = data.get("usage_unit")

    description = data.get("description", "").strip()
    contact_phone = data.get("contact_phone", "").strip()
    city = data.get("city", "").strip()
    address = data.get("address", "").strip()
    price = data.get("price")

    photos = request.files.getlist("photos")

    photos = [
        photo for photo in photos
        if photo and photo.filename
    ]

    # validate required fields
    if (
        not device_id
        or not listing_type
        or not condition
        or usage_duration is None
        or not usage_unit
        or not description
        or not contact_phone
        or not city
        or not address
    ):
        return jsonify({
            "message": "Please complete all required fields."
        }), 400

    # validate listing type
    if listing_type not in [
        "For Sale",
        "For Parts",
        "Reuse/Donate"
    ]:
        return jsonify({
            "message": "Invalid listing type."
        }), 400

    # validate device condition
    if condition not in ALLOWED_CONDITIONS:
        return jsonify({
            "message": "Please select a valid device condition."
        }), 400

    # validate usage unit
    if usage_unit not in ALLOWED_USAGE_UNITS:
        return jsonify({
            "message": "Please select Days, Months or Years."
        }), 400

    # validate usage duration
    try:

        usage_duration = Decimal(usage_duration)

        if (
            not usage_duration.is_finite()
            or usage_duration < 0
            or usage_duration > Decimal("99999.9")
        ):
            raise InvalidOperation()

        usage_duration = usage_duration.quantize(
            Decimal("0.1")
        )

    except (InvalidOperation, ValueError):
        return jsonify({
            "message": "Please enter a valid device usage duration."
        }), 400

    # calculate approximate years for the existing database column
    years_used = convert_duration_to_years(
        usage_duration,
        usage_unit
    ).quantize(Decimal("0.1"))

    # validate number of photos
    if len(photos) < MIN_PHOTOS:
        return jsonify({
            "message": "Please upload at least 3 device photos."
        }), 400

    if len(photos) > MAX_PHOTOS:
        return jsonify({
            "message": "You can upload a maximum of 4 device photos."
        }), 400

    # validate each photo
    for photo in photos:

        if not allowed_photo(photo.filename):
            return jsonify({
                "message": "Only JPG, JPEG, PNG and WEBP photos are allowed."
            }), 400

        # check the actual image file signature
        file_start = photo.stream.read(12)
        photo.stream.seek(0)

        is_jpeg = file_start.startswith(b"\xff\xd8\xff")
        is_png = file_start.startswith(b"\x89PNG\r\n\x1a\n")
        is_webp = (
            file_start[:4] == b"RIFF"
            and file_start[8:12] == b"WEBP"
        )

        extension = photo.filename.rsplit(".", 1)[1].lower()

        if (
            (extension in ["jpg", "jpeg"] and not is_jpeg)
            or (extension == "png" and not is_png)
            or (extension == "webp" and not is_webp)
        ):
            return jsonify({
                "message": "One of the uploaded files is not a valid image or does not match its extension."
            }), 400

        photo.stream.seek(0, os.SEEK_END)
        file_size = photo.stream.tell()
        photo.stream.seek(0)

        if file_size == 0:
            return jsonify({
                "message": "Empty photos cannot be uploaded."
            }), 400

        if file_size > MAX_PHOTO_SIZE:
            return jsonify({
                "message": "Each photo must be 5 MB or smaller."
            }), 400

    # check that the device belongs to the logged-in user
    device = Device.query.filter_by(
        id=device_id,
        user_id=g.current_user.id
    ).first()

    if device is None:
        return jsonify({
            "message": "Selected device was not found."
        }), 404

    # only one listing per phone
    existing_listing = RebootListing.query.filter_by(
        device_id=device.id
    ).first()

    if existing_listing is not None:

        if existing_listing.status == "Active":
            message = "This phone already has an active listing."
        elif existing_listing.status == "Withdrawn":
            message = "This phone has a withdrawn listing. Use Publish Again in My Listings instead."
        else:
            message = "This phone has already been sold or donated on Reboot."

        return jsonify({
            "message": message
        }), 409

    # validate price
    if listing_type == "For Sale" and price in (None, ""):
        return jsonify({
            "message": "A price is required for sale listings."
        }), 400

    try:

        price = Decimal(price) if price not in (None, "") else None

        if price is not None and (
            not price.is_finite() or price < 0
        ):
            raise InvalidOperation()

    except (InvalidOperation, ValueError, TypeError):
        return jsonify({
            "message": "Please enter a valid price."
        }), 400

    upload_folder = get_reboot_upload_folder()
    saved_files = []

    try:

        new_listing = RebootListing(
            device_id=device.id,
            user_id=g.current_user.id,
            listing_type=listing_type,
            condition=condition,

            # exact entered duration and unit
            usage_duration=usage_duration,
            usage_unit=usage_unit,

            # legacy compatibility field
            years_used=years_used,

            description=description,
            city=city,
            address=address,
            contact_phone=contact_phone,
            price=price
        )

        db.session.add(new_listing)
        db.session.flush()

        # save the 3–4 uploaded photos
        for photo in photos:

            original_name = secure_filename(photo.filename)
            extension = original_name.rsplit(".", 1)[1].lower()

            filename = f"{uuid.uuid4().hex}.{extension}"

            photo_path = os.path.join(
                upload_folder,
                filename
            )

            photo.save(photo_path)
            saved_files.append(photo_path)

            listing_photo = RebootListingPhoto(
                listing_id=new_listing.id,
                image_filename=filename
            )

            db.session.add(listing_photo)

        db.session.commit()

    except Exception:

        db.session.rollback()

        for file_path in saved_files:

            if os.path.exists(file_path):
                os.remove(file_path)

        current_app.logger.exception(
            "Could not create Reboot marketplace listing."
        )

        return jsonify({
            "message": "Could not create the listing."
        }), 500

    return jsonify({
        "message": "Your device has been listed successfully.",
        "listing_id": new_listing.id
    }), 201


# display Reboot listing photos
@reboot.route(
    "/api/reboot/listing-photos/<filename>",
    methods=["GET"]
)
def get_listing_photo(filename):

    return send_from_directory(
        get_reboot_upload_folder(),
        filename
    )


# get listings created by the logged-in user
@reboot.route("/api/my-reboot-listings", methods=["GET"])
@role_required("user")
def get_my_listings():

    # remove expired withdrawn listings first
    delete_expired_listings()

    listings =RebootListing.query.filter_by(
        user_id=g.current_user.id
    ).order_by(
        RebootListing.created_at.desc()
    ).all()

    listing_data = []

    for listing in listings:

        listing_data.append({
            "id": listing.id,

            "brand": listing.device.brand.name,
            "model": listing.device.model.model_name,

            "listing_type": listing.listing_type,
            "condition": listing.condition,

            "usage_duration": float(listing.usage_duration),
            "usage_unit": listing.usage_unit,

            # kept for compatibility
            "years_used": float(listing.years_used),

            "description": listing.description,

            "city": listing.city,
            "address": listing.address,

            "price": (
                float(listing.price)
                if listing.price is not None else None
            ),

            # visible only to the listing owner
            "contact_phone": listing.contact_phone,

            "photos": [
                get_photo_url(photo.image_filename)
                for photo in listing.photos
            ],

            "status": listing.status,

            # withdrawal date and days left before deletion
            "withdrawn_at": (
                listing.withdrawn_at.isoformat()
                if listing.withdrawn_at else None
            ),
            "days_left": get_days_left(listing),

            # date the device was sold or donated
            "sold_at": (
                listing.sold_at.isoformat()
                if listing.sold_at else None
            ),

            # buyers who are interested in this listing
            "interests": [
                {
                    "id": interest.id,
                    "buyer_name": interest.buyer.full_name,
                    "buyer_role": interest.buyer.role,
                    "message": interest.message,
                    "contact_phone": interest.contact_phone,
                    "created_at": (
                        interest.created_at.isoformat()
                        if interest.created_at else None
                    ),

                    # conversation with this buyer
                    "messages": get_interest_thread(
                        interest,
                        g.current_user.id
                    )
                }
                for interest in sorted(
                    listing.interests,
                    key=lambda item: item.id,
                    reverse=True
                )
            ]
        })

    return jsonify({
        "listings": listing_data
    }), 200


# withdraw a marketplace listing
@reboot.route(
    "/api/reboot/listings/<int:listing_id>/withdraw",
    methods=["PUT"]
)
@role_required("user")
def withdraw_listing(listing_id):

    listing = RebootListing.query.filter_by(
        id=listing_id,
        user_id=g.current_user.id
    ).first()

    if listing is None:
        return jsonify({
            "message": "Listing not found."
        }), 404

    if listing.status != "Active":
        return jsonify({
            "message": "This listing is no longer active."
        }), 400

    listing.status = "Withdrawn"
    listing.withdrawn_at = datetime.now()

    db.session.commit()

    return jsonify({
        "message": "Listing withdrawn successfully."
    }), 200


# publish a withdrawn listing again within 30 days
@reboot.route(
    "/api/reboot/listings/<int:listing_id>/republish",
    methods=["PUT"]
)
@role_required("user")
def republish_listing(listing_id):

    # expired listings cannot be published again
    delete_expired_listings()

    listing = RebootListing.query.filter_by(
        id=listing_id,
        user_id=g.current_user.id
    ).first()

    if listing is None:
        return jsonify({
            "message": "Listing not found."
        }), 404

    if listing.status != "Withdrawn":
        return jsonify({
            "message": "Only withdrawn listings can be published again."
        }), 400

    listing.status = "Active"
    listing.withdrawn_at = None

    db.session.commit()

    return jsonify({
        "message": "Listing published again successfully."
    }), 200


# mark a listing as sold or donated
@reboot.route(
    "/api/reboot/listings/<int:listing_id>/sold",
    methods=["PUT"]
)
@role_required("user")
def mark_listing_sold(listing_id):

    listing = RebootListing.query.filter_by(
        id=listing_id,
        user_id=g.current_user.id
    ).first()

    if listing is None:
        return jsonify({
            "message": "Listing not found."
        }), 404

    if listing.status != "Active":
        return jsonify({
            "message": "Only active listings can be marked as sold."
        }), 400

    listing.status = "Sold"
    listing.sold_at = datetime.now()

    db.session.commit()

    if listing.listing_type == "Reuse/Donate":
        message = "Listing marked as donated."
    else:
        message = "Listing marked as sold."

    return jsonify({
        "message": message
    }), 200


# send an interest request to a listing's seller
@reboot.route(
    "/api/reboot/listings/<int:listing_id>/interest",
    methods=["POST"]
)
@buyer_required
def send_interest(listing_id):

    data = request.get_json() or {}

    message = data.get("message", "").strip()
    contact_phone = data.get("contact_phone", "").strip()

    # validate required fields
    if not message or not contact_phone:
        return jsonify({
            "message": "Please enter a message and your contact number."
        }), 400

    if len(message) > 1000:
        return jsonify({
            "message": "Message must be 1000 characters or fewer."
        }), 400

    if len(contact_phone) > 30:
        return jsonify({
            "message": "Please enter a valid contact number."
        }), 400

    listing = db.session.get(RebootListing, listing_id)

    if listing is None or listing.status != "Active":
        return jsonify({
            "message": "This listing is no longer available."
        }), 404

    # sellers cannot send requests to their own listings
    if listing.user_id == g.current_user.id:
        return jsonify({
            "message": "You cannot send a request to your own listing."
        }), 400

    # only one request per buyer for each listing
    existing_interest = RebootInterest.query.filter_by(
        listing_id=listing.id,
        buyer_id=g.current_user.id
    ).first()

    if existing_interest is not None:
        return jsonify({
            "message": "You have already sent a request for this listing."
        }), 409

    new_interest = RebootInterest(
        listing_id=listing.id,
        buyer_id=g.current_user.id,
        message=message,
        contact_phone=contact_phone
    )

    db.session.add(new_interest)
    db.session.commit()

    return jsonify({
        "message": "Your request has been sent to the seller."
    }), 201


# get interest requests sent by the logged-in buyer
@reboot.route("/api/my-reboot-requests", methods=["GET"])
@buyer_required
def get_my_requests():

    # remove expired withdrawn listings first
    delete_expired_listings()

    interests = RebootInterest.query.filter_by(
        buyer_id=g.current_user.id
    ).order_by(
        RebootInterest.id.desc()
    ).all()

    request_data = []

    for interest in interests:

        listing = interest.listing

        request_data.append({
            "id": interest.id,
            "listing_id": listing.id,

            "brand": listing.device.brand.name,
            "model": listing.device.model.model_name,

            "listing_type": listing.listing_type,
            "listing_status": listing.status,

            "price": (
                float(listing.price)
                if listing.price is not None else None
            ),

            "city": listing.city,
            "seller": listing.user.full_name,

            # conversation with the seller
            "messages": get_interest_thread(
                interest,
                g.current_user.id
            )
        })

    return jsonify({
        "requests": request_data
    }), 200


# reply on an interest request
# Only the buyer and the listing's seller can reply.
@reboot.route(
    "/api/reboot/interests/<int:interest_id>/messages",
    methods=["POST"]
)
@buyer_required
def send_interest_message(interest_id):

    data = request.get_json() or {}

    body = data.get("body", "").strip()

    if not body:
        return jsonify({
            "message": "Please enter a message."
        }), 400

    if len(body) > 1000:
        return jsonify({
            "message": "Message must be 1000 characters or fewer."
        }), 400

    interest = db.session.get(RebootInterest, interest_id)

    if interest is None:
        return jsonify({
            "message": "Request not found."
        }), 404

    # only the buyer and the seller are part of the conversation
    if g.current_user.id not in [
        interest.buyer_id,
        interest.listing.user_id
    ]:
        return jsonify({
            "message": "You are not part of this conversation."
        }), 403

    new_message = RebootMessage(
        interest_id=interest.id,
        sender_id=g.current_user.id,
        body=body
    )

    db.session.add(new_message)
    db.session.commit()

    return jsonify({
        "message": "Reply sent."
    }), 201
