
import streamlit as st
from lib.utils import init_state, hero
from lib.navbar import navbar

init_state()
navbar()
with open("assets/styles.css") as f:
    st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)

hero("Admin • Products & Categories", "Create, update, and organize products.")

prods = st.session_state["products"]
st.write("### Products")
for p in prods:
    cols = st.columns([5,2,2,2])
    with cols[0]: st.text_input("Title", value=p["title"], key=f"t{p['id']}")
    with cols[1]: st.number_input("Price", 0.0, 9999.0, value=float(p["price"]), key=f"pr{p['id']}")
    with cols[2]: st.number_input("Stock", 0, 1000, value=int(p["stock"]), key=f"st{p['id']}")
    with cols[3]: st.text_input("Category", value=p["category"], key=f"c{p['id']}")
st.button("Save changes (simulated)")
st.divider()

st.write("### Categories")
cats = st.session_state["categories"]
for i, c in enumerate(cats):
    st.text_input(f"Category #{i+1}", value=c, key=f"cat_{i}")
st.button("Add Category (simulated)")
