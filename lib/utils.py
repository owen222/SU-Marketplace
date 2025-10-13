# lib/utils.py
import streamlit as st
from datetime import datetime

def init_state():
    st.session_state.setdefault("cart", {})     # {product_id: {title, price, qty}}
    st.session_state.setdefault("orders", [])   # list of order dicts
    st.session_state.setdefault("products", [
        {"id": 101, "title": "Discrete Math Textbook", "price": 39.90, "stock": 12, "category":"Books", "rating":4.5},
        {"id": 102, "title": "Scientific Calculator FX-991EX", "price": 28.00, "stock": 25, "category":"Electronics", "rating":4.8},
        {"id": 103, "title": "Raspberry Pi 4 (4GB)", "price": 85.00, "stock": 10, "category":"Electronics", "rating":4.7},
        {"id": 104, "title": "Lab Coat (Size M)", "price": 22.50, "stock": 30, "category":"Apparel", "rating":4.1},
        {"id": 105, "title": "Noise-cancelling Headphones", "price": 129.00, "stock": 8, "category":"Electronics", "rating":4.6},
    ])
    st.session_state.setdefault("categories", ["Books","Electronics","Apparel"])
    st.session_state.setdefault("admin_metrics", {"revenue":0.0, "orders":0, "units":0})

def add_to_cart(prod, qty=1):
    pid = prod["id"]
    item = st.session_state["cart"].get(pid)
    if item:
        item["qty"] += qty
    else:
        st.session_state["cart"][pid] = {"title":prod["title"], "price":prod["price"], "qty":qty}
    st.toast(f"Added {qty} x {prod['title']} to cart")

def cart_total():
    return sum(v["price"]*v["qty"] for v in st.session_state["cart"].values())

def place_order(address="Campus, Singapore"):
    if not st.session_state["cart"]:
        return None
    order_id = len(st.session_state["orders"]) + 1
    items = [{"product_id":pid, **v} for pid, v in st.session_state["cart"].items()]
    total = cart_total()
    order = {
        "id": order_id,
        "items": items,
        "total_amount": total,
        "status": "pending",
        "address": address,
        "placed_at": datetime.now().isoformat(timespec="seconds"),
        "payment": {"status":"paid", "amount": total, "paid_at": datetime.now().isoformat(timespec="seconds")},
        "shipment": {"carrier":"CampusPost", "tracking_no": f"SU{order_id:06d}", "status":"label_created"},
    }
    st.session_state["orders"].append(order)
    # Metrics & stock
    st.session_state["admin_metrics"]["revenue"] += total
    st.session_state["admin_metrics"]["orders"] += 1
    st.session_state["admin_metrics"]["units"] += sum(i["qty"] for i in items)
    for i in items:
        for p in st.session_state["products"]:
            if p["id"]==i["product_id"]:
                p["stock"] = max(0, p["stock"]-i["qty"])
    st.session_state["cart"].clear()
    return order

def hero(title, subtitle=""):
    st.markdown(f"<div class='card'><h2>{title}</h2><p style='opacity:0.85'>{subtitle}</p></div>", unsafe_allow_html=True)
