'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

type Kind = 'clipper' | 'photo' | 'text'
interface UserV {
  id: string; name: string; building: string; goal: string; bio: string; avatar: string | null; dayCount: number; journeyStart: string; isSeed: boolean; hue: number
  momentCount: number; pathDay: number; kind: string; inspiration: string; links: { label: string; url: string }[]; origin: { media: string; caption: string; createdAt: string } | null
  followers: number; following: number; isFollowing: boolean; isMe: boolean
  contributor: { count: number; communityMoments: number; votes: number; suggestions: number; helpOffers: number; badges: string[] }
  milestonesTotal: number; milestonesReached: number; openOpportunities: number
}
interface MomentV {
  id: string; kind: Kind; caption: string; media: string | null; poster: string | null; day: number; createdAt: string
  community: boolean; isSeed: boolean; milestone: string | null; firstType: string | null; canDelete: boolean; decisionId: string | null; decisionQuestion: string | null
  journey: { id: string; name: string; building: string; hue: number; avatar: string | null; dayCount: number }
  author: { id: string; name: string; hue: number; avatar: string | null }
}
interface MilestoneV { id: string; title: string; reached: boolean; reachedDay: number | null; reachedMomentId: string | null }
interface OppV { id: string; userId: string; kind: string; text: string; open: boolean; createdAt: string; helpCount: number }
interface JourneyV { user: UserV; moments: MomentV[]; milestones: MilestoneV[]; opportunities: OppV[]; decisions: DecisionV[]; firsts: FirstV[] }
interface DecisionV { id: string; question: string; closesAt: string | null; open: boolean; createdAt: string; isSeed: boolean; options: { label: string; votes: number }[]; totalVotes: number; myVote: number | null; suggestions: { id: string; text: string; createdAt: string; author: { id: string; name: string; avatar: string | null } }[]; voters: { id: string; name: string; avatar: string | null }[]; isOwner: boolean; day: number; resolvedMomentId: string | null }
interface FirstV { type: string; reached: boolean; day: number | null; momentId: string | null }
const FIRST_TYPES = ['First idea', 'First attempt', 'First prototype', 'First website', 'First app', 'First customer', 'First breakthrough', 'Funding', 'Partnership', 'Launch']
interface InboxNote { id: string; note: string; createdAt: string; read: boolean; from: { id: string; name: string; building: string; avatar: string | null } | null; opportunity: { id: string; kind: string; text: string } | null }

const PERSON_KINDS = ['Founder', 'Creator', 'Builder']
const OPP_LABEL: Record<string, string> = { collaborators: 'Collaborators', mentors: 'Mentors', customers: 'Early customers', feedback: 'Feedback', gig: 'A gig' }

async function api(url: string, opts?: RequestInit) {
  const res = await fetch(url, { credentials: 'same-origin', ...opts })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.')
  return data
}
const json = (body: unknown, method = 'POST'): RequestInit => ({ method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
function Avatar({ name, src, size = 'md' }: { name: string; src?: string | null; size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'chip' | 'nav' }) {
  return (
    <span className={'av av-' + size} aria-hidden="true">
      <span className="av-in">{src ? <img src={src} alt="" loading="lazy" /> : <span className="av-init">{initials(name || '?')}</span>}</span>
    </span>
  )
}
const initials = (n: string) => n.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('')
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

type Route = { view: 'welcome' } | { view: 'feed' } | { view: 'journeys' } | { view: 'journey'; id: string } | { view: 'inbox' } | { view: 'vision' }
function parseHash(): Route {
  const h = typeof window !== 'undefined' ? window.location.hash.replace(/^#\/?/, '') : ''
  const [a, b] = h.split('/')
  if (a === 'feed') return { view: 'feed' }
  if (a === 'journeys') return { view: 'journeys' }
  if (a === 'journey' && b) return { view: 'journey', id: decodeURIComponent(b) }
  if (a === 'inbox') return { view: 'inbox' }
  if (a === 'vision') return { view: 'vision' }
  return { view: 'welcome' }
}

// ---------- icons ----------
const I = {
  home: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v10h13V10" /><path d="M9.5 20v-5.5a2.5 2.5 0 0 1 5 0V20" /></svg>,
  path: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 20c0-4 12-4 12-8s-12-4-12-8" /><circle cx="6" cy="4" r="1.6" fill="currentColor" /><circle cx="6" cy="20" r="1.6" fill="currentColor" /></svg>,
  user: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c1.5-4 13.5-4 15 0" /></svg>,
  inbox: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v14H4z" /><path d="M4 13h5l1.5 2.5h3L15 13h5" /></svg>,
  plus: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>,
  play: <svg viewBox="0 0 24 24" fill="#F7D27A"><path d="M8 5.5v13l11-6.5z" /></svg>,
  video: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" /></svg>,
  photo: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.8" /><path d="m4 18 5.5-5 4 3.5 3-2.5L21 18" /></svg>,
  text: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5 7h14M5 12h14M5 17h9" /></svg>,
  close: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>,
  check: <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>,
}

function ArchArt() {
  return (
    <svg viewBox="0 0 300 380" aria-hidden="true">
      <defs>
        <linearGradient id="kvGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F7D27A" /><stop offset="0.5" stopColor="#E8B64A" /><stop offset="1" stopColor="#c9962f" /></linearGradient>
        <radialGradient id="kvGlow" cx="0.5" cy="0.55" r="0.6"><stop offset="0" stopColor="#F7D27A" stopOpacity="0.55" /><stop offset="1" stopColor="#F7D27A" stopOpacity="0" /></radialGradient>
        <linearGradient id="kvDoor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F7D27A" stopOpacity="0.42" /><stop offset="1" stopColor="#E8B64A" stopOpacity="0.08" /></linearGradient>
        <linearGradient id="kvBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F7D27A" stopOpacity="0.28" /><stop offset="1" stopColor="#F7D27A" stopOpacity="0" /></linearGradient>
      </defs>
      <ellipse cx="150" cy="210" rx="150" ry="170" fill="url(#kvGlow)" />
      <path d="M70 350 L70 160 A80 80 0 0 1 230 160 L230 350 Z" fill="url(#kvDoor)" />
      <path d="M70 350 L70 160 A80 80 0 0 1 230 160 L230 350" fill="none" stroke="url(#kvGold)" strokeWidth="7" strokeLinecap="round" />
      <path d="M86 350 L86 164 A64 64 0 0 1 214 164 L214 350" fill="none" stroke="url(#kvGold)" strokeWidth="1.5" strokeOpacity="0.55" />
      <path d="M150 96 L150 70" stroke="url(#kvGold)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="150" cy="62" r="5" fill="url(#kvGold)" />
      <path d="M92 350 L60 380 L240 380 L208 350 Z" fill="url(#kvBeam)" />
      <path d="M40 350 L260 350" stroke="url(#kvGold)" strokeWidth="5" strokeLinecap="round" />
      <path d="M150 180 v120" stroke="#F7D27A" strokeOpacity="0.35" strokeWidth="2" />
    </svg>
  )
}

// ---------- media ----------
function Media({ m }: { m: MomentV }) {
  const [playing, setPlaying] = useState(false)
  const vid = useRef<HTMLVideoElement>(null)
  if (m.kind === 'text' || !m.media) {
    return <div className="media text"><span className="kind-badge">Digital moment</span><p>{m.caption}</p></div>
  }
  if (m.kind === 'photo') {
    return <div className="media"><img src={m.media} alt={m.caption || 'Photo moment'} loading="lazy" /><span className="kind-badge">Photo moment</span></div>
  }
  const isVideo = m.media.startsWith('/api/media/')
  return (
    <div className="media vertical">
      {isVideo ? (
        <video ref={vid} src={m.media} playsInline controls={playing} preload="metadata" poster={m.poster ?? undefined} onEnded={() => setPlaying(false)} />
      ) : (
        <img src={m.media} alt={m.caption || 'Clipper'} loading="lazy" />
      )}
      <span className="kind-badge">Clipper</span>
      {!playing && (
        <button className="playbtn" aria-label="Play Clipper" onClick={() => { setPlaying(true); if (vid.current) vid.current.play().catch(() => undefined) }}>{I.play}</button>
      )}
      {!isVideo && <div className={'clip-progress' + (playing ? ' playing' : '')}><i onAnimationEnd={() => setPlaying(false)} /></div>}
    </div>
  )
}

function CommunityLabel({ m, go }: { m: MomentV; go: (r: string) => void }) {
  if (!m.community) return null
  return (
    <span className="community-label"><Avatar name={m.author.name} src={m.author.avatar} size="xs" /> Added by the community · <button onClick={() => go('#/journey/' + m.author.id)}>{m.author.name}</button></span>
  )
}

function FirstTag({ m }: { m: MomentV }) {
  return m.firstType ? <span className="first-tag">✦ {m.firstType}</span> : null
}
function MilestoneTag({ m }: { m: MomentV }) {
  return m.milestone ? <span className="ms-tag">{I.check} Milestone reached: {m.milestone}</span> : null
}

function Progress({ u }: { u: UserV }) {
  const pct = u.milestonesTotal ? Math.round((u.milestonesReached / u.milestonesTotal) * 100) : 0
  return (
    <div className="progress-card">
      {u.goal ? <p className="goal"><span>Goal</span> {u.goal}</p> : null}
      <div className="stats">
        <div className="stat"><b>Day {u.pathDay ?? u.dayCount}</b><span>of the path</span></div>
        <div className="stat"><b>{u.momentCount}</b><span>{u.momentCount === 1 ? 'moment' : 'moments'}</span></div>
        <div className="stat"><b>{u.milestonesReached}/{u.milestonesTotal}</b><span>milestones</span></div>
        <div className="stat"><b>{u.followers}</b><span>{u.followers === 1 ? 'follower' : 'followers'}</span></div>
      </div>
      {u.milestonesTotal > 0 && (
        <div className="bar-wrap" aria-label={u.milestonesReached + ' of ' + u.milestonesTotal + ' milestones reached'}>
          <div className="bar"><i style={{ width: pct + '%' }} /></div>
          <span>{pct}% of milestones reached</span>
        </div>
      )}
    </div>
  )
}

export default function App() {
  const [route, setRoute] = useState<Route>({ view: 'welcome' })
  const [me, setMe] = useState<UserV | null>(null)
  const [booted, setBooted] = useState(false)
  const [auth, setAuth] = useState<null | 'signup' | 'signin'>(null)
  const [capture, setCapture] = useState<null | { journeyId?: string; journeyName?: string; decisionId?: string }>(null)
  const [help, setHelp] = useState<null | OppV>(null)
  const [toast, setToast] = useState('')
  const [unread, setUnread] = useState(0)
  const [refresh, setRefresh] = useState(0)
  const [onboard, setOnboard] = useState<UserV | null>(null)

  const showToast = (t: string) => { setToast(t); setTimeout(() => setToast(''), 2800) }
  const go = useCallback((h: string) => { window.location.hash = h }, [])

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    if (q.get('signup') === '1' || q.get('signin') === '1') {
      setAuth(q.get('signup') === '1' ? 'signup' : 'signin')
      window.history.replaceState(null, '', window.location.pathname + window.location.hash)
    }
  }, [])
  useEffect(() => {
    const onHash = () => { setRoute(parseHash()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', onHash)
    api('/api/me').then((d) => {
      setMe(d.user)
      const h = window.location.hash.replace(/^#\/?/, '').split('/')[0]
      // Plain-path aliases land here: /me and /profile -> #/me, /capture -> #/capture
      if (h === 'me' || h === 'capture') {
        if (d.user) {
          window.history.replaceState(null, '', '/#/journey/' + d.user.id)
          setRoute({ view: 'journey', id: d.user.id })
          if (h === 'capture') setCapture({})
        } else {
          window.history.replaceState(null, '', '/')
          setRoute({ view: 'welcome' })
          setAuth(h === 'capture' ? 'signin' : 'signin')
        }
        return
      }
      if (h === 'signin' || h === 'signup') { setAuth(h); window.history.replaceState(null, '', '/') }
      const r = parseHash()
      if (d.user && r.view === 'welcome') { window.location.hash = '#/feed'; setRoute({ view: 'feed' }) } else setRoute(r)
    }).catch(() => setRoute(parseHash())).finally(() => setBooted(true))
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const loadUnread = useCallback(() => {
    if (!me) { setUnread(0); return }
    api('/api/inbox').then((d) => setUnread(d.unread)).catch(() => undefined)
  }, [me])
  useEffect(() => { loadUnread() }, [loadUnread, refresh])

  const requireAuth = (then?: () => void) => { if (me) then?.(); else setAuth('signin') }

  if (!booted) return <div className="loading">Loading KEEVARA…</div>

  const inApp = route.view !== 'welcome'

  return (
    <>
      {!inApp && <Welcome onSignup={() => { window.location.href = '/join' }} onSignin={() => setAuth('signin')} onExplore={() => go('#/feed')} />}
      {inApp && (
        <div className="shell">
          <header className="topbar">
            <button className="brandbtn" onClick={() => go('#/feed')} aria-label="KEEVARA home"><img className="brand-logo-sm" src="/keevara-mark-512.png" alt="" width={40} height={40} /><span className="wordmark">KEEVARA</span></button>
            <div className="topbar-right">
              <button className={'btn btn-ghost btn-small' + (route.view === 'vision' ? ' active' : '')} onClick={() => go('#/vision')}>Vision</button>
              {me ? (
                <button className="iconbtn inboxbtn" aria-label={'Inbox' + (unread ? ', ' + unread + ' new' : '')} onClick={() => go('#/inbox')}>{I.inbox}{unread > 0 && <span className="dot">{unread}</span>}</button>
              ) : (
                <button className="btn btn-ghost btn-small" onClick={() => setAuth('signin')}>Sign in</button>
              )}
            </div>
          </header>
          {route.view === 'feed' && <Feed go={go} refresh={refresh} me={me} onAuth={() => setAuth('signup')} />}
          {route.view === 'journeys' && <Journeys go={go} refresh={refresh} />}
          {route.view === 'journey' && <Journey id={route.id} go={go} me={me} refresh={refresh} onAuth={() => setAuth('signin')} onContribute={(id, name, decisionId) => requireAuth(() => setCapture({ journeyId: id, journeyName: name, decisionId }))} onHelp={(o) => requireAuth(() => setHelp(o))} onChanged={() => setRefresh((x) => x + 1)} toast={showToast} setMe={setMe} />}
          {route.view === 'vision' && <Vision />}
          {route.view === 'inbox' && <Inbox go={go} me={me} onAuth={() => setAuth('signin')} onRead={() => setUnread(0)} />}
          <p className="footer-note">KEEVARA · Real people, real projects, from Day 1.</p>
        </div>
      )}
      {inApp && (
        <nav className="nav" aria-label="Main">
          <div className="nav-inner">
            <button className={route.view === 'feed' ? 'active' : ''} onClick={() => go('#/feed')}>{I.home}<span>Home</span></button>
            <button className={route.view === 'journeys' ? 'active' : ''} onClick={() => go('#/journeys')}>{I.path}<span>Journeys</span></button>
            <button className="capture-btn" aria-label="Capture a moment" onClick={() => requireAuth(() => setCapture({}))}>{I.plus}<span>Capture</span></button>
            <button className={route.view === 'journey' && !!me && route.id === me.id ? 'active' : ''} onClick={() => requireAuth(() => me && go('#/journey/' + me.id))}>{me ? <Avatar name={me.name} src={me.avatar} size="nav" /> : I.user}<span>{me ? 'Profile' : 'Join'}</span></button>
          </div>
        </nav>
      )}
      {auth && <AuthSheet mode={auth} setMode={setAuth} onClose={() => setAuth(null)} onDone={(u, signedUp) => { setMe(u); setAuth(null); setRefresh((x) => x + 1); if (signedUp) { go('#/journey/' + u.id); setOnboard(u) } else { go('#/feed'); showToast('Welcome home, ' + u.name.split(' ')[0]) } }} />}
      {onboard && <OnboardSheet u={onboard} onClose={() => setOnboard(null)} onCapture={() => { setOnboard(null); setCapture({}) }} />}
      {capture && me && <CaptureSheet me={me} target={capture} onClose={() => setCapture(null)} onDone={(jid) => { setCapture(null); setRefresh((x) => x + 1); showToast('Moment added to the journey'); go('#/journey/' + jid) }} />}
      {help && <HelpSheet opp={help} onClose={() => setHelp(null)} onDone={() => { setHelp(null); showToast('Your note was sent') }} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  )
}

function Welcome({ onSignup, onSignin, onExplore }: { onSignup: () => void; onSignin: () => void; onExplore: () => void }) {
  return (
    <main className="welcome">
      <div className="welcome-top"><span className="eyebrow">Welcome home</span></div>
      <div className="arch-wrap logo-stage"><div className="stage-arch" aria-hidden="true"><ArchArt /></div><img className="brand-logo" src="/keevara-mark-512.png" alt="KEEVARA logo: a gold staircase rising inside a gold circle toward a glowing center" width={512} height={512} /></div>
      <div className="welcome-brand">
        <h1 className="wordmark serif">KEEVARA</h1>
        <p className="tagline serif">Make media relevant again.</p>
        <p className="welcome-line">Relevant media. The future is happening now.</p>
        <p className="welcome-sub">Digital moments and Clippers from real people building real projects, documented from Day 1.</p>
      </div>
      <div className="welcome-actions">
        <button className="btn btn-gold btn-block" onClick={onSignup}>Sign up</button>
        <button className="btn btn-ghost btn-block" onClick={onSignin}>Sign in</button>
        <div className="welcome-links"><button className="linkbtn" onClick={onExplore}>Explore journeys</button><a className="linkbtn" href="#/vision">Vision</a></div>
      </div>
    </main>
  )
}

function AuthSheet({ mode, setMode, onClose, onDone }: { mode: 'signup' | 'signin'; setMode: (m: 'signup' | 'signin') => void; onClose: () => void; onDone: (u: UserV, signedUp: boolean) => void }) {
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [building, setBuilding] = useState('')
  const [goal, setGoal] = useState('')
  const [kind, setKind] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr('')
    try {
      const d = await api(mode === 'signup' ? '/api/auth/signup' : '/api/auth/signin', json(mode === 'signup' ? { name, password, building, goal, kind } : { name, password }))
      onDone(d.user, mode === 'signup')
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <div className="overlay" onClick={onClose}>
      <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={submit} aria-label={mode === 'signup' ? 'Sign up' : 'Sign in'}>
        <div className="sheet-head"><h2 className="serif">{mode === 'signup' ? 'Start your journey' : 'Welcome back'}</h2><button type="button" className="iconbtn" aria-label="Close" onClick={onClose}>{I.close}</button></div>
        <div className="switch">
          <button type="button" className={'btn btn-small ' + (mode === 'signup' ? 'btn-gold' : 'btn-ghost')} onClick={() => { setMode('signup'); setErr('') }}>Sign up</button>
          <button type="button" className={'btn btn-small ' + (mode === 'signin' ? 'btn-gold' : 'btn-ghost')} onClick={() => { setMode('signin'); setErr('') }}>Sign in</button>
        </div>
        <div className="field">
          <label htmlFor="kv-name">Your name</label>
          <input id="kv-name" name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete={mode === 'signup' ? 'nickname' : 'username'} autoCapitalize="words" autoCorrect="off" spellCheck={false} placeholder="First and last name" />
        </div>
        <div className="field">
          <label htmlFor="kv-pass">Password</label>
          <input id="kv-pass" name="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'} />
        </div>
        {mode === 'signup' && (
          <>
            <div className="field">
              <label htmlFor="kv-building">What are you building?</label>
              <input id="kv-building" value={building} onChange={(e) => setBuilding(e.target.value)} placeholder="e.g. Opening my first bakery" maxLength={120} />
            </div>
            <div className="field">
              <label htmlFor="kv-goal">Your goal (optional)</label>
              <input id="kv-goal" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="e.g. Open my first bakery" maxLength={100} />
            </div>
            <div className="field">
              <span className="label" id="kv-kind-l">I am a</span>
              <div className="kindpick" role="radiogroup" aria-labelledby="kv-kind-l">
                {PERSON_KINDS.map((k) => <button type="button" key={k} role="radio" aria-checked={kind === k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{k}</button>)}
              </div>
            </div>
            <p className="hint">Your journey starts today, on Day 1. Every moment you capture becomes part of your path.</p>
          </>
        )}
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn btn-gold btn-block" disabled={busy}>{busy ? 'One moment…' : mode === 'signup' ? 'Begin Day 1' : 'Sign in'}</button>
      </form>
    </div>
  )
}

function Feed({ go, refresh, me, onAuth }: { go: (h: string) => void; refresh: number; me: UserV | null; onAuth: () => void }) {
  const [moments, setMoments] = useState<MomentV[] | null>(null)
  const [journeys, setJourneys] = useState<UserV[]>([])
  useEffect(() => { api('/api/feed').then((d) => { setMoments(d.moments); setJourneys(d.journeys) }).catch(() => setMoments([])) }, [refresh])
  return (
    <>
      <div className="hero-note">
        <strong>Journeys happening now</strong>
        <p>Clippers and photo moments from real people building real projects. Follow a path from Day 1 and see the progress as it happens.</p>
        {!me && <button className="btn btn-gold btn-small" style={{ marginTop: 10 }} onClick={onAuth}>Start your journey</button>}
      </div>
      <div className="section-head"><h2 className="serif">Journeys</h2></div>
      <div className="jstrip">
        {journeys.map((j) => (
          <button key={j.id} className="jchip" onClick={() => go('#/journey/' + j.id)}>
            <Avatar name={j.name} src={j.avatar} size="chip" />
            <span className="chip-name">{j.name}</span>
            <span className="chip-day">Day {j.dayCount}</span>
          </button>
        ))}
      </div>
      <div className="section-head"><h2 className="serif">Digital moments</h2><p>Latest first</p></div>
      {moments === null && <div className="loading">Loading moments…</div>}
      {moments && moments.length === 0 && <div className="empty">No moments yet. Be the first to capture Day 1.</div>}
      {moments?.map((m) => <FeedCard key={m.id} m={m} go={go} />)}
    </>
  )
}

function FeedCard({ m, go }: { m: MomentV; go: (h: string) => void }) {
  return (
    <article className="card">
      <div className="card-head">
        <Avatar name={m.journey.name} src={m.journey.avatar} />
        <div className="card-who">
          <button className="namelink" onClick={() => go('#/journey/' + m.journey.id)}>
            <span className="nm">{m.journey.name}</span>
            <span className="bd">{m.journey.building || 'Building a journey'}</span>
          </button>
        </div>
        <span className="daypill">Day {m.day}</span>
      </div>
      <Media m={m} />
      <div className="card-body">
        {m.kind !== 'text' && m.caption && <p className="caption">{m.caption}</p>}
        <FirstTag m={m} />
        <MilestoneTag m={m} />
        <CommunityLabel m={m} go={go} />
        <div className="card-actions">
          <button className="btn btn-ghost btn-small" onClick={() => go('#/journey/' + m.journey.id)}>See the journey from Day 1</button>
        </div>
      </div>
    </article>
  )
}

function Journeys({ go, refresh }: { go: (h: string) => void; refresh: number }) {
  const [list, setList] = useState<UserV[] | null>(null)
  useEffect(() => { api('/api/journeys').then((d) => setList(d.journeys)).catch(() => setList([])) }, [refresh])
  return (
    <>
      <div className="section-head"><h2 className="serif">Journeys</h2><p>Every path starts at Day 1</p></div>
      {list === null && <div className="loading">Loading journeys…</div>}
      {list && list.length === 0 && <div className="empty">No journeys yet.</div>}
      <div className="jlist">
        {list?.map((j) => (
          <button key={j.id} className="jrow" onClick={() => go('#/journey/' + j.id)}>
            <Avatar name={j.name} src={j.avatar} />
            <span className="info">
              <b>{j.name}</b>
              <span>{j.building || 'Building a journey'}</span>
              <span className="jrow-meta">Day {j.dayCount} · {j.momentCount} moments · {j.milestonesReached}/{j.milestonesTotal} milestones</span>
            </span>
          </button>
        ))}
      </div>
    </>
  )
}

function Journey({ id, go, me, refresh, onAuth, onContribute, onHelp, onChanged, toast, setMe }: {
  id: string; go: (h: string) => void; me: UserV | null; refresh: number; onAuth: () => void
  onContribute: (id: string, name: string, decisionId?: string) => void; onHelp: (o: OppV) => void; onChanged: () => void; toast: (t: string) => void; setMe: (u: UserV) => void
}) {
  const [data, setData] = useState<JourneyV | null>(null)
  const [err, setErr] = useState('')
  const [edit, setEdit] = useState(false)
  const [origin, setOrigin] = useState(false)
  const load = useCallback(() => { api('/api/journeys/' + encodeURIComponent(id)).then((d) => { setData(d); setErr('') }).catch((e) => setErr(e.message)) }, [id])
  useEffect(() => { setData(null); load() }, [load, refresh])
  if (err) return <div className="empty">{err}</div>
  if (!data) return <div className="loading">Loading journey…</div>
  const { user: u, moments, milestones, opportunities, decisions, firsts } = data
  const isMe = !!me && me.id === u.id
  const dps = decisions ?? []
  const follow = async () => {
    if (!me) return onAuth()
    try { const d = await api('/api/follow', json({ userId: u.id, follow: !u.isFollowing })); setData({ ...data, user: d.user }) } catch (e) { toast((e as Error).message) }
  }
  const signOut = async () => { await api('/api/auth/signout', { method: 'POST' }); setMe(null as unknown as UserV); window.location.hash = ''; window.location.reload() }
  const reload = () => { load(); onChanged() }
  type PathItem = { t: number; day: number; m?: MomentV; d?: DecisionV }
  const items: PathItem[] = [
    ...moments.map((m) => ({ t: Date.parse(m.createdAt), day: m.day, m })),
    ...dps.map((d) => ({ t: Date.parse(d.createdAt), day: d.day, d })),
  ].sort((a, b) => a.day - b.day || a.t - b.t)
  const newest = moments.length ? moments[moments.length - 1].id : null
  const communityCount = moments.filter((m) => m.community).length
  const openNext = dps.filter((d) => !d.resolvedMomentId)
  return (
    <>
      {/* 1. HEADER */}
      <section className="jhead phead" aria-label="Profile header">
        <div className="aperture-row">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="aperture" src="/keevara-mark.png" alt="KEEVARA" width={52} height={52} />
          <Avatar name={u.name} src={u.avatar} size="xl" />
        </div>
        <h1 className="serif">{u.name}</h1>
        {u.kind && <span className="kind-pill">{u.kind}</span>}
        <p className="building-big">{u.building || (isMe ? 'Add what you are building' : 'Building a journey')}</p>
        {u.bio && <p className="bio">{u.bio}</p>}
        {u.isSeed && <span className="example-tag">Example journey</span>}
        <div className="daycounter" aria-label={'Day ' + (u.pathDay ?? u.dayCount) + ' of the path'}>
          <span className="dc-day">Day {u.pathDay ?? u.dayCount}</span>{" "}<span className="dc-of">of the path</span>
        </div>
        <div className="follow-row">
          <div className="follow-count"><b>{u.followers}</b><span>{u.followers === 1 ? 'follower' : 'followers'}</span></div>
          <div className="follow-count"><b>{u.following}</b><span>following</span></div>
          {!isMe && <button className={'btn ' + (u.isFollowing ? 'btn-ghost' : 'btn-gold')} onClick={follow}>{u.isFollowing ? 'Following' : 'Follow'}</button>}
          {isMe && <button className="btn btn-ghost btn-small" onClick={() => setEdit(true)}>Edit profile</button>}
        </div>
        {isMe && (
          <div className="jactions">
            <button className="btn btn-ghost btn-small" onClick={() => go('#/inbox')}>Inbox</button>
            <button className="btn btn-ghost btn-small" onClick={signOut}>Sign out</button>
          </div>
        )}
        <Progress u={u} />
        <ContributorCard u={u} />
      </section>

      {/* 2. ORIGIN STORY */}
      <section className="origin" aria-label="Origin Story">
        <div className="origin-label"><span>ORIGIN STORY</span><small>Pinned · featured</small></div>
        {u.origin ? (
          <div className="origin-frame">
            <OriginMedia o={u.origin} />
            {u.origin.caption && <p className="caption origin-cap">{u.origin.caption}</p>}
            {isMe && <button className="btn btn-ghost btn-small origin-replace" onClick={() => setOrigin(true)}>Replace Origin Story</button>}
          </div>
        ) : isMe ? (
          <div className="origin-empty">
            <p>Your Origin Story is the headline piece of your profile: the idea, the inspiration, and what you built.</p>
            <button className="btn btn-gold" onClick={() => setOrigin(true)}>Record your Origin Story</button>
          </div>
        ) : (
          <div className="origin-empty"><p>{u.name.split(' ')[0]} has not shared an Origin Story yet.</p></div>
        )}
      </section>

      <Milestones items={milestones} isMe={isMe} onChanged={reload} toast={toast} />
      <FirstsPath items={firsts ?? []} goal={u.goal} />
      <Opportunities items={opportunities} isMe={isMe} isSeed={u.isSeed} onHelp={onHelp} onChanged={() => load()} toast={toast} />

      {/* 3 + 4. THE PATH with community moments */}
      <div className="section-head"><h2 className="serif">The Path</h2><p>{moments.length} {moments.length === 1 ? 'moment' : 'moments'} · {communityCount} from the community</p></div>
      <p className="pathnote">Every moment in order, from Day 1 to today. Moments added by the community sit on the path in day order.</p>
      <div className="path-actions">
        <button className="btn btn-gold btn-small" onClick={() => onContribute(u.id, u.name)}>{isMe ? 'Add a moment to my journey' : 'Add a moment to this journey'}</button>
      </div>
      <ol className="timeline">
        <li className="start-marker"><div><b>Day 1 · The journey begins</b><p>Started {fmtDate(u.journeyStart)}</p></div></li>
        {items.map((it) => it.d ? (
          <li key={'d' + it.d.id} className="titem decision" id={'dp-' + it.d.id}>
            <div className="tday">Day {it.d.day} <small>What happens next</small></div>
            <div className="tcard decision-card-wrap">
              <span className="dp-path-label">Decision Point</span>
              <DecisionCard d={it.d} me={me} isMe={isMe} onAuth={onAuth} onChanged={reload} toast={toast} />
              {it.d.resolvedMomentId ? (
                <button className="btn btn-ghost btn-small linked" onClick={() => document.getElementById('m-' + it.d!.resolvedMomentId)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>The step happened · see the moment</button>
              ) : isMe ? (
                <button className="btn btn-gold btn-small linked" onClick={() => onContribute(u.id, u.name, it.d!.id)}>Post what happened next</button>
              ) : null}
            </div>
          </li>
        ) : (
          <li key={it.m!.id} id={'m-' + it.m!.id} className={'titem' + (it.m!.community ? ' community' : '')}>
            <div className="tday">Day {it.m!.day} {it.m!.id === newest ? <span className="today-tag">Today</span> : <small>{fmtDate(it.m!.createdAt)}</small>}</div>
            <div className={'tcard' + (it.m!.community ? ' community' : '')}>
              <Media m={it.m!} />
              <div className="tbody">
                {it.m!.kind !== 'text' && it.m!.caption && <p className="caption">{it.m!.caption}</p>}
                {it.m!.decisionQuestion && (
                  <button className="decision-link" onClick={() => document.getElementById('dp-' + it.m!.decisionId)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>↳ What happened next, after the community decided: “{it.m!.decisionQuestion}”</button>
                )}
                <FirstTag m={it.m!} />
                <MilestoneTag m={it.m!} />
                <CommunityLabel m={it.m!} go={go} />
                {it.m!.canDelete && <button className="btn btn-ghost btn-small" style={{ alignSelf: 'flex-start' }} onClick={async () => { try { await api('/api/moments/' + it.m!.id, { method: 'DELETE' }); reload() } catch (e) { toast((e as Error).message) } }}>Remove</button>}
              </div>
            </div>
          </li>
        ))}
      </ol>
      {moments.length === 0 && <div className="empty">{isMe ? 'Your path is waiting for its first moment. Tap Capture to add Day 1.' : 'No moments on this journey yet.'}</div>}

      {/* 5. WHAT HAPPENS NEXT */}
      <section className="panel next-panel" aria-label="What happens next">
        <NextStep items={dps} openNext={openNext} isMe={isMe} onChanged={reload} toast={toast} />
      </section>

      {/* 6. THE BACK END */}
      <section className="panel backend" aria-label="The Back End">
        <div className="section-head"><h2 className="serif">The Back End</h2></div>
        <p className="hint">The back end of the Origin Story, in {isMe ? 'your' : 'their'} own words.</p>
        <h3 className="be-h">The inspiration</h3>
        {u.inspiration ? <p className="be-text">{u.inspiration}</p> : <p className="hint">{isMe ? 'Add the inspiration behind what you are building in Edit profile.' : 'Not shared yet.'}</p>}
        <h3 className="be-h">Where the work lives</h3>
        {u.links && u.links.length > 0 ? (
          <ul className="be-links">{u.links.map((l) => <li key={l.url}><a className="btn btn-ghost btn-small" href={l.url} target="_blank" rel="noopener noreferrer">{l.label} ↗</a></li>)}</ul>
        ) : <p className="hint">{isMe ? 'Add links to your product or page in Edit profile.' : 'No links shared yet.'}</p>}
        {isMe && <button className="btn btn-ghost btn-small" style={{ marginTop: 10 }} onClick={() => setEdit(true)}>Edit the Back End</button>}
      </section>

      {edit && isMe && <EditSheet u={u} onClose={() => setEdit(false)} onDone={(nu) => { setEdit(false); setData({ ...data, user: nu }); setMe(nu) }} />}
      {origin && isMe && <OriginSheet has={!!u.origin} onClose={() => setOrigin(false)} onDone={() => { setOrigin(false); reload(); toast('Origin Story saved') }} />}
    </>
  )
}

function OriginMedia({ o }: { o: { media: string; caption: string } }) {
  const [playing, setPlaying] = useState(false)
  const vid = useRef<HTMLVideoElement>(null)
  const isVideo = o.media.startsWith('/api/media/')
  return (
    <div className="media vertical origin-media">
      {isVideo ? <video ref={vid} src={o.media} playsInline controls={playing} preload="metadata" onEnded={() => setPlaying(false)} /> : <img src={o.media} alt={o.caption || 'Origin Story'} />}
      <span className="kind-badge origin-badge">Origin Story · Clipper</span>
      {!playing && <button className="playbtn" aria-label="Play Origin Story" onClick={() => { setPlaying(true); if (vid.current) vid.current.play().catch(() => undefined) }}>{I.play}</button>}
      {!isVideo && <div className={'clip-progress' + (playing ? ' playing' : '')}><i onAnimationEnd={() => setPlaying(false)} /></div>}
    </div>
  )
}

function OriginSheet({ has, onClose, onDone }: { has: boolean; onClose: () => void; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [caption, setCaption] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const rec = useRef<HTMLInputElement>(null)
  const up = useRef<HTMLInputElement>(null)
  const pick = (f: File | undefined) => { if (!f) return; setFile(f); setPreview(URL.createObjectURL(f)); setErr('') }
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) { setErr('Record or upload your Origin Story Clipper'); return }
    if (file.size > 25 * 1024 * 1024) { setErr('That Clipper is too large (25 MB max). Try a shorter clip.'); return }
    setBusy(true); setErr('')
    try { const fd = new FormData(); fd.set('file', file); fd.set('caption', caption); await api('/api/me/origin', { method: 'POST', body: fd }); onDone() } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <div className="overlay" onClick={onClose}>
      <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={save} aria-label="Origin Story">
        <div className="sheet-head"><h2 className="serif">{has ? 'Replace your Origin Story' : 'Record your Origin Story'}</h2><button type="button" className="iconbtn" aria-label="Close" onClick={onClose}>{I.close}</button></div>
        <p className="hint" style={{ marginBottom: 10 }}>One cinematic Clipper: the idea, the inspiration, and what you built. Up to 25 MB.</p>
        <div className="jactions" style={{ marginBottom: 10 }}>
          <button type="button" className="btn btn-gold" onClick={() => rec.current?.click()}>Record</button>
          <button type="button" className="btn btn-ghost" onClick={() => up.current?.click()}>Upload video</button>
        </div>
        <input ref={rec} className="hidden-input" type="file" accept="video/*" capture="user" aria-label="Record Origin Story" onChange={(e) => pick(e.target.files?.[0])} />
        <input ref={up} className="hidden-input" type="file" accept="video/*" aria-label="Upload Origin Story" onChange={(e) => pick(e.target.files?.[0])} />
        {preview && <div className="preview"><video src={preview} controls playsInline /></div>}
        <div className="field"><label htmlFor="os-cap">Tell it in a line (optional)</label><textarea id="os-cap" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={500} placeholder="The idea, the inspiration, and what I built" /></div>
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn btn-gold btn-block" disabled={busy}>{busy ? 'Saving…' : 'Pin to my profile'}</button>
      </form>
    </div>
  )
}

function NextStep({ items, openNext, isMe, onChanged, toast }: { items: DecisionV[]; openNext: DecisionV[]; isMe: boolean; onChanged: () => void; toast: (t: string) => void }) {
  const [adding, setAdding] = useState(false)
  const latest = openNext.length ? openNext[openNext.length - 1] : null
  const leader = (d: DecisionV) => { const top = [...d.options].sort((a, b) => b.votes - a.votes)[0]; return d.totalVotes && top ? top.label : null }
  return (
    <>
      <div className="section-head"><h2 className="serif">What Happens Next</h2>{isMe && <button className="btn btn-ghost btn-small" onClick={() => setAdding((x) => !x)}>{adding ? 'Cancel' : 'Ask the community'}</button>}</div>
      <p className="hint" style={{ marginBottom: 8 }}>The next step of the journey, posed as a question. The community votes, the decision is shown on the path, and when the step happens it lands on the path as the next moment. The creator keeps the final say.</p>
      {adding && isMe && <DecisionForm onDone={() => { setAdding(false); onChanged() }} toast={toast} />}
      {latest ? (
        <div className="next-now">
          <span className="dp-path-label">Next step · Day {latest.day}</span>
          <p className="dp-q">{latest.question}</p>
          <p className="meta">{latest.totalVotes} {latest.totalVotes === 1 ? 'vote' : 'votes'}{leader(latest) ? ' · Community leaning: ' + leader(latest) : ''} · {latest.open ? 'Voting open' : 'Voting closed'}</p>
          <button className="btn btn-ghost btn-small" onClick={() => document.getElementById('dp-' + latest.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>See it on the path</button>
        </div>
      ) : !adding && <p className="hint">{items.length ? 'Every next step so far has happened and is on the path.' : isMe ? 'Ask the community what your next step should be.' : 'No next step has been asked yet.'}</p>}
    </>
  )
}

function Milestones({ items, isMe, onChanged, toast }: { items: MilestoneV[]; isMe: boolean; onChanged: () => void; toast: (t: string) => void }) {
  const [title, setTitle] = useState('')
  if (!isMe && items.length === 0) return null
  const add = async (e: React.FormEvent) => { e.preventDefault(); try { await api('/api/milestones', json({ title })); setTitle(''); onChanged() } catch (e) { toast((e as Error).message) } }
  const toggle = async (m: MilestoneV) => { try { await api('/api/milestones/' + m.id, json({ reached: !m.reached }, 'PATCH')); onChanged() } catch (e) { toast((e as Error).message) } }
  return (
    <section className="panel">
      <div className="section-head"><h2 className="serif">Milestones</h2><p>{items.filter((m) => m.reached).length} of {items.length} reached</p></div>
      {items.length === 0 && <p className="hint">Add milestones for your goal. Mark one reached when you capture the moment it happens.</p>}
      <ul className="ms-list">
        {items.map((m) => (
          <li key={m.id} className={m.reached ? 'reached' : ''}>
            <span className="ms-dot" aria-hidden="true">{m.reached ? I.check : null}</span>
            <span className="ms-title">{m.title}</span>
            <span className="ms-day">{m.reached ? (m.reachedDay ? 'Day ' + m.reachedDay : 'Reached') : 'Ahead'}</span>
            {isMe && <button className="btn btn-ghost btn-small" onClick={() => toggle(m)}>{m.reached ? 'Undo' : 'Mark reached'}</button>}
          </li>
        ))}
      </ul>
      {isMe && (
        <form className="inline-form" onSubmit={add}>
          <input aria-label="New milestone" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a milestone" maxLength={80} />
          <button className="btn btn-gold btn-small">Add</button>
        </form>
      )}
    </section>
  )
}

function Opportunities({ items, isMe, isSeed, onHelp, onChanged, toast }: { items: OppV[]; isMe: boolean; isSeed: boolean; onHelp: (o: OppV) => void; onChanged: () => void; toast: (t: string) => void }) {
  const [kind, setKind] = useState('collaborators')
  const [text, setText] = useState('')
  if (!isMe && items.length === 0) return null
  const add = async (e: React.FormEvent) => { e.preventDefault(); try { await api('/api/opportunities', json({ kind, text })); setText(''); onChanged() } catch (e) { toast((e as Error).message) } }
  const toggle = async (o: OppV) => { try { await api('/api/opportunities/' + o.id, json({ open: !o.open }, 'PATCH')); onChanged() } catch (e) { toast((e as Error).message) } }
  return (
    <section className="panel">
      <div className="section-head"><h2 className="serif">Open to</h2><p>Meaningful opportunities</p></div>
      {items.length === 0 && <p className="hint">Share what you are open to: collaborators, mentors, early customers, feedback or a gig.</p>}
      <div className="opp-list">
        {items.map((o) => (
          <div key={o.id} className={'opp' + (o.open ? '' : ' closed')}>
            <span className="opp-kind">{OPP_LABEL[o.kind] ?? o.kind}{!o.open ? ' · closed' : ''}</span>
            <p>{o.text}</p>
            <div className="card-actions">
              {!isMe && o.open && <button className="btn btn-gold btn-small" onClick={() => onHelp(o)}>I can help</button>}
              {isMe && <span className="meta">{o.helpCount} {o.helpCount === 1 ? 'offer' : 'offers'} to help</span>}
              {isMe && <button className="btn btn-ghost btn-small" onClick={() => toggle(o)}>{o.open ? 'Close' : 'Reopen'}</button>}
            </div>
          </div>
        ))}
      </div>
      {isMe && (
        <form className="opp-form" onSubmit={add}>
          <select aria-label="Open to" value={kind} onChange={(e) => setKind(e.target.value)}>
            {Object.entries(OPP_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input aria-label="Opportunity details" value={text} onChange={(e) => setText(e.target.value)} placeholder="What are you open to?" maxLength={200} />
          <button className="btn btn-gold btn-small">Post</button>
        </form>
      )}
      {isSeed && !isMe && items.length > 0 && <p className="hint" style={{ marginTop: 8 }}>Example journey.</p>}
    </section>
  )
}

function HelpSheet({ opp, onClose, onDone }: { opp: OppV; onClose: () => void; onDone: () => void }) {
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('')
    try { await api('/api/help', json({ opportunityId: opp.id, note })); onDone() } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <div className="overlay" onClick={onClose}>
      <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={send} aria-label="I can help">
        <div className="sheet-head"><h2 className="serif">I can help</h2><button type="button" className="iconbtn" aria-label="Close" onClick={onClose}>{I.close}</button></div>
        <p className="target-note">{OPP_LABEL[opp.kind] ?? opp.kind}: {opp.text}</p>
        <div className="field"><label htmlFor="kv-note">Your short note</label><textarea id="kv-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Say how you can help and how to reach you." /></div>
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn btn-gold btn-block" disabled={busy}>{busy ? 'Sending…' : 'Send note'}</button>
      </form>
    </div>
  )
}

function Inbox({ go, me, onAuth, onRead }: { go: (h: string) => void; me: UserV | null; onAuth: () => void; onRead: () => void }) {
  const [notes, setNotes] = useState<InboxNote[] | null>(null)
  useEffect(() => {
    if (!me) return
    api('/api/inbox').then((d) => { setNotes(d.notes); if (d.unread) api('/api/inbox', { method: 'POST' }).then(onRead).catch(() => undefined) }).catch(() => setNotes([]))
  }, [me, onRead])
  if (!me) return <div className="empty">Sign in to see your inbox. <button className="btn btn-gold btn-small" onClick={onAuth}>Sign in</button></div>
  return (
    <>
      <div className="section-head"><h2 className="serif">Inbox</h2><p>People who can help</p></div>
      {notes === null && <div className="loading">Loading…</div>}
      {notes && notes.length === 0 && <div className="empty">No notes yet. When someone taps “I can help” on one of your opportunities, their note shows up here.</div>}
      <div className="jlist">
        {notes?.map((n) => (
          <div key={n.id} className="note">
            <div className="note-head">
              {n.from ? <><Avatar name={n.from.name} src={n.from.avatar} size="sm" /><button className="namelink" onClick={() => go('#/journey/' + n.from!.id)}><span className="nm">{n.from.name}</span><span className="bd">{n.from.building}</span></button></> : <span>Someone</span>}
              <span className="meta">{fmtDate(n.createdAt)}</span>
            </div>
            {n.opportunity && <span className="opp-kind">{OPP_LABEL[n.opportunity.kind] ?? n.opportunity.kind}: {n.opportunity.text}</span>}
            <p className="caption">{n.note}</p>
          </div>
        ))}
      </div>
    </>
  )
}

function EditSheet({ u, onClose, onDone }: { u: UserV; onClose: () => void; onDone: (u: UserV) => void }) {
  const [name, setName] = useState(u.name)
  const [bio, setBio] = useState(u.bio || '')
  const [building, setBuilding] = useState(u.building)
  const [goal, setGoal] = useState(u.goal)
  const [kind, setKind] = useState(u.kind || '')
  const [inspiration, setInspiration] = useState(u.inspiration || '')
  const [links, setLinks] = useState<{ label: string; url: string }[]>(u.links && u.links.length ? u.links : [{ label: '', url: '' }])
  const [avatar, setAvatar] = useState<string | null>(u.avatar)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const upload = async (f: File | undefined) => {
    if (!f) return
    setBusy(true); setErr('')
    try { const fd = new FormData(); fd.set('file', f); const d = await api('/api/me/avatar', { method: 'POST', body: fd }); setAvatar(d.user.avatar) } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  const removePhoto = async () => { try { const d = await api('/api/me/avatar', { method: 'DELETE' }); setAvatar(d.user.avatar) } catch (e) { setErr((e as Error).message) } }
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('')
    try { const d = await api('/api/me', json({ name, bio, building, goal, kind, inspiration, links: links.filter((l) => l.url.trim()) }, 'PATCH')); onDone(d.user) } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <div className="overlay" onClick={onClose}>
      <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={save} aria-label="Edit profile">
        <div className="sheet-head"><h2 className="serif">Edit profile</h2><button type="button" className="iconbtn" aria-label="Close" onClick={onClose}>{I.close}</button></div>
        <div className="avatar-edit">
          <Avatar name={name || u.name} src={avatar} size="xl" />
          <div className="avatar-edit-actions">
            <button type="button" className="btn btn-gold btn-small" onClick={() => fileRef.current?.click()} disabled={busy}>{avatar ? 'Change photo' : 'Upload photo'}</button>
            {avatar && <button type="button" className="btn btn-ghost btn-small" onClick={removePhoto}>Remove photo</button>}
            <input ref={fileRef} className="hidden-input" type="file" accept="image/*" aria-label="Avatar photo" onChange={(e) => upload(e.target.files?.[0])} />
          </div>
        </div>
        <div className="field"><label htmlFor="kv-en">Name</label><input id="kv-en" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoCapitalize="words" autoCorrect="off" spellCheck={false} /></div>
        <div className="field"><label htmlFor="kv-ebio">Short bio</label><textarea id="kv-ebio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={240} placeholder="A few words about you" style={{ minHeight: 80 }} /></div>
        <div className="field"><label htmlFor="kv-eb">What are you building?</label><input id="kv-eb" value={building} onChange={(e) => setBuilding(e.target.value)} maxLength={120} /></div>
        <div className="field">
          <span className="label" id="kv-ekind-l">I am a</span>
          <div className="kindpick" role="radiogroup" aria-labelledby="kv-ekind-l">
            {PERSON_KINDS.map((k) => <button type="button" key={k} role="radio" aria-checked={kind === k} className={kind === k ? 'on' : ''} onClick={() => setKind(kind === k ? '' : k)}>{k}</button>)}
          </div>
        </div>
        <div className="field"><label htmlFor="kv-eg">Your journey goal</label><input id="kv-eg" value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={100} placeholder="e.g. Open my first bakery" /></div>
        <div className="field"><label htmlFor="kv-einsp">The inspiration behind what you are building (The Back End)</label><textarea id="kv-einsp" value={inspiration} onChange={(e) => setInspiration(e.target.value)} maxLength={600} placeholder="In your own words" style={{ minHeight: 80 }} /></div>
        <div className="field">
          <span className="label">Where the work lives (product or page links, up to 5)</span>
          {links.map((l, i) => (
            <div className="link-row" key={i}>
              <input aria-label={'Link ' + (i + 1) + ' name'} value={l.label} onChange={(e) => setLinks(links.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))} maxLength={60} placeholder="Name, e.g. My bakery" />
              <input aria-label={'Link ' + (i + 1) + ' address'} value={l.url} onChange={(e) => setLinks(links.map((x, k) => (k === i ? { ...x, url: e.target.value } : x)))} maxLength={300} placeholder="https://" inputMode="url" autoCapitalize="off" />
            </div>
          ))}
          {links.length < 5 && <button type="button" className="btn btn-ghost btn-small" style={{ alignSelf: 'flex-start' }} onClick={() => setLinks([...links, { label: '', url: '' }])}>Add a link</button>}
        </div>
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn btn-gold btn-block" disabled={busy}>Save profile</button>
      </form>
    </div>
  )
}

function CaptureSheet({ me, target, onClose, onDone }: { me: UserV; target: { journeyId?: string; journeyName?: string; decisionId?: string }; onClose: () => void; onDone: (journeyId: string) => void }) {
  const community = !!target.journeyId && target.journeyId !== me.id
  const journeyId = community ? target.journeyId! : me.id
  const [kind, setKind] = useState<Kind>('clipper')
  const [caption, setCaption] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string>('')
  const [milestoneId, setMilestoneId] = useState('')
  const [firstType, setFirstType] = useState('')
  const [decisionId, setDecisionId] = useState(target.decisionId ?? '')
  const [openDecisions, setOpenDecisions] = useState<DecisionV[]>([])
  const [milestones, setMilestones] = useState<MilestoneV[]>([])
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const camVideo = useRef<HTMLInputElement>(null)
  const upVideo = useRef<HTMLInputElement>(null)
  const camPhoto = useRef<HTMLInputElement>(null)
  const upPhoto = useRef<HTMLInputElement>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const stream = useRef<MediaStream | null>(null)
  const live = useRef<HTMLVideoElement>(null)
  const [recording, setRecording] = useState(false)
  const [recSecs, setRecSecs] = useState(0)

  useEffect(() => {
    if (!community) api('/api/journeys/' + me.id).then((d: JourneyV) => setOpenDecisions((d.decisions ?? []).filter((x) => !x.resolvedMomentId))).catch(() => undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [community, me.id])
  useEffect(() => {
    if (!community) api('/api/journeys/' + me.id).then((d: JourneyV) => setMilestones(d.milestones.filter((m) => !m.reached))).catch(() => undefined)
  }, [community, me.id])
  useEffect(() => () => { stream.current?.getTracks().forEach((t) => t.stop()); if (preview) URL.revokeObjectURL(preview) }, [preview])

  const pick = (f: File | null | undefined) => {
    if (!f) return
    setFile(f); setPreview(URL.createObjectURL(f)); setErr('')
  }

  const canRecordLive = typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
  const startLive = async () => {
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: true })
      if (live.current) { live.current.srcObject = stream.current; live.current.play().catch(() => undefined) }
      const mime = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || ''
      const chunks: Blob[] = []
      const rec = new MediaRecorder(stream.current, mime ? { mimeType: mime } : undefined)
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
      rec.onstop = () => {
        const type = (rec.mimeType || 'video/webm').split(';')[0]
        const blob = new Blob(chunks, { type })
        pick(new File([blob], 'clipper.' + (type.includes('mp4') ? 'mp4' : 'webm'), { type }))
        stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null
        setRecording(false)
      }
      recorder.current = rec
      rec.start()
      setRecording(true); setRecSecs(0)
      const started = Date.now()
      const timer = setInterval(() => {
        setRecSecs(Math.floor((Date.now() - started) / 1000))
        if (Date.now() - started > 60_000 && rec.state === 'recording') rec.stop()
        if (rec.state !== 'recording') clearInterval(timer)
      }, 500)
    } catch { camVideo.current?.click() }
  }
  const stopLive = () => { if (recorder.current?.state === 'recording') recorder.current.stop() }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    if (kind !== 'text' && !file) { setErr(kind === 'clipper' ? 'Record or upload a Clipper first' : 'Take or upload a photo first'); return }
    if (file && kind === 'clipper' && file.size > 25 * 1024 * 1024) { setErr('That Clipper is too large (25 MB max). Try a shorter clip.'); return }
    setBusy(true)
    try {
      const fd = new FormData()
      fd.set('kind', kind); fd.set('caption', caption); fd.set('journeyUserId', journeyId)
      if (file && kind !== 'text') fd.set('file', file)
      if (milestoneId && !community) fd.set('milestoneId', milestoneId)
      if (firstType && !community) fd.set('firstType', firstType)
      if (decisionId && !community) fd.set('decisionId', decisionId)
      await api('/api/moments', { method: 'POST', body: fd })
      onDone(journeyId)
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={submit} aria-label="Capture a moment">
        <div className="sheet-head"><h2 className="serif">{community ? 'Document this journey' : 'Capture a moment'}</h2><button type="button" className="iconbtn" aria-label="Close" onClick={onClose}>{I.close}</button></div>
        {community && <p className="target-note">Adding to {target.journeyName}’s journey. It will be labeled “Added by the community”.</p>}
        <div className="seg" role="tablist">
          <button type="button" role="tab" aria-selected={kind === 'clipper'} className={kind === 'clipper' ? 'on' : ''} onClick={() => { setKind('clipper'); setFile(null); setPreview('') }}>{I.video}Clipper</button>
          <button type="button" role="tab" aria-selected={kind === 'photo'} className={kind === 'photo' ? 'on' : ''} onClick={() => { setKind('photo'); setFile(null); setPreview('') }}>{I.photo}Photo</button>
          <button type="button" role="tab" aria-selected={kind === 'text'} className={kind === 'text' ? 'on' : ''} onClick={() => { setKind('text'); setFile(null); setPreview('') }}>{I.text}Text</button>
        </div>
        {kind === 'clipper' && <p className="hint" style={{ marginBottom: 10 }}>Clippers are the future of vlogs: short vertical videos that document a journey. Up to 60 seconds, 25 MB.</p>}
        {kind !== 'text' && (
          <>
            <div className="capture-actions">
              {kind === 'clipper' ? (
                <>
                  {canRecordLive && !recording && <button type="button" className="btn btn-gold" onClick={startLive}>Record Clipper</button>}
                  {recording && <button type="button" className="btn btn-gold" onClick={stopLive}>Stop · {recSecs}s</button>}
                  <button type="button" className="btn btn-ghost" onClick={() => camVideo.current?.click()}>Camera</button>
                  <button type="button" className="btn btn-ghost" onClick={() => upVideo.current?.click()}>Upload video</button>
                </>
              ) : (
                <>
                  <button type="button" className="btn btn-gold" onClick={() => camPhoto.current?.click()}>Take photo</button>
                  <button type="button" className="btn btn-ghost" onClick={() => upPhoto.current?.click()}>Upload photo</button>
                </>
              )}
            </div>
            <input ref={camVideo} className="hidden-input" type="file" accept="video/*" capture="environment" onChange={(e) => pick(e.target.files?.[0])} />
            <input ref={upVideo} className="hidden-input" type="file" accept="video/*" onChange={(e) => pick(e.target.files?.[0])} />
            <input ref={camPhoto} className="hidden-input" type="file" accept="image/*" capture="environment" onChange={(e) => pick(e.target.files?.[0])} />
            <input ref={upPhoto} className="hidden-input" type="file" accept="image/*" onChange={(e) => pick(e.target.files?.[0])} />
            {recording && <div className="preview"><video ref={live} muted playsInline /></div>}
            {preview && !recording && <div className="preview">{kind === 'clipper' ? <video src={preview} controls playsInline /> : <img src={preview} alt="Preview" />}</div>}
          </>
        )}
        <div className="field">
          <label htmlFor="kv-cap">{kind === 'text' ? 'Your digital moment' : 'Caption'}</label>
          <textarea id="kv-cap" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={500} placeholder={kind === 'text' ? 'What happened on the path today?' : 'Say what this moment is'} />
        </div>
        {!community && milestones.length > 0 && (
          <div className="field">
            <label htmlFor="kv-ms">Does this moment reach a milestone?</label>
            <select id="kv-ms" value={milestoneId} onChange={(e) => setMilestoneId(e.target.value)}>
              <option value="">No milestone</option>
              {milestones.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </select>
          </div>
        )}
        {!community && (
          <div className="field">
            <label htmlFor="kv-first">Tag a Firsts milestone (optional)</label>
            <select id="kv-first" value={firstType} onChange={(e) => setFirstType(e.target.value)}>
              <option value="">No Firsts tag</option>
              {FIRST_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        )}
        {err && <p className="error" role="alert">{err}</p>}
        {!community && openDecisions.length > 0 && (
          <div className="field">
            <label htmlFor="kv-dec">Is this what happened next after a decision? (optional)</label>
            <select id="kv-dec" value={decisionId} onChange={(e) => setDecisionId(e.target.value)}>
              <option value="">No, a new moment</option>
              {openDecisions.map((d) => <option key={d.id} value={d.id}>{d.question}</option>)}
            </select>
          </div>
        )}
        <button className="btn btn-gold btn-block" disabled={busy || recording}>{busy ? 'Posting…' : community ? 'Add to their journey' : 'Add to my journey'}</button>
      </form>
    </div>
  )
}

function ContributorCard({ u }: { u: UserV }) {
  const c = u.contributor
  if (!c) return null
  return (
    <div className="contrib">
      <div className="contrib-head"><b>KEEVARA Contributor</b><span className="contrib-count">{c.count}</span></div>
      <p className="meta">{c.communityMoments} community {c.communityMoments === 1 ? 'moment' : 'moments'} · {c.votes} {c.votes === 1 ? 'vote' : 'votes'} · {c.suggestions} {c.suggestions === 1 ? 'suggestion' : 'suggestions'} · {c.helpOffers} {c.helpOffers === 1 ? 'offer' : 'offers'} to help</p>
      {c.badges.length > 0 ? <div className="badges">{c.badges.map((b) => <span key={b} className="badge">★ {b}</span>)}</div> : <p className="meta">Contribute to someone’s journey, vote, suggest or offer help to earn recognition badges.</p>}
    </div>
  )
}

function FirstsPath({ items, goal }: { items: FirstV[]; goal: string }) {
  const reached = items.filter((f) => f.reached).length
  return (
    <section className="panel">
      <div className="section-head"><h2 className="serif">Firsts</h2><p>{reached} of {items.length} reached</p></div>
      <p className="hint" style={{ marginBottom: 8 }}>{goal ? 'Progress path toward: ' + goal : 'The progress path from the first idea to launch.'}</p>
      <ol className="firsts">
        {items.map((f) => (
          <li key={f.type} className={f.reached ? 'reached' : ''}>
            <span className="first-dot" aria-hidden="true">{f.reached ? I.check : null}</span>
            <span className="first-name">{f.type}</span>
            <span className="first-day">{f.reached ? 'Day ' + f.day : 'Ahead'}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function DecisionPoints({ items, journeyId, me, isMe, onAuth, onChanged, toast }: { items: DecisionV[]; journeyId: string; me: UserV | null; isMe: boolean; onAuth: () => void; onChanged: () => void; toast: (t: string) => void }) {
  const [adding, setAdding] = useState(false)
  if (!isMe && items.length === 0) return null
  return (
    <section className="panel">
      <div className="section-head"><h2 className="serif">Decision Points</h2>{isMe && <button className="btn btn-ghost btn-small" onClick={() => setAdding((x) => !x)}>{adding ? 'Cancel' : 'New decision point'}</button>}</div>
      <p className="hint" style={{ marginBottom: 8 }}>The community can vote and suggest. The creator keeps the final say.</p>
      {adding && isMe && <DecisionForm onDone={() => { setAdding(false); onChanged() }} toast={toast} />}
      {items.length === 0 && !adding && <p className="hint">Ask the community a question with 2–4 options.</p>}
      <div className="dp-list">
        {items.map((d) => <DecisionCard key={d.id} d={d} me={me} isMe={isMe} onAuth={onAuth} onChanged={onChanged} toast={toast} />)}
      </div>
    </section>
  )
}

function DecisionForm({ onDone, toast }: { onDone: () => void; toast: (t: string) => void }) {
  const [q, setQ] = useState('')
  const [opts, setOpts] = useState(['', ''])
  const [deadline, setDeadline] = useState('')
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try { await api('/api/decisions', json({ question: q, options: opts, closesAt: deadline ? new Date(deadline).toISOString() : null })); onDone() } catch (e) { toast((e as Error).message) }
  }
  return (
    <form className="dp-form" onSubmit={submit} aria-label="New decision point">
      <div className="field"><label htmlFor="dp-q">Question</label><input id="dp-q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={200} placeholder="e.g. Which logo should I launch with?" /></div>
      {opts.map((o, i) => (
        <div className="field" key={i}><label htmlFor={'dp-o' + i}>Option {i + 1}</label><input id={'dp-o' + i} value={o} onChange={(e) => setOpts(opts.map((x, k) => (k === i ? e.target.value : x)))} maxLength={80} /></div>
      ))}
      {opts.length < 4 && <button type="button" className="btn btn-ghost btn-small" onClick={() => setOpts([...opts, ''])}>Add option</button>}
      <div className="field" style={{ marginTop: 10 }}><label htmlFor="dp-dl">Deadline (optional)</label><input id="dp-dl" type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></div>
      <button className="btn btn-gold btn-block">Post decision point</button>
    </form>
  )
}

function DecisionCard({ d, me, isMe, onAuth, onChanged, toast }: { d: DecisionV; me: UserV | null; isMe: boolean; onAuth: () => void; onChanged: () => void; toast: (t: string) => void }) {
  const [sugg, setSugg] = useState('')
  const vote = async (i: number) => {
    if (!me) return onAuth()
    try { await api('/api/decisions/' + d.id + '/vote', json({ option: i })); onChanged() } catch (e) { toast((e as Error).message) }
  }
  const suggest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!me) return onAuth()
    try { await api('/api/decisions/' + d.id + '/suggest', json({ text: sugg })); setSugg(''); onChanged(); toast('Suggestion added') } catch (e) { toast((e as Error).message) }
  }
  const close = async () => { try { await api('/api/decisions/' + d.id + '/close', { method: 'POST' }); onChanged() } catch (e) { toast((e as Error).message) } }
  return (
    <div className={'dp' + (d.open ? '' : ' closed')}>
      <div className="dp-head"><span className={'dp-status' + (d.open ? ' open' : '')}>{d.open ? 'Open' : 'Closed'}</span>{d.closesAt && d.open && <span className="meta">Closes {new Date(d.closesAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>}</div>
      <p className="dp-q">{d.question}</p>
      <div className="dp-opts">
        {d.options.map((o, i) => {
          const pct = d.totalVotes ? Math.round((o.votes / d.totalVotes) * 100) : 0
          return (
            <button key={i} className={'dp-opt' + (d.myVote === i ? ' mine' : '')} disabled={!d.open} onClick={() => vote(i)} aria-pressed={d.myVote === i}>
              <i style={{ width: pct + '%' }} />
              <span className="dp-label">{o.label}{d.myVote === i ? ' ✓' : ''}</span>
              <span className="dp-votes">{o.votes} · {pct}%</span>
            </button>
          )
        })}
      </div>
      {d.voters && d.voters.length > 0 && <div className="voters" aria-label="Voters">{d.voters.map((v) => <Avatar key={v.id} name={v.name} src={v.avatar} size="xs" />)}<span className="meta">voted</span></div>}
      <p className="meta">{d.totalVotes} {d.totalVotes === 1 ? 'vote' : 'votes'}{d.open && !isMe ? ' · Tap an option to vote (one vote per account)' : ''}</p>
      {d.suggestions.length > 0 && (
        <ul className="dp-sugg">{d.suggestions.map((x) => <li key={x.id}><Avatar name={x.author.name} src={x.author.avatar} size="xs" /><b>{x.author.name}</b> {x.text}</li>)}</ul>
      )}
      {d.open && !isMe && (
        <form className="inline-form" onSubmit={suggest}>
          <input aria-label="Your suggestion" value={sugg} onChange={(e) => setSugg(e.target.value)} placeholder="Add a suggestion" maxLength={500} />
          <button className="btn btn-ghost btn-small">Suggest</button>
        </form>
      )}
      <p className="final-say">The creator keeps the final say.</p>
      {isMe && d.open && <button className="btn btn-ghost btn-small" style={{ alignSelf: 'flex-start' }} onClick={close}>Close voting</button>}
    </div>
  )
}

function OnboardSheet({ u, onClose, onCapture }: { u: UserV; onClose: () => void; onCapture: () => void }) {
  return (
    <div className="overlay">
      <div className="sheet" role="dialog" aria-label="The Open Door">
        <div className="sheet-head"><h2 className="serif">Welcome home, {u.name.split(' ')[0]}</h2></div>
        <p className="eyebrow" style={{ display: 'block', marginBottom: 8 }}>The Open Door</p>
        <p className="caption">Your journey starts today, at <b>Day 1</b>. Anyone can start a journey here. There is no follower requirement, no audience to build first, and no need to arrive with a finished success.</p>
        <p className="hint" style={{ margin: '10px 0 16px' }}>Capture your first digital moment now, add milestones for your goal, or share what you are open to on your profile.</p>
        <button className="btn btn-gold btn-block" onClick={onCapture}>Capture my Day 1 moment</button>
        <button className="btn btn-ghost btn-block" style={{ marginTop: 10 }} onClick={onClose}>Go to my journey</button>
      </div>
    </div>
  )
}

function Vision() {
  return (
    <div className="vision-embed">
      <iframe src="/vision" title="KEEVARA Vision" />
      <a className="btn btn-ghost btn-small" href="/vision" target="_blank" rel="noreferrer">Open the Vision page full screen</a>
    </div>
  )
}
