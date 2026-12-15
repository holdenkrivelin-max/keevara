import { NextResponse } from 'next/server'
import { currentUserId, errorResponse } from '@/lib/session'
import { journeys } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function GET() {
  try { return NextResponse.json({ journeys: await journeys(await currentUserId()) }) } catch (e) { return errorResponse(e) }
}
