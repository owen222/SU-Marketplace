# lib/models.py
from __future__ import annotations
from sqlalchemy import (
    Column, BigInteger, Integer, SmallInteger, Text, String, DateTime,
    Enum, ForeignKey, func, UniqueConstraint
)
from sqlalchemy.orm import relationship, validates
from .db import Base

UserRole = Enum("buyer", "admin", name="user_role")

class User(Base):
    __tablename__ = "user"
    __table_args__ = (
        UniqueConstraint("email", name="user_email_unique"),
    )

    id = Column(BigInteger, primary_key=True)
    email = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(UserRole, nullable=False, default="buyer")
    created_at = Column(DateTime, server_default=func.now(), nullable=False)

    # 1–1 profile
    profile = relationship(
        "Profile",
        uselist=False,
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    @validates("email")
    def _lower_email(self, key, value):
        return (value or "").strip().lower()

class Profile(Base):
    __tablename__ = "profile"
    __table_args__ = (
        UniqueConstraint("user_id", name="profile_user_id_unique"),  # enforce 1–1
    )

    id = Column(BigInteger, primary_key=True)
    user_id = Column(BigInteger, ForeignKey('user.id', onupdate="CASCADE", ondelete="CASCADE"), nullable=False)
    full_name = Column(Text, nullable=False)
    university = Column(Text, nullable=True)
    faculty = Column(Text, nullable=True)
    year = Column(SmallInteger, nullable=True)

    user = relationship("User", back_populates="profile")
