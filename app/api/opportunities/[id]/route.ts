import { NextResponse } from 'next/server'
import { requireUserId, errorResponse, readJson } from '@/lib/session'
import { setOpportunityOpen, journey } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try { const me = await requireUserId(); const { id } = await ctx.params; const b = await readJson(req); await setOpportunityOpen(me, id, b.open !== false); return NextResponse.json(await journey(me, me)) } catch (e) { return errorResponse(e) }
}
