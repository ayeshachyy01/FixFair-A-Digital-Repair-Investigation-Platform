
from flask import Blueprint, request, jsonify, g
from database import db
from models import RepairProposal, RepairRequest, User, RepairStatusUpdate, Review
from auth import verified_repairer_required, role_required

# create repair proposal blueprint
repair_proposals = Blueprint("repair_proposals", __name__)


# submit a repair proposal
@repair_proposals.route(
    "/api/repairer/requests/<int:request_id>/proposals",
    methods=["POST"]
)
@verified_repairer_required
def submit_proposal(request_id):

    data = request.get_json() or {}

    estimated_cost = data.get("estimated_cost")
    estimated_days = data.get("estimated_days")
    proposed_solution = data.get("proposed_solution", "").strip()
    additional_notes = data.get("additional_notes", "").strip()

    if (
        estimated_cost is None
        or estimated_days is None
        or not proposed_solution
    ):
        return jsonify({
            "message": "Cost, estimated days, and proposed solution are required."
        }), 400

    try:
        estimated_cost = float(estimated_cost)
        estimated_days = int(estimated_days)
    except (ValueError, TypeError):
        return jsonify({
            "message": "Cost and estimated days must be valid numbers."
        }), 400

    if estimated_cost <= 0 or estimated_days <= 0:
        return jsonify({
            "message": "Cost and estimated days must be greater than zero."
        }), 400

    repair_request = db.session.get(RepairRequest, request_id)

    if repair_request is None:
        return jsonify({
            "message": "Repair request not found."
        }), 404

    if repair_request.status != "Submitted":
        return jsonify({
            "message": "This repair request is no longer accepting proposals."
        }), 409

    # check only active proposals, not withdrawn ones
    existing_proposal = RepairProposal.query.filter(
        RepairProposal.repair_request_id == request_id,
        RepairProposal.repairer_id == g.current_user.id,
        RepairProposal.status != "Withdrawn"
    ).first()

    if existing_proposal:
        return jsonify({
            "message": "You have already submitted a proposal for this request."
        }), 409

    new_proposal = RepairProposal(
        repair_request_id=request_id,
        repairer_id=g.current_user.id,
        estimated_cost=estimated_cost,
        estimated_days=estimated_days,
        proposed_solution=proposed_solution,
        additional_notes=additional_notes
    )

    db.session.add(new_proposal)
    db.session.commit()

    return jsonify({
        "message": "Repair proposal submitted successfully.",
        "proposal": {
            "id": new_proposal.id,
            "repair_request_id": new_proposal.repair_request_id,
            "repairer_id": new_proposal.repairer_id,
            "estimated_cost": float(new_proposal.estimated_cost),
            "estimated_days": new_proposal.estimated_days,
            "proposed_solution": new_proposal.proposed_solution,
            "additional_notes": new_proposal.additional_notes,
            "status": new_proposal.status
        }
    }), 201


# get proposals for one of the logged-in user's repair requests
@repair_proposals.route(
    "/api/my-reports/<string:report_id>/proposals",
    methods=["GET"]
)
@role_required("user")
def get_my_proposals(report_id):

    repair_request = RepairRequest.query.filter_by(
        report_id=report_id,
        user_id=g.current_user.id
    ).first()

    if repair_request is None:
        return jsonify({
            "message": "Repair request not found."
        }), 404

    proposals = RepairProposal.query.filter_by(
        repair_request_id=repair_request.id
    ).order_by(
        RepairProposal.estimated_cost.asc()
    ).all()

    proposal_list = []

    for proposal in proposals:

        repairer = db.session.get(User, proposal.repairer_id)
        profile = repairer.repairer_profile if repairer else None

        proposal_list.append({
            "id": proposal.id,
            "estimated_cost": float(proposal.estimated_cost),
            "estimated_days": proposal.estimated_days,
            "proposed_solution": proposal.proposed_solution,
            "additional_notes": proposal.additional_notes,
            "status": proposal.status,
            "created_at": proposal.created_at.isoformat(),

            "repairer": {
                "name": repairer.full_name if repairer else "Repairer",
                "business_name": profile.business_name if profile else None,
                "phone_number": profile.phone_number if profile else None,
                "city": profile.city if profile else None,
                "shop_address": profile.shop_address if profile else None,
                "years_of_experience": profile.years_of_experience if profile else None
            }
        })

    return jsonify({
        "report_id": repair_request.report_id,
        "proposals": proposal_list
    }), 200


# edit a submitted repair proposal
@repair_proposals.route(
    "/api/repairer/proposals/<int:proposal_id>",
    methods=["PUT"]
)
@verified_repairer_required
def edit_proposal(proposal_id):

    proposal = RepairProposal.query.filter_by(
        id=proposal_id,
        repairer_id=g.current_user.id
    ).first()

    if proposal is None:
        return jsonify({
            "message": "Proposal not found."
        }), 404

    if proposal.status != "Pending":
        return jsonify({
            "message": "Only pending proposals can be edited."
        }), 409

    data = request.get_json() or {}

    estimated_cost = data.get("estimated_cost")
    estimated_days = data.get("estimated_days")
    proposed_solution = data.get("proposed_solution")
    additional_notes = data.get("additional_notes")

    if (
        estimated_cost is None
        or estimated_days is None
        or proposed_solution is None
    ):
        return jsonify({
            "message": "Cost, estimated days, and proposed solution are required."
        }), 400

    proposed_solution = proposed_solution.strip()

    if not proposed_solution:
        return jsonify({
            "message": "Proposed solution cannot be empty."
        }), 400

    try:
        estimated_cost = float(estimated_cost)
        estimated_days = int(estimated_days)
    except (ValueError, TypeError):
        return jsonify({
            "message": "Cost and estimated days must be valid numbers."
        }), 400

    if estimated_cost <= 0 or estimated_days <= 0:
        return jsonify({
            "message": "Cost and estimated days must be greater than zero."
        }), 400

    proposal.estimated_cost = estimated_cost
    proposal.estimated_days = estimated_days
    proposal.proposed_solution = proposed_solution
    proposal.additional_notes = (additional_notes or "").strip()

    db.session.commit()

    return jsonify({
        "message": "Proposal updated successfully."
    }), 200


# withdraw a submitted repair proposal
@repair_proposals.route(
    "/api/repairer/proposals/<int:proposal_id>/withdraw",
    methods=["PUT"]
)
@verified_repairer_required
def withdraw_proposal(proposal_id):

    proposal = RepairProposal.query.filter_by(
        id=proposal_id,
        repairer_id=g.current_user.id
    ).first()

    if proposal is None:
        return jsonify({
            "message": "Proposal not found."
        }), 404

    if proposal.status != "Pending":
        return jsonify({
            "message": "Only pending proposals can be withdrawn."
        }), 409

    proposal.status = "Withdrawn"

    db.session.commit()

    return jsonify({
        "message": "Proposal withdrawn successfully."
    }), 200


# accept a repair proposal
@repair_proposals.route(
    "/api/my-reports/<string:report_id>/proposals/<int:proposal_id>/accept",
    methods=["POST"]
)
@role_required("user")
def accept_proposal(report_id, proposal_id):

    # find the user's repair request
    repair_request = RepairRequest.query.filter_by(
        report_id=report_id,
        user_id=g.current_user.id
    ).first()

    if repair_request is None:
        return jsonify({
            "message": "Repair request not found."
        }), 404

    # find the selected proposal
    selected_proposal = RepairProposal.query.filter_by(
        id=proposal_id,
        repair_request_id=repair_request.id
    ).first()

    if selected_proposal is None:
        return jsonify({
            "message": "Proposal not found."
        }), 404

    if selected_proposal.status != "Pending":
        return jsonify({
            "message": "This proposal is no longer available for acceptance."
        }), 409

    # prevent accepting another proposal
    already_accepted = RepairProposal.query.filter_by(
        repair_request_id=repair_request.id,
        status="Accepted"
    ).first()

    if already_accepted:
        return jsonify({
            "message": "A proposal has already been accepted for this request."
        }), 409

    # accept the selected proposal and reject the others
    proposals = RepairProposal.query.filter_by(
        repair_request_id=repair_request.id
    ).all()

    for proposal in proposals:
        if proposal.id == selected_proposal.id:
            proposal.status = "Accepted"
        elif proposal.status == "Pending":
            proposal.status = "Rejected"

    # update the repair request status
    repair_request.status = "Accepted"

    # record the date for DeviceDNA
    db.session.add(RepairStatusUpdate(
        repair_request_id=repair_request.id,
        status="Accepted"
    ))

    db.session.commit()

    return jsonify({
        "message": "Repair proposal accepted successfully.",
        "accepted_proposal_id": selected_proposal.id,
        "request_status": repair_request.status
    }), 200


# update repair progress
@repair_proposals.route(
    "/api/repairer/requests/<int:request_id>/status",
    methods=["PUT"]
)
@verified_repairer_required
def update_repair_status(request_id):

    data = request.get_json() or {}
    new_status = data.get("status")

    # allowed repair stages
    status_flow = {
        "Accepted": "Device Received",
        "Device Received": "Diagnosis",
        "Diagnosis": "Repairing",
        "Repairing": "Repair Completed",
        "Repair Completed": "Device Returned"
    }

    # find the repair request
    repair_request = db.session.get(RepairRequest, request_id)

    if repair_request is None:
        return jsonify({
            "message": "Repair request not found."
        }), 404

    # check whether this repairer owns the accepted proposal
    accepted_proposal = RepairProposal.query.filter_by(
        repair_request_id=request_id,
        repairer_id=g.current_user.id,
        status="Accepted"
    ).first()

    if accepted_proposal is None:
        return jsonify({
            "message": "You are not authorized to update this repair."
        }), 403

    # check whether the requested status is the next valid stage
    expected_status = status_flow.get(repair_request.status)

    if expected_status is None:
        return jsonify({
            "message": "This repair cannot be updated further."
        }), 409

    if new_status != expected_status:
        return jsonify({
            "message": f"The next repair stage must be {expected_status}."
        }), 400

    # update repair progress
    repair_request.status = new_status

    # record the date for DeviceDNA
    db.session.add(RepairStatusUpdate(
        repair_request_id=repair_request.id,
        status=new_status
    ))

    db.session.commit()

    return jsonify({
        "message": "Repair status updated successfully.",
        "request_id": repair_request.id,
        "report_id": repair_request.report_id,
        "status": repair_request.status
    }), 200


# undo the last repair progress update
@repair_proposals.route(
    "/api/repairer/requests/<int:request_id>/undo-status",
    methods=["PUT"]
)
@verified_repairer_required
def undo_repair_status(request_id):

    # previous repair stages
    previous_status = {
        "Device Received": "Accepted",
        "Diagnosis": "Device Received",
        "Repairing": "Diagnosis",
        "Repair Completed": "Repairing",
        "Device Returned": "Repair Completed"
    }

    repair_request = db.session.get(RepairRequest, request_id)

    if repair_request is None:
        return jsonify({
            "message": "Repair request not found."
        }), 404

    # check whether this repairer owns the accepted proposal
    accepted_proposal = RepairProposal.query.filter_by(
        repair_request_id=request_id,
        repairer_id=g.current_user.id,
        status="Accepted"
    ).first()

    if accepted_proposal is None:
        return jsonify({
            "message": "You are not authorized to update this repair."
        }), 403

    old_status = repair_request.status
    new_status = previous_status.get(old_status)

    if new_status is None:
        return jsonify({
            "message": "This repair cannot go back any further."
        }), 409

    repair_request.status = new_status

    # remove the undone stage from DeviceDNA
    last_update = RepairStatusUpdate.query.filter_by(
        repair_request_id=repair_request.id,
        status=old_status
    ).order_by(
        RepairStatusUpdate.id.desc()
    ).first()

    if last_update is not None:
        db.session.delete(last_update)

    db.session.commit()

    return jsonify({
        "message": "Repair progress moved back successfully.",
        "status": repair_request.status
    }), 200


# leave a review after a repair is finished
@repair_proposals.route(
    "/api/my-reports/<string:report_id>/review",
    methods=["POST"]
)
@role_required("user")
def submit_review(report_id):

    data = request.get_json() or {}

    rating = data.get("rating")
    comment = (data.get("comment") or "").strip()

    # validate the rating
    try:
        rating = int(rating)
    except (ValueError, TypeError):
        return jsonify({
            "message": "Please choose a rating from 1 to 5 stars."
        }), 400

    if rating < 1 or rating > 5:
        return jsonify({
            "message": "Please choose a rating from 1 to 5 stars."
        }), 400

    if len(comment) > 1000:
        return jsonify({
            "message": "Your review must be 1000 characters or fewer."
        }), 400

    # find the user's repair request
    repair_request = RepairRequest.query.filter_by(
        report_id=report_id,
        user_id=g.current_user.id
    ).first()

    if repair_request is None:
        return jsonify({
            "message": "Repair request not found."
        }), 404

    # reviews are only allowed once the phone is returned
    if repair_request.status != "Device Returned":
        return jsonify({
            "message": "You can review the repairer once your phone has been returned."
        }), 400

    # the repairer who did this repair
    accepted_proposal = RepairProposal.query.filter_by(
        repair_request_id=repair_request.id,
        status="Accepted"
    ).first()

    if accepted_proposal is None:
        return jsonify({
            "message": "No repairer was selected for this repair."
        }), 400

    # only one review for each repair
    existing_review = Review.query.filter_by(
        repair_request_id=repair_request.id
    ).first()

    if existing_review is not None:
        return jsonify({
            "message": "You have already reviewed this repair."
        }), 409

    new_review = Review(
        repair_request_id=repair_request.id,
        repairer_id=accepted_proposal.repairer_id,
        user_id=g.current_user.id,
        rating=rating,
        comment=comment if comment else None
    )

    db.session.add(new_review)
    db.session.commit()

    return jsonify({
        "message": "Thank you! Your review has been posted.",
        "review": {
            "rating": new_review.rating,
            "comment": new_review.comment
        }
    }), 201


# remove the logged-in user's review of a repair
@repair_proposals.route(
    "/api/my-reports/<string:report_id>/review",
    methods=["DELETE"]
)
@role_required("user")
def delete_review(report_id):

    # find the user's repair request
    repair_request = RepairRequest.query.filter_by(
        report_id=report_id,
        user_id=g.current_user.id
    ).first()

    if repair_request is None:
        return jsonify({
            "message": "Repair request not found."
        }), 404

    # only the customer's own review can be removed
    review = Review.query.filter_by(
        repair_request_id=repair_request.id,
        user_id=g.current_user.id
    ).first()

    if review is None:
        return jsonify({
            "message": "Review not found."
        }), 404

    db.session.delete(review)
    db.session.commit()

    return jsonify({
        "message": "Your review has been removed."
    }), 200
