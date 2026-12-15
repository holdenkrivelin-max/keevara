import { NextResponse } from 'next/server'
import { requireUserId, errorResponse, readJson } from '@/lib/session'
import { setFollow } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function POST(req: Request) {
  try {
    const me = await requireUserId()
    const body = await readJson(req)
    const user = await setFollow(me, String(body.userId ?? ''), body.follow !== false)
    return NextResponse.json({ user })
  } catch (e) { return errorResponse(e) }
}
