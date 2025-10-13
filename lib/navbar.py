# lib/navbar.py
import streamlit as st
from lib.auth import current_user, logout

def navbar():
    st.markdown("""
        <style>
        [data-testid="stSidebar"], [data-testid="stToolbar"], footer {display: none !important;}
        header {visibility: hidden;}
        .nav-wrap {position: sticky; top: 0; z-index: 999; background-color: #0b1220; border-bottom: 1px solid #1f2937;}
        .nav-container {display:flex; justify-content:space-between; align-items:center; padding:0.8rem 1.5rem;}
        .right-inline {display:flex; gap:0.75rem; align-items:center;}
        .user-chip {color:#9ca3af; margin-right:0.25rem; font-size:0.95rem;}
        .nav-link {padding:0.25rem 0.5rem;}
        </style>
    """, unsafe_allow_html=True)

    user = current_user()

    # Build page targets using Streamlit's page paths
    if user:
        if user["role"] == "buyer":
            links = [
                ("Home", "app.py"),
                ("Browse", "pages/browse_products.py"),
                ("Cart", "pages/cart.py"),
                ("Checkout", "pages/checkout.py"),
                ("Orders", "pages/orders.py"),
                ("Profile", "pages/profile.py"),
            ]
        else:
            links = [
                ("Home", "app.py"),
                ("Products", "pages/admin_products.py"),
                ("Orders", "pages/admin_orders_shipment.py"),
                ("Payments", "pages/admin_payments.py"),
                ("Analytics", "pages/admin_analytics.py"),
            ]
    else:
        links = [
            ("Home", "app.py"),
            ("Login", "pages/login.py"),
            ("Register", "pages/register.py"),
        ]

    with st.container():
        st.markdown("<div class='nav-wrap'><div class='nav-container'>", unsafe_allow_html=True)

        # LEFT: page links (Streamlit-native; preserves session)
        left, right = st.columns([0.7, 0.3])
        with left:
            cols = st.columns(len(links))
            for (label, path), c in zip(links, cols):
                with c:
                    st.page_link(path, label=label, use_container_width=False, help=f"Go to {label}")

        # RIGHT: user chip + logout
        with right:
            if user:
                st.markdown(f"<div class='right-inline'><span class='user-chip'>{user.get('name') or user.get('email')} ({user.get('role')})</span></div>", unsafe_allow_html=True)
                if st.button("Logout", key="logout_btn"):
                    logout()
                    st.experimental_rerun()

        st.markdown("</div></div>", unsafe_allow_html=True)
