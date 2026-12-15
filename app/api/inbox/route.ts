import { NextResponse } from 'next/server'
import { requireUserId, errorResponse } from '@/lib/session'
import { inbox, markInboxRead } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function GET() {
  try { const me = await requireUserId(); const notes = await inbox(me); return NextResponse.json({ notes, unread: notes.filter((n) => !n.read).length }) } catch (e) { return errorResponse(e) }
}
export async function POST() {
  try { const me = await requireUserId(); await markInboxRead(me); return NextResponse.json({ ok: true }) } catch (e) { return errorResponse(e) }
}
