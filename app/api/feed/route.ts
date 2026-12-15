import { NextResponse } from 'next/server'
import { currentUserId, errorResponse } from '@/lib/session'
import { feed, journeys } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function GET() {
  try {
    const v = await currentUserId()
    return NextResponse.json({ moments: await feed(v), journeys: await journeys(v) })
  } catch (e) { return errorResponse(e) }
}
