
import streamlit as st
from lib.utils import init_state, cart_total, hero
from lib.navbar import navbar

init_state()
navbar()
with open("assets/styles.css") as f:
    st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)

hero("Your Cart", "Review items before checkout.")

cart = st.session_state["cart"]
if not cart:
    st.info("Your cart is empty. Go to **Browse Products** to add items.")
    st.page_link("pages/browse_products.py", label="Browse Products")
else:
    for pid, item in list(cart.items()):
        cols = st.columns([6,2,2,2])
        with cols[0]:
            st.markdown(f"**{item['title']}**")
        with cols[1]:
            st.write(f"${item['price']:.2f}")
        with cols[2]:
            qty = st.number_input("Qty", 1, 99, value=item["qty"], key=f"cart_qty_{pid}")
            item["qty"] = qty
        with cols[3]:
            if st.button("Remove", key=f"rm_{pid}"):
                del cart[pid]
                st.rerun()
    st.divider()
    st.subheader(f"Total: ${cart_total():.2f}")
    st.page_link("pages/checkout.py", label="Proceed to Checkout")
