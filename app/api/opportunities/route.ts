import { NextResponse } from 'next/server'
import { requireUserId, errorResponse, readJson } from '@/lib/session'
import { addOpportunity, journey } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function POST(req: Request) {
  try { const me = await requireUserId(); const b = await readJson(req); await addOpportunity(me, b.kind, b.text); return NextResponse.json(await journey(me, me)) } catch (e) { return errorResponse(e) }
}
