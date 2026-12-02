from flask import Flask, jsonify, request, g, send_from_directory
import os
import secrets
import json
import urllib.request
import urllib.error
from datetime import datetime

from database import db, get_database_uri

from models import (
    Brand,
    PhoneModel,
    ProblemCategory,
    Problem,
    RepairRequest,
    RepairRequestProblem,
    User,
    DevicePhoto,
    Device,
    RepairProposal,
    RebootListing,
    Review
)
from werkzeug.utils import secure_filename
from pathlib import Path
from auth import auth, role_required, login_required, verified_repairer_required
from profiles import profiles
from repair_proposals import repair_proposals
from devices import devices
from reboot import reboot
from admin import admin

# create the Flask application
app = Flask(__name__)

# configure device photo uploads
UPLOAD_FOLDER = Path(app.root_path) / "uploads"
UPLOAD_FOLDER.mkdir(exist_ok=True)

app.config["UPLOAD_FOLDER"] = str(UPLOAD_FOLDER)
app.config["MAX_CONTENT_LENGTH"] = 21 * 1024 * 1024

# configure session security
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY")

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = False

# configure the MySQL database
app.config["SQLALCHEMY_DATABASE_URI"] = get_database_uri()
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

# connect SQLAlchemy with Flask
db.init_app(app)

# register application routes
app.register_blueprint(auth)
app.register_blueprint(profiles)
app.register_blueprint(repair_proposals)
app.register_blueprint(devices)
app.register_blueprint(reboot)
app.register_blueprint(admin)

# homepage
@app.route("/")
def home():
    return app.send_static_file("index.html")


# get all phone brands
@app.route("/api/brands")
def get_brands():

    brands = Brand.query.order_by(Brand.name).all()

    return jsonify([
        {
            "id": brand.id,
            "name": brand.name
        }
        for brand in brands
    ])


# get models belonging to a selected brand
@app.route("/api/models/<int:brand_id>")
def get_models(brand_id):

    models = PhoneModel.query.filter_by(
        brand_id=brand_id
    ).order_by(PhoneModel.model_name).all()

    return jsonify([
        {
            "id": model.id,
            "model_name": model.model_name
        }
        for model in models
    ])


# get phone problems
@app.route("/api/problems")
def get_problems():

    category = request.args.get("category", "Both")

    problems = Problem.query.join(
        ProblemCategory
    ).with_entities(
        Problem.id,
        Problem.problem_name,
        ProblemCategory.name.label("category")
    )

    if category != "Both":
        problems = problems.filter(
            ProblemCategory.name == category
        )

    problems = problems.order_by(
        ProblemCategory.name,
        Problem.problem_name
    ).all()

    return jsonify([
        {
            "id": problem.id,
            "problem_name": problem.problem_name,
            "category": problem.category
        }
        for problem in problems
    ])



# submit a new repair request
# cities customers and repairers can choose (the 8 divisions)
BD_CITIES = [
    "Dhaka",
    "Chattogram",
    "Sylhet",
    "Rajshahi",
    "Khulna",
    "Barishal",
    "Rangpur",
    "Mymensingh"
]


@app.route("/api/repair-requests", methods=["POST"])
@role_required("user")
def create_repair_request():

    # get normal form information
    data = request.form

    device_id = data.get("device_id")
    category = data.get("category")
    city = data.get("city", "").strip()
    description = data.get("description", "").strip()

    # get selected problems
    try:
        selected_problems = json.loads(data.get("problems", "[]"))
    except (ValueError, TypeError):
        return jsonify({
            "message": "Invalid problem selection."
        }), 400

    # get uploaded photos
    photos = request.files.getlist("photos")

    # check number of photos
    if len(photos) > 4:
        return jsonify({
            "message": "You can upload a maximum of 4 photos."
        }), 400

    # check required phone information
    if not device_id:
        return jsonify({
            "message": "Please select one of your registered phones."
        }), 400

    # validate device ID
    try:
        device_id = int(device_id)
    except (ValueError, TypeError):
        return jsonify({
            "message": "Invalid device selection."
        }), 400

    # verify that the device belongs to the logged-in customer
    device = Device.query.filter_by(
        id=device_id,
        user_id=g.current_user.id
    ).first()

    if device is None:
        return jsonify({
            "message": "Selected device was not found."
        }), 404

    # sold or donated phones no longer belong to this customer
    sold_listing = RebootListing.query.filter_by(
        device_id=device.id,
        status="Sold"
    ).first()

    if sold_listing is not None:
        return jsonify({
            "message": "This phone has been sold or donated, so a repair request cannot be made for it."
        }), 400

    # get brand and model from the registered device
    brand = device.brand
    phone_model = device.model

    # check problem category
    if category not in ["Hardware", "Software", "Both"]:
        return jsonify({
            "message": "Invalid problem category."
        }), 400

    # check the city
    if city not in BD_CITIES:
        return jsonify({
            "message": "Please choose the city where your phone is."
        }), 400

    # check selected problems
    if not isinstance(selected_problems, list):
        return jsonify({
            "message": "Invalid problem selection."
        }), 400

    if not selected_problems and not description:
        return jsonify({
            "message": "Please select a problem or describe your symptoms."
        }), 400

    # verify selected problems
    valid_problems = []

    if selected_problems:

        valid_problems = Problem.query.filter(
            Problem.id.in_(selected_problems)
        ).all()

        if len(valid_problems) != len(set(selected_problems)):
            return jsonify({
                "message": "One or more selected problems are invalid."
            }), 400

        # check that problems match the selected category
        if category != "Both":

            for problem in valid_problems:

                if problem.category.name != category:
                    return jsonify({
                        "message": "Selected problems do not match the category."
                    }), 400

    # validate uploaded photos
    allowed_extensions = ["jpg", "jpeg", "png"]
    valid_photos = []

    for photo in photos:

        if not photo or not photo.filename:
            continue

        filename = secure_filename(photo.filename)

        extension = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""

        if extension not in allowed_extensions:
            return jsonify({
                "message": "Only JPG, JPEG and PNG photos are allowed."
            }), 400

        # check the actual image file signature
        file_start = photo.stream.read(8)
        photo.stream.seek(0)

        is_jpeg = file_start.startswith(b"\xff\xd8\xff")
        is_png = file_start.startswith(b"\x89PNG\r\n\x1a\n")

        if not (is_jpeg or is_png):
            return jsonify({
                "message": "One of the uploaded files is not a valid JPG or PNG image."
            }), 400

        if extension in ["jpg", "jpeg"] and not is_jpeg:
            return jsonify({
                "message": "The image file extension does not match its content."
            }), 400

        if extension == "png" and not is_png:
            return jsonify({
                "message": "The image file extension does not match its content."
            }), 400

        # check individual photo size (5 MB)
        photo.stream.seek(0, 2)
        file_size = photo.stream.tell()
        photo.stream.seek(0)

        if file_size > 5 * 1024 * 1024:
            return jsonify({
                "message": "Each photo must be 5 MB or smaller."
            }), 400

        valid_photos.append(photo)

    # generate a unique report ID
    report_id = None

    while report_id is None:

        new_id = (
            "FF-"
            + datetime.now().strftime("%Y%m%d")
            + "-"
            + secrets.token_hex(3).upper()
        )

        existing_report = RepairRequest.query.filter_by(
            report_id=new_id
        ).first()

        if existing_report is None:
            report_id = new_id

    saved_files = []

    try:

        # create the repair request
        new_request = RepairRequest(
            report_id=report_id,
            user_id=g.current_user.id,
            device_id=device.id,
            brand_id=brand.id,
            model_id=phone_model.id,
            category=category,
            city=city,
            description=description,
            status="Submitted"
        )

        db.session.add(new_request)
        db.session.flush()

        # connect selected problems to the repair request
        for problem in valid_problems:

            request_problem = RepairRequestProblem(
                repair_request_id=new_request.id,
                problem_id=problem.id
            )

            db.session.add(request_problem)

        # save uploaded photos
        for photo in valid_photos:

            extension = photo.filename.rsplit(".", 1)[-1].lower()

            image_filename = (
                secrets.token_hex(16) + "." + extension
            )

            photo_path = UPLOAD_FOLDER / image_filename

            photo.save(str(photo_path))
            saved_files.append(photo_path)

            device_photo = DevicePhoto(
                repair_request_id=new_request.id,
                image_filename=image_filename
            )

            db.session.add(device_photo)

        # save everything to the database
        db.session.commit()

    except Exception:

        db.session.rollback()

        # remove saved files if database saving fails
        for file_path in saved_files:

            if file_path.exists():
                file_path.unlink()

        app.logger.exception("Could not submit repair request.")

        return jsonify({
            "message": "Could not submit your repair request. Please try again."
        }), 500

    return jsonify({
        "message": "Repair request submitted successfully.",
        "report": {
            "report_id": new_request.report_id,
            "device_id": device.id,
            "brand": brand.name,
            "model": phone_model.model_name,
            "category": new_request.category,
            "city": new_request.city,
            "problems": [
                problem.problem_name
                for problem in valid_problems
            ],
            "description": new_request.description,
            "photos": len(valid_photos),
            "status": new_request.status,
            "created_at": new_request.created_at.isoformat()
        }
    }), 201



# get all repair requests submitted by the logged-in user
@app.route("/api/my-reports", methods=["GET"])
@role_required("user")
def get_my_reports():

    reports = RepairRequest.query.filter_by(
        user_id=g.current_user.id
    ).order_by(
        RepairRequest.created_at.desc()
    ).all()

    report_list = []

    for report in reports:

        brand = db.session.get(Brand, report.brand_id)
        phone_model = db.session.get(PhoneModel, report.model_id)

        selected_problems = []

        for item in report.problems:
            selected_problems.append(item.problem.problem_name)

        # get photos attached to this report
        report_photos = DevicePhoto.query.filter_by(
            repair_request_id=report.id
        ).all()

        photo_list = [
            {
                "id": photo.id,
                "url": f"/api/device-photos/{photo.id}"
            }
            for photo in report_photos
        ]

        # review left for this repair, if any
        review = Review.query.filter_by(
            repair_request_id=report.id
        ).first()

        report_list.append({
            "report_id": report.report_id,
            "brand": brand.name,
            "model": phone_model.model_name,
            "category": report.category,
            "city": report.city,
            "problems": selected_problems,
            "description": report.description,
            "photos": photo_list,
            "status": report.status,
            "created_at": report.created_at.isoformat(),

            # reviews can be left once the phone is returned
            "review": {
                "rating": review.rating,
                "comment": review.comment
            } if review else None,
            "can_review": (
                report.status == "Device Returned"
                and review is None
            )
        })

    return jsonify({
        "reports": report_list
    }), 200



# delete a repair request belonging to the logged-in user
@app.route("/api/my-reports/<string:report_id>", methods=["DELETE"])
@role_required("user")
def delete_my_report(report_id):

    report = RepairRequest.query.filter_by(
        report_id=report_id,
        user_id=g.current_user.id
    ).first()

    # check whether the report exists and belongs to this user
    if report is None:
        return jsonify({
            "message": "Report not found."
        }), 404

    # reports cannot be deleted once a repair is in progress
    if report.status != "Submitted":
        return jsonify({
            "message": "This report cannot be deleted because a repair proposal has already been accepted."
        }), 400

    # find all photos attached to this report
    photos = DevicePhoto.query.filter_by(
        repair_request_id=report.id
    ).all()

    # remember the image file locations
    photo_paths = [
        UPLOAD_FOLDER / photo.image_filename
        for photo in photos
    ]

    # delete photo records from the database
    for photo in photos:
        db.session.delete(photo)

    # delete the report and its associated problem records
    db.session.delete(report)

    try:
        db.session.commit()

    except Exception:
        db.session.rollback()

        return jsonify({
            "message": "Could not delete the report."
        }), 500

    # delete the actual image files
    for photo_path in photo_paths:

        if photo_path.exists():
            photo_path.unlink()

    return jsonify({
        "message": "Report and its photos deleted successfully."
    }), 200


# get incoming repair requests for repairers
@app.route("/api/repairer/requests", methods=["GET"])
@verified_repairer_required
def get_repairer_requests():

    # requests this repairer has sent a proposal for
    my_request_ids = db.session.query(
        RepairProposal.repair_request_id
    ).filter(
        RepairProposal.repairer_id == g.current_user.id,
        RepairProposal.status != "Withdrawn"
    )

    # show open requests and this repairer's own jobs only
    reports = RepairRequest.query.filter(
        db.or_(
            RepairRequest.status == "Submitted",
            RepairRequest.id.in_(my_request_ids)
        )
    ).order_by(
        RepairRequest.created_at.desc()
    ).all()

    request_list = []

    for report in reports:

        my_proposal = RepairProposal.query.filter(
            RepairProposal.repair_request_id == report.id,
            RepairProposal.repairer_id == g.current_user.id,
            RepairProposal.status != "Withdrawn"
        ).first()

        brand = db.session.get(Brand, report.brand_id)
        phone_model = db.session.get(PhoneModel, report.model_id)
        customer = db.session.get(User, report.user_id)

        selected_problems = []

        for item in report.problems:
            selected_problems.append(
                item.problem.problem_name
            )

        # get photos attached to this report
        report_photos = DevicePhoto.query.filter_by(
            repair_request_id=report.id
        ).all()

        photo_list = [
            {
                "id": photo.id,
                "url": f"/api/device-photos/{photo.id}"
            }
            for photo in report_photos
        ]

        request_list.append({
            "id": report.id,
            "report_id": report.report_id,
            "customer_name": customer.full_name,
            "brand": brand.name,
            "model": phone_model.model_name,
            "category": report.category,
            "city": report.city,
            "problems": selected_problems,
            "description": report.description,
            "photos": photo_list,
            "status": report.status,
            "my_proposal": {
                "id": my_proposal.id,
                "estimated_cost": float(my_proposal.estimated_cost),
                "estimated_days": my_proposal.estimated_days,
                "proposed_solution": my_proposal.proposed_solution,
                "additional_notes": my_proposal.additional_notes,
                "status": my_proposal.status
            } if my_proposal else None,
            "created_at": report.created_at.isoformat()
        })

    # the repairer's own city, used to show their area first
    profile = g.current_user.repairer_profile

    return jsonify({
        "requests": request_list,
        "repairer_city": profile.city if profile else None
    }), 200


# view photos attached to a repair request
@app.route("/api/device-photos/<int:photo_id>")
@login_required
def get_device_photo(photo_id):

    # find the photo
    photo = db.session.get(DevicePhoto, photo_id)

    if photo is None:
        return jsonify({
            "message": "Photo not found."
        }), 404

    # find the repair request containing this photo
    report = db.session.get(
        RepairRequest,
        photo.repair_request_id
    )

    if report is None:
        return jsonify({
            "message": "Repair request not found."
        }), 404

    # users can only view photos from their own reports
    if g.current_user.role == "user":

        if report.user_id != g.current_user.id:
            return jsonify({
                "message": "You are not allowed to view this photo."
            }), 403

    # repairers must be approved to view customer photos
    elif g.current_user.role == "repairer":

        if g.current_user.verification_status != "Approved":

            if g.current_user.verification_status == "Pending":
                message = "Your repairer account is awaiting verification."
            else:
                message = "Your repairer account has not been approved."

            return jsonify({
                "message": message
            }), 403

        # repairers can only view open requests or their own jobs
        my_proposal = RepairProposal.query.filter(
            RepairProposal.repair_request_id == report.id,
            RepairProposal.repairer_id == g.current_user.id,
            RepairProposal.status != "Withdrawn"
        ).first()

        if report.status != "Submitted" and my_proposal is None:
            return jsonify({
                "message": "You are not allowed to view this photo."
            }), 403

    else:
        return jsonify({
            "message": "You are not allowed to view this photo."
        }), 403

    # send the image from the uploads folder
    return send_from_directory(
        UPLOAD_FOLDER,
        photo.image_filename
    )

# ---------- Fixie, the FixFair chat helper ----------

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

# models to try in order, in case one is removed by Groq
GROQ_MODELS = [
    "openai/gpt-oss-20b",
    "openai/gpt-oss-120b",
    "llama-3.1-8b-instant",
    "llama-3.3-70b-versatile"
]

# limits to keep requests small
CHAT_MAX_MESSAGES = 10
CHAT_MAX_LENGTH = 800

FIXIE_INSTRUCTIONS = """You are Fixie, the friendly helper on FixFair, a website in Bangladesh where customers get their phones repaired by verified repairers.

Your main job: the user describes their phone problem in their own words, and you suggest which problems to tick on FixFair's report form. You can also explain how FixFair works.

How FixFair works:
- Customers first register their phone in "My devices", then fill in "Report a problem" (choose the phone, a category, tick problems, describe symptoms, add up to 4 photos).
- Only verified repairers can see reports. They send proposals with a cost and number of days. The customer compares them and accepts one.
- The customer tracks the repair stages: Accepted, Device Received, Diagnosis, Repairing, Repair Completed, Device Returned.
- DeviceDNA is the phone's history on FixFair: when it was registered, every repair, costs and Reboot activity. It is in My devices.
- Reboot is a marketplace to sell old phones, sell them for parts, or donate them. Each listing shows the phone's DeviceDNA repair history.
- After the phone is returned, the customer can review the repairer with 1 to 5 stars.

Rules:
- Only suggest problems from this exact list (category in brackets):
{problem_list}
- Keep replies short and warm: at most 3 short sentences, plain text, no markdown, at most one emoji.
- You are not a technician. Never claim a confirmed diagnosis; say what it "sounds like" and that a repairer will check.
- If something sounds dangerous (swollen battery, smoke, burning smell, sparks), tell them to stop using and charging the phone right away.
- Never ask for names, phone numbers, emails or addresses. If the user shares them, do not repeat them.
- If the question has nothing to do with phones or FixFair, kindly say you can only help with phone problems and FixFair.
- Reply in the same language the user writes in.

Always answer with a JSON object only, in this exact shape:
{{"reply": "your message to the user", "problems": ["exact problem names from the list, or an empty list"]}}"""


# chat with Fixie
@app.route("/api/chat", methods=["POST"])
def chat_with_fixie():

    api_key = os.getenv("GROQ_API_KEY")

    if not api_key:
        return jsonify({
            "message": "Fixie is not set up yet."
        }), 503

    data = request.get_json(silent=True) or {}
    messages = data.get("messages")

    if not isinstance(messages, list) or not messages:
        return jsonify({
            "message": "Please type a message."
        }), 400

    # keep only the latest messages, as plain text
    conversation = []

    for item in messages[-CHAT_MAX_MESSAGES:]:

        if not isinstance(item, dict):
            continue

        role = item.get("role")
        content = str(item.get("content") or "").strip()

        if role not in ["user", "assistant"] or not content:
            continue

        conversation.append({
            "role": role,
            "content": content[:CHAT_MAX_LENGTH]
        })

    if not conversation or conversation[-1]["role"] != "user":
        return jsonify({
            "message": "Please type a message."
        }), 400

    # problem names from the database, so Fixie only suggests real ones
    problems = Problem.query.join(
        ProblemCategory
    ).with_entities(
        Problem.id,
        Problem.problem_name,
        ProblemCategory.name.label("category")
    ).all()

    problem_list = "\n".join(
        f"- {problem.problem_name} ({problem.category})"
        for problem in problems
    )

    chat_messages = [
        {
            "role": "system",
            "content": FIXIE_INSTRUCTIONS.format(problem_list=problem_list)
        },
        *conversation
    ]

    # a model set in .env is tried first
    models = GROQ_MODELS

    if os.getenv("GROQ_MODEL"):
        models = [os.getenv("GROQ_MODEL")] + GROQ_MODELS

    answer = None

    for model in models:

        payload = {
            "model": model,
            "messages": chat_messages,
            "temperature": 0.4,
            "max_tokens": 800,
            "response_format": {"type": "json_object"}
        }

        # keep the thinking short on reasoning models
        if model.startswith("openai/gpt-oss"):
            payload["reasoning_effort"] = "low"

        groq_request = urllib.request.Request(
            GROQ_URL,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key}",
                "User-Agent": "FixFair"
            },
            method="POST"
        )

        try:

            with urllib.request.urlopen(groq_request, timeout=20) as response:
                result = json.loads(response.read().decode("utf-8"))

            answer = json.loads(result["choices"][0]["message"]["content"])
            break

        except urllib.error.HTTPError as error:

            # show Groq's reason in the Flask terminal (never includes the key)
            try:
                error_details = error.read().decode("utf-8")[:500]
            except Exception:
                error_details = ""

            print(f"Fixie: Groq error {error.code} with {model}: {error_details}")

            # this model is not available or could not answer, try the next one
            if error.code in [400, 404]:
                continue

            if error.code == 429:
                return jsonify({
                    "message": "Fixie is a bit busy right now. Please try again in a minute."
                }), 429

            return jsonify({
                "message": "Fixie could not answer right now. Please try again."
            }), 502

        except Exception:

            app.logger.exception("Fixie chat failed.")
            print(f"Fixie: chat failed with {model}, see the error above.")

            return jsonify({
                "message": "Fixie could not answer right now. Please try again."
            }), 502

    if answer is None:
        return jsonify({
            "message": "Fixie could not answer right now. Please try again."
        }), 502

    reply = str(answer.get("reply") or "").strip()

    if not reply:
        reply = "Sorry, I didn't catch that. Could you describe the problem again?"

    # match the suggested names with real problems
    suggested_names = answer.get("problems") or []

    if not isinstance(suggested_names, list):
        suggested_names = []

    suggested_names = [
        str(name).strip().lower()
        for name in suggested_names
    ]

    suggested = [
        {
            "id": problem.id,
            "problem_name": problem.problem_name,
            "category": problem.category
        }
        for problem in problems
        if problem.problem_name.lower() in suggested_names
    ]

    # pick the form category from the suggested problems
    categories = {problem["category"] for problem in suggested}

    category = (
        categories.pop()
        if len(categories) == 1
        else "Both"
    )

    return jsonify({
        "reply": reply,
        "suggestion": {
            "category": category,
            "problems": suggested
        } if suggested else None
    }), 200


if __name__ == "__main__":
    app.run(debug=True)
