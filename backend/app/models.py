import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Numeric, DateTime, Date, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)

    uploads = relationship("Upload", back_populates="user", cascade="all, delete-orphan")

class Upload(Base):
    __tablename__ = "uploads"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    filename = Column(String, nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow, index=True)

    user = relationship("User", back_populates="uploads")
    sales_records = relationship("SalesRecord", back_populates="upload", cascade="all, delete-orphan")
    ai_reports = relationship("AIReport", back_populates="upload", cascade="all, delete-orphan")

class SalesRecord(Base):
    __tablename__ = "sales_records"

    id = Column(String, primary_key=True, default=generate_uuid)
    upload_id = Column(String, ForeignKey("uploads.id", ondelete="CASCADE"), nullable=False, index=True)
    date = Column(Date, nullable=False, index=True)
    product = Column(String, nullable=False, index=True)
    quantity = Column(Integer, nullable=False)
    revenue = Column(Numeric(12, 2), nullable=False)  # Decimal representation for financial data integrity
    region = Column(String, nullable=False, index=True)

    upload = relationship("Upload", back_populates="sales_records")

class AIReport(Base):
    __tablename__ = "ai_reports"

    id = Column(String, primary_key=True, default=generate_uuid)
    upload_id = Column(String, ForeignKey("uploads.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    summary = Column(String, nullable=False)  # Stored text summary
    generated_at = Column(DateTime, default=datetime.utcnow)

    upload = relationship("Upload", back_populates="ai_reports")
