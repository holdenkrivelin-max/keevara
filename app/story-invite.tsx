import { STORY } from '@/lib/story'

/** Renders the invitation word for word. Lines within a paragraph keep their line breaks. */
export function StoryText() {
  const paras = STORY.replace(/\r/g, '').trim().split(/\n\s*\n/)
  return (
    <>
      {paras.map((p, i) => {
        const lines = p.split('\n')
        const t = p.trim()
        if (t === 'KEEVARA') return <p key={i} className="st-brand serif">KEEVARA</p>
        if (t === 'RELEVANT MEDIA. EVERY STORY MATTERS.') return <p key={i} className="st-top">{t}</p>
        if (t === 'We want your story.') return <h1 key={i} className="st-title serif">{t}</h1>
        if (t === 'WE WANT YOUR STORY.') return <p key={i} className="st-end serif">{t}</p>
        if (t === 'Come to Keevara.' || t === 'Tell your story.') return <p key={i} className="st-call serif">{t}</p>
        if (lines.length > 1 && lines.every((l) => l.startsWith("You don't need"))) return (
          <p key={i} className="st-needs">{lines.map((l, k) => <span key={k}>{l}</span>)}</p>
        )
        return <p key={i} className="st-p">{lines.map((l, k) => <span key={k}>{l}</span>)}</p>
      })}
    </>
  )
}
