// Durable storage for KEEVARA (Supabase Postgres, schema "keevara", role keevara_app via DATABASE_URL).
// State is one JSON snapshot; uploaded photo/video bytes live in keevara.keevara_media (bytea).
// Without DATABASE_URL (local dev / tests) everything stays in memory, so tests never touch the live database.
import { Pool } from 'pg'

const g = globalThis as unknown as { __kvPool?: Pool | null; __kvInit?: Promise<void>; __kvMemMedia?: Map<string, { mime: string; data: Buffer }> }
const memMedia = (g.__kvMemMedia ??= new Map())

function pool() {
  if (g.__kvPool !== undefined) return g.__kvPool
  const raw = process.env.DATABASE_URL
  if (!raw) return (g.__kvPool = null)
  const u = new URL(raw)
  g.__kvPool = new Pool({
    host: process.env.DB_HOSTADDR || u.hostname,
    port: Number(u.port || 5432),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.slice(1) || 'postgres',
    ssl: { rejectUnauthorized: false },
    max: 3,
    idleTimeoutMillis: 30_000,
    options: '-c search_path=keevara',
  })
  return g.__kvPool
}

export const hasDb = () => !!pool()

async function init() {
  const p = pool()
  if (!p) return
  g.__kvInit ??= (async () => {
    await p.query(`CREATE TABLE IF NOT EXISTS keevara.keevara_state (id int PRIMARY KEY, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
      CREATE TABLE IF NOT EXISTS keevara.keevara_media (id text PRIMARY KEY, mime text NOT NULL, data bytea NOT NULL, size int NOT NULL, created_at timestamptz NOT NULL DEFAULT now());`)
  })().catch((e) => { g.__kvInit = undefined; throw e })
  await g.__kvInit
}

export async function loadState(): Promise<unknown | null> {
  const p = pool()
  if (!p) return null
  await init()
  const r = await p.query('SELECT data FROM keevara.keevara_state WHERE id = 1')
  return r.rows[0]?.data ?? null
}

export async function saveState(data: unknown) {
  const p = pool()
  if (!p) return
  await init()
  await p.query('INSERT INTO keevara.keevara_state (id, data, updated_at) VALUES (1, $1, now()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()', [JSON.stringify(data)])
}

export async function putMedia(id: string, mime: string, buf: Buffer) {
  const p = pool()
  if (!p) { memMedia.set(id, { mime, data: buf }); return }
  await init()
  await p.query('INSERT INTO keevara.keevara_media (id, mime, data, size) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING', [id, mime, buf, buf.length])
}

export async function getMedia(id: string): Promise<{ mime: string; data: Buffer } | null> {
  const p = pool()
  if (!p) return memMedia.get(id) ?? null
  await init()
  const r = await p.query('SELECT mime, data FROM keevara.keevara_media WHERE id = $1', [id])
  return r.rows[0] ? { mime: r.rows[0].mime, data: r.rows[0].data } : null
}

export async function mediaStats() {
  const p = pool()
  if (!p) { let bytes = 0; for (const m of memMedia.values()) bytes += m.data.length; return { count: memMedia.size, bytes } }
  await init()
  const r = await p.query('SELECT count(*)::int AS count, coalesce(sum(size),0)::bigint AS bytes FROM keevara.keevara_media')
  return { count: r.rows[0].count, bytes: Number(r.rows[0].bytes) }
}
