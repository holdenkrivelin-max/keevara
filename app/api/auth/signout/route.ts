import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { SESSION_COOKIE, errorResponse } from '@/lib/session'
import { signOut } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function POST() {
  try {
    const jar = await cookies()
    await signOut(jar.get(SESSION_COOKIE)?.value)
    const res = NextResponse.json({ ok: true })
    res.cookies.set(SESSION_COOKIE, '', { path: '/', maxAge: 0 })
    return res
  } catch (e) { return errorResponse(e) }
}
