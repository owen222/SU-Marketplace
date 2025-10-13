
import streamlit as st
from lib.utils import init_state, hero
from lib.navbar import navbar

init_state()
navbar()
with open("assets/styles.css") as f:
    st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)

hero("Admin • Payments", "Review payment statuses.")

orders = st.session_state["orders"]
paid = [o for o in orders if o["payment"]["status"]=="paid"]
failed = [o for o in orders if o["payment"]["status"]!="paid"]
st.metric("Paid Orders", len(paid))
st.metric("Unpaid/Other", len(failed))
if orders:
    st.write("Recent payments:")
    for o in orders[-10:]:
        st.write(f"- Order #{o['id']} • {o['payment']['status']} • ${o['payment']['amount']:.2f} • {o['payment']['paid_at']}")
else:
    st.info("No payments yet.")
