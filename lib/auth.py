# lib/auth.py
import datetime as dt
import streamlit as st
from extra_streamlit_components import CookieManager
from .tokens import issue_token, verify_token
import time

AUTH_KEY = "auth"
COOKIE_KEY = "auth"
_COOKIE_TRIES_KEY = "_cookie_restore_tries"

def _cookies() -> CookieManager:
    # same key across ALL pages
    cm = st.session_state.get("_cookies")
    if cm is None:
        cm = CookieManager(key="ecom_cookie_mgr")
        st.session_state["_cookies"] = cm
    return cm

def _ensure_auth_state():
    if AUTH_KEY not in st.session_state:
        st.session_state[AUTH_KEY] = {"user": None, "logged_in": False}
    if _COOKIE_TRIES_KEY not in st.session_state:
        st.session_state[_COOKIE_TRIES_KEY] = 0

def init_auth_state():
    _ensure_auth_state()
    ck = _cookies()

    cookie_data = ck.get_all()
    if cookie_data is None:
        st.stop()

    token = ck.get(COOKIE_KEY)

    if token:
        u = verify_token(token, st.secrets["JWT_SECRET"])
        if u:
            st.session_state[AUTH_KEY] = {"user": u, "logged_in": True}
        else:
            st.session_state[AUTH_KEY] = {"user": None, "logged_in": False}

def set_auth(user_public: dict | None):
    ck = _cookies()
    if user_public:
        st.session_state[AUTH_KEY] = {"user": user_public, "logged_in": True}
        token = issue_token(
            user_public,
            st.secrets["JWT_SECRET"],
            days=int(st.secrets.get("JWT_DAYS", 7)),
        )
        expires_at = dt.datetime.utcnow() + dt.timedelta(days=int(st.secrets.get("JWT_DAYS", 7)))
        ck.set(
            COOKIE_KEY,
            token,
            expires_at=expires_at,
            path="/",
            same_site="Lax",
            secure=False,  # set True only when serving over HTTPS
        )
    else:
        st.session_state[AUTH_KEY] = {"user": None, "logged_in": False}
        ck.delete(COOKIE_KEY, path="/")

def logout():
    set_auth(None)
    try:
        st.query_params.clear()
    except Exception:
        pass

def current_user():
    a = st.session_state.get(AUTH_KEY) or {}
    return a["user"] if a.get("logged_in") else None

def is_logged_in() -> bool:
    return bool(st.session_state.get(AUTH_KEY, {}).get("logged_in"))

def require_login():
    if not is_logged_in():
        st.warning("Please log in to continue.")
        st.stop()
