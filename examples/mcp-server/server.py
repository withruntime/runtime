import os

import psycopg
from fastmcp import FastMCP

mcp = FastMCP("Notes")
DATABASE_URL = os.environ["DATABASE_URL"]

with psycopg.connect(DATABASE_URL) as db:
    db.execute("create table if not exists notes (id serial primary key, body text not null)")


@mcp.tool
def add_note(body: str) -> str:
    """Keep a note."""
    with psycopg.connect(DATABASE_URL) as db:
        (id,) = db.execute("insert into notes (body) values (%s) returning id", [body]).fetchone()
    return f"Kept as note {id}."


@mcp.tool
def list_notes() -> list[str]:
    """Every note, oldest first."""
    with psycopg.connect(DATABASE_URL) as db:
        return [body for (body,) in db.execute("select body from notes order by id")]


mcp.run(transport="http", host="0.0.0.0", port=int(os.environ["PORT"]))
