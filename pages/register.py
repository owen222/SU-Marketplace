# pages/register.py (excerpt)
import streamlit as st
from lib.db import init_db
from lib.auth_db import register_user
from lib.auth import set_auth  # your existing session helper
from lib.navbar import navbar

navbar()

st.header("Create account")
name = st.text_input("Full name")
email = st.text_input("Email")
pwd = st.text_input("Password", type="password")

if st.button("Sign up"):
    try:
        user = register_user(name, email, pwd)
        set_auth(user)  # store into your session
        st.success(f"Welcome, {user.get('name') or user['email']}!")
    except ValueError as e:
        st.error(str(e))
