
import streamlit as st
from lib.utils import init_state, hero
from lib.navbar import navbar

init_state()
navbar()
with open("assets/styles.css") as f:
    st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)

hero("Admin • Orders & Shipment", "Process orders and update shipment status.")

orders = st.session_state["orders"]
if not orders:
    st.info("No orders yet.")
else:
    for o in orders:
        st.markdown(f"**Order #{o['id']}** — Status: `{o['status']}` — Shipment: `{o['shipment']['status']}`")
        new_status = st.selectbox("Update order status", ["pending","confirmed","processing","shipped","delivered","cancelled"], index=0, key=f"os_{o['id']}")
        ship_status = st.selectbox("Update shipment status", ["label_created","in_transit","out_for_delivery","delivered","failed_delivery"], index=0, key=f"ss_{o['id']}")
        if st.button("Apply", key=f"apply_{o['id']}"):
            o["status"] = new_status
            o["shipment"]["status"] = ship_status
            st.success("Updated.")
        st.divider()
