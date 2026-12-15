// Example journeys (seed content). Every row is flagged isSeed so it can be hidden later with KEEVARA_HIDE_SEED=1.
// Art is original illustration in /public/seed (no third-party media). Clippers use illustrated posters with a play state.
export interface SeedUser { key: string; name: string; building: string; goal: string; dayNow: number; hue: number }
export interface SeedMoment { journey: string; author?: string; day: number; kind: 'clipper' | 'photo' | 'text'; caption: string; art?: string }

export const SEED_USERS: SeedUser[] = [
  { key: 'maya', name: 'Maya Okonkwo', goal: 'Open my first bakery', building: 'Opening my first bakery, from a home oven to a shop door', dayNow: 118, hue: 36 },
  { key: 'sam', name: 'Sam Rivera', goal: 'Record and release my first album', building: 'Recording my first album, one song at a time', dayNow: 110, hue: 160 },
  { key: 'imani', name: 'Imani Carter', goal: 'Launch my first product', building: 'Building my first product, from a notebook sketch to launch', dayNow: 142, hue: 205 },
  { key: 'lena', name: 'Lena Park', goal: 'Shoot and print my first film series', building: 'Learning film photography on weekends', dayNow: 24, hue: 280 },
  { key: 'theo', name: 'Theo Brandt', goal: 'Finish my first marathon', building: 'Training for my first marathon', dayNow: 40, hue: 12 },
]

export const SEED_MOMENTS: SeedMoment[] = [
  // Maya — baker
  { journey: 'maya', day: 1, kind: 'text', caption: 'Day 1. I wrote "open my own bakery" in a notebook and underlined it twice. Starting from my tiny kitchen.' },
  { journey: 'maya', day: 4, kind: 'photo', caption: 'First early morning bake. Flour everywhere, but the dough finally rose.', art: 'baker-kitchen' },
  { journey: 'maya', day: 12, kind: 'clipper', caption: 'Clipper: the first loaf that actually sounded hollow when I tapped it.', art: 'baker-oven' },
  { journey: 'maya', day: 27, kind: 'photo', caption: 'Neighbors started ordering. Three loaves became twelve.', art: 'baker-bread' },
  { journey: 'maya', day: 41, kind: 'photo', caption: 'Maya practicing her scoring at 5 AM before work. She did not stop once.', author: 'lena' },
  { journey: 'maya', day: 58, kind: 'clipper', caption: 'Clipper: touring the empty shop for the first time. Just walls and a dream.', art: 'baker-storefront' },
  { journey: 'maya', day: 73, kind: 'text', caption: 'Permit approved. I cried a little in the car.' },
  { journey: 'maya', day: 90, kind: 'photo', caption: 'Got the keys today. Day 90 and it feels real.', art: 'baker-keys' },
  { journey: 'maya', day: 104, kind: 'clipper', caption: 'Maya painting the shop sign by hand. Took her the whole weekend.', author: 'theo', art: 'baker-storefront' },
  { journey: 'maya', day: 118, kind: 'photo', caption: 'Soft opening. The line went out the gold door. Thank you to everyone who followed from Day 1.', art: 'baker-crowd' },
  // Sam — musician
  { journey: 'sam', day: 1, kind: 'clipper', caption: 'Clipper: Day 1. Playing the first riff of the album in my bedroom.', art: 'music-guitar' },
  { journey: 'sam', day: 9, kind: 'text', caption: 'Wrote the chorus for song one on the bus. Hummed it into my phone so I would not forget.' },
  { journey: 'sam', day: 21, kind: 'photo', caption: 'First time singing into a real microphone.', art: 'music-mic' },
  { journey: 'sam', day: 34, kind: 'photo', caption: 'Sam played us the rough demo at dinner. The whole table went quiet.', author: 'maya' },
  { journey: 'sam', day: 52, kind: 'clipper', caption: 'Clipper: laying down drums for track three.', art: 'music-notes' },
  { journey: 'sam', day: 70, kind: 'photo', caption: 'Mixing session. Six tracks done, four to go.', art: 'music-studio' },
  { journey: 'sam', day: 88, kind: 'text', caption: ' scrapped a whole song today. Hard, but the album is better without it.' },
  { journey: 'sam', day: 97, kind: 'photo', caption: 'First test pressing arrived. Holding my own record.', art: 'music-vinyl' },
  { journey: 'sam', day: 110, kind: 'clipper', caption: 'Clipper: album release show. From a bedroom riff on Day 1 to a full room.', art: 'music-stage' },
  // Imani — founder
  { journey: 'imani', day: 1, kind: 'photo', caption: 'Day 1. The first sketch of the app, drawn on a napkin.', art: 'founder-sketch' },
  { journey: 'imani', day: 6, kind: 'clipper', caption: 'Clipper: first lines of code. It crashed. I kept going.', art: 'founder-laptop' },
  { journey: 'imani', day: 18, kind: 'photo', caption: 'Late night build. Coffee number three.', art: 'founder-night' },
  { journey: 'imani', day: 33, kind: 'text', caption: 'Showed it to five people. Three were confused. Rewrote the welcome screen.' },
  { journey: 'imani', day: 47, kind: 'photo', caption: 'Imani explaining the idea on the whiteboard for the tenth time, still excited.', author: 'sam' },
  { journey: 'imani', day: 52, kind: 'photo', caption: 'Whiteboard of the whole plan.', art: 'founder-whiteboard' },
  { journey: 'imani', day: 79, kind: 'clipper', caption: 'Clipper: the first working prototype on my phone.', art: 'founder-prototype' },
  { journey: 'imani', day: 104, kind: 'text', caption: 'First ten people signed up without me asking. I read every note they sent.' },
  { journey: 'imani', day: 125, kind: 'photo', caption: 'Imani fixing a bug at the coffee shop the night before launch.', author: 'lena', art: 'founder-laptop' },
  { journey: 'imani', day: 140, kind: 'clipper', caption: 'Clipper: launch day. Day 140 since the napkin.', art: 'founder-launch' },
]
// fix the leading space in one caption
for (const m of SEED_MOMENTS) m.caption = m.caption.trim()
// the community moment for Imani day 47 uses whiteboard art
SEED_MOMENTS.find((m) => m.journey === 'imani' && m.day === 47)!.art = 'founder-whiteboard'

// Modest follows only among the example journeys.
export const SEED_FOLLOWS: [string, string][] = [
  ['sam', 'maya'], ['imani', 'maya'], ['lena', 'maya'],
  ['maya', 'sam'], ['theo', 'sam'],
  ['maya', 'imani'], ['sam', 'imani'], ['theo', 'imani'],
]

// Milestones for each example journey. reachedDay = the day of the moment that marked it reached (null = still ahead).
export interface SeedMilestone { journey: string; title: string; reachedDay: number | null }
export const SEED_MILESTONES: SeedMilestone[] = [
  { journey: 'maya', title: 'Bake my first loaf worth sharing', reachedDay: 12 },
  { journey: 'maya', title: 'Get my first regular orders', reachedDay: 27 },
  { journey: 'maya', title: 'Get the shop permit approved', reachedDay: 73 },
  { journey: 'maya', title: 'Get the keys to the shop', reachedDay: 90 },
  { journey: 'maya', title: 'Open the doors to customers', reachedDay: 118 },
  { journey: 'maya', title: 'Host a neighborhood bread class', reachedDay: null },
  { journey: 'sam', title: 'Write the first song', reachedDay: 9 },
  { journey: 'sam', title: 'Record in a real studio', reachedDay: 21 },
  { journey: 'sam', title: 'Finish mixing every track', reachedDay: null },
  { journey: 'sam', title: 'Get a test pressing', reachedDay: 97 },
  { journey: 'sam', title: 'Play the album release show', reachedDay: 110 },
  { journey: 'imani', title: 'Sketch the idea', reachedDay: 1 },
  { journey: 'imani', title: 'Build a working prototype', reachedDay: 79 },
  { journey: 'imani', title: 'Get the first ten users', reachedDay: 104 },
  { journey: 'imani', title: 'Launch day', reachedDay: 140 },
  { journey: 'imani', title: 'Reach the first hundred users', reachedDay: null },
]

export type OpportunityKind = 'collaborators' | 'mentors' | 'customers' | 'feedback' | 'gig'
export interface SeedOpportunity { journey: string; kind: OpportunityKind; text: string }
export const SEED_OPPORTUNITIES: SeedOpportunity[] = [
  { journey: 'maya', kind: 'collaborators', text: 'Looking for a pastry collaborator to help design a weekend menu.' },
  { journey: 'maya', kind: 'customers', text: 'Taking pre-orders for holiday bread boxes from neighbors.' },
  { journey: 'sam', kind: 'gig', text: 'Open to playing small live shows and listening sessions.' },
  { journey: 'sam', kind: 'feedback', text: 'Would love honest feedback on the album artwork drafts.' },
  { journey: 'imani', kind: 'mentors', text: 'Looking for a mentor who has launched a first product before.' },
  { journey: 'imani', kind: 'feedback', text: 'Early users welcome: try the prototype and tell me what is confusing.' },
]

// Firsts milestone tags on example-journey moments (journey + day -> Firsts type).
export interface SeedFirst { journey: string; day: number; first: string }
export const SEED_FIRSTS: SeedFirst[] = [
  { journey: 'maya', day: 1, first: 'First idea' },
  { journey: 'maya', day: 12, first: 'First breakthrough' },
  { journey: 'maya', day: 27, first: 'First customer' },
  { journey: 'maya', day: 118, first: 'Launch' },
  { journey: 'sam', day: 1, first: 'First idea' },
  { journey: 'sam', day: 21, first: 'First attempt' },
  { journey: 'sam', day: 110, first: 'Launch' },
  { journey: 'imani', day: 1, first: 'First idea' },
  { journey: 'imani', day: 6, first: 'First attempt' },
  { journey: 'imani', day: 79, first: 'First prototype' },
  { journey: 'imani', day: 104, first: 'First customer' },
  { journey: 'imani', day: 140, first: 'Launch' },
]

// Decision points on example journeys. Votes come only from the other example members, so counts stay modest and real.
export interface SeedDecision { journey: string; day: number; question: string; options: string[]; closed?: boolean; votes?: [string, number][]; suggestions?: [string, string][] }
export const SEED_DECISIONS: SeedDecision[] = [
  { journey: 'maya', day: 30, question: 'Which bread should be the bakery signature loaf?', options: ['Classic sourdough', 'Honey oat', 'Rosemary olive'], closed: true, votes: [['sam', 0], ['imani', 0], ['lena', 1], ['theo', 0]], suggestions: [['lena', 'A small seeded rye could be a weekend special.']] },
  { journey: 'maya', day: 110, question: 'What should the soft opening offer first?', options: ['Free coffee with every loaf', 'A tasting flight of pastries', 'Bread-making mini class'], votes: [['sam', 2], ['theo', 0]] },
  { journey: 'sam', day: 60, question: 'Which song should open the album?', options: ['The bedroom riff', 'The bus chorus', 'The slow ballad'], closed: true, votes: [['maya', 1], ['imani', 0], ['theo', 1]] },
  { journey: 'sam', day: 100, question: 'Where should the release show happen?', options: ['A small café', 'A rooftop', 'A community hall'], votes: [['maya', 2], ['lena', 0]], suggestions: [['theo', 'A community hall fits the whole story from Day 1.']] },
  { journey: 'imani', day: 40, question: 'What should the first version focus on?', options: ['A simpler welcome screen', 'More features', 'A guided tour'], closed: true, votes: [['maya', 0], ['sam', 0], ['lena', 2]] },
  { journey: 'imani', day: 130, question: 'How should launch day be shared?', options: ['A live Clipper', 'A written story', 'A community Q&A'], votes: [['sam', 0], ['theo', 2]] },
]

// Person profile sections for the example journeys: kind, Origin Story, The Back End (inspiration + where the work lives),
// and which moment landed on the path as the outcome of a decision point.
export interface SeedProfile { key: string; kind: 'Founder' | 'Creator' | 'Builder'; originArt: string; originCaption: string; inspiration: string; links: { label: string; url: string }[] }
export const SEED_PROFILES: SeedProfile[] = [
  { key: 'maya', kind: 'Builder', originArt: 'baker-notebook', originCaption: 'Origin Story: I grew up watching my grandmother bake before sunrise. The idea of my own bakery sat with me for years, until Day 1 when I wrote it down. This is how it started, and why.', inspiration: 'My grandmother’s kitchen, where bread meant home. I wanted a place where neighbors could start their day the same way.', links: [{ label: 'Maya’s bakery journey on KEEVARA', url: 'https://keevara.onrender.com/#/journey/seed-maya' }] },
  { key: 'sam', kind: 'Creator', originArt: 'music-guitar', originCaption: 'Origin Story: The first riff came to me at 2 AM in my bedroom. I kept it to myself for months, then decided to document the whole road to a first album, from the idea to the release show.', inspiration: 'Songs my dad played on long drives. I wanted to make a record that feels like a road trip home.', links: [{ label: 'Sam’s album journey on KEEVARA', url: 'https://keevara.onrender.com/#/journey/seed-sam' }] },
  { key: 'imani', kind: 'Founder', originArt: 'founder-sketch', originCaption: 'Origin Story: It began as a sketch on a napkin after a frustrating afternoon trying to share my progress with friends. I wanted a place that shows the beginning, not just the finish.', inspiration: 'Watching friends give up on ideas because nobody saw the early work. I wanted to build the place where early work gets seen.', links: [{ label: 'Imani’s product journey on KEEVARA', url: 'https://keevara.onrender.com/#/journey/seed-imani' }] },
]
// decision index on a journey -> [journey, day of the moment that shows the step happened]
export const SEED_DECISION_OUTCOMES: { journey: string; decisionIndex: number; momentDay: number }[] = [
  { journey: 'maya', decisionIndex: 0, momentDay: 118 },
  { journey: 'sam', decisionIndex: 0, momentDay: 110 },
  { journey: 'imani', decisionIndex: 0, momentDay: 79 },
]
