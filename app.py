import streamlit as st
from db import pg_conn
from db import mongo_db

# Page config
st.set_page_config(page_title="SU Marketplace", page_icon="🛒", layout="wide")

# Title
st.title("Welcome to SU Marketplace")

# Simple role toggle (buyer vs admin)
role = st.sidebar.radio("Login as:", ["Buyer", "Admin"])
st.sidebar.success(f"You are logged in as: {role}")

# Navigation menu
page = st.sidebar.radio("Go to", ["Home", "Browse", "Cart", "Orders", "Admin Dashboard"])

if page == "Home":
    st.header("Home")
    st.write("This is the landing page of your project.")
elif page == "Browse":
    st.header("Browse Products")
    st.info("Later: load product list from SQL")
elif page == "Cart":
    st.header("My Cart")
    st.info("Later: load cart items from SQL")
elif page == "Orders":
    st.header("My Orders")
    st.info("Later: load past orders from SQL + Mongo (shipment events)")
elif page == "Admin Dashboard":
    st.header("Admin Dashboard")
    st.info("Later: show analytics and reviews from SQL + Mongo")

st.subheader("Postgres Connection Test")

try:
    conn = pg_conn()
    with conn.cursor() as cur:
        cur.execute("SELECT current_database(), version()")
        row = cur.fetchone()
    st.success(f"Connected to Postgres: {row['current_database']} ({row['version'][:40]}...)")
except Exception as e:
    st.error(f"Postgres connection failed: {e}")


st.subheader("MongoDB Connection Test")

try:
    mdb = mongo_db()
    collections = mdb.list_collection_names()
    st.success(f"Connected to MongoDB: {mdb.name}, Collections: {collections}")
except Exception as e:
    st.error(f"MongoDB connection failed: {e}")