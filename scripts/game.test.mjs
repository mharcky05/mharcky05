import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { parseCalendar, parseHtml, render, route } from './game.mjs'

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

test('popped boxes grow back within a second, so the grid never empties', () => {
  const svg = render(days, 'dark')
  const total = Number(svg.match(/animation:([\d.]+)s linear/)[1])
  const frames = [...svg.matchAll(/@keyframes b\d+\{0%,([\d.]+)%.*?scale\(0\);opacity:0\}([\d.]+)%\{transform:scale\(1\)/g)]
  assert.equal(frames.length, route(days).length)
  for (const [, pop, back] of frames) assert.ok((back - pop) / 100 * total <= 1)
})

test('parses the public contributions HTML, including counts', () => {
  const cell = (row, col, date, level, tip) => `<td tabindex="0" data-date="${date}" id="contribution-day-component-${row}-${col}" data-level="${level}" class="ContributionCalendar-day"></td><tool-tip for="contribution-day-component-${row}-${col}" class="sr-only">${tip}</tool-tip>`
  const html = cell(0, 1, '2026-01-11', 4, '1,204 contributions on January 11th.') + cell(0, 0, '2026-01-04', 0, 'No contributions on January 4th.') + cell(1, 0, '2026-01-05', 1, '1 contribution on January 5th.')
  assert.deepEqual(parseHtml(html), [
    { col: 0, row: 0, level: 0, date: '2026-01-04', count: 0 },
    { col: 0, row: 1, level: 1, date: '2026-01-05', count: 1 },
    { col: 1, row: 0, level: 4, date: '2026-01-11', count: 1204 },
  ])
  assert.throws(() => parseHtml('<html></html>'), /No contribution days/)
  assert.throws(() => parseHtml(html.replace(/<tool-tip.*?<\/tool-tip>/, '')), /No count/)
})
