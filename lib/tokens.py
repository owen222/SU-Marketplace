# lib/tokens.py
from __future__ import annotations
import datetime as dt
import jwt  # PyJWT

ALG = "HS256"

# Keep tokens lean: only what you need on every request
_ALLOWED_USER_FIELDS = ("id", "email", "name", "role")

def _jsonify(v):
    if isinstance(v, (dt.datetime, dt.date)):
        # ISO8601 so you can parse it later if needed
        return v.isoformat()
    if isinstance(v, (list, tuple)):
        return [_jsonify(x) for x in v]
    if isinstance(v, dict):
        return {k: _jsonify(x) for k, x in v.items()}
    return v  # str/int/float/bool/None are fine

def _minimal_user(user_public: dict) -> dict:
    if not isinstance(user_public, dict):
        return {}
    # Prefer a small, predictable set. If a field is missing, skip it.
    slim = {k: user_public.get(k) for k in _ALLOWED_USER_FIELDS if k in user_public}
    # As a fallback, sanitize everything we kept (in case any is weird type)
    return _jsonify(slim)

def issue_token(user_public: dict, secret: str, days: int = 7) -> str:
    now = dt.datetime.utcnow()
    exp = now + dt.timedelta(days=days)
    payload = {
        "sub": str(user_public.get("id") or user_public.get("email") or "user"),
        "user": _minimal_user(user_public),  # <-- safe & minimal
        "iat": now,   # PyJWT handles datetimes for std claims
        "nbf": now,
        "exp": exp,
    }
    return jwt.encode(payload, secret, algorithm=ALG)

def verify_token(token: str, secret: str) -> dict | None:
    try:
        data = jwt.decode(token, secret, algorithms=[ALG])
        u = data.get("user")
        return u if isinstance(u, dict) else None
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None
