import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="nf">
      <img className="nf-mark" src="/keevara-mark-512.png" alt="KEEVARA logo" width={512} height={512} />
      <p className="nf-brand serif">KEEVARA</p>
      <h1 className="serif">This page could not be found</h1>
      <p className="nf-p">The link may be old, but every journey still starts at Day 1.</p>
      <div className="nf-actions">
        <Link className="btn btn-gold" href="/">Back to KEEVARA</Link>
        <Link className="btn btn-ghost" href="/#/feed">Explore journeys</Link>
      </div>
    </main>
  )
}
