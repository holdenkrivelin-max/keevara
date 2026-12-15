import { NextResponse } from 'next/server'
import { requireUserId, errorResponse, readJson } from '@/lib/session'
import { setMilestoneReached, deleteMilestone, journey } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try { const me = await requireUserId(); const { id } = await ctx.params; const b = await readJson(req); await setMilestoneReached(me, id, b.reached !== false); return NextResponse.json(await journey(me, me)) } catch (e) { return errorResponse(e) }
}
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try { const me = await requireUserId(); const { id } = await ctx.params; await deleteMilestone(me, id); return NextResponse.json(await journey(me, me)) } catch (e) { return errorResponse(e) }
}
