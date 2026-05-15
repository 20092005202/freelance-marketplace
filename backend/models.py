from sqlalchemy import (
    Column, Integer, String, Text, Float, Boolean, DateTime,
    ForeignKey, Enum, JSON
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from database import Base


class UserRole(str, enum.Enum):
    client = "client"
    freelancer = "freelancer"
    admin = "admin"


class OrderStatus(str, enum.Enum):
    pending = "pending"
    active = "active"
    in_revision = "in_revision"
    completed = "completed"
    cancelled = "cancelled"
    disputed = "disputed"


class PaymentStatus(str, enum.Enum):
    pending = "pending"
    held = "held"
    released = "released"
    refunded = "refunded"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String)
    bio = Column(Text)
    avatar = Column(String)
    skills = Column(JSON, default=list)
    hourly_rate = Column(Float, default=0)
    role = Column(Enum(UserRole), default=UserRole.client)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    rating = Column(Float, default=0)
    total_reviews = Column(Integer, default=0)
    balance = Column(Float, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    gigs = relationship("Gig", back_populates="freelancer")
    orders_as_client = relationship("Order", foreign_keys="Order.client_id", back_populates="client")
    orders_as_freelancer = relationship("Order", foreign_keys="Order.freelancer_id", back_populates="freelancer")
    reviews_given = relationship("Review", foreign_keys="Review.reviewer_id", back_populates="reviewer")
    reviews_received = relationship("Review", foreign_keys="Review.reviewee_id", back_populates="reviewee")
    notifications = relationship("Notification", back_populates="user")


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    slug = Column(String, unique=True)
    icon = Column(String)
    gigs = relationship("Gig", back_populates="category")


class Gig(Base):
    __tablename__ = "gigs"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    price = Column(Float, nullable=False)
    delivery_days = Column(Integer, default=3)
    revisions = Column(Integer, default=1)
    tags = Column(JSON, default=list)
    images = Column(JSON, default=list)
    is_active = Column(Boolean, default=True)
    views = Column(Integer, default=0)
    orders_count = Column(Integer, default=0)
    rating = Column(Float, default=0)
    freelancer_id = Column(Integer, ForeignKey("users.id"))
    category_id = Column(Integer, ForeignKey("categories.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    freelancer = relationship("User", back_populates="gigs")
    category = relationship("Category", back_populates="gigs")
    orders = relationship("Order", back_populates="gig")
    reviews = relationship("Review", back_populates="gig")


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String, unique=True, index=True)
    status = Column(Enum(OrderStatus), default=OrderStatus.pending)
    requirements = Column(Text)
    delivery_deadline = Column(DateTime(timezone=True))
    amount = Column(Float, nullable=False)
    gig_id = Column(Integer, ForeignKey("gigs.id"))
    client_id = Column(Integer, ForeignKey("users.id"))
    freelancer_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True))

    gig = relationship("Gig", back_populates="orders")
    client = relationship("User", foreign_keys=[client_id], back_populates="orders_as_client")
    freelancer = relationship("User", foreign_keys=[freelancer_id], back_populates="orders_as_freelancer")
    payment = relationship("Payment", back_populates="order", uselist=False)
    messages = relationship("Message", back_populates="order")
    review = relationship("Review", back_populates="order", uselist=False)
    files = relationship("SharedFile", back_populates="order")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    stripe_payment_intent_id = Column(String, unique=True)
    amount = Column(Float, nullable=False)
    platform_fee = Column(Float, default=0)
    status = Column(Enum(PaymentStatus), default=PaymentStatus.pending)
    order_id = Column(Integer, ForeignKey("orders.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    order = relationship("Order", back_populates="payment")


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    content = Column(Text, nullable=False)
    sender_id = Column(Integer, ForeignKey("users.id"))
    order_id = Column(Integer, ForeignKey("orders.id"))
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    sender = relationship("User")
    order = relationship("Order", back_populates="messages")


class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    rating = Column(Float, nullable=False)
    comment = Column(Text)
    reviewer_id = Column(Integer, ForeignKey("users.id"))
    reviewee_id = Column(Integer, ForeignKey("users.id"))
    gig_id = Column(Integer, ForeignKey("gigs.id"))
    order_id = Column(Integer, ForeignKey("orders.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    reviewer = relationship("User", foreign_keys=[reviewer_id], back_populates="reviews_given")
    reviewee = relationship("User", foreign_keys=[reviewee_id], back_populates="reviews_received")
    gig = relationship("Gig", back_populates="reviews")
    order = relationship("Order", back_populates="review")


class SharedFile(Base):
    __tablename__ = "shared_files"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, nullable=False)
    original_name = Column(String, nullable=False)
    file_size = Column(Integer)
    file_type = Column(String)
    url = Column(String, nullable=False)
    uploader_id = Column(Integer, ForeignKey("users.id"))
    order_id = Column(Integer, ForeignKey("orders.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    uploader = relationship("User")
    order = relationship("Order", back_populates="files")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String, default="info")
    is_read = Column(Boolean, default=False)
    user_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="notifications")
