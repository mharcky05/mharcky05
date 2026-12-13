// Renders the contribution calendar as a mini-game: Glim, a small lantern-bot, hops across the active days.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { THEMES as GLASS, card } from './glass.mjs'

const STEP = 20, CELL = 16, WIDTH = 1200, TOP = 118, SPEED = 230, SPRITE_W = 32, SPRITE_H = 36
const LEVELS = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE']
const THEMES = {
  dark: { cells: ['#ffffff14', '#0c2d5e', '#10509e', '#1a74e0', '#5eb0ff'], body: '#e6edf7', visor: '#0d1117', eye: '#22d3ee', bulb: '#ffd166', text: '#a9b6cc' },
  light: { cells: ['#0b17301a', '#b6dcff', '#6cb6ff', '#2188f0', '#0a5cc2'], body: '#344054', visor: '#101828', eye: '#67e8f9', bulb: '#f59e0b', text: '#475467' },
}

export async function fetchCalendar(login, token) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'user-agent': 'contribution-game' },
    body: JSON.stringify({
      query: 'query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount weekday contributionLevel}}}}}}',
      variables: { login },
    }),
  })
  if (!res.ok) throw new Error(`GitHub GraphQL HTTP ${res.status}`)
  return res.json()
}

export function parseCalendar(json) {
  const weeks = json?.data?.user?.contributionsCollection?.contributionCalendar?.weeks
  if (!weeks?.length) throw new Error(`No calendar in response: ${JSON.stringify(json?.errors ?? json)}`)
  return weeks.flatMap((week, col) => week.contributionDays.map(day => {
    const level = LEVELS.indexOf(day.contributionLevel)
    if (level < 0) throw new Error(`Unknown contribution level: ${day.contributionLevel}`)
    return { col, row: day.weekday, level, date: day.date, count: day.contributionCount }
  }))
}

// The public profile graph: unlike a workflow token, it shows exactly what visitors see, private counts included.
export function parseHtml(html) {
  const tips = new Map([...html.matchAll(/<tool-tip[^>]*\sfor="([^"]+)"[^>]*>\s*([^<]*)/g)].map(m => [m[1], m[2]]))
  const days = [...html.matchAll(/<td[^>]*\sdata-date="[^>]*>/g)].map(([td]) => {
    const attr = name => td.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
    const id = attr('id'), level = Number(attr('data-level') ?? NaN)
    const at = id?.match(/-(\d+)-(\d+)$/), count = tips.get(id)?.match(/^(No|[\d,]+) contributions?\b/)?.[1]
    if (!at || !(level >= 0 && level <= 4)) throw new Error(`Unreadable contribution cell: ${td}`)
    if (!count) throw new Error(`No count for contribution cell ${id}`)
    return { col: Number(at[2]), row: Number(at[1]), level, date: attr('data-date'), count: count === 'No' ? 0 : Number(count.replaceAll(',', '')) }
  })
  if (!days.length) throw new Error('No contribution days in HTML')
  return days.sort((a, b) => a.date.localeCompare(b.date))
}

export async function loadDays(file) {
  if (file) return parseCalendar(JSON.parse(readFileSync(file, 'utf8')))
  const { GITHUB_TOKEN, GITHUB_LOGIN = 'mharcky05' } = process.env
  try {
    const res = await fetch(`https://github.com/users/${GITHUB_LOGIN}/contributions`, { headers: { 'user-agent': 'contribution-game' }, signal: AbortSignal.timeout(20000) })
    if (!res.ok) throw new Error(`Contributions page HTTP ${res.status}`)
    return parseHtml(await res.text())
  } catch (error) {
    if (!GITHUB_TOKEN) throw error
    console.log(`::warning::${error.message}; falling back to GraphQL`)
    return parseCalendar(await fetchCalendar(GITHUB_LOGIN, GITHUB_TOKEN))
  }
}

// Left to right, snaking down then up inside neighbouring columns so hops stay short.
export function route(days) {
  const cols = [...new Set(days.filter(d => d.level).map(d => d.col))].sort((a, b) => a - b)
  return cols.flatMap((col, i) => days.filter(d => d.level && d.col === col).sort((a, b) => (i % 2 ? b.row - a.row : a.row - b.row)))
}

export function render(days, theme) {
  const c = THEMES[theme]
  const columns = Math.max(...days.map(d => d.col)) + 1
  // Centre the grid in a card as wide as the other sections.
  const width = WIDTH, height = TOP + 7 * STEP + 56, LEFT = Math.round((width - columns * STEP + STEP - CELL) / 2)
  const x = col => LEFT + col * STEP, y = row => TOP + row * STEP
  const stand = d => ({ x: x(d.col) + CELL / 2 - SPRITE_W / 2, y: y(d.row) - SPRITE_H + 3 })

  // Waypoints: t in seconds; `lift` marks the top of a jump.
  const start = { x: -SPRITE_W, y: stand({ col: 0, row: 3 }).y }
  const points = [{ t: 0, ...start }]
  const hits = []
  let t = 0, at = start
  const move = (to, secs, jump) => {
    if (jump) points.push({ t: t + secs / 2, x: (at.x + to.x) / 2, y: Math.min(at.y, to.y) - jump, lift: true })
    t += secs
    points.push({ t, ...to })
    at = to
  }
  for (const day of route(days)) {
    const to = stand(day)
    const runTo = to.x - STEP * 2
    if (runTo > at.x) move({ x: runTo, y: at.y }, (runTo - at.x) / SPEED)
    move(to, 0.26, 18)
    hits.push({ day, t })
  }
  move({ x: width, y: at.y }, Math.max(0.6, (width - at.x) / SPEED))
  const total = t + 2 // pause before the next lap
  const pct = s => `${((s / total) * 100).toFixed(3)}%`

  const frames = (name, axis) => `@keyframes ${name}{${points.map((p, i) => {
    const ease = axis === 'Y' && points[i + 1] ? `;animation-timing-function:${p.lift ? 'ease-in' : points[i + 1].lift ? 'ease-out' : 'linear'}` : ''
    return `${pct(p.t)}{transform:translate${axis}(${p[axis.toLowerCase()].toFixed(1)}px)${ease}}`
  }).join('')}100%{transform:translate${axis}(${(axis === 'X' ? width : at.y).toFixed(1)}px)}}`

  const css = [frames('gx', 'X'), frames('gy', 'Y')]
  const boxes = hits.map(({ day, t }, i) => {
    css.push(`@keyframes b${i}{0%,${pct(t)}{transform:scale(1);opacity:1}${pct(t + 0.1)}{transform:scale(1.5);opacity:.9}${pct(t + 0.22)},${pct(t + 0.6)}{transform:scale(0);opacity:0}${pct(t + 0.9)}{transform:scale(1)}100%{transform:scale(1);opacity:1}}`)
    css.push(`@keyframes s${i}{0%,${pct(t)}{transform:scale(.4);opacity:0}${pct(t + 0.08)}{opacity:1}${pct(t + 0.45)},100%{transform:scale(2.2);opacity:0}}`)
    const at = `x="${x(day.col)}" y="${y(day.row)}"`, fill = c.cells[day.level]
    const shards = [[0, 0], [12, 0], [0, 12], [12, 12]].map(([dx, dy]) => `<rect x="${x(day.col) + dx}" y="${y(day.row) + dy}" width="4" height="4"/>`).join('')
    return `<rect class="a" ${at} width="${CELL}" height="${CELL}" rx="3.5" fill="${fill}" style="animation-name:b${i}"/><g class="a s" fill="${fill}" style="animation-name:s${i}">${shards}</g>`
  })

  const grid = days.map(d => `<rect x="${x(d.col)}" y="${y(d.row)}" width="${CELL}" height="${CELL}" rx="3.5" fill="${c.cells[0]}"/>`).join('')
  // Glim, drawn on a 4px pixel grid (8 x 9 pixels).
  const px = (col, row, w, h, fill, cls = '') => `<rect${cls && ` class="${cls}"`} x="${col * 4}" y="${row * 4}" width="${w * 4}" height="${h * 4}" fill="${fill}"/>`
  const glim = [
    px(3, 0, 2, 1, c.bulb, 'bulb'), px(3.5, 1, 1, 1, c.body),
    px(1, 2, 6, 1, c.body), px(0, 3, 8, 4, c.body), px(1, 3.5, 6, 2, c.visor),
    px(2, 4, 1, 1, c.eye), px(5, 4, 1, 1, c.eye), px(1, 7, 6, 0.5, c.body),
    px(1.5, 7.5, 1.5, 1.5, c.body, 'leg'), px(5, 7.5, 1.5, 1.5, c.body, 'leg two'),
  ].join('')

  const glass = card(GLASS[theme], width, height)
  const active = route(days).length
  const legend = c.cells.map((fill, i) => `<rect x="${width - LEFT - 54 - (5 - i) * 20}" y="${height - 42}" width="14" height="14" rx="3" fill="${fill}"/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Glim, a small pixel lantern-bot, hopping across the contribution grid and popping active days">
<title>Glim's commit run</title>
<style>
.a{transform-box:fill-box;transform-origin:center;animation:${total.toFixed(2)}s linear infinite}
.s{opacity:0}
.x{transform:translateX(${x(0)}px);animation:gx ${total.toFixed(2)}s linear infinite}
.y{transform:translateY(${start.y}px);animation:gy ${total.toFixed(2)}s linear infinite}
.leg{animation:step .24s steps(1) infinite}.two{animation-delay:-.12s}
.bulb{animation:glow 1.2s ease-in-out infinite}
@keyframes step{50%{transform:translateY(-4px)}}
@keyframes glow{50%{opacity:.35}}
${css.join('\n')}
${glass.css}
text{font-family:system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${glass.body}
<text x="600" y="62" text-anchor="middle" font-size="24" font-weight="700" fill="${GLASS[theme].ink}">Glim's commit run</text>
<text x="${LEFT}" y="${height - 30}" font-size="18" fill="${c.text}">${active} active days, every one popped</text>
<text x="${width - LEFT - 166}" y="${height - 30}" text-anchor="end" font-size="18" fill="${c.text}">Less</text>${legend}<text x="${width - LEFT}" y="${height - 30}" text-anchor="end" font-size="18" fill="${c.text}">More</text>
${grid}
${boxes.join('')}
<g class="x"><g class="y" shape-rendering="crispEdges">${glim}</g></g>
</svg>
`
}

// Usage: node scripts/game.mjs [calendar.json]   (no file: reads the public profile of GITHUB_LOGIN)
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const days = await loadDays(process.argv[2])
  mkdirSync('dist', { recursive: true })
  for (const theme of Object.keys(THEMES)) writeFileSync(`dist/game-${theme}.svg`, render(days, theme))
  console.log(`dist/game-dark.svg, dist/game-light.svg: ${route(days).length} active days`)
}
