# app.py
import streamlit as st
from lib.utils import init_state
from lib.auth import current_user, logout
from lib.navbar import navbar
from lib.db import init_db
from lib.auth import init_auth_state, current_user, require_login

st.set_page_config(page_title="SU Marketplace", layout="wide")
init_auth_state()
u = current_user()

init_state()
init_db()
navbar()
with open("assets/styles.css") as fcss:
    st.markdown(f"<style>{fcss.read()}</style>", unsafe_allow_html=True)

st.markdown(
    "<div class='card'>"
    "<h1>SU Marketplace</h1>"
    "<p style='opacity:0.85'>A student-focused marketplace for textbooks, electronics, and lab gear.</p>"
    "</div>",
    unsafe_allow_html=True,
)

col1, col2 = st.columns(2)
with col1:
    if u:
        st.success(f"Logged in as **{u['name']}** ({u['role']})")
        st.page_link("pages/browse_products.py", label="Go to Store")
        if u["role"] == "admin":
            st.page_link("pages/admin_products.py", label="Admin: Products & Categories")
            st.page_link("pages/admin_orders_shipment.py", label="Admin: Orders & Shipment")
            st.page_link("pages/admin_payments.py", label="Admin: Payments")
            st.page_link("pages/admin_analytics.py", label="Admin: Analytics")
        if st.button("Log out"):
            logout()
            st.rerun()
    else:
        st.page_link("pages/login.py", label="Login")
with col2:
    st.page_link("pages/register.py", label="Create an account")

st.divider()
st.caption("Admin accounts are created manually. Registration creates buyer accounts only.")
