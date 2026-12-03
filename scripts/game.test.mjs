import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { parseCalendar, render, route } from './game.mjs'

const days = parseCalendar(JSON.parse(readFileSync(new URL('./sample-calendar.json', import.meta.url), 'utf8')))

test('route visits every active day once, left to right', () => {
  const path = route(days)
  assert.equal(path.length, days.filter(d => d.level).length)
  assert.equal(new Set(path).size, path.length)
  assert.ok(path.every((d, i) => !i || d.col >= path[i - 1].col))
})

test('both themes render one popping box per active day, with sane keyframes', () => {
  for (const theme of ['dark', 'light']) {
    const svg = render(days, theme)
    assert.equal(svg.match(/@keyframes b\d+/g).length, route(days).length)
    assert.doesNotMatch(svg, /NaN|undefined|Infinity|-\d+\.\d+%/)
    assert.ok([...svg.matchAll(/([\d.]+)%/g)].every(m => Number(m[1]) <= 100))
  }
})

test('empty calendar still renders; bad response throws', () => {
  assert.doesNotMatch(render(days.map(d => ({ ...d, level: 0 })), 'dark'), /NaN|undefined/)
  assert.throws(() => parseCalendar({ errors: [{ message: 'Bad credentials' }] }), /Bad credentials/)
})

test('Glim is 2x, labelled, readable at README width, and never covers the label', () => {
  for (const theme of ['dark', 'light']) {
    const svg = render(days, theme)
    const width = Number(svg.match(/viewBox="0 0 (\d+)/)[1])
    const label = svg.match(/<text[^>]* y="(\d+)"[^>]*font-size="(\d+)"[^>]*>Glim's commit run<\/text>/)
    assert.ok(label, 'label missing')
    assert.ok(Number(label[2]) * 846 / width >= 14)
    assert.match(svg, /<rect class="bulb" x="12" y="0" width="8" height="4"/)
    const ys = [...svg.match(/@keyframes gy\{.*/)[0].matchAll(/translateY\(([\d.-]+)px/g)].map(m => Number(m[1]))
    assert.ok(Math.min(...ys) > Number(label[1]) + 4)
  }
})
