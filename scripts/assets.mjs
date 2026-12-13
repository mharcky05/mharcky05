// Writes the static section art into assets/. Text comes from portfolio-clean/content/me.ts (line numbers noted).
// Usage: node scripts/assets.mjs   (fetches the stack icons from skillicons.dev)
import { writeFileSync } from 'node:fs'
import { THEMES, card, svg } from './glass.mjs'

const SLIDES = [
  { head: "Hi, I'm Mharcky", lines: [ // me.ts:80
    "I'm a fourth-year BSIT student at Pambayang Dalubhasaan ng Marilao.",
    'In my third year I was the Full-Stack Developer on WAV-E, a web-based',
    "resort reservation system for L'Escapade Private Villa, where I built",
    'both the front end and the back end.'] },
  { head: 'Focus', lines: [
    "On our capstone, XillaFit, I'm the Technical Writer: I prepare and", // me.ts:80
    'maintain the project documentation and support the team across every phase.',
    'Created and maintained technical documentation covering requirements,', // me.ts:91
    'features, and workflows.'] },
  { head: 'Education', lines: [ // me.ts:81
    'B.S. Information Technology', 'Pambayang Dalubhasaan ng Marilao', '2023 - present'] },
]
const STACK = [['html', 'HTML'], ['css', 'CSS'], ['js', 'JavaScript'], ['react', 'React'], ['threejs', 'Three.js'], ['nodejs', 'Node.js'], ['express', 'Express'], ['mysql', 'MySQL'], ['supabase', 'Supabase'], ['git', 'Git'], ['github', 'GitHub'], ['vercel', 'Vercel'], ['figma', 'Figma'], ['vscode', 'VS Code']]
const FOOTER = 'Meycauayan, Bulacan, Philippines' // me.ts:70
const SLOT = 4, LOOP = SLOT * SLIDES.length

function carousel(t) {
  const { css, body } = card(t, 1200, 360)
  // Negative delays so every slide is already mid-cycle on the first frame.
  const delay = i => `style="animation-delay:${i ? i * SLOT - LOOP : 0}s"`
  const slides = SLIDES.map((s, i) => `<g class="s${i ? '' : ' first'}" ${delay(i)}>
<text x="1120" y="250" text-anchor="end" font-size="190" font-weight="800" fill="none" stroke="${t.accent}" stroke-opacity=".28" stroke-width="2">0${i + 1}</text>
<rect x="64" y="74" width="5" height="40" rx="2.5" fill="${t.accent}"/><text x="84" y="106" font-size="40" font-weight="800" fill="${t.ink}">${s.head}</text>
${s.lines.map((line, j) => `<text x="84" y="${164 + j * 38}" font-size="25" fill="${t.soft}">${line}</text>`).join('\n')}</g>`).join('\n')
  const dots = SLIDES.map((_, i) => `<rect x="${556 + i * 36}" y="312" width="24" height="6" rx="3" fill="${t.soft}" opacity=".25"/><rect class="s${i ? '' : ' first'}" ${delay(i)} x="${556 + i * 36}" y="312" width="24" height="6" rx="3" fill="${t.accent}"/>`).join('')
  const label = SLIDES.map(s => `${s.head}: ${s.lines.join(' ')}`).join(' ')
  return svg(1200, 360, label, `${css}
.s{opacity:0;animation:fade ${LOOP}s ease-in-out infinite}.first{opacity:1}
@keyframes fade{0%,1.5%{opacity:0;transform:translateX(40px)}4.5%,33.333%{opacity:1;transform:none}35.5%,100%{opacity:0;transform:translateX(-40px)}}`, `${body}\n<g class="in">${slides}\n${dots}</g>`)
}

const title = name => t => svg(1200, 80, name, `.run{animation:slide 4s ease-in-out infinite alternate}@keyframes slide{from{transform:translateX(-90px)}to{transform:translateX(90px)}}
.in{animation:rise 1s cubic-bezier(.2,.8,.2,1) both}@keyframes rise{from{opacity:0;transform:translateY(14px)}}
.sp{transform-box:fill-box;transform-origin:center;animation:sp 2.4s ease-in-out infinite}.sp2{animation-delay:-1.2s}@keyframes sp{0%,100%{transform:scale(.4) rotate(0);opacity:.3}50%{transform:scale(1) rotate(90deg);opacity:1}}`,
  `<g class="in"><text x="600" y="44" text-anchor="middle" font-size="34" font-weight="700" fill="${t.ink}">${name}</text>
<path class="sp" d="M${600 - name.length * 11 - 34} 22l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="${t.accent}"/>
<path class="sp sp2" d="M${600 + name.length * 11 + 34} 22l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="${t.teal}"/>
<rect x="480" y="62" width="240" height="4" rx="2" fill="${t.soft}" opacity=".18"/>
<rect class="run" x="570" y="62" width="60" height="4" rx="2" fill="${t.accent}"/></g>`)

// Endless icon marquee. Icons are embedded as data URIs: an SVG shown through <img> cannot load outside files.
const ICON = 76, STEP = 136
const stack = icons => t => {
  const H = 220, { css, body } = card(t, 1200, H), lap = STEP * STACK.length
  const items = [0, 1].flatMap(k => STACK.map(([, name], i) => {
    const x = k * lap + i * STEP
    return `<image x="${x}" y="${H / 2 - ICON / 2 - 12}" width="${ICON}" height="${ICON}" href="${icons[i]}"/><text x="${x + ICON / 2}" y="${H / 2 + ICON / 2 + 22}" text-anchor="middle" font-size="16" font-weight="600" fill="${t.soft}">${name}</text>`
  })).join('\n')
  return svg(1200, H, `Stack: ${STACK.map(s => s[1]).join(', ')}`, `${css}
.track{animation:roll ${STACK.length * 2.6}s linear infinite}@keyframes roll{to{transform:translateX(-${lap}px)}}`, `${body}
<defs><linearGradient id="fade"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".12" stop-color="#fff"/><stop offset=".88" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="edges"><rect x="16" y="16" width="1168" height="${H - 32}" fill="url(#fade)"/></mask></defs>
<g mask="url(#edges)"><g class="in"><g transform="translate(40 0)"><g class="track">
${items}</g></g></g></g>`)
}

async function icons(theme) {
  return Promise.all(STACK.map(async ([id]) => {
    const res = await fetch(`https://skillicons.dev/icons?i=${id}&theme=${theme}`)
    const text = await res.text()
    if (!res.ok || !text.includes('<svg')) throw new Error(`skillicons.dev ${id}: HTTP ${res.status}`)
    return `data:image/svg+xml;base64,${Buffer.from(text).toString('base64')}`
  }))
}

function footer(t) {
  const { css, body } = card(t, 1200, 150)
  return svg(1200, 150, `Thanks for visiting. ${FOOTER}`, `${css}
.pin{animation:bob 2.4s ease-in-out infinite}@keyframes bob{50%{transform:translateY(-5px)}}`, `${body}
<g class="in"><text x="600" y="68" text-anchor="middle" font-size="28" font-weight="700" fill="${t.ink}">Thanks for visiting</text>
<g transform="translate(${600 - FOOTER.length * 4.8 - 26} 82)"><path class="pin" d="M8 0a8 8 0 0 0-8 8c0 6 8 14 8 14s8-8 8-14a8 8 0 0 0-8-8zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" fill="${t.accent}"/></g>
<text x="${600 + 12}" y="100" text-anchor="middle" font-size="20" fill="${t.soft}">${FOOTER}</text></g>`)
}

const rows = { dark: await icons('dark'), light: await icons('light') }

const FILES = { carousel, footer, 'title-about': title('About'), 'title-stack': title('Stack'), 'title-activity': title('Activity') }
let n = 0
for (const [theme, t] of Object.entries(THEMES)) {
  for (const [name, draw] of Object.entries(FILES)) writeFileSync(new URL(`../assets/${name}-${theme}.svg`, import.meta.url), draw(t)), n++
  writeFileSync(new URL(`../assets/stack-${theme}.svg`, import.meta.url), stack(rows[theme])(t)), n++
}
console.log(`${n} files written to assets/`)
