import os

import psycopg
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()
DATABASE_URL = os.environ["DATABASE_URL"]

with psycopg.connect(DATABASE_URL) as db:
    db.execute("create table if not exists notes (id serial primary key, body text not null)")


class Note(BaseModel):
    body: str


@app.get("/notes")
def list_notes():
    with psycopg.connect(DATABASE_URL) as db:
        return [{"id": i, "body": b} for i, b in db.execute("select id, body from notes order by id")]


@app.post("/notes", status_code=201)
def add_note(note: Note):
    with psycopg.connect(DATABASE_URL) as db:
        (id,) = db.execute("insert into notes (body) values (%s) returning id", [note.body]).fetchone()
    return {"id": id, "body": note.body}
