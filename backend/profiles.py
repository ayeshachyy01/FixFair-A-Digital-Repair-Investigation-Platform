import re
import secrets
from pathlib import Path

from flask import Blueprint, request, jsonify, g, current_app, send_from_directory
from werkzeug.security import check_password_hash, generate_password_hash

from database import db
from models import UserProfile, RepairerProfile, User, Review
from auth import login_required


profiles = Blueprint("profiles", __name__)


# simple email format check
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def is_valid_email(email):

    return bool(EMAIL_PATTERN.match(email or ""))


# average rating and number of reviews for a repairer
def get_rating_summary(repairer_id):

    average, count = db.session.query(
        db.func.avg(Review.rating),
        db.func.count(Review.id)
    ).filter(
        Review.repairer_id == repairer_id
    ).one()

    return {
        "average_rating": round(float(average), 1) if average is not None else None,
        "review_count": count
    }


# public information shown for an approved repairer
def get_public_repairer(profile):

    user = profile.user

    return {
        **get_rating_summary(user.id),
        "id": user.id,
        "full_name": user.full_name,
        "business_name": profile.business_name,
        "business_email": profile.business_email,
        "phone_number": profile.phone_number,
        "city": profile.city,
        "shop_address": profile.shop_address,
        "years_of_experience": profile.years_of_experience,
        "specializations": profile.specializations or [],
        "working_hours": profile.working_hours or {},
        "profile_picture": profile.profile_picture,
        "verification_status": user.verification_status
    }


# Get the logged-in user's own profile
@profiles.route("/api/profile", methods=["GET"])
@login_required
def get_profile():

    user = g.current_user

    # User account profile
    if user.role == "user":

        profile = UserProfile.query.filter_by(user_id=user.id).first()

        if not profile:
            profile = UserProfile(user_id=user.id)
            db.session.add(profile)
            db.session.commit()

        return jsonify({
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "phone_number": profile.phone_number,
            "city": profile.city,
            "address": profile.address,
            "profile_picture": profile.profile_picture
        }), 200

    # Repairer account profile
    elif user.role == "repairer":

        profile = RepairerProfile.query.filter_by(user_id=user.id).first()

        if not profile:
            profile = RepairerProfile(user_id=user.id)
            db.session.add(profile)
            db.session.commit()

        return jsonify({
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "verification_status": user.verification_status,
            "business_name": profile.business_name,
            "phone_number": profile.phone_number,
            "city": profile.city,
            "shop_address": profile.shop_address,
            "years_of_experience": profile.years_of_experience,
            "specializations": profile.specializations or [],
            "working_hours": profile.working_hours or {},
            "profile_picture": profile.profile_picture,
            "business_email": profile.business_email
        }), 200

    return jsonify({"message": "Invalid account role."}), 400


# Update the logged-in user's own profile
@profiles.route("/api/profile", methods=["PUT"])
@login_required
def update_profile():

    user = g.current_user
    data = request.get_json(silent=True) or {}

    # update the account name
    if "full_name" in data:

        full_name = (data.get("full_name") or "").strip()

        if not full_name:
            return jsonify({
                "message": "Full name cannot be empty."
            }), 400

        if len(full_name) > 150:
            return jsonify({
                "message": "Full name must be 150 characters or fewer."
            }), 400

        user.full_name = full_name

    # User account profile
    if user.role == "user":

        profile = UserProfile.query.filter_by(user_id=user.id).first()

        if not profile:
            profile = UserProfile(user_id=user.id)
            db.session.add(profile)

        profile.phone_number = data.get("phone_number", profile.phone_number)
        profile.city = data.get("city", profile.city)
        profile.address = data.get("address", profile.address)
        profile.profile_picture = data.get(
            "profile_picture", profile.profile_picture
        )

    # Repairer account profile
    elif user.role == "repairer":

        profile = RepairerProfile.query.filter_by(user_id=user.id).first()

        if not profile:
            profile = RepairerProfile(user_id=user.id)
            db.session.add(profile)

        profile.business_name = data.get(
            "business_name", profile.business_name
        )
        profile.phone_number = data.get(
            "phone_number", profile.phone_number
        )
        profile.city = data.get("city", profile.city)
        profile.shop_address = data.get(
            "shop_address", profile.shop_address
        )
        profile.profile_picture = data.get(
            "profile_picture", profile.profile_picture
        )

        if "years_of_experience" in data:
            try:
                years = int(data["years_of_experience"])
                if years < 0:
                    return jsonify({
                        "message": "Years of experience cannot be negative."
                    }), 400
                profile.years_of_experience = years
            except (TypeError, ValueError):
                return jsonify({
                    "message": "Years of experience must be a number."
                }), 400

        if "specializations" in data:
            if not isinstance(data["specializations"], list):
                return jsonify({
                    "message": "Specializations must be a list."
                }), 400
            profile.specializations = data["specializations"]

        if "working_hours" in data:
            if not isinstance(data["working_hours"], dict):
                return jsonify({
                    "message": "Working hours must be an object."
                }), 400
            profile.working_hours = data["working_hours"]

        # optional public business email
        if "business_email" in data:

            business_email = (data.get("business_email") or "").strip().lower()

            if business_email and not is_valid_email(business_email):
                return jsonify({
                    "message": "Please enter a valid business email."
                }), 400

            profile.business_email = business_email or None

    else:
        return jsonify({"message": "Invalid account role."}), 400

    db.session.commit()

    return jsonify({
        "message": "Profile updated successfully."
    }), 200


# change the login email after confirming the current password
@profiles.route("/api/profile/email", methods=["PUT"])
@login_required
def change_email():

    user = g.current_user
    data = request.get_json(silent=True) or {}

    new_email = (data.get("new_email") or "").strip().lower()
    current_password = data.get("current_password") or ""

    if not new_email or not current_password:
        return jsonify({
            "message": "Enter your new email and current password."
        }), 400

    if not is_valid_email(new_email):
        return jsonify({
            "message": "Please enter a valid email address."
        }), 400

    # confirm it is really the account owner
    if not check_password_hash(user.password_hash, current_password):
        return jsonify({
            "message": "Your current password is incorrect."
        }), 403

    if new_email == user.email:
        return jsonify({
            "message": "This is already your email address."
        }), 400

    existing_user = User.query.filter_by(email=new_email).first()

    if existing_user is not None:
        return jsonify({
            "message": "An account with this email already exists."
        }), 409

    user.email = new_email

    db.session.commit()

    return jsonify({
        "message": "Your email has been updated.",
        "email": user.email
    }), 200


# change the password after confirming the current password
@profiles.route("/api/profile/password", methods=["PUT"])
@login_required
def change_password():

    user = g.current_user
    data = request.get_json(silent=True) or {}

    current_password = data.get("current_password") or ""
    new_password = data.get("new_password") or ""

    if not current_password or not new_password:
        return jsonify({
            "message": "Enter your current password and a new password."
        }), 400

    # confirm it is really the account owner
    if not check_password_hash(user.password_hash, current_password):
        return jsonify({
            "message": "Your current password is incorrect."
        }), 403

    if len(new_password) < 8:
        return jsonify({
            "message": "Password must be at least 8 characters."
        }), 400

    if check_password_hash(user.password_hash, new_password):
        return jsonify({
            "message": "Your new password must be different from your current one."
        }), 400

    user.password_hash = generate_password_hash(new_password)

    db.session.commit()

    return jsonify({
        "message": "Your password has been updated."
    }), 200


# profile photos are kept in uploads/profile_photos
PROFILE_PHOTO_MAX_SIZE = 2 * 1024 * 1024


def get_profile_photo_folder():

    folder = Path(current_app.config["UPLOAD_FOLDER"]) / "profile_photos"
    folder.mkdir(exist_ok=True)

    return folder


# find (or create) the profile that belongs to this account
def get_own_profile(user):

    if user.role == "user":
        profile = UserProfile.query.filter_by(user_id=user.id).first()

        if not profile:
            profile = UserProfile(user_id=user.id)
            db.session.add(profile)

        return profile

    if user.role == "repairer":
        profile = RepairerProfile.query.filter_by(user_id=user.id).first()

        if not profile:
            profile = RepairerProfile(user_id=user.id)
            db.session.add(profile)

        return profile

    return None


# delete an old profile photo file
def delete_profile_photo_file(filename):

    if not filename:
        return

    photo_path = get_profile_photo_folder() / Path(filename).name

    if photo_path.exists():
        photo_path.unlink()


# upload or replace the profile photo
@profiles.route("/api/profile/photo", methods=["POST"])
@login_required
def upload_profile_photo():

    user = g.current_user
    profile = get_own_profile(user)

    if profile is None:
        return jsonify({
            "message": "This account does not have a profile photo."
        }), 403

    photo = request.files.get("photo")

    if not photo or not photo.filename:
        return jsonify({
            "message": "Please choose a photo."
        }), 400

    filename = photo.filename.lower()
    extension = filename.rsplit(".", 1)[-1] if "." in filename else ""

    if extension not in ["jpg", "jpeg", "png"]:
        return jsonify({
            "message": "Only JPG and PNG photos are allowed."
        }), 400

    # check the actual image file signature
    file_start = photo.stream.read(8)
    photo.stream.seek(0)

    is_jpeg = file_start.startswith(b"\xff\xd8\xff")
    is_png = file_start.startswith(b"\x89PNG\r\n\x1a\n")

    if (extension in ["jpg", "jpeg"] and not is_jpeg) or (extension == "png" and not is_png):
        return jsonify({
            "message": "The file is not a valid JPG or PNG image."
        }), 400

    # check the photo size (2 MB)
    photo.stream.seek(0, 2)
    file_size = photo.stream.tell()
    photo.stream.seek(0)

    if file_size > PROFILE_PHOTO_MAX_SIZE:
        return jsonify({
            "message": "Your photo must be 2 MB or smaller."
        }), 400

    old_photo = profile.profile_picture
    new_filename = secrets.token_hex(16) + "." + extension
    new_path = get_profile_photo_folder() / new_filename

    try:
        photo.save(str(new_path))
        profile.profile_picture = new_filename
        db.session.commit()

    except Exception:
        db.session.rollback()

        if new_path.exists():
            new_path.unlink()

        return jsonify({
            "message": "Could not save your photo. Please try again."
        }), 500

    # remove the previous photo file
    delete_profile_photo_file(old_photo)

    return jsonify({
        "message": "Your photo has been updated.",
        "profile_picture": new_filename
    }), 200


# remove the profile photo
@profiles.route("/api/profile/photo", methods=["DELETE"])
@login_required
def remove_profile_photo():

    user = g.current_user
    profile = get_own_profile(user)

    if profile is None:
        return jsonify({
            "message": "This account does not have a profile photo."
        }), 403

    old_photo = profile.profile_picture
    profile.profile_picture = None

    db.session.commit()

    delete_profile_photo_file(old_photo)

    return jsonify({
        "message": "Your photo has been removed."
    }), 200


# show a profile photo
@profiles.route("/api/profile-photos/<path:filename>")
def get_profile_photo(filename):

    return send_from_directory(
        get_profile_photo_folder(),
        Path(filename).name
    )


# Public directory of approved repairers
@profiles.route("/api/repairers", methods=["GET"])
def get_approved_repairers():

    repairers = (
        RepairerProfile.query
        .join(RepairerProfile.user)
        .filter(RepairerProfile.user.has(verification_status="Approved"))
        .all()
    )

    repairer_list = []

    for profile in repairers:

        repairer_list.append(get_public_repairer(profile))

    return jsonify(repairer_list), 200


# public profile of one approved repairer
@profiles.route("/api/repairers/<int:repairer_id>", methods=["GET"])
def get_repairer(repairer_id):

    profile = RepairerProfile.query.filter_by(
        user_id=repairer_id
    ).first()

    # only approved repairers have a public profile
    if (
        profile is None
        or profile.user is None
        or profile.user.verification_status != "Approved"
    ):
        return jsonify({
            "message": "Repairer not found."
        }), 404

    repairer_data = get_public_repairer(profile)

    # reviews from customers, newest first
    reviews = Review.query.filter_by(
        repairer_id=repairer_id
    ).order_by(
        Review.created_at.desc()
    ).all()

    repairer_data["reviews"] = [
        {
            "id": review.id,
            "rating": review.rating,
            "comment": review.comment,

            # first name only, for privacy
            "customer_name": (
                review.customer.full_name.split()[0]
                if review.customer and review.customer.full_name
                else "Customer"
            ),

            # customer's profile photo, if they added one
            "customer_photo": (
                review.customer.user_profile.profile_picture
                if review.customer and review.customer.user_profile
                else None
            ),

            "created_at": (
                review.created_at.isoformat()
                if review.created_at else None
            )
        }
        for review in reviews
    ]

    return jsonify(repairer_data), 200
