import { NextResponse } from 'next/server'
import { requireUserId, errorResponse, readJson } from '@/lib/session'
import { addDecision, journey } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function POST(req: Request) {
  try { const me = await requireUserId(); const b = await readJson(req); await addDecision(me, b.question, b.options, b.closesAt); return NextResponse.json(await journey(me, me)) } catch (e) { return errorResponse(e) }
}
