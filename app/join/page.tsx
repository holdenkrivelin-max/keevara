import type { Metadata } from 'next'
import { StoryText } from '../story-invite'

export const metadata: Metadata = { title: 'We Want Your Story · KEEVARA', description: 'KEEVARA — Relevant media. Every story matters. We want your story.' }

export default function JoinPage() {
  return (
    <main className="story-screen">
      <nav className="v-top"><a className="btn btn-ghost btn-small" href="/">← KEEVARA</a><a className="btn btn-ghost btn-small" href="/#/feed">Explore journeys</a></nav>
      <div className="st-logo"><img src="/keevara-mark-512.png" alt="KEEVARA logo" width={512} height={512} /></div>
      <article className="st-body"><StoryText /></article>
      <div className="st-cta">
        <a className="btn btn-gold st-tell" href="/?signup=1">Tell your story</a>
        <a className="linkbtn" href="/?signin=1">Already on KEEVARA? Sign in</a>
      </div>
    </main>
  )
}
