import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { AppError, ready, userIdForSession } from './store'

export const SESSION_COOKIE = 'kv_session'
export const SESSION_MAX_AGE = 60 * 60 * 24 * 60

export async function currentUserId() {
  await ready()
  const jar = await cookies()
  return userIdForSession(jar.get(SESSION_COOKIE)?.value)
}

export async function requireUserId() {
  const id = await currentUserId()
  if (!id) throw new AppError('Please sign in first', 401)
  return id
}

export async function readJson(req: Request) {
  try {
    const body = await req.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error()
    return body as Record<string, unknown>
  } catch {
    throw new AppError('Invalid request body')
  }
}

export function errorResponse(error: unknown) {
  if (error instanceof AppError) return NextResponse.json({ error: error.message }, { status: error.status })
  console.error('[keevara]', error)
  return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
}

export function withSession(body: unknown, token: string) {
  const res = NextResponse.json(body)
  res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: SESSION_MAX_AGE })
  return res
}
