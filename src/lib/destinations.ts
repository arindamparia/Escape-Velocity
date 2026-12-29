// Where each thing the search box or the AI can name actually goes. Pure data and string building, no app state, so the
// same table feeds the palette, the AI's sources and the tests that open every one of these URLs.
import type { SearchEntry } from '../../shared/plan-types'

export interface Place {
  /** palette entry id: page:/weeks, section:routine ... */
  id: string
  title: string
  /** shown under the title, and searched */
  sub: string
  keys: string
  /** where it goes, with a #section when it is a place on a page rather than the page */
  url: string
  /** what is shown on the right of the row */
  hint?: string
}

/** The pages and tools. */
export const PAGES: Place[] = ([
  ['Today', '/', 'home next up what now calm full view show everything waiting light day restart', 'Your next task, your why, your progress so far'],
  ['Weeks', '/weeks', 'plan calendar timeline schedule 13 weeks last week final week', 'All 13 weeks, day by day'],
  ['Study', '/study', 'tools learn', 'The learning loop, flashcards, redraws and the other tools'],
  ['Library', '/library', 'designs systems browse', '46 designs, papers, machine coding, what companies ask, the gap check'],
  ['Progress', '/progress', 'stats points scorecard charts numbers momentum streak focus hours', 'Points, charts, the scorecard and the ready check'],
  ['Solved problems', '/progress/problems', 'leetcode algotracker dsa list done', 'Everything you solved, grouped by type'],
  ['Papers', '/library?tab=papers', 'research paper reading spanner dynamo chubby friday three step agents react lost in the middle llm judge anthropic how complex systems fail tail at scale memcache rag habit', '3-step daily paper habit, systems classics and AI-engineering shelf'],
  ['Gap check', '/library?tab=gaps', 'gaps missing arpit bhayani course syllabus circuit breaker leader election replication isolation', 'What the plan was missing, and whether to buy a course'],
  ['Study links', '/sources', 'resources videos docs youtube links sources week 1 2 3 4 5 6 7 8 9 10 11 12 13', 'Every video and doc in the plan, by week'],
  ['How this works', '/guide', 'help glossary terms explain guide what is overview site features', 'The guide and the glossary of every term in the plan'],
  ['Mindset', '/mindset', 'why motivation rules', 'Your why and the plan’s rules'],
  ['Settings', '/settings', 'preferences options theme chime shortcuts notifications calendar restore backup', 'Theme, sound, sync and shortcuts'],
  ['Learning loop', '/study/loop', 'design derive six steps cold excalidraw decision cards break it', 'Derive a design in six steps'],
  ['Redraw queue', '/study/redraws', 'redraw memory spaced 7 21 days', 'Designs due to be redrawn from memory'],
  ['Flashcards', '/study/flashcards', 'cards review why-notes srs spaced leitner 10 a day', 'Review the cards your why-notes made'],
  ['Focus timer', '/study/timer', 'pomodoro stopwatch countdown focus sessions 25 40 45 90', 'Start, stop and see your sessions'],
  ['Mock mode', '/study/mock', 'mock interview practice 45 minutes follow-up score 30', 'Run a timed mock interview'],
  ['Envelope calculator', '/study/envelope', 'estimation back of envelope capacity qps rps storage bandwidth dau ai inference tokens kv cache cost latency prefill decode', 'Back-of-the-envelope web scale and AI inference numbers'],
  ['Formula sheet', '/study/formulas', 'maths derivation equations printable check value', 'The formulas behind the Thursday maths'],
  ['Notes', '/study/notes', 'why-notes stories star writing design free', 'Your why-notes, STAR stories and free notes'],
  ['Cheat sheet', '/study/cheatsheet', 'summary revision print a4', 'Your one-page cheat sheet'],
  ['Sunday review', '/progress/review', 'weekly review scorecard row five steps fix backup', 'Fill in this week’s scorecard row'],
  ['Capstone', '/weeks/capstone', 'project checkout order inventory webhooks diagram', 'The checkout project you build on Sundays'],
  ['DSA track', '/weeks/dsa', 'leetcode problems patterns morning practice topics weekly targets difficulty plan', 'What to practise each week, and how'],
  ['Interview prep', '/weeks/interview', 'mock interviews stories apply applications resume referrals companies offers', 'Mock interviews, your stories, and applying'],
  ['Machine coding', '/library?tab=machine', 'lld low level design object oriented classes code ninety minutes timed problems asked', 'The machine-coding problems companies asked, and which week to try each'],
  ['What companies ask', '/library?tab=companies', 'razorpay phonepe groww cred rounds reported real questions interview loop what they ask', 'The rounds and real questions reported at each company'],
  ['Real systems', '/library?tab=systems', 'reading engineering blogs case studies production architecture after designing', 'What to read about real systems after designing the related problem'],
  ['Library resources', '/library?tab=resources', 'videos docs links youtube study by week', 'Every video and doc in the plan, by week'],
  ['Design notes', '/study/notes?tab=design', 'my design notes written decisions tradeoffs drawings', 'The notes you wrote while deriving a design'],
  ['STAR stories', '/study/notes?tab=stories', 'behavioural behavioral situation task action result six stories rehearse out loud', 'Your six stories: situation, task, action, result'],
  ['Growth', '/growth', 'self improvement habits session today ideas lessons personal growth 148 8 books deepstash manager leadership pre-mortem rfc adr one-way door', 'Today’s Growth session: two ideas, cards, Deepstash & Manager’s Lens'],
  ['Atomic Habits', '/growth/ah', 'james clear habits four laws identity habit stacking two minute rule compound', 'Atomic Habits: build habits on purpose, applied to your 13 weeks'],
  ['The 48 Laws of Power', '/growth/law', 'robert greene power laws politics office manipulation strategy court', 'All 48 laws: the move, how it backfires, how to spot it, the counter'],
  ['How to Win Friends and Influence People', '/growth/hf', 'dale carnegie friends influence people persuade like listening names principles disagree politely', 'Carnegie’s 30 principles, with words to say'],
  ['Influence', '/growth/inf', 'cialdini persuasion reciprocity commitment social proof liking authority scarcity unity', 'Cialdini’s seven principles of persuasion'],
  ['Never Split the Difference', '/growth/ns', 'chris voss negotiation salary offer mirror mirroring label calibrated questions ackerman', 'Negotiation: mirrors, labels, anchors, the Ackerman model'],
  ['Deep Work', '/growth/dw', 'cal newport focus concentration distraction shallow shutdown ritual attention residue', 'Focus: deep versus shallow, rituals, the shutdown'],
  ['Make It Stick', '/growth/ms', 'learning science retrieval spacing interleaving study memory', 'Why retrieval, spacing and interleaving work'],
  ['The field kit', '/growth/fk', 'sleep exercise burnout interview nerves anxiety referral resume linkedin offer call reputation', 'Sleep, burnout, nerves, referrals, the resume and the offer call'],
  ['Growth scenarios', '/growth/scenarios', 'scenario practice situations role play what would you do spot the tactic manipulation', 'Real situations: choose a move, get honest feedback'],
  ['Habits and anchors', '/growth/habits', 'habits habit tracker anchors cues identity build a habit', 'Your anchors, your habits, who you are becoming'],
  ['Growth progress', '/growth/progress', 'growth progress votes weeks review', 'Growth by week, and the Sunday Growth review'],
  ['Free notes', '/study/notes?tab=free', 'scratch notes anything write equation answers paper summaries', 'Notes that belong to no task'],
] as const).map(([title, url, keys, sub]) => ({ id: `page:${url}`, title, sub, keys, url }))

/**
 * Places inside a page. Each has an element with this id on that page (the destination tests check it is there and
 * visible once the URL is opened), and the AI's sources point here instead of at "the page".
 */
export const SECTIONS: Place[] = ([
  ['routine', 'Your daily routine', '/#routine', 'Today · how my day works', 'schedule morning night saturday sunday time hours slots day plan look like daily routine', 'Mornings, nights, Saturday and Sunday: what you do and for how long'],
  ['boss', 'The boss problem: how it works', '/weeks/dsa#boss', 'Weeks · DSA track · boss problem', 'hard problem sunday no hints hour hint editorial redo two weeks leetcode stretch', 'The five steps: choose, no hints for an hour, one hint at a time, write three lines, redo'],
  ['why', 'Your why', '/mindset#why', 'Mindset · your why', 'motivation reason purpose remind write five lines edit my why', 'The five lines you wrote about why you are doing this'],
  ['rules', 'Rules for your head', '/mindset#rules', 'Mindset · rules', 'plan rules minimum day missed day timeboxes sleep festivals produce first split days', 'Produce first, minimum day, timeboxes, festivals and the other rules'],
  ['why-plan', 'Why this plan', '/mindset#why-plan', 'Mindset · why this plan', 'method jee interviews what loops test 13 weeks', 'Why 13 weeks, and what the interview loops test'],
  ['points', 'How points work', '/progress#points', 'Progress · how points work', 'scoring target 50 weekly points table calculated', 'What each kind of work earns, and the weekly target'],
  ['ready', 'Ready check', '/progress#ready', 'Progress · ready check', 'readiness eight signs ready to apply ring checklist know if i am ready', 'Eight signs you are ready to apply'],
  ['capstone-flow', 'Capstone: how it fits together', '/weeks/capstone#flow', 'Capstone · diagram', 'architecture diagram order api redis postgres kafka outbox webhooks reservation', 'The checkout flow, step by step, as a diagram'],
  ['capstone-parts', 'Capstone: what goes in it', '/weeks/capstone#parts', 'Capstone · what goes in it', 'scenario language parts must-haves done means cost guard checklist build', 'Scenario, parts, must-haves and what done means'],
  ['capstone-sundays', 'Capstone: your 10 Sundays', '/weeks/capstone#sundays', 'Capstone · milestones', 'milestones sunday tasks shipped build plan', 'The ten Sunday milestones'],
  ['capstone-resume', 'Capstone: on your resume', '/weeks/capstone#resume', 'Capstone · resume', 'cv bullets interview say put on resume', 'What to put on your resume'],
  ['papers-schedule', 'Papers: the schedule', '/library?tab=papers#schedule', 'Papers · schedule', 'friday night paper week reading spanner dynamo chubby sieve vllm idf myrocks dsql exam three passes decision card', 'Which paper to read in which week, and why that week'],
  ['papers-shelf', 'Papers: on the shelf', '/library?tab=papers#shelf', 'Papers · shelf', 'optional google cluster rum conjecture kora light week', 'Papers for a light week, with no task and no points'],
  ['equation-shelf', 'Equations: the shelf', '/study/formulas#shelf', 'Formula sheet · shelf', 'optional extra equations derive lsm virtual nodes kafka partitions durability erasure availability heartbeat erlang scalability token bucket emi', 'Twelve more equations to derive, with no task and no points'],
  ['gap-ten', 'The ten gaps', '/library?tab=gaps#gaps', 'Gap check · the ten gaps', 'circuit breaker leader election fencing replication rpo rto isolation levels connection pool pgbouncer lsm tree storage engine columnar websockets hot shards load balancer', 'Ten distributed-systems ideas the plan added, with a question and a sketch each'],
  ['gap-coverage', 'Gap check: against his syllabi', '/library?tab=gaps#coverage', 'Gap check · coverage', 'arpit bhayani beginners masterclass syllabus topics covered partly miss', 'Every topic in both syllabi, and whether the plan covers it'],
  ['gap-missing', 'What you are still missing', '/library?tab=gaps#missing', 'Gap check · still missing', 'machine coding mocks capstone architecture priorities', 'Machine coding, mocks out loud, and your own Capstone & RFC'],
  ['gap-courses', 'Should you buy a course?', '/library?tab=gaps#courses', 'Gap check · the courses', 'arpit bhayani masterclass beginners price worth buy cohort', 'Price, format, and why not before January'],
  ['growth-anchors', 'Your anchors (cues)', '/growth/habits#anchors', 'Growth · anchors', 'cue implementation intention after i will when where morning night block ritual', 'One cue per block: after I …, I will …'],
  ['growth-identity', 'Who you are becoming', '/growth/habits#identity-edit', 'Growth · identity', 'identity statement votes chapter who i am', 'One identity statement per chapter'],
  ['growth-diagnose', 'Why did a habit stop?', '/growth/habits#diagnose', 'Growth · why it failed', 'habit failed broke stopped quit diagnose fix four laws', 'One question per law of behaviour change'],
  ['growth-starts', 'Two-minute starts', '/growth/habits#starts', 'Growth · two-minute starts', 'procrastination start small cannot start too big tiny version two minute rule', 'The smallest start for every kind of task'],
  ['growth-review', 'Growth review', '/growth/progress#review', 'Growth · review', 'sunday reflection what worked change drop', 'Three lines on Sunday: worked, change, drop'],
  ['settings-theme', 'Settings: theme', '/settings#theme', 'Settings · theme', 'appearance look colours themes 5 five paper night light dark system benq epaper e-paper', 'Pick Paper, Paper night, Light, Dark or System'],
  ['settings-focus-sound', 'Settings: Cabin sound', '/settings#focus-sound', 'Settings · Cabin sound', 'focus sound sounds cabin music noise rain brown pink wind nature ambient background audio concentrate study playlist volume engine hum cabin air monsoon ridge wind tide waves forest dawn chorus leaf rain temple bowls singing bowls birds my sound name', 'Pick the sound for your timer (Engine hum, Cabin air, Monsoon, Ridge wind, Tide, Forest, Dawn chorus, Leaf rain, Temple bowls, or My sound)'],
  ['settings-sound', 'Settings: sound', '/settings#sound', 'Settings · sound', 'chime timer audio mute notifications hidden tab alert', 'The soft chime and browser notification when a timer ends'],
  ['settings-sync', 'Settings: sync and backup', '/settings#sync', 'Settings · sync', 'backup export download restore import json offline status d1 time travel', 'Sync status, JSON backup download, and restore from backup'],
  ['settings-history', 'Settings: your calendar', '/settings#history', 'Settings · calendar', 'calendar history past days status what i did streak progress month hover details done missed quiet full days', 'See every day of the plan: what was done, what was missed'],
  ['settings-calendar', 'Settings: calendar', '/settings#calendar', 'Settings · calendar', 'ics ical google calendar outlook apple export blocks schedule reminders add plan to calendar time blocks', 'Download the 13 weeks as calendar blocks'],
  ['settings-ai', 'Settings: AI search', '/settings#ai', 'Settings · AI search', 'openai gpt chatgpt pinecone index rebuild key model limit questions turned on', 'Is the AI search on, and is its index current'],
  ['settings-keyboard', 'Settings: keyboard', '/settings#keyboard', 'Settings · keyboard', 'shortcuts keys hotkeys j k x s t m 1 2 3 4 5', 'The keyboard shortcuts'],
] as const).map(([slug, title, url, hint, keys, sub]) => ({ id: `section:${slug}`, title, sub, keys, url, hint }))

const enc = encodeURIComponent
export const urls = {
  week: (n: number | string) => `/weeks/${n}`,
  task: (id: string, week: number) => `/weeks/${week}#${id}`,
  /** A readiness item (r-03) is not in a week: it is on Progress, in the ready check. */
  readiness: (id: string) => `/progress#${id}`,
  /** a Growth idea, in its book (law-03 is on /growth/law) */
  idea: (id: string) => (id.startsWith('sc-') ? `/growth/scenarios#${id}` : `/growth/${id.split('-')[0]}#${id}`),
  term: (id: string) => `/guide#${id}`,
  design: (id: string) => `/library?design=${id}`,
  machine: () => '/library?tab=machine',
  company: (name: string) => `/library?tab=companies&company=${enc(name)}`,
}

export const SECTION_URLS = SECTIONS.map((s) => s.url)

/** The week a task belongs to, from its id (w04-07 is in week 4). */
export const weekOfTask = (id: string): number | undefined => { const m = /^w(\d\d)-\d\d$/.exec(id); return m ? Number(m[1]) : undefined }

/** Every internal URL the search or the AI can send you to, for the tests that open them all. */
export function allInternalUrls(opts: {
  search: readonly SearchEntry[]
  termIds: readonly string[]
  companies: readonly string[]
  hasMachine: boolean
}): string[] {
  const out = new Set<string>([...PAGES.map((p) => p.url), ...SECTION_URLS])
  for (const e of opts.search) {
    if (e.k === 'w') out.add(urls.week(e.id))
    else if (e.k === 'g') out.add(urls.idea(e.id))
    else if (e.k === 'd') out.add(urls.design(e.id))
    else { const w = weekOfTask(e.id); if (w) out.add(urls.task(e.id, w)); else if (/^r-\d\d$/.test(e.id)) out.add(urls.readiness(e.id)) }
  }
  for (const id of opts.termIds) out.add(urls.term(id))
  for (const c of opts.companies) out.add(urls.company(c))
  if (opts.hasMachine) out.add(urls.machine())
  return [...out]
}
