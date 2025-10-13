
import streamlit as st
from lib.utils import init_state, hero
from lib.navbar import navbar

init_state()
navbar()
with open("assets/styles.css") as f:
    st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)

hero("Your Orders", "Track your purchases and shipping.")

orders = st.session_state["orders"]
if not orders:
    st.info("No orders yet.")
else:
    for o in reversed(orders):
        with st.container():
            st.markdown(f"**Order #{o['id']}** • {o['placed_at']} • Status: `{o['status']}`")
            st.caption(f"Ship to: {o['address']} • Payment: {o['payment']['status']} • Shipment: {o['shipment']['status']} ({o['shipment']['tracking_no']})")
            for it in o["items"]:
                st.write(f"- {it['qty']} × {it['title']} — ${it['price']:.2f} each")
            st.write(f"**Total: ${o['total_amount']:.2f}**")
            st.divider()
