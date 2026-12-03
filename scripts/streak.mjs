// Streak card from the same contributions data as the game.
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { loadDays } from './game.mjs'
import { THEMES, card, svg } from './glass.mjs'

export function stats(days) {
  if (days.some(d => !d.date || !Number.isInteger(d.count))) throw new Error('Every day needs a date and a count')
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date))
  let run = 0, longest = 0
  for (const day of sorted) longest = Math.max(longest, run = day.count ? run + 1 : 0)
  // Today may still get a contribution, so an empty last day does not end the streak.
  let i = sorted.length - (sorted.at(-1).count ? 1 : 2), current = 0
  while (i >= 0 && sorted[i--].count) current++
  const year = sorted.at(-1).date.slice(0, 4)
  const total = sorted.filter(d => d.date.startsWith(year)).reduce((sum, d) => sum + d.count, 0)
  return { current, longest, total, year }
}

export function render({ current, longest, total, year }, theme) {
  const t = THEMES[theme], { css, body } = card(t, 1200, 300)
  const length = 2 * Math.PI * 84, offset = (length * (1 - (longest ? current / longest : 0))).toFixed(1)
  const text = (x, y, size, fill, value, weight = 500) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="${weight}" fill="${fill}">${value}</text>`
  const side = (x, value, label) => text(x, 156, 64, t.ink, value, 800) + text(x, 200, 22, t.soft, label)
  const label = `Current streak ${current} days, longest streak in the past year ${longest} days, ${total} contributions in ${year}`
  return svg(1200, 300, label, `${css}
.ring{animation:fill 1.8s ease-out both}@keyframes fill{from{stroke-dashoffset:${length.toFixed(1)}}}`, `${body}
${side(240, total.toLocaleString('en-US'), `Contributions in ${year}`)}
<circle cx="600" cy="130" r="84" fill="none" stroke="${t.soft}" stroke-opacity=".18" stroke-width="12"/>
<circle class="ring" cx="600" cy="130" r="84" fill="none" stroke="${t.accent}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${length.toFixed(1)}" stroke-dashoffset="${offset}" transform="rotate(-90 600 130)"${current ? '' : ' opacity="0"'}/>
${text(600, 152, 64, t.ink, current, 800)}${text(600, 255, 22, t.soft, 'Current streak, days')}
${side(960, longest, 'Longest streak, past year (days)')}`)
}

// Usage: node scripts/streak.mjs
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const result = stats(await loadDays())
  mkdirSync('dist', { recursive: true })
  for (const theme of Object.keys(THEMES)) writeFileSync(`dist/streak-${theme}.svg`, render(result, theme))
  console.log('dist/streak-dark.svg, dist/streak-light.svg:', JSON.stringify(result))
}
