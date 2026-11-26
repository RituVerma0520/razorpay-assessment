import { describe, expect, it } from 'vitest'
import { fixture, validDraft } from '../../tests/fixtures/links'
import { parseAmount, formatAmount } from './money'
import { validateDraft } from './validation'
import { expirationBoundary, nextBoundary } from './expiry'
import { effectiveStatus, visibleRows } from './selectors'

describe('integer paise', () => {
  it.each(['0', '-1', '+1', '.1', '1.', '1.001', '1,000', '1e2', '500000.01', '9'.repeat(400), ' '])('rejects %s', raw => {
    expect(parseAmount(raw)).toBeUndefined()
  })
  it.each([[' 000.01 ', 1, '₹0.01'], ['500000', 50000000, '₹5,00,000.00'], ['001.2', 120, '₹1.20']] as const)('formats %s exactly', (raw, paise, display) => {
    expect(parseAmount(raw)).toBe(paise)
    expect(formatAmount(paise)).toBe(display)
  })
})
it('counts trimmed Unicode code points', () => {
  for (const [value, ok] of [['  ', false], ['😀'.repeat(100), true], ['😀'.repeat(101), false]] as const) {
    expect(validateDraft({ ...validDraft, description: ' ' + value + ' ' }, 0).ok).toBe(ok)
  }
})
it.each([[' ', ' ', false], ['invalid', '9876543210', false], ['a@b.co', '5876543210', false],
  ['', '+91 9876543210', true], ['', '+919876543210', true], ['', '9876543210', true], ['a@b.co', '', true]] as const)(
  'validates both contacts %s / %s', (email, phone, ok) => {
    const result = validateDraft({ ...validDraft, email, phone }, 0)
    expect(result.ok).toBe(ok)
    if (result.ok && phone) expect(result.value.phone).toBe('+919876543210')
  })
it('accepts real calendar dates through the entire selected local day', () => {
  expect(expirationBoundary('2024-02-29')).toBe(new Date(2024, 2, 1).getTime())
  for (const raw of ['2025-02-29', '2026-13-01', '01/02/26']) expect(expirationBoundary(raw)).toBeUndefined()
  const midnight = new Date(2026, 0, 2).getTime()
  for (const delta of [-1, 0, 1]) {
    expect(validateDraft({ ...validDraft, expiry: '2026-01-01' }, midnight + delta).ok).toBe(delta < 0)
  }
})
it('resolves the New York spring transition as a 23-hour calendar day', () => {
  expect(expirationBoundary('2026-03-08')).toBe(Date.parse('2026-03-09T04:00:00Z'))
  expect(expirationBoundary('2026-03-07')).toBe(Date.parse('2026-03-08T05:00:00Z'))
})
it('shares status precedence, inclusive boundaries and stable order across filters', () => {
  const links = [fixture('paid', 20, true), fixture('old', 10), fixture('next', 30), fixture('open')]
  expect(links.map(link => effectiveStatus(link, 10))).toEqual(['Paid', 'Expired', 'Active', 'Active'])
  expect(visibleRows(links, 'Active', 10).map(row => row.link.id)).toEqual(['next', 'open'])
  expect(nextBoundary(links, 10)).toBe(30)
  expect(nextBoundary(links, 30)).toBe(Infinity)
})
