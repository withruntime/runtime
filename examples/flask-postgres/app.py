import os

import psycopg
from flask import Flask, redirect, render_template_string, request

app = Flask(__name__)
DATABASE_URL = os.environ["DATABASE_URL"]

with psycopg.connect(DATABASE_URL) as db:
    db.execute("create table if not exists todos (id serial primary key, body text not null)")

PAGE = """<!doctype html><title>Todos</title><h1>Todos</h1>
<form method="post"><input name="body" required> <button>Add</button></form>
<ul>{% for body in todos %}<li>{{ body }}</li>{% endfor %}</ul>"""


@app.route("/", methods=["GET", "POST"])
def todos():
    with psycopg.connect(DATABASE_URL) as db:
        if request.method == "POST":
            db.execute("insert into todos (body) values (%s)", [request.form["body"]])
            return redirect("/")
        rows = db.execute("select body from todos order by id").fetchall()
    return render_template_string(PAGE, todos=[body for (body,) in rows])
