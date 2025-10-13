
import streamlit as st
from lib.utils import init_state, hero
from lib.navbar import navbar
from lib.auth import require_login, current_user

init_state()
require_login()
u = current_user()
navbar()

with open("assets/styles.css") as f:
    st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)

hero("Profile & Addresses", "Manage your details.")

st.text_input("Name", value=u["name"])
st.selectbox("Role", ["buyer","admin"], index=0)
st.text_input("University", value="")
st.text_input("Faculty", value="")
st.number_input("Year", 1, 6, 2)
st.text_area("Default Address", "")
st.success("Changes saved (simulated).")
