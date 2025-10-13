
import streamlit as st
from lib.utils import init_state, add_to_cart, hero
from lib.navbar import navbar
from lib.db import init_db
from lib.auth import init_auth_state, current_user, is_logged_in, require_login

init_auth_state()
require_login()
init_state()
navbar()

with open("assets/styles.css") as f:
    st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)

hero("Browse Products", "Search and filter items across categories.")

products = st.session_state["products"]
q = st.text_input("Search", placeholder="Try 'calculator', 'textbook'...")
cat = st.multiselect("Category", st.session_state["categories"])
min_price, max_price = st.slider("Price range", 0.0, 200.0, (0.0, 200.0))

def matches(p):
    if q and q.lower() not in (p["title"]+" "+p.get("description","")).lower():
        return False
    if cat and p["category"] not in cat:
        return False
    return (min_price <= p["price"] <= max_price)

filtered = [p for p in products if matches(p)]

cols = st.columns(3)
for i, p in enumerate(filtered):
    with cols[i % 3]:
        with st.container():
            st.markdown(f"**{p['title']}**")
            st.caption(f"{p['category']} • ⭐ {p['rating']}")
            st.write(f"${p['price']:.2f}")
            st.progress(min(1.0, p['stock']/30))
            qty = st.number_input(f"Qty #{p['id']}", 1, min(5, p['stock'] or 1), 1, key=f"qty_{p['id']}")
            disabled = p["stock"] <= 0
            if st.button("Add to cart", key=f"add_{p['id']}", disabled=disabled):
                add_to_cart(p, qty)
