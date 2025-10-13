# lib/auth_db.py
from __future__ import annotations
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from .db import get_session
from .models import User, Profile
import bcrypt

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), password_hash.encode())
    except Exception:
        return False

def get_user_by_email(email: str):
    email = (email or "").strip().lower()
    with get_session() as s:
        u = s.execute(select(User).where(User.email == email)).scalar_one_or_none()
        return _public_user(u) if u else None

def register_user(name: str, email: str, password: str, role: str = "buyer"):
    full_name = (name or "").strip() or (email or "").split("@", 1)[0]
    email = (email or "").strip().lower()
    phash = hash_password(password)

    try:
        with get_session() as s:
            u = User(email=email, password_hash=phash, role=role)
            u.profile = Profile(
                full_name=full_name,
                university=None,
                faculty=None,
                year=None,
            )
            s.add(u)
            s.flush()  # assigns u.id
            # s.commit() happens on context exit
            return _public_user(u, include_name=True)
    except IntegrityError as e:
        # likely duplicate email
        raise ValueError("Email is already registered.") from e

def login_user(email: str, password: str):
    email = (email or "").strip().lower()
    with get_session() as s:
        u = s.execute(select(User).where(User.email == email)).scalar_one_or_none()
        if not u or not verify_password(password, u.password_hash):
            return None
        return _public_user(u, include_name=True)

def _public_user(u: User | None, include_name: bool = False):
    if not u:
        return None
    payload = {
        "id": u.id,
        "email": u.email,
        "role": u.role,
        "created_at": u.created_at,
    }
    if include_name:
        payload["name"] = (u.profile.full_name if u.profile else None)
    return payload
