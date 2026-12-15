import type { Metadata } from 'next'
import { MANIFESTO } from '@/lib/manifesto'
import { StoryText } from '../story-invite'

export const metadata: Metadata = { title: 'Vision · KEEVARA', description: 'KEEVARA — The future of relevant media.' }

function renderBlock(line: string, i: number) {
  const t = line.trim()
  if (!t) return null
  if (i === 0) return <h1 key={i} className="v-title serif">{t}</h1>
  if (t === 'RELEVANT MEDIA. THE FUTURE IS HAPPENING NOW.' && i < 4) return <p key={i} className="v-sub">{t}</p>
  if (/^\d+\. /.test(t) || t === 'THE KEEVARA PRINCIPLE') return <h2 key={i} className="v-h serif">{t}</h2>
  if (t.startsWith('* ')) {
    const body = t.slice(2)
    const k = body.indexOf(': ')
    return <li key={i} className="v-li">{k > 0 ? <><b>{body.slice(0, k + 1)}</b>{body.slice(k + 1)}</> : body}</li>
  }
  if (t === 'KEEVARA.') return <p key={i} className="v-end serif">{t}</p>
  if (t === 'RELEVANT MEDIA. THE FUTURE IS HAPPENING NOW.') return <p key={i} className="v-endline">{t}</p>
  if (t.startsWith('“') || t.startsWith('"')) return <blockquote key={i} className="v-quote serif">{t}</blockquote>
  return <p key={i} className="v-p">{t}</p>
}

export default function VisionPage() {
  const lines = MANIFESTO.replace(/\r/g, '').split('\n')
  const out: React.ReactNode[] = []
  let list: React.ReactNode[] = []
  lines.forEach((l, i) => {
    if (l.trim().startsWith('* ')) { list.push(renderBlock(l, i)); return }
    if (list.length) { out.push(<ul key={'ul' + i} className="v-ul">{list}</ul>); list = [] }
    out.push(renderBlock(l, i))
  })
  if (list.length) out.push(<ul key="ulend" className="v-ul">{list}</ul>)
  return (
    <main className="vision">
      <nav className="v-top"><a className="btn btn-ghost btn-small" href="/">← KEEVARA</a><a className="btn btn-gold btn-small" href="/#/feed">Explore journeys</a></nav>
      <div className="v-logo-stage"><div className="v-arch" aria-hidden="true" /><img className="v-logo" src="/keevara-mark-512.png" alt="KEEVARA logo" width={512} height={512} /></div>
      <article className="v-body">{out}</article>
      <section className="v-roadmap" aria-label="Keevara Originals roadmap">
        <p className="eyebrow">Future vision · roadmap</p>
        <h2 className="serif">Keevara Originals</h2>
        <p className="v-p">A future vision, not yet available. The progression we are working toward:</p>
        <ol className="road">
          <li><b>Keevara Journeys</b><span>Happening now</span></li>
          <li className="future"><b>Keevara Documentaries</b><span>Future vision</span></li>
          <li className="future"><b>Keevara Originals</b><span>Future vision</span></li>
          <li className="future"><b>Keevara Studios</b><span>Future vision</span></li>
        </ol>
      </section>
      <section className="v-story" aria-label="We Want Your Story">
        <div className="st-logo"><img src="/keevara-mark-512.png" alt="KEEVARA logo" width={512} height={512} /></div>
        <article className="st-body"><StoryText /></article>
        <div className="st-cta"><a className="btn btn-gold st-tell" href="/?signup=1">Tell your story</a></div>
      </section>
      <p className="footer-note">KEEVARA · Real people, real projects, from Day 1.</p>
    </main>
  )
}
