import assert from 'node:assert/strict'
import { test } from 'node:test'
import { render, stats } from './streak.mjs'

// A fake calendar: one entry per day from 2025-12-30, with the given counts.
const fake = counts => counts.map((count, i) => ({ date: new Date(Date.UTC(2025, 11, 30 + i)).toISOString().slice(0, 10), count }))

test('current streak, longest streak and total for the latest year', () => {
  assert.deepEqual(stats(fake([5, 5, 5, 5, 0, 2, 3])), { current: 2, longest: 4, total: 15, year: '2026' })
})

test('an empty today does not break the streak yet; two empty days do', () => {
  assert.equal(stats(fake([0, 1, 1, 0])).current, 2)
  assert.equal(stats(fake([1, 1, 0, 0])).current, 0)
})

test('days are sorted by date; missing counts throw', () => {
  assert.equal(stats(fake([1, 0, 1, 1]).reverse()).current, 2)
  assert.throws(() => stats([{ date: '2026-01-01' }]), /count/)
})

test('both themes render a sane ring, including an all-zero calendar', () => {
  for (const theme of ['dark', 'light']) for (const counts of [[1, 1, 0, 1], [0, 0]]) {
    const svg = render(stats(fake(counts)), theme)
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/)
    assert.match(svg, /@keyframes fill/)
  }
})
