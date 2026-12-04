
// File: src/supabaseClient.ts  — DROP-IN REPLACEMENT FOR TURSO VIA VERCEL /api/audit
// No VITE_ keys needed — secret stays on server (TURSO_* in Vercel env)
// Keeps same exports as your old Supabase client so App.tsx needs NO changes
export const isSupabaseConfigured = true; // always true, backend is Vercel API

export type AuditDataRow = { id: string; data: any; updated_at?: string };
type SbResult = { ok: boolean; reason?: string };
type SbLoadResult = { ok: boolean; rows: AuditDataRow[]; reason?: string };

async function apiFetch(path: string, init?: RequestInit) {
  const res = await fetch(path, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers as any || {}) } });
  const txt = await res.text();
  let json: any = null;
  try { json = txt ? JSON.parse(txt) : null; } catch { json = txt; }
  if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
  return json;
}

export async function sbSave(id: string, dataObj: any): Promise<SbResult> {
  try {
    await apiFetch("/api/audit", { method: "POST", body: JSON.stringify({ id, data: dataObj }) });
    return { ok: true };
  } catch (e: any) { return { ok: false, reason: e.message }; }
}

export async function sbLoadAll(): Promise<SbLoadResult> {
  try {
    const rows = await apiFetch("/api/audit");
    return { ok: true, rows: Array.isArray(rows) ? rows : [] };
  } catch (e: any) { return { ok: false, rows: [], reason: e.message }; }
}

export async function supabaseLoadAll() { return (await sbLoadAll()).rows; }
export async function supabaseUpsert(id: string, dataObj: any) { return (await sbSave(id, dataObj)).ok; }
export async function supabaseDelete(id: string): Promise<{ ok: boolean; reason?: string }> {
  try { await apiFetch(`/api/audit?id=${encodeURIComponent(id)}`, { method: "DELETE" }); return { ok: true }; }
  catch (e: any) { return { ok: false, reason: e.message }; }
}

export const supabase = null;

