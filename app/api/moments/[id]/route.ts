import { NextResponse } from 'next/server'
import { requireUserId, errorResponse } from '@/lib/session'
import { deleteMoment } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try { const me = await requireUserId(); const { id } = await ctx.params; await deleteMoment(me, id); return NextResponse.json({ ok: true }) } catch (e) { return errorResponse(e) }
}
