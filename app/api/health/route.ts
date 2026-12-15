import { NextResponse } from 'next/server'
import { stats } from '@/lib/store'
import { mediaStats } from '@/lib/db'
export const dynamic = 'force-dynamic'
export async function GET() {
  try { return NextResponse.json({ ok: true, app: 'KEEVARA', ...(await stats()), media: await mediaStats() }) }
  catch (e) { console.error('[keevara]', e); return NextResponse.json({ ok: false }, { status: 500 }) }
}
