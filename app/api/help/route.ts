import { NextResponse } from 'next/server'
import { requireUserId, errorResponse, readJson } from '@/lib/session'
import { sendHelp } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function POST(req: Request) {
  try { const me = await requireUserId(); const b = await readJson(req); await sendHelp(me, String(b.opportunityId ?? ''), b.note); return NextResponse.json({ ok: true }) } catch (e) { return errorResponse(e) }
}
