
from database import db


# phone brands table
class Brand(db.Model):
    __tablename__ = "brands"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)

    models = db.relationship("PhoneModel", backref="brand")


# phone models table
class PhoneModel(db.Model):
    __tablename__ = "phone_models"

    id = db.Column(db.Integer, primary_key=True)

    brand_id = db.Column(
        db.Integer,
        db.ForeignKey("brands.id"),
        nullable=False
    )

    model_name = db.Column(db.String(150), nullable=False)

    __table_args__ = (
        db.UniqueConstraint("brand_id", "model_name"),
    )


# problem categories table
class ProblemCategory(db.Model):
    __tablename__ = "problem_categories"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)

    problems = db.relationship("Problem", backref="category")


# common phone problems table
class Problem(db.Model):
    __tablename__ = "problems"

    id = db.Column(db.Integer, primary_key=True)

    category_id = db.Column(
        db.Integer,
        db.ForeignKey("problem_categories.id"),
        nullable=False
    )

    problem_name = db.Column(db.String(200), unique=True, nullable=False)


# user and repairer accounts table
class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)

    full_name = db.Column(db.String(150), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)

    role = db.Column(db.String(20), nullable=False)

    # repairer account verification status
    verification_status = db.Column(
        db.String(20),
        nullable=False,
        default="Pending"
    )

    created_at = db.Column(
        db.DateTime,
        default=db.func.current_timestamp()
    )

    user_profile = db.relationship(
        "UserProfile",
        backref="user",
        uselist=False,
        cascade="all, delete-orphan"
    )

    repairer_profile = db.relationship(
        "RepairerProfile",
        backref="user",
        uselist=False,
        cascade="all, delete-orphan"
    )


# additional information for user accounts
class UserProfile(db.Model):
    __tablename__ = "user_profiles"

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        primary_key=True
    )

    phone_number = db.Column(db.String(30))
    city = db.Column(db.String(100))
    address = db.Column(db.Text)
    profile_picture = db.Column(db.String(255))


# additional information for repairer accounts
class RepairerProfile(db.Model):
    __tablename__ = "repairer_profiles"

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        primary_key=True
    )

    business_name = db.Column(db.String(150))
    phone_number = db.Column(db.String(30))
    city = db.Column(db.String(100))
    shop_address = db.Column(db.Text)
    years_of_experience = db.Column(db.Integer)
    specializations = db.Column(db.JSON)
    working_hours = db.Column(db.JSON)
    profile_picture = db.Column(db.String(255))

    # public contact email, separate from the login email
    business_email = db.Column(db.String(150))


# phones registered by customers
class Device(db.Model):
    __tablename__ = "devices"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    brand_id = db.Column(
        db.Integer,
        db.ForeignKey("brands.id"),
        nullable=False
    )

    model_id = db.Column(
        db.Integer,
        db.ForeignKey("phone_models.id"),
        nullable=False
    )

    nickname = db.Column(db.String(100))

    created_at = db.Column(
        db.DateTime,
        default=db.func.current_timestamp()
    )

    brand = db.relationship("Brand")
    model = db.relationship("PhoneModel")


# repair requests submitted by users
class RepairRequest(db.Model):
    __tablename__ = "repair_requests"

    id = db.Column(db.Integer, primary_key=True)

    device_id = db.Column(
        db.Integer,
        db.ForeignKey("devices.id"),
        nullable=True
    )

    device = db.relationship("Device", backref="repair_requests")

    report_id = db.Column(
        db.String(30),
        unique=True,
        nullable=False
    )

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    brand_id = db.Column(
        db.Integer,
        db.ForeignKey("brands.id"),
        nullable=False
    )

    model_id = db.Column(
        db.Integer,
        db.ForeignKey("phone_models.id"),
        nullable=False
    )

    category = db.Column(db.String(20), nullable=False)

    # city where the phone is (one of the 8 divisions)
    city = db.Column(db.String(100))

    description = db.Column(db.Text)

    status = db.Column(
        db.String(30),
        default="Submitted",
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=db.func.current_timestamp()
    )

    problems = db.relationship(
        "RepairRequestProblem",
        backref="repair_request",
        cascade="all, delete-orphan"
    )

    proposals = db.relationship(
        "RepairProposal",
        backref="repair_request",
        cascade="all, delete-orphan"
    )

    # dates of each repair stage for DeviceDNA
    status_updates = db.relationship(
        "RepairStatusUpdate",
        backref="repair_request",
        cascade="all, delete-orphan",
        order_by="RepairStatusUpdate.id"
    )


# selected problems connected to a repair request
class RepairRequestProblem(db.Model):
    __tablename__ = "repair_request_problems"

    id = db.Column(db.Integer, primary_key=True)

    repair_request_id = db.Column(
        db.Integer,
        db.ForeignKey("repair_requests.id"),
        nullable=False
    )

    problem_id = db.Column(
        db.Integer,
        db.ForeignKey("problems.id"),
        nullable=False
    )

    problem = db.relationship("Problem")


# photos uploaded for a repair request
class DevicePhoto(db.Model):
    __tablename__ = "device_photos"

    id = db.Column(db.Integer, primary_key=True)

    repair_request_id = db.Column(
        db.Integer,
        db.ForeignKey("repair_requests.id"),
        nullable=False
    )

    image_filename = db.Column(
        db.String(255),
        nullable=False
    )

    uploaded_at = db.Column(
        db.DateTime,
        default=db.func.current_timestamp()
    )


# repair proposals submitted by repairers
class RepairProposal(db.Model):
    __tablename__ = "repair_proposals"

    id = db.Column(db.Integer, primary_key=True)

    repair_request_id = db.Column(
        db.Integer,
        db.ForeignKey("repair_requests.id"),
        nullable=False
    )

    repairer_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    estimated_cost = db.Column(
        db.Numeric(10, 2),
        nullable=False
    )

    estimated_days = db.Column(
        db.Integer,
        nullable=False
    )

    proposed_solution = db.Column(
        db.Text,
        nullable=False
    )

    additional_notes = db.Column(db.Text)

    status = db.Column(
        db.String(20),
        default="Pending",
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=db.func.current_timestamp()
    )


# Reboot marketplace listings
class RebootListing(db.Model):
    __tablename__ = "reboot_listings"

    id = db.Column(db.Integer, primary_key=True)

    device_id = db.Column(
        db.Integer,
        db.ForeignKey("devices.id"),
        nullable=False
    )

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    listing_type = db.Column(
        db.String(30),
        nullable=False
    )

    # physical condition of the device
    condition = db.Column(
        db.String(30),
        nullable=False,
        default="Good"
    )

    # exact device usage duration
    usage_duration = db.Column(
        db.Numeric(7, 1),
        nullable=False,
        default=0
    )

    # Days, Months or Years
    usage_unit = db.Column(
        db.String(10),
        nullable=False,
        default="Years"
    )

    # approximate years, retained for compatibility
    years_used = db.Column(
        db.Numeric(4, 1),
        nullable=False,
        default=0
    )

    description = db.Column(db.Text, nullable=False)

    # listing location
    city = db.Column(
        db.String(100),
        nullable=False,
        default=""
    )

    address = db.Column(
        db.Text,
        nullable=False,
        default=""
    )

    contact_phone = db.Column(
        db.String(30),
        nullable=False
    )

    price = db.Column(db.Numeric(10, 2))

    status = db.Column(
        db.String(20),
        default="Active",
        nullable=False
    )

    # date the listing was withdrawn
    withdrawn_at = db.Column(
        db.DateTime,
        nullable=True
    )

    # date the device was sold or donated
    sold_at = db.Column(
        db.DateTime,
        nullable=True
    )

    created_at = db.Column(
        db.DateTime,
        default=db.func.current_timestamp()
    )

    device = db.relationship("Device")
    user = db.relationship("User")

    # photos belonging to this listing
    photos = db.relationship(
        "RebootListingPhoto",
        backref="listing",
        cascade="all, delete-orphan"
    )

    # buyer interest requests for this listing
    interests = db.relationship(
        "RebootInterest",
        backref="listing",
        cascade="all, delete-orphan"
    )


# photos uploaded for Reboot marketplace listings
class RebootListingPhoto(db.Model):
    __tablename__ = "reboot_listing_photos"

    id = db.Column(db.Integer, primary_key=True)

    listing_id = db.Column(
        db.Integer,
        db.ForeignKey("reboot_listings.id"),
        nullable=False
    )

    image_filename = db.Column(
        db.String(255),
        nullable=False
    )

    uploaded_at = db.Column(
        db.DateTime,
        default=db.func.current_timestamp()
    )


# buyer interest requests for Reboot marketplace listings
class RebootInterest(db.Model):
    __tablename__ = "reboot_interests"

    id = db.Column(db.Integer, primary_key=True)

    listing_id = db.Column(
        db.Integer,
        db.ForeignKey("reboot_listings.id"),
        nullable=False
    )

    buyer_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    message = db.Column(db.Text, nullable=False)

    # shared with the seller only
    contact_phone = db.Column(
        db.String(30),
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=db.func.current_timestamp()
    )

    buyer = db.relationship("User")

    # replies between the buyer and the seller
    messages = db.relationship(
        "RebootMessage",
        backref="interest",
        cascade="all, delete-orphan",
        order_by="RebootMessage.id"
    )

    # one request per buyer for each listing
    __table_args__ = (
        db.UniqueConstraint("listing_id", "buyer_id"),
    )


# replies sent on a Reboot interest request
class RebootMessage(db.Model):
    __tablename__ = "reboot_messages"

    id = db.Column(db.Integer, primary_key=True)

    interest_id = db.Column(
        db.Integer,
        db.ForeignKey("reboot_interests.id"),
        nullable=False
    )

    sender_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    body = db.Column(db.Text, nullable=False)

    created_at = db.Column(
        db.DateTime,
        default=db.func.current_timestamp()
    )

    sender = db.relationship("User")


# history of repair stage changes for DeviceDNA
class RepairStatusUpdate(db.Model):
    __tablename__ = "repair_status_updates"

    id = db.Column(db.Integer, primary_key=True)

    repair_request_id = db.Column(
        db.Integer,
        db.ForeignKey("repair_requests.id"),
        nullable=False
    )

    status = db.Column(
        db.String(30),
        nullable=False
    )

    updated_at = db.Column(
        db.DateTime,
        default=db.func.current_timestamp()
    )


# customer reviews of finished repairs
class Review(db.Model):
    __tablename__ = "reviews"

    id = db.Column(db.Integer, primary_key=True)

    # only one review for each repair
    repair_request_id = db.Column(
        db.Integer,
        db.ForeignKey("repair_requests.id"),
        unique=True,
        nullable=False
    )

    # the repairer who did the repair
    repairer_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    # the customer who wrote the review
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    # 1 to 5 stars
    rating = db.Column(
        db.Integer,
        nullable=False
    )

    comment = db.Column(db.Text)

    created_at = db.Column(
        db.DateTime,
        default=db.func.current_timestamp()
    )

    customer = db.relationship("User", foreign_keys=[user_id])
