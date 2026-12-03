// Writes the static section art into assets/. Text comes from portfolio-clean/content/me.ts (line numbers noted).
// Usage: node scripts/assets.mjs
import { writeFileSync } from 'node:fs'
import { THEMES, card, svg } from './glass.mjs'

const SLIDES = [
  { head: 'About', lines: [ // me.ts:80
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
const FOOTER = 'Meycauayan, Bulacan, Philippines' // me.ts:70
const SLOT = 4, LOOP = SLOT * SLIDES.length

function carousel(t) {
  const { css, body } = card(t, 1200, 360)
  // Negative delays so every slide is already mid-cycle on the first frame.
  const delay = i => `style="animation-delay:${i ? i * SLOT - LOOP : 0}s"`
  const slides = SLIDES.map((s, i) => `<g class="s${i ? '' : ' first'}" ${delay(i)}><text x="80" y="106" font-size="42" font-weight="800" fill="${t.ink}">${s.head}</text>
${s.lines.map((line, j) => `<text x="80" y="${164 + j * 38}" font-size="26" fill="${t.soft}">${line}</text>`).join('\n')}</g>`).join('\n')
  const dots = SLIDES.map((_, i) => `<circle cx="${568 + i * 32}" cy="316" r="6" fill="${t.soft}" opacity=".3"/><circle class="s${i ? '' : ' first'}" ${delay(i)} cx="${568 + i * 32}" cy="316" r="6" fill="${t.accent}"/>`).join('')
  const label = SLIDES.map(s => `${s.head}: ${s.lines.join(' ')}`).join(' ')
  return svg(1200, 360, label, `${css}
.s{opacity:0;animation:fade ${LOOP}s ease-in-out infinite}.first{opacity:1}
@keyframes fade{0%,1.5%{opacity:0}4.5%,33.333%{opacity:1}35.5%,100%{opacity:0}}`, `${body}\n${slides}\n${dots}`)
}

const title = name => t => svg(1200, 72, name, '.run{animation:slide 4s ease-in-out infinite alternate}@keyframes slide{from{transform:translateX(-90px)}to{transform:translateX(90px)}}',
  `<text x="600" y="42" text-anchor="middle" font-size="34" font-weight="700" fill="${t.ink}">${name}</text>
<rect x="480" y="58" width="240" height="4" rx="2" fill="${t.soft}" opacity=".18"/>
<rect class="run" x="570" y="58" width="60" height="4" rx="2" fill="${t.accent}"/>`)

// Glass rails above and below the skillicons row (GitHub cannot layer an <img> over an SVG).
const rail = flip => t => svg(1200, 28, '', '.run{animation:slide 9s ease-in-out infinite alternate}@keyframes slide{from{transform:translateX(-400px)}to{transform:translateX(400px)}}',
  `<defs><linearGradient id="g"><stop offset="0" stop-color="${t.teal}" stop-opacity="0"/><stop offset=".5" stop-color="${t.accent}"/><stop offset="1" stop-color="${t.teal}" stop-opacity="0"/></linearGradient></defs>
<g${flip ? ' transform="matrix(1 0 0 -1 0 28)"' : ''}><path d="M17 28V24Q17 6 39 6H1161Q1183 6 1183 24V28" fill="${t.accent}" fill-opacity=".07" stroke="${t.accent}" stroke-opacity=".35" stroke-width="1.5"/>
<rect class="run" x="450" y="5" width="300" height="3" fill="url(#g)"/></g>`).replace(/ role="img" aria-label=""/, ' aria-hidden="true"').replace('<title></title>\n', '')

function footer(t) {
  const { css, body } = card(t, 1200, 140)
  return svg(1200, 140, FOOTER, css, `${body}\n<text x="600" y="79" text-anchor="middle" font-size="26" font-weight="600" fill="${t.ink}">${FOOTER}</text>`)
}

const FILES = { carousel, footer, 'title-about': title('About'), 'title-stack': title('Stack'), 'title-activity': title('Activity'), 'stack-top': rail(false), 'stack-bottom': rail(true) }
for (const [name, draw] of Object.entries(FILES))
  for (const [theme, t] of Object.entries(THEMES)) writeFileSync(new URL(`../assets/${name}-${theme}.svg`, import.meta.url), draw(t))
console.log(`${Object.keys(FILES).length * 2} files written to assets/`)
