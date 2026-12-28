import os

import pandas as pd
import psycopg
import streamlit as st

DATABASE_URL = os.environ["DATABASE_URL"]

with psycopg.connect(DATABASE_URL) as db:
    db.execute("create table if not exists expenses (what text not null, amount numeric not null)")

st.title("Expenses")

with st.form("add", clear_on_submit=True):
    what = st.text_input("What")
    amount = st.number_input("Amount", min_value=0.0)
    if st.form_submit_button("Add") and what:
        with psycopg.connect(DATABASE_URL) as db:
            db.execute("insert into expenses values (%s, %s)", [what, amount])

with psycopg.connect(DATABASE_URL) as db:
    rows = db.execute("select what, amount::float from expenses").fetchall()

spent = pd.DataFrame(rows, columns=["What", "Amount"])
st.metric("Total", f"${spent['Amount'].sum():,.2f}")
st.bar_chart(spent, x="What", y="Amount")
