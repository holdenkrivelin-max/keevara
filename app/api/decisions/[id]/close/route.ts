import { NextResponse } from 'next/server'
import { requireUserId, errorResponse } from '@/lib/session'
import { closeDecision, journey } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try { const me = await requireUserId(); const { id } = await ctx.params; await closeDecision(me, id); return NextResponse.json(await journey(me, me)) } catch (e) { return errorResponse(e) }
}
