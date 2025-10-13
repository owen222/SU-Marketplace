
import streamlit as st
from lib.utils import init_state, hero
from lib.navbar import navbar

init_state()
navbar()
with open("assets/styles.css") as f:
    st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)

hero("Admin • Analytics", "Key KPIs for the marketplace.")

m = st.session_state["admin_metrics"]
c1, c2, c3 = st.columns(3)
c1.metric("Revenue (sim)", f"${m['revenue']:.2f}")
c2.metric("Orders", m["orders"])
c3.metric("Units Sold", m["units"])
st.caption("These metrics update when you place orders through the Checkout page.")
