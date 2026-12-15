import { getMedia } from '@/lib/db'
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  if (!/^[a-f0-9-]{36}$/.test(id)) return new Response('Not found', { status: 404 })
  const m = await getMedia(id)
  if (!m) return new Response('Not found', { status: 404 })
  const size = m.data.length
  const base = { 'Content-Type': m.mime, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=31536000, immutable' }
  const range = req.headers.get('range')
  const match = range && /^bytes=(\d*)-(\d*)$/.exec(range)
  if (match) {
    let start = match[1] ? Number(match[1]) : 0
    let end = match[2] ? Number(match[2]) : size - 1
    if (!match[1] && match[2]) { start = Math.max(0, size - Number(match[2])); end = size - 1 }
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } })
    end = Math.min(end, size - 1)
    const chunk = m.data.subarray(start, end + 1)
    return new Response(new Uint8Array(chunk), { status: 206, headers: { ...base, 'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Content-Length': String(chunk.length) } })
  }
  return new Response(new Uint8Array(m.data), { headers: { ...base, 'Content-Length': String(size) } })
}
