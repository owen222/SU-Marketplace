# lib/db.py
from __future__ import annotations
import streamlit as st
from contextlib import contextmanager
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

Base = declarative_base()

def _build_postgres_url() -> str:
    """Always build DB URL from st.secrets['postgres']"""
    if "postgres" not in st.secrets:
        raise RuntimeError(
            "Missing [postgres] section in .streamlit/secrets.toml.\n"
            "Expected keys: host, port, dbname, user, password, sslmode"
        )

    pg = st.secrets["postgres"]
    host = str(pg.get("host", "")).strip()
    port = str(pg.get("port", 5432)).strip()
    db   = str(pg.get("dbname", "")).strip()
    user = str(pg.get("user", "")).strip()
    pwd  = str(pg.get("password", "")).strip()
    ssl  = str(pg.get("sslmode", "require")).strip()

    if not all([host, db, user, pwd]):
        raise RuntimeError(
            "Incomplete Postgres credentials in secrets.toml.\n"
            f"Got: host={bool(host)}, dbname={bool(db)}, user={bool(user)}, password={bool(pwd)}"
        )

    return f"postgresql+psycopg2://{user}:{pwd}@{host}:{port}/{db}?sslmode={ssl}"

@st.cache_resource(show_spinner=False)
def _engine():
    """Create SQLAlchemy engine from Supabase/Postgres secrets."""
    return create_engine(_build_postgres_url(), pool_pre_ping=True)

@st.cache_resource(show_spinner=False)
def _SessionFactory():
    return sessionmaker(bind=_engine(), expire_on_commit=False)

@contextmanager
def get_session():
    """Context-managed SQLAlchemy Session."""
    Session = _SessionFactory()
    s = Session()
    try:
        yield s
        s.commit()
    except Exception:
        s.rollback()
        raise
    finally:
        s.close()

def init_db():
    """Create tables if they don't exist."""
    from .models import User, Profile  # Import models so metadata is registered
    Base.metadata.create_all(bind=_engine())
