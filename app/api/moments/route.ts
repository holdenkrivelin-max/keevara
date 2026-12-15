import { NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { requireUserId, errorResponse } from '@/lib/session'
import { addMoment, AppError } from '@/lib/store'
import { putMedia } from '@/lib/db'
import { looksLikeVideo } from '@/lib/video'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const MAX_VIDEO = 25 * 1024 * 1024
const MAX_PHOTO = 15 * 1024 * 1024
const VIDEO_TYPES: Record<string, string> = { 'video/mp4': 'video/mp4', 'video/webm': 'video/webm', 'video/quicktime': 'video/quicktime', 'video/x-m4v': 'video/mp4', 'video/3gpp': 'video/3gpp' }

export async function POST(req: Request) {
  try {
    const meId = await requireUserId()
    const form = await req.formData().catch(() => { throw new AppError('Could not read the upload') })
    const kind = String(form.get('kind') ?? '')
    const caption = form.get('caption')
    const journeyUserId = form.get('journeyUserId')
    const file = form.get('file')
    let media: string | null = null
    if (kind === 'photo' || kind === 'clipper') {
      if (!(file instanceof File) || file.size === 0) throw new AppError(kind === 'clipper' ? 'Record or upload a Clipper first' : 'Take or upload a photo first')
      const buf = Buffer.from(await file.arrayBuffer())
      const id = randomUUID()
      if (kind === 'photo') {
        if (buf.length > MAX_PHOTO) throw new AppError('That photo is too large (15 MB max)')
        const jpeg = await sharp(buf).rotate().resize(1440, 1440, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer()
          .catch(() => { throw new AppError('That file is not a readable photo') })
        await putMedia(id, 'image/jpeg', jpeg)
      } else {
        const mime = VIDEO_TYPES[(file.type || '').split(';')[0].toLowerCase()]
        if (!mime) throw new AppError('Clippers need to be a video (MP4, MOV or WebM)')
        if (buf.length > MAX_VIDEO) throw new AppError('That Clipper is too large (25 MB max). Try a shorter clip.')
        if (!looksLikeVideo(buf)) throw new AppError('That file is not a readable video. Try an MP4, MOV or WebM Clipper.')
        await putMedia(id, mime, buf)
      }
      media = '/api/media/' + id
    }
    const moment = await addMoment(meId, { kind, caption, journeyUserId, media, milestoneId: form.get('milestoneId'), firstType: form.get('firstType'), decisionId: form.get('decisionId') })
    return NextResponse.json({ moment })
  } catch (e) { return errorResponse(e) }
}
