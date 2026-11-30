
from flask import Blueprint, request, jsonify

from database import db
from models import User
from auth import role_required


# create the admin blueprint
admin = Blueprint("admin", __name__)


ALLOWED_DECISIONS = [
    "Approved",
    "Rejected"
]


# get all repairer accounts for verification
@admin.route("/api/admin/repairers", methods=["GET"])
@role_required("admin")
def get_repairers():

    repairers = User.query.filter_by(
        role="repairer"
    ).order_by(
        User.created_at.desc()
    ).all()

    repairer_data = []

    for repairer in repairers:

        profile = repairer.repairer_profile

        repairer_data.append({
            "id": repairer.id,
            "full_name": repairer.full_name,
            "email": repairer.email,
            "verification_status": repairer.verification_status,

            "business_name": profile.business_name if profile else None,
            "phone_number": profile.phone_number if profile else None,
            "city": profile.city if profile else None,
            "shop_address": profile.shop_address if profile else None,
            "years_of_experience": (
                profile.years_of_experience if profile else None
            ),
            "specializations": (
                profile.specializations if profile else None
            ),

            "created_at": (
                repairer.created_at.isoformat()
                if repairer.created_at else None
            )
        })

    return jsonify({
        "repairers": repairer_data
    }), 200


# approve or reject a repairer account
@admin.route(
    "/api/admin/repairers/<int:repairer_id>/verification",
    methods=["PUT"]
)
@role_required("admin")
def update_repairer_verification(repairer_id):

    data = request.get_json() or {}

    status = data.get("status", "").strip()

    # validate the decision
    if status not in ALLOWED_DECISIONS:
        return jsonify({
            "message": "Invalid verification status."
        }), 400

    repairer = User.query.filter_by(
        id=repairer_id,
        role="repairer"
    ).first()

    if repairer is None:
        return jsonify({
            "message": "Repairer not found."
        }), 404

    repairer.verification_status = status

    db.session.commit()

    return jsonify({
        "message": f"Repairer {status.lower()} successfully."
    }), 200
