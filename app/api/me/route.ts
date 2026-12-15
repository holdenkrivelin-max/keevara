import { NextResponse } from 'next/server'
import { currentUserId, errorResponse, readJson } from '@/lib/session'
import { me, updateProfile } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function GET() {
  try { return NextResponse.json({ user: await me(await currentUserId()) }) } catch (e) { return errorResponse(e) }
}
export async function PATCH(req: Request) {
  try {
    const id = await currentUserId()
    if (!id) return NextResponse.json({ error: 'Please sign in first' }, { status: 401 })
    const body = await readJson(req)
    return NextResponse.json({ user: await updateProfile(id, body) })
  } catch (e) { return errorResponse(e) }
}
