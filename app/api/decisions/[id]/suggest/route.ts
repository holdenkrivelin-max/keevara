import { NextResponse } from 'next/server'
import { requireUserId, errorResponse, readJson } from '@/lib/session'
import { suggestDecision } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try { const me = await requireUserId(); const { id } = await ctx.params; const b = await readJson(req); await suggestDecision(me, id, b.text); return NextResponse.json({ ok: true }) } catch (e) { return errorResponse(e) }
}
