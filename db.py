import streamlit as st
import psycopg2
from psycopg2.extras import RealDictCursor
from pymongo import MongoClient

# Postgres connection
@st.cache_resource
def pg_conn():
    return psycopg2.connect(
        host=st.secrets["postgres"]["host"],
        port=st.secrets["postgres"]["port"],
        dbname=st.secrets["postgres"]["dbname"],
        user=st.secrets["postgres"]["user"],
        password=st.secrets["postgres"]["password"],
        cursor_factory=RealDictCursor,
        sslmode=st.secrets["postgres"].get("sslmode", "prefer")
    )

# Mongo connection
@st.cache_resource
def mongo_db():
    client = MongoClient(st.secrets["mongo"]["uri"])
    return client[st.secrets["mongo"]["dbname"]]
