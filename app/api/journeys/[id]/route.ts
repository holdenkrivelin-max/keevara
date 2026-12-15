import { NextResponse } from 'next/server'
import { currentUserId, errorResponse } from '@/lib/session'
import { journey } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; return NextResponse.json(await journey(id, await currentUserId())) } catch (e) { return errorResponse(e) }
}
