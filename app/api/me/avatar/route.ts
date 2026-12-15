import { NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { currentUserId, errorResponse } from '@/lib/session'
import { updateProfile, AppError } from '@/lib/store'
import { putMedia } from '@/lib/db'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(req: Request) {
  try {
    const id = await currentUserId()
    if (!id) return NextResponse.json({ error: 'Please sign in first' }, { status: 401 })
    const form = await req.formData().catch(() => { throw new AppError('Could not read the upload') })
    const file = form.get('file')
    if (!(file instanceof File) || file.size === 0) throw new AppError('Choose a photo for your avatar')
    const buf = Buffer.from(await file.arrayBuffer())
    if (buf.length > 15 * 1024 * 1024) throw new AppError('That photo is too large (15 MB max)')
    // Square center crop; the circle and gold arch ring are applied by the avatar frame in the app.
    const jpeg = await sharp(buf).rotate().resize(512, 512, { fit: 'cover', position: 'attention' }).jpeg({ quality: 85 }).toBuffer()
      .catch(() => { throw new AppError('That file is not a readable photo') })
    const mid = randomUUID()
    await putMedia(mid, 'image/jpeg', jpeg)
    return NextResponse.json({ user: await updateProfile(id, { avatar: '/api/media/' + mid }) })
  } catch (e) { return errorResponse(e) }
}

export async function DELETE() {
  try {
    const id = await currentUserId()
    if (!id) return NextResponse.json({ error: 'Please sign in first' }, { status: 401 })
    return NextResponse.json({ user: await updateProfile(id, { avatar: null }) })
  } catch (e) { return errorResponse(e) }
}
