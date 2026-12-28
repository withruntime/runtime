import express from "express";
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
await pool.query("create table if not exists visits (at timestamptz not null default now())");

const app = express();
app.get("/", async (req, res) => {
  await pool.query("insert into visits default values");
  const { rows } = await pool.query("select count(*)::int as n from visits");
  res.send(`Visit ${rows[0].n}\n`);
});
app.listen(process.env.PORT || 3000);
