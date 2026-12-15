/** True when the bytes look like MP4/MOV/3GP (ftyp box) or WebM/Matroska (EBML header). */
export function looksLikeVideo(buf: Buffer) {
  if (buf.length < 12) return false
  if (buf.subarray(4, 8).toString('latin1') === 'ftyp') return true
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return true
  return false
}
