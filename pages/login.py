import streamlit as st
from lib.utils import init_state
from lib.navbar import navbar
from lib.auth import init_auth_state, set_auth, current_user
from lib.auth_db import login_user

init_auth_state()
init_state()
navbar()

with open("assets/styles.css") as fcss:
    st.markdown(f"<style>{fcss.read()}</style>", unsafe_allow_html=True)

st.header("Login")
if current_user():
    st.success("Already logged in.")
else:
    with st.form("login"):
        email = st.text_input("Email")
        pwd = st.text_input("Password", type="password")
        submitted = st.form_submit_button("Sign in")
    if submitted:
        u = login_user(email, pwd)
        if u:
            set_auth(u)
            st.success(f"Welcome, {u.get('name') or u['email']}")
            # Immediately switch so the next page sees the updated session state
            try:
                st.switch_page("app.py")  # Streamlit ≥ 1.33
            except Exception:
                st.experimental_rerun()
        else:
            st.error("Invalid credentials.")
