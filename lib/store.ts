// KEEVARA store: accounts, sessions, journeys, moments, follows. Persisted as one JSON snapshot in Supabase (schema keevara).
import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } from 'node:crypto'
import { loadState, saveState, hasDb } from './db'
import { SEED_USERS, SEED_MOMENTS, SEED_FOLLOWS, SEED_MILESTONES, SEED_OPPORTUNITIES, SEED_DECISIONS, SEED_FIRSTS, SEED_PROFILES, SEED_DECISION_OUTCOMES, type OpportunityKind } from './seed'

export class AppError extends Error { status: number; constructor(msg: string, status = 400) { super(msg); this.status = status } }

export type MomentKind = 'clipper' | 'photo' | 'text'
export interface User {
  id: string; name: string; nameKey: string; building: string; passHash: string | null; salt: string | null
  journeyStart: string; createdAt: string; isSeed: boolean; hue: number; goal?: string; bio?: string; avatar?: string | null
  kind?: PersonKind | ''; inspiration?: string; links?: ProfileLink[]; origin?: OriginStory | null
}
export type PersonKind = 'Founder' | 'Creator' | 'Builder'
export const PERSON_KINDS: PersonKind[] = ['Founder', 'Creator', 'Builder']
export interface ProfileLink { label: string; url: string }
export interface OriginStory { media: string; caption: string; createdAt: string }
export interface Moment {
  id: string; journeyUserId: string; authorId: string; kind: MomentKind; caption: string
  media: string | null; poster: string | null; day: number; createdAt: string; community: boolean; isSeed: boolean; milestoneId?: string | null; firstType?: string | null; decisionId?: string | null
}
export interface Milestone { id: string; userId: string; title: string; reachedMomentId: string | null; reachedDay: number | null; createdAt: string; isSeed: boolean }
export const OPPORTUNITY_KINDS: OpportunityKind[] = ['collaborators', 'mentors', 'customers', 'feedback', 'gig']
export interface Opportunity { id: string; userId: string; kind: OpportunityKind; text: string; open: boolean; createdAt: string; isSeed: boolean }
export interface HelpNote { id: string; opportunityId: string; toUserId: string; fromUserId: string; note: string; createdAt: string; read: boolean; isSeed: boolean }
export interface Session { tokenHash: string; userId: string; expires: number }
export interface Follow { followerId: string; followeeId: string; createdAt: string }
interface State { version: number; seeded: boolean; users: User[]; moments: Moment[]; sessions: Session[]; follows: Follow[]; milestones: Milestone[]; opportunities: Opportunity[]; helpNotes: HelpNote[]; progressSeeded?: boolean; decisions: Decision[]; votes: Vote[]; suggestions: Suggestion[]; featuresSeeded?: boolean; profilesSeeded?: boolean }
export const FIRST_TYPES = ['First idea', 'First attempt', 'First prototype', 'First website', 'First app', 'First customer', 'First breakthrough', 'Funding', 'Partnership', 'Launch'] as const
export interface Decision { resolvedMomentId?: string | null; id: string; userId: string; question: string; options: string[]; closesAt: string | null; closed: boolean; createdAt: string; isSeed: boolean }
export interface Vote { decisionId: string; userId: string; option: number; createdAt: string }
export interface Suggestion { id: string; decisionId: string; userId: string; text: string; createdAt: string }

const g = globalThis as unknown as { __kvState?: State; __kvReady?: Promise<void>; __kvChain?: Promise<unknown> }
const DAY = 86_400_000

export const hideSeed = () => process.env.KEEVARA_HIDE_SEED === '1'

function empty(): State { return { version: 1, seeded: false, users: [], moments: [], sessions: [], follows: [], milestones: [], opportunities: [], helpNotes: [], decisions: [], votes: [], suggestions: [] } }

function addSeed(s: State) {
  if (s.seeded) return
  const now = Date.now()
  const ids = new Map<string, string>()
  for (const u of SEED_USERS) {
    const id = 'seed-' + u.key
    ids.set(u.key, id)
    if (s.users.some((x) => x.id === id)) continue
    s.users.push({
      id, name: u.name, nameKey: nameKey(u.name), building: u.building, passHash: null, salt: null,
      goal: u.goal,
      journeyStart: new Date(now - (u.dayNow - 1) * DAY - 3_600_000).toISOString(), createdAt: new Date(now - (u.dayNow - 1) * DAY).toISOString(),
      isSeed: true, hue: u.hue,
    })
  }
  for (const m of SEED_MOMENTS) {
    const owner = s.users.find((x) => x.id === ids.get(m.journey))!
    const author = ids.get(m.author ?? m.journey)!
    const id = 'seedm-' + m.journey + '-' + m.day + '-' + (m.author ?? 'self')
    if (s.moments.some((x) => x.id === id)) continue
    const created = new Date(Date.parse(owner.journeyStart) + (m.day - 1) * DAY + 10 * 3_600_000).toISOString()
    s.moments.push({ id, journeyUserId: owner.id, authorId: author, kind: m.kind, caption: m.caption, media: m.art ? '/seed/' + m.art + '.svg' : null, poster: null, day: m.day, createdAt: created, community: author !== owner.id, isSeed: true })
  }
  for (const [a, b] of SEED_FOLLOWS) {
    const followerId = ids.get(a)!, followeeId = ids.get(b)!
    if (!s.follows.some((f) => f.followerId === followerId && f.followeeId === followeeId)) s.follows.push({ followerId, followeeId, createdAt: new Date(now).toISOString() })
  }
  s.seeded = true
}

/** Goals, milestones and opportunities for the example journeys. Safe to run on a state seeded before these existed. */
function addSeedProgress(s: State) {
  if (s.progressSeeded) return
  const now = new Date().toISOString()
  for (const u of SEED_USERS) {
    const su = s.users.find((x) => x.id === 'seed-' + u.key)
    if (su && !su.goal) su.goal = u.goal
  }
  SEED_MILESTONES.forEach((m, i) => {
    const id = 'seedms-' + m.journey + '-' + i
    if (s.milestones.some((x) => x.id === id)) return
    const uid = 'seed-' + m.journey
    let reachedMomentId: string | null = null
    if (m.reachedDay != null) {
      const mom = s.moments.find((x) => x.journeyUserId === uid && x.day === m.reachedDay && x.isSeed)
      reachedMomentId = mom?.id ?? null
      if (mom) mom.milestoneId = id
    }
    s.milestones.push({ id, userId: uid, title: m.title, reachedMomentId, reachedDay: m.reachedDay, createdAt: now, isSeed: true })
  })
  SEED_OPPORTUNITIES.forEach((o, i) => {
    const id = 'seedop-' + o.journey + '-' + i
    if (!s.opportunities.some((x) => x.id === id)) s.opportunities.push({ id, userId: 'seed-' + o.journey, kind: o.kind, text: o.text, open: true, createdAt: now, isSeed: true })
  })
  s.progressSeeded = true
}

export async function ready() {
  if (g.__kvState) return g.__kvState
  g.__kvReady ??= (async () => {
    const loaded = (await loadState()) as State | null
    const s = loaded && Array.isArray(loaded.users) ? loaded : empty()
    s.sessions ??= []; s.follows ??= []; s.moments ??= []
    s.milestones ??= []; s.opportunities ??= []; s.helpNotes ??= []
    s.decisions ??= []; s.votes ??= []; s.suggestions ??= []
    const before = s.seeded && s.progressSeeded && s.featuresSeeded && s.profilesSeeded
    addSeed(s)
    addSeedProgress(s)
    addSeedFeatures(s)
    addSeedProfiles(s)
    g.__kvState = s
    if (!before && hasDb()) await saveState(s)
  })().catch((e) => { g.__kvReady = undefined; throw e })
  await g.__kvReady
  return g.__kvState!
}

async function persist() { if (g.__kvState) await saveState(g.__kvState) }

/** Serialize writes so concurrent requests don't interleave save snapshots. */
export function write<T>(fn: (s: State) => Promise<T> | T): Promise<T> {
  const run = async () => { const s = await ready(); const r = await fn(s); await persist(); return r }
  const next = (g.__kvChain ?? Promise.resolve()).then(run, run)
  g.__kvChain = next.catch(() => undefined)
  return next
}

/** Decision points and Firsts tags for the example journeys. Idempotent. */
function addSeedFeatures(s: State) {
  if (s.featuresSeeded) return
  SEED_DECISIONS.forEach((d, i) => {
    const id = 'seeddp-' + d.journey + '-' + i
    if (s.decisions.some((x) => x.id === id)) return
    const owner = s.users.find((u) => u.id === 'seed-' + d.journey)!
    const createdAt = new Date(Date.parse(owner.journeyStart) + (d.day - 1) * DAY + 12 * 3_600_000).toISOString()
    s.decisions.push({ id, userId: owner.id, question: d.question, options: d.options, closesAt: null, closed: !!d.closed, createdAt, isSeed: true })
    for (const [voter, opt] of d.votes ?? []) {
      const vid = 'seed-' + voter
      if (!s.votes.some((v) => v.decisionId === id && v.userId === vid)) s.votes.push({ decisionId: id, userId: vid, option: opt, createdAt })
    }
    for (const [who, text] of d.suggestions ?? []) {
      const sid = 'seedsg-' + id + '-' + who
      if (!s.suggestions.some((x) => x.id === sid)) s.suggestions.push({ id: sid, decisionId: id, userId: 'seed-' + who, text, createdAt })
    }
  })
  for (const f of SEED_FIRSTS) {
    const mom = s.moments.find((x) => x.journeyUserId === 'seed-' + f.journey && x.day === f.day && x.isSeed && !x.community)
    if (mom && !mom.firstType) mom.firstType = f.first
  }
  for (const key of ['maya', 'sam', 'imani', 'lena', 'theo']) {
    const su = s.users.find((x) => x.id === 'seed-' + key)
    if (su && !su.avatar) su.avatar = '/avatars/' + key + '.svg'
  }
  s.featuresSeeded = true
}

/** Person profile sections for example journeys. Idempotent, separate flag so already-seeded states get them too. */
function addSeedProfiles(s: State) {
  if (s.profilesSeeded) return
  for (const p of SEED_PROFILES) {
    const su = s.users.find((x) => x.id === 'seed-' + p.key)
    if (!su) continue
    if (!su.kind) su.kind = p.kind
    if (!su.inspiration) su.inspiration = p.inspiration
    if (!su.links) su.links = p.links
    if (!su.origin) su.origin = { media: '/seed/' + p.originArt + '.svg', caption: p.originCaption, createdAt: su.journeyStart }
  }
  for (const o of SEED_DECISION_OUTCOMES) {
    const d = s.decisions.filter((x) => x.userId === 'seed-' + o.journey && x.isSeed)[o.decisionIndex]
    const m = s.moments.find((x) => x.journeyUserId === 'seed-' + o.journey && x.day === o.momentDay && x.isSeed && !x.community)
    if (d && m && !d.resolvedMomentId) { d.resolvedMomentId = m.id; m.decisionId = d.id }
  }
  s.profilesSeeded = true
}

// ---------- names & passwords ----------
/** Names keep every inner space. Only leading/trailing whitespace is trimmed, and runs of spaces collapse to one. */
export function cleanName(raw: unknown): string {
  if (typeof raw !== 'string') throw new AppError('Please enter your name')
  const n = raw.replace(/\s+/g, ' ').trim()
  if (n.length < 2) throw new AppError('Your name needs at least 2 characters')
  if (n.length > 40) throw new AppError('Your name can be up to 40 characters')
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .'’_-]*$/u.test(n)) throw new AppError('Use letters, numbers, spaces, dots, apostrophes or hyphens in your name')
  return n
}
const nameKey = (n: string) => n.replace(/\s+/g, ' ').trim().toLowerCase()

function hashPass(pass: string, salt: string) { return scryptSync(pass.normalize('NFKC'), salt, 64).toString('hex') }
function checkPassword(raw: unknown): string {
  if (typeof raw !== 'string' || raw.length < 8) throw new AppError('Your password needs at least 8 characters')
  if (raw.length > 200) throw new AppError('That password is too long')
  return raw
}
const tokenHash = (t: string) => createHash('sha256').update(t).digest('hex')

function newSession(s: State, userId: string) {
  const token = randomBytes(32).toString('base64url')
  const now = Date.now()
  s.sessions = s.sessions.filter((x) => x.expires > now)
  s.sessions.push({ tokenHash: tokenHash(token), userId, expires: now + 60 * DAY })
  return token
}

const cleanText = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')

export function signUp(input: { name?: unknown; password?: unknown; building?: unknown; goal?: unknown; kind?: unknown }) {
  return write((s) => {
    const name = cleanName(input.name)
    const password = checkPassword(input.password)
    const building = typeof input.building === 'string' ? input.building.replace(/\s+/g, ' ').trim().slice(0, 120) : ''
    if (s.users.some((u) => u.nameKey === nameKey(name) && (!u.isSeed || !hideSeed()))) throw new AppError('That name is already on KEEVARA. Try signing in.', 409)
    const salt = randomBytes(16).toString('hex')
    const now = new Date().toISOString()
    const goal = cleanText(input.goal, 100)
    const kind = PERSON_KINDS.includes(input.kind as PersonKind) ? (input.kind as PersonKind) : ''
    const u: User = { id: randomUUID(), name, nameKey: nameKey(name), building, goal, passHash: hashPass(password, salt), salt, journeyStart: now, createdAt: now, isSeed: false, kind, hue: Math.floor(Math.random() * 360) }
    s.users.push(u)
    return { token: newSession(s, u.id), user: u }
  })
}

export function signIn(input: { name?: unknown; password?: unknown }) {
  return write((s) => {
    const name = typeof input.name === 'string' ? input.name : ''
    const password = typeof input.password === 'string' ? input.password : ''
    const u = s.users.find((x) => x.nameKey === nameKey(name) && x.passHash)
    const ok = !!u && !!u.salt && !!u.passHash && timingSafeEqual(Buffer.from(hashPass(password, u.salt), 'hex'), Buffer.from(u.passHash, 'hex'))
    if (!u || !ok) throw new AppError('That name and password do not match', 401)
    return { token: newSession(s, u.id), user: u }
  })
}

export function signOut(token: string | undefined) {
  if (!token) return Promise.resolve()
  return write((s) => { s.sessions = s.sessions.filter((x) => x.tokenHash !== tokenHash(token)) })
}

export async function userIdForSession(token: string | undefined) {
  if (!token) return null
  const s = await ready()
  const sess = s.sessions.find((x) => x.tokenHash === tokenHash(token) && x.expires > Date.now())
  return sess?.userId ?? null
}

// ---------- views ----------
const visible = (x: { isSeed: boolean }) => !(hideSeed() && x.isSeed)

/** Day of the path counted from the person's first moment (falls back to journey start when there are no moments yet). */
export function pathDay(s: State, u: User, now = Date.now()) {
  const own = s.moments.filter((m) => m.journeyUserId === u.id && !m.community && visible(m))
  const pool = own.length ? own : s.moments.filter((m) => m.journeyUserId === u.id && visible(m))
  if (!pool.length) return 1
  const firstDay = Math.max(1, Math.min(...pool.map((m) => m.day)))
  return Math.max(1, dayCount(u, now) - firstDay + 1)
}

export function dayCount(u: User, now = Date.now()) {
  return Math.max(1, Math.floor((now - Date.parse(u.journeyStart)) / DAY) + 1)
}

export function publicUser(s: State, u: User, viewerId: string | null) {
  const moments = s.moments.filter((m) => m.journeyUserId === u.id && visible(m))
  return {
    id: u.id, name: u.name, building: u.building, goal: u.goal ?? '', bio: u.bio ?? '', avatar: u.avatar ?? null, dayCount: dayCount(u),
    pathDay: pathDay(s, u), kind: u.kind ?? '', inspiration: u.inspiration ?? '', links: u.links ?? [], origin: u.origin ?? null,
    milestonesTotal: s.milestones.filter((x) => x.userId === u.id && visible(x)).length,
    milestonesReached: s.milestones.filter((x) => x.userId === u.id && visible(x) && x.reachedDay != null).length,
    openOpportunities: s.opportunities.filter((x) => x.userId === u.id && x.open && visible(x)).length,
    contributor: contributorStats(s, u.id), journeyStart: u.journeyStart, isSeed: u.isSeed, hue: u.hue,
    momentCount: moments.length,
    followers: s.follows.filter((f) => f.followeeId === u.id && visibleUser(s, f.followerId)).length,
    following: s.follows.filter((f) => f.followerId === u.id && visibleUser(s, f.followeeId)).length,
    isFollowing: !!viewerId && s.follows.some((f) => f.followerId === viewerId && f.followeeId === u.id),
    isMe: viewerId === u.id,
  }
}
/** Recognition only: counts of community contributions. No points-for-cash, no currency. */
export function contributorStats(s: State, id: string) {
  const communityMoments = s.moments.filter((m) => m.authorId === id && m.community && visible(m)).length
  const votes = s.votes.filter((v) => v.userId === id).length
  const suggestions = s.suggestions.filter((x) => x.userId === id).length
  const helpOffers = s.helpNotes.filter((h) => h.fromUserId === id).length
  const badges: string[] = []
  if (communityMoments >= 1) badges.push('Journey Documenter')
  if (votes >= 1) badges.push('Decision Voter')
  if (suggestions >= 1) badges.push('Idea Contributor')
  if (helpOffers >= 1) badges.push('Helping Hand')
  return { count: communityMoments + votes + suggestions + helpOffers, communityMoments, votes, suggestions, helpOffers, badges }
}
function visibleUser(s: State, id: string) { const u = s.users.find((x) => x.id === id); return !!u && visible(u) }

export function momentView(s: State, m: Moment, viewerId: string | null) {
  const owner = s.users.find((u) => u.id === m.journeyUserId)!
  const author = s.users.find((u) => u.id === m.authorId) ?? owner
  return {
    id: m.id, kind: m.kind, caption: m.caption, media: m.media, poster: m.poster, day: m.day, createdAt: m.createdAt,
    community: m.community, isSeed: m.isSeed,
    firstType: m.firstType ?? null,
    decisionId: m.decisionId ?? null,
    decisionQuestion: m.decisionId ? (s.decisions.find((d) => d.id === m.decisionId)?.question ?? null) : null,
    milestone: m.milestoneId ? (s.milestones.find((x) => x.id === m.milestoneId && x.reachedMomentId === m.id)?.title ?? null) : null,
    journey: { id: owner.id, name: owner.name, building: owner.building, hue: owner.hue, avatar: owner.avatar ?? null, dayCount: dayCount(owner) },
    author: { id: author.id, name: author.name, hue: author.hue, avatar: author.avatar ?? null },
    canDelete: !!viewerId && (viewerId === m.authorId || viewerId === m.journeyUserId) && !m.isSeed,
  }
}

export async function feed(viewerId: string | null) {
  const s = await ready()
  const ms = s.moments.filter((m) => visible(m) && visibleUser(s, m.journeyUserId) && visibleUser(s, m.authorId))
  ms.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  return ms.slice(0, 120).map((m) => momentView(s, m, viewerId))
}

export async function journeys(viewerId: string | null) {
  const s = await ready()
  return s.users.filter((u) => visible(u) && (u.id === viewerId || s.moments.some((m) => m.journeyUserId === u.id && visible(m)))).map((u) => publicUser(s, u, viewerId)).sort((a, b) => Number(b.isSeed) - Number(a.isSeed) || b.momentCount - a.momentCount)
}

export async function journey(id: string, viewerId: string | null) {
  const s = await ready()
  const u = s.users.find((x) => x.id === id && visible(x))
  if (!u) throw new AppError('That journey could not be found', 404)
  const ms = s.moments.filter((m) => m.journeyUserId === u.id && visible(m) && visibleUser(s, m.authorId))
  ms.sort((a, b) => a.day - b.day || Date.parse(a.createdAt) - Date.parse(b.createdAt))
  const milestones = s.milestones.filter((x) => x.userId === u.id && visible(x)).map((x) => ({ id: x.id, title: x.title, reached: x.reachedDay != null, reachedDay: x.reachedDay, reachedMomentId: x.reachedMomentId }))
  const opportunities = s.opportunities.filter((x) => x.userId === u.id && visible(x) && (x.open || viewerId === u.id)).map((x) => opportunityView(s, x))
  const decisions = s.decisions.filter((d) => d.userId === u.id && visible(d)).sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)).map((d) => ({ ...decisionView(s, d, viewerId, viewerId === u.id), day: decisionDay(u, d), resolvedMomentId: d.resolvedMomentId ?? null }))
  const firsts = FIRST_TYPES.map((t) => {
    const m = ms.find((x) => x.firstType === t)
    return { type: t, reached: !!m, day: m?.day ?? null, momentId: m?.id ?? null }
  })
  return { user: publicUser(s, u, viewerId), moments: ms.map((m) => momentView(s, m, viewerId)), milestones, opportunities, decisions, firsts }
}
function decisionDay(u: User, d: Decision) { return Math.max(1, Math.floor((Date.parse(d.createdAt) - Date.parse(u.journeyStart)) / DAY) + 1) }
export function decisionOpen(d: Decision, now = Date.now()) { return !d.closed && !(d.closesAt && Date.parse(d.closesAt) <= now) }
function decisionView(s: State, d: Decision, viewerId: string | null, ownerView: boolean) {
  const votes = s.votes.filter((v) => v.decisionId === d.id && visibleUser(s, v.userId))
  const mine = viewerId ? votes.find((v) => v.userId === viewerId) : undefined
  return {
    id: d.id, question: d.question, closesAt: d.closesAt, open: decisionOpen(d), createdAt: d.createdAt, isSeed: d.isSeed,
    options: d.options.map((label, i) => ({ label, votes: votes.filter((v) => v.option === i).length })),
    totalVotes: votes.length, myVote: mine ? mine.option : null,
    voters: votes.slice(-8).map((v) => { const a = s.users.find((u) => u.id === v.userId)!; return { id: a.id, name: a.name, avatar: a.avatar ?? null } }),
    suggestions: s.suggestions.filter((x) => x.decisionId === d.id && visibleUser(s, x.userId)).sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)).map((x) => {
      const a = s.users.find((u) => u.id === x.userId)!
      return { id: x.id, text: x.text, createdAt: x.createdAt, author: { id: a.id, name: a.name, avatar: a.avatar ?? null } }
    }),
    isOwner: ownerView,
  }
}

// ---------- decision points ----------
export function addDecision(userId: string, question: unknown, options: unknown, closesAt: unknown) {
  return write((s) => {
    const q = cleanText(question, 200)
    if (q.length < 3) throw new AppError('Write the question for your decision point')
    const opts = Array.isArray(options) ? options.map((o) => cleanText(o, 80)).filter(Boolean) : []
    if (opts.length < 2 || opts.length > 4) throw new AppError('Give 2 to 4 options')
    let close: string | null = null
    if (typeof closesAt === 'string' && closesAt) { const t = Date.parse(closesAt); if (Number.isNaN(t)) throw new AppError('That deadline is not a valid date'); if (t <= Date.now()) throw new AppError('The deadline needs to be in the future'); close = new Date(t).toISOString() }
    if (s.decisions.filter((d) => d.userId === userId && decisionOpen(d)).length >= 5) throw new AppError('You can have up to 5 open decision points')
    s.decisions.push({ id: randomUUID(), userId, question: q, options: opts, closesAt: close, closed: false, createdAt: new Date().toISOString(), isSeed: false })
  })
}
export function closeDecision(userId: string, id: string) {
  return write((s) => {
    const d = s.decisions.find((x) => x.id === id && x.userId === userId)
    if (!d) throw new AppError('Decision point not found', 404)
    d.closed = true
  })
}
export function voteDecision(userId: string, id: string, option: unknown) {
  return write((s) => {
    const d = s.decisions.find((x) => x.id === id && visible(x))
    if (!d) throw new AppError('Decision point not found', 404)
    if (!decisionOpen(d)) throw new AppError('This decision point is closed')
    const i = Number(option)
    if (!Number.isInteger(i) || i < 0 || i >= d.options.length) throw new AppError('Choose one of the options')
    const existing = s.votes.find((v) => v.decisionId === id && v.userId === userId)
    if (existing) existing.option = i
    else s.votes.push({ decisionId: id, userId, option: i, createdAt: new Date().toISOString() })
  })
}
export function suggestDecision(userId: string, id: string, text: unknown) {
  return write((s) => {
    const d = s.decisions.find((x) => x.id === id && visible(x))
    if (!d) throw new AppError('Decision point not found', 404)
    if (!decisionOpen(d)) throw new AppError('This decision point is closed')
    const t = typeof text === 'string' ? text.replace(/[ \t]+/g, ' ').trim().slice(0, 500) : ''
    if (t.length < 2) throw new AppError('Write your suggestion')
    s.suggestions.push({ id: randomUUID(), decisionId: id, userId, text: t, createdAt: new Date().toISOString() })
  })
}
function opportunityView(s: State, o: Opportunity) {
  return { id: o.id, userId: o.userId, kind: o.kind, text: o.text, open: o.open, createdAt: o.createdAt, helpCount: s.helpNotes.filter((h) => h.opportunityId === o.id).length }
}

export async function me(viewerId: string | null) {
  if (!viewerId) return null
  const s = await ready()
  const u = s.users.find((x) => x.id === viewerId)
  return u ? publicUser(s, u, viewerId) : null
}

export function updateProfile(userId: string, input: { building?: unknown; goal?: unknown; bio?: unknown; name?: unknown; avatar?: string | null; kind?: unknown; inspiration?: unknown; links?: unknown; origin?: OriginStory | null }) {
  return write((s) => {
    const u = s.users.find((x) => x.id === userId)
    if (!u) throw new AppError('Please sign in', 401)
    if (input.building !== undefined) u.building = cleanText(input.building, 120)
    if (input.goal !== undefined) u.goal = cleanText(input.goal, 100)
    if (input.bio !== undefined) u.bio = typeof input.bio === 'string' ? input.bio.replace(/[ \t]+/g, ' ').trim().slice(0, 240) : ''
    if (input.avatar !== undefined) u.avatar = input.avatar
    if (input.kind !== undefined) u.kind = PERSON_KINDS.includes(input.kind as PersonKind) ? (input.kind as PersonKind) : ''
    if (input.inspiration !== undefined) u.inspiration = typeof input.inspiration === 'string' ? input.inspiration.replace(/[ \t]+/g, ' ').trim().slice(0, 600) : ''
    if (input.links !== undefined) {
      const arr = Array.isArray(input.links) ? input.links : []
      const links: ProfileLink[] = []
      for (const l of arr.slice(0, 5)) {
        if (!l || typeof l !== 'object') continue
        let url = cleanText((l as Record<string, unknown>).url, 300)
        if (!url) continue
        if (!/^https?:\/\//i.test(url)) url = 'https://' + url
        try { const pu = new URL(url); if (!/^https?:$/.test(pu.protocol)) continue; url = pu.toString() } catch { throw new AppError('One of the links is not a valid web address') }
        links.push({ label: cleanText((l as Record<string, unknown>).label, 60) || new URL(url).hostname, url })
      }
      u.links = links
    }
    if (input.origin !== undefined) u.origin = input.origin
    if (input.name !== undefined) {
      const name = cleanName(input.name)
      if (s.users.some((x) => x.id !== userId && x.nameKey === nameKey(name) && (!x.isSeed || !hideSeed()))) throw new AppError('That name is already on KEEVARA.', 409)
      u.name = name
      u.nameKey = nameKey(name)
    }
    return publicUser(s, u, userId)
  })
}

// ---------- milestones ----------
export function addMilestone(userId: string, title: unknown) {
  return write((s) => {
    const t = cleanText(title, 80)
    if (t.length < 2) throw new AppError('Give the milestone a short name')
    if (s.milestones.filter((x) => x.userId === userId).length >= 30) throw new AppError('A journey can have up to 30 milestones')
    s.milestones.push({ id: randomUUID(), userId, title: t, reachedMomentId: null, reachedDay: null, createdAt: new Date().toISOString(), isSeed: false })
  })
}
export function setMilestoneReached(userId: string, id: string, reached: boolean) {
  return write((s) => {
    const m = s.milestones.find((x) => x.id === id && x.userId === userId)
    if (!m) throw new AppError('Milestone not found', 404)
    if (reached) { m.reachedDay = m.reachedDay ?? dayCount(s.users.find((u) => u.id === userId)!); }
    else { if (m.reachedMomentId) { const mom = s.moments.find((x) => x.id === m.reachedMomentId); if (mom) mom.milestoneId = null } m.reachedMomentId = null; m.reachedDay = null }
  })
}
export function deleteMilestone(userId: string, id: string) {
  return write((s) => {
    const m = s.milestones.find((x) => x.id === id && x.userId === userId)
    if (!m) throw new AppError('Milestone not found', 404)
    if (m.reachedMomentId) { const mom = s.moments.find((x) => x.id === m.reachedMomentId); if (mom) mom.milestoneId = null }
    s.milestones = s.milestones.filter((x) => x.id !== id)
  })
}

// ---------- opportunities & "I can help" notes ----------
export function addOpportunity(userId: string, kind: unknown, text: unknown) {
  return write((s) => {
    if (!OPPORTUNITY_KINDS.includes(kind as OpportunityKind)) throw new AppError('Choose what you are open to')
    const t = cleanText(text, 200)
    if (t.length < 3) throw new AppError('Describe what you are open to')
    if (s.opportunities.filter((x) => x.userId === userId && x.open).length >= 6) throw new AppError('You can have up to 6 open opportunities')
    const o: Opportunity = { id: randomUUID(), userId, kind: kind as OpportunityKind, text: t, open: true, createdAt: new Date().toISOString(), isSeed: false }
    s.opportunities.push(o)
    return opportunityView(s, o)
  })
}
export function setOpportunityOpen(userId: string, id: string, open: boolean) {
  return write((s) => {
    const o = s.opportunities.find((x) => x.id === id && x.userId === userId)
    if (!o) throw new AppError('Opportunity not found', 404)
    o.open = open
  })
}
export function sendHelp(fromUserId: string, opportunityId: string, note: unknown) {
  return write((s) => {
    const o = s.opportunities.find((x) => x.id === opportunityId && visible(x))
    if (!o || !o.open) throw new AppError('That opportunity is no longer open', 404)
    if (o.userId === fromUserId) throw new AppError('This is your own opportunity')
    const owner = s.users.find((u) => u.id === o.userId)
    if (owner?.isSeed) throw new AppError('This is an example journey, so it cannot receive notes. Try a real journey.')
    const t = typeof note === 'string' ? note.replace(/[ \t]+/g, ' ').trim().slice(0, 500) : ''
    if (t.length < 2) throw new AppError('Write a short note about how you can help')
    if (s.helpNotes.some((h) => h.opportunityId === o.id && h.fromUserId === fromUserId)) throw new AppError('You already offered to help with this one')
    s.helpNotes.push({ id: randomUUID(), opportunityId: o.id, toUserId: o.userId, fromUserId, note: t, createdAt: new Date().toISOString(), read: false, isSeed: false })
  })
}
export async function inbox(userId: string) {
  const s = await ready()
  return s.helpNotes.filter((h) => h.toUserId === userId).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).map((h) => {
    const from = s.users.find((u) => u.id === h.fromUserId)
    const o = s.opportunities.find((x) => x.id === h.opportunityId)
    return { id: h.id, note: h.note, createdAt: h.createdAt, read: h.read, from: from ? { id: from.id, name: from.name, building: from.building, avatar: from.avatar ?? null } : null, opportunity: o ? { id: o.id, kind: o.kind, text: o.text } : null }
  })
}
export function markInboxRead(userId: string) {
  return write((s) => { for (const h of s.helpNotes) if (h.toUserId === userId) h.read = true })
}

export function addMoment(authorId: string, input: { journeyUserId?: unknown; kind?: unknown; caption?: unknown; media?: string | null; poster?: string | null; milestoneId?: unknown; firstType?: unknown; decisionId?: unknown }) {
  return write((s) => {
    const author = s.users.find((x) => x.id === authorId)
    if (!author) throw new AppError('Please sign in to capture a moment', 401)
    const jid = typeof input.journeyUserId === 'string' && input.journeyUserId ? input.journeyUserId : authorId
    const owner = s.users.find((x) => x.id === jid && visible(x))
    if (!owner) throw new AppError('That journey could not be found', 404)
    const kind = input.kind === 'clipper' || input.kind === 'photo' || input.kind === 'text' ? input.kind : null
    if (!kind) throw new AppError('Choose a Clipper, a photo or a text moment')
    const caption = typeof input.caption === 'string' ? input.caption.replace(/[ \t]+/g, ' ').trim().slice(0, 500) : ''
    if (kind === 'text' && !caption) throw new AppError('Write a few words for your moment')
    if (kind !== 'text' && !input.media) throw new AppError(kind === 'clipper' ? 'Record or upload a Clipper first' : 'Take or upload a photo first')
    const m: Moment = {
      id: randomUUID(), journeyUserId: owner.id, authorId: author.id, kind, caption, media: input.media ?? null, poster: input.poster ?? null,
      day: dayCount(owner), createdAt: new Date().toISOString(), community: owner.id !== author.id, isSeed: false,
    }
    if (typeof input.milestoneId === 'string' && input.milestoneId && owner.id === author.id) {
      const ms = s.milestones.find((x) => x.id === input.milestoneId && x.userId === owner.id)
      if (!ms) throw new AppError('That milestone could not be found', 404)
      m.milestoneId = ms.id
      ms.reachedMomentId = m.id
      ms.reachedDay = m.day
    }
    if (typeof input.firstType === 'string' && input.firstType && owner.id === author.id) {
      if (!(FIRST_TYPES as readonly string[]).includes(input.firstType)) throw new AppError('Choose a Firsts milestone from the list')
      m.firstType = input.firstType
    }
    if (typeof input.decisionId === 'string' && input.decisionId && owner.id === author.id) {
      const d = s.decisions.find((x) => x.id === input.decisionId && x.userId === owner.id)
      if (!d) throw new AppError('That decision point could not be found', 404)
      m.decisionId = d.id
      d.resolvedMomentId = m.id
      d.closed = true
    }
    s.moments.push(m)
    return momentView(s, m, authorId)
  })
}

export function deleteMoment(userId: string, id: string) {
  return write((s) => {
    const m = s.moments.find((x) => x.id === id)
    if (!m) throw new AppError('Moment not found', 404)
    if (m.isSeed || (m.authorId !== userId && m.journeyUserId !== userId)) throw new AppError('You can only remove moments you added or that are on your journey', 403)
    s.moments = s.moments.filter((x) => x.id !== id)
    for (const ms of s.milestones) if (ms.reachedMomentId === id) { ms.reachedMomentId = null; ms.reachedDay = null }
  })
}

export function setFollow(followerId: string, followeeId: string, follow: boolean) {
  return write((s) => {
    if (followerId === followeeId) throw new AppError('You already walk your own journey')
    const target = s.users.find((x) => x.id === followeeId && visible(x))
    if (!target) throw new AppError('That journey could not be found', 404)
    const has = s.follows.some((f) => f.followerId === followerId && f.followeeId === followeeId)
    if (follow && !has) s.follows.push({ followerId, followeeId, createdAt: new Date().toISOString() })
    if (!follow && has) s.follows = s.follows.filter((f) => !(f.followerId === followerId && f.followeeId === followeeId))
    return publicUser(s, target, followerId)
  })
}

export async function stats() {
  const s = await ready()
  const users = s.users.filter(visible)
  const moments = s.moments.filter((m) => visible(m))
  // A journey belongs to someone with moments on their own path. Seed accounts that only add community
  // moments, votes or suggestions to other people's journeys (Lena Park, Theo Brandt) are community members, not journeys.
  const hasOwn = (u: User) => moments.some((m) => m.journeyUserId === u.id && !m.community)
  const journeys = users.filter((u) => !u.isSeed || hasOwn(u))
  return {
    storage: hasDb() ? 'supabase' : 'memory',
    journeys: journeys.length, moments: moments.length, clippers: moments.filter((m) => m.kind === 'clipper').length,
    communityMoments: moments.filter((m) => m.community).length,
    seedJourneys: journeys.filter((u) => u.isSeed).length, nonSeedJourneys: journeys.filter((u) => !u.isSeed).length,
    seedCommunityMembers: users.filter((u) => u.isSeed && !hasOwn(u)).length,
    accounts: users.length, nonSeedAccounts: users.filter((u) => !u.isSeed).length,
    nonSeedMoments: moments.filter((m) => !m.isSeed).length, seedHidden: hideSeed(),
  }
}
