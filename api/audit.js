
// File: api/audit.js — Vercel Serverless, plain JS (no TypeScript syntax)
// Env in Vercel: TURSO_DATABASE_URL + TURSO_AUTH_TOKEN
import { createClient } from "@libsql/client";

const client = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    await client.execute(`CREATE TABLE IF NOT EXISTS audit_data (
      id TEXT PRIMARY KEY,
      data TEXT,
      updated_at TEXT
    )`);

    if (req.method === "GET") {
      const rs = await client.execute("SELECT id, data, updated_at FROM audit_data");
      const rows = rs.rows.map((r) => ({
        id: r.id,
        data: typeof r.data === "string" ? JSON.parse(r.data) : r.data,
        updated_at: r.updated_at
      }));
      return res.status(200).json(rows);
    }

    if (req.method === "POST") {
      const { id, data } = req.body || {};
      const now = new Date().toISOString();
      await client.execute({
        sql: "INSERT INTO audit_data (id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at",
        args: [id, JSON.stringify(data), now]
      });
      return res.status(200).json({ ok: true });
    }

    if (req.method === "DELETE") {
      const id = req.query.id;
      await client.execute({ sql: "DELETE FROM audit_data WHERE id = ?", args: [id] });
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (e) {
    return res.status(500).json({ error: e.message || String(e) });
  }
}


