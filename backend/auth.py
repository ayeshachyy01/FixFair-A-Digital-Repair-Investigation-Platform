
from functools import wraps
import os

from flask import Blueprint, request, jsonify, session, g, current_app
from werkzeug.security import generate_password_hash, check_password_hash
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired

from database import db
from models import User, UserProfile, RepairerProfile


# create authentication blueprint
auth = Blueprint("auth", __name__)


# check whether a user is logged in
def login_required(view_function):

    @wraps(view_function)
    def wrapped(*args, **kwargs):

        user_id = session.get("user_id")

        if not user_id:
            return jsonify({
                "message": "Please log in first."
            }), 401

        current_user = db.session.get(User, user_id)

        if current_user is None:
            session.clear()
            return jsonify({
                "message": "User not found."
            }), 401

        # make the logged-in user available to the route
        g.current_user = current_user

        return view_function(*args, **kwargs)

    return wrapped


# check whether the logged-in user has the required role
def role_required(required_role):

    def decorator(view_function):

        @wraps(view_function)
        @login_required
        def wrapped(*args, **kwargs):

            if g.current_user.role != required_role:
                return jsonify({
                    "message": "You are not authorized to access this page."
                }), 403

            return view_function(*args, **kwargs)

        return wrapped

    return decorator
# check whether a repairer account is approved
def verified_repairer_required(view_function):

    @wraps(view_function)
    @login_required
    def wrapped(*args, **kwargs):

        if g.current_user.role != "repairer":
            return jsonify({
                "message": "You are not authorized to access this page."
            }), 403

        if g.current_user.verification_status != "Approved":

            if g.current_user.verification_status == "Pending":
                message = "Your repairer account is awaiting verification."
            else:
                message = "Your repairer account has not been approved."

            return jsonify({
                "message": message
            }), 403

        return view_function(*args, **kwargs)

    return wrapped

# register a new user or repairer
@auth.route("/api/register", methods=["POST"])
def register():

    data = request.get_json() or {}

    full_name = data.get("full_name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    role = data.get("role", "").strip().lower()

    # check required fields
    if not full_name or not email or not password or not role:
        return jsonify({"message": "All fields are required."}), 400

    # check account type
    if role not in ["user", "repairer"]:
        return jsonify({"message": "Invalid account type."}), 400

    # check password length
    if len(password) < 8:
        return jsonify({
            "message": "Password must be at least 8 characters."
        }), 400

    # check if email is already registered
    existing_user = User.query.filter_by(email=email).first()

    if existing_user:
        return jsonify({
            "message": "An account with this email already exists."
        }), 409

    
    # hash the password
    hashed_password = generate_password_hash(password)

    # set verification status for the account
    if role == "repairer":
        verification_status = "Pending"
    else:
        verification_status = "Not Required"

    # create the account
    new_user = User(
        full_name=full_name,
        email=email,
        password_hash=hashed_password,
        role=role,
        verification_status=verification_status
    )

    db.session.add(new_user)
    db.session.commit()

    return jsonify({
        "message": "Account created successfully.",
        "user": {
            "id": new_user.id,
            "full_name": new_user.full_name,
            "email": new_user.email,
            "role": new_user.role
        }
    }), 201

# log in an existing user or repairer
@auth.route("/api/login", methods=["POST"])
def login():

    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    # check required fields
    if not email or not password:
        return jsonify({
            "message": "Email and password are required."
        }), 400

    # find the account
    user = User.query.filter_by(email=email).first()

    # check email and password
    if user is None or not check_password_hash(user.password_hash, password):
        return jsonify({
            "message": "Invalid email or password."
        }), 401

    # create a new login session
    session.clear()
    session["user_id"] = user.id

    return jsonify({
        "message": "Login successful.",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role
        }
    }), 200

# check the currently logged-in user
@auth.route("/api/me", methods=["GET"])
def get_current_user():

    user_id = session.get("user_id")

    if not user_id:
        return jsonify({
            "message": "Not logged in."
        }), 401

    user = db.session.get(User, user_id)

    if user is None:
        session.clear()
        return jsonify({
            "message": "User not found."
        }), 404

    # profile photo for the navbar
    profile = None

    if user.role == "user":
        profile = UserProfile.query.filter_by(user_id=user.id).first()
    elif user.role == "repairer":
        profile = RepairerProfile.query.filter_by(user_id=user.id).first()

    return jsonify({
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "profile_picture": profile.profile_picture if profile else None
        }
    }), 200


# log out the current user
@auth.route("/api/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "message": "Logged out successfully."
    }), 200


# password reset links expire after 30 minutes
PASSWORD_RESET_MAX_AGE = 30 * 60


# create the signer used for password reset tokens
def get_reset_serializer():

    return URLSafeTimedSerializer(
        current_app.config["SECRET_KEY"],
        salt="password-reset"
    )


# request a password reset link
@auth.route("/api/forgot-password", methods=["POST"])
def forgot_password():

    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()

    if not email:
        return jsonify({
            "message": "Please enter your email address."
        }), 400

    user = User.query.filter_by(email=email).first()

    if user is not None:

        # part of the current password hash is included,
        # so the link stops working once the password changes
        token = get_reset_serializer().dumps({
            "user_id": user.id,
            "password_check": user.password_hash[-16:]
        })

        frontend_url = os.getenv(
            "FRONTEND_URL",
            "http://localhost:5173"
        )

        reset_link = f"{frontend_url}/reset-password?token={token}"

        # in production this link would be emailed to the user
        print("\n" + "=" * 60, flush=True)
        print(f"PASSWORD RESET LINK for {user.email}:", flush=True)
        print(reset_link, flush=True)
        print("=" * 60 + "\n", flush=True)

    # same response either way, so emails cannot be guessed
    return jsonify({
        "message": "If an account exists for this email, a password reset link has been sent."
    }), 200


# set a new password using a reset link
@auth.route("/api/reset-password", methods=["POST"])
def reset_password():

    data = request.get_json() or {}

    token = data.get("token", "")
    password = data.get("password", "")

    if not token:
        return jsonify({
            "message": "Invalid password reset link."
        }), 400

    # check password length
    if len(password) < 8:
        return jsonify({
            "message": "Password must be at least 8 characters."
        }), 400

    # check the link signature and expiry time
    try:

        token_data = get_reset_serializer().loads(
            token,
            max_age=PASSWORD_RESET_MAX_AGE
        )

    except SignatureExpired:
        return jsonify({
            "message": "This password reset link has expired. Please request a new one."
        }), 400

    except BadSignature:
        return jsonify({
            "message": "Invalid password reset link."
        }), 400

    user = db.session.get(User, token_data.get("user_id"))

    # the link only works once
    if (
        user is None
        or user.password_hash[-16:] != token_data.get("password_check")
    ):
        return jsonify({
            "message": "This password reset link has already been used."
        }), 400

    user.password_hash = generate_password_hash(password)

    db.session.commit()

    return jsonify({
        "message": "Your password has been reset. You can now log in."
    }), 200


# user dashboard (only users can access this)
@auth.route("/api/user/dashboard", methods=["GET"])
@role_required("user")
def user_dashboard():

    current_user = g.current_user

    return jsonify({
        "message": "Welcome to your user dashboard.",
        "user": {
            "id": current_user.id,
            "full_name": current_user.full_name,
            "email": current_user.email,
            "role": current_user.role
        }
    }), 200


# repairer dashboard (only repairers can access this)
@auth.route("/api/repairer/dashboard", methods=["GET"])
@role_required("repairer")
def repairer_dashboard():

    current_user = g.current_user

    return jsonify({
        "message": "Welcome to your repairer dashboard.",
        "user": {
            "id": current_user.id,
            "full_name": current_user.full_name,
            "email": current_user.email,
            "role": current_user.role
        }
    }), 200
