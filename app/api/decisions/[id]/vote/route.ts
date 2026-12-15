import { NextResponse } from 'next/server'
import { requireUserId, errorResponse, readJson } from '@/lib/session'
import { voteDecision } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try { const me = await requireUserId(); const { id } = await ctx.params; const b = await readJson(req); await voteDecision(me, id, b.option); return NextResponse.json({ ok: true }) } catch (e) { return errorResponse(e) }
}
