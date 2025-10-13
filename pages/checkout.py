
import streamlit as st
from lib.utils import init_state, place_order, cart_total, hero
from lib.navbar import navbar

init_state()
navbar()
with open("assets/styles.css") as f:
    st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)

hero("Checkout", "Enter address and confirm your order.")

cart = st.session_state["cart"]
if not cart:
    st.info("No items to checkout. Add products first.")
    st.page_link("pages/browse_products.py", label="Browse Products")
else:
    st.text_input("Ship to (address)", value="Hall 7, Campus, Singapore", key="ship_addr")
    st.write(f"**Total:** ${cart_total():.2f}")
    if st.button("Place Order & Pay"):
        order = place_order(address=st.session_state["ship_addr"])
        if order:
            st.success(f"Order #{order['id']} placed! Paid ${order['total_amount']:.2f}.")
            st.page_link("pages/orders.py", label="View Orders")
