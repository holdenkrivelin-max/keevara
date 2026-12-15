import { NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { currentUserId, errorResponse } from '@/lib/session'
import { updateProfile, AppError } from '@/lib/store'
import { putMedia } from '@/lib/db'
import { looksLikeVideo } from '@/lib/video'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
const VIDEO_TYPES: Record<string, string> = { 'video/mp4': 'video/mp4', 'video/webm': 'video/webm', 'video/quicktime': 'video/quicktime', 'video/x-m4v': 'video/mp4', 'video/3gpp': 'video/3gpp' }

export async function POST(req: Request) {
  try {
    const id = await currentUserId()
    if (!id) return NextResponse.json({ error: 'Please sign in first' }, { status: 401 })
    const form = await req.formData().catch(() => { throw new AppError('Could not read the upload') })
    const file = form.get('file')
    if (!(file instanceof File) || file.size === 0) throw new AppError('Record or upload your Origin Story Clipper')
    const mime = VIDEO_TYPES[(file.type || '').split(';')[0].toLowerCase()]
    if (!mime) throw new AppError('Your Origin Story needs to be a video Clipper (MP4, MOV or WebM)')
    const buf = Buffer.from(await file.arrayBuffer())
    if (buf.length > 25 * 1024 * 1024) throw new AppError('That Clipper is too large (25 MB max). Try a shorter clip.')
    if (!looksLikeVideo(buf)) throw new AppError('That file is not a readable video. Try an MP4, MOV or WebM Clipper.')
    const mid = randomUUID()
    await putMedia(mid, mime, buf)
    const caption = String(form.get('caption') ?? '').replace(/[ \t]+/g, ' ').trim().slice(0, 500)
    return NextResponse.json({ user: await updateProfile(id, { origin: { media: '/api/media/' + mid, caption, createdAt: new Date().toISOString() } }) })
  } catch (e) { return errorResponse(e) }
}
