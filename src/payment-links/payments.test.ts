import { expect, it } from 'vitest'
import { fixture, validDraft } from '../../tests/fixtures/links'
import { validateDraft } from './validation'
import { recordPayment } from './payments'
import { effectiveStatus, visibleRows } from './selectors'
import { nextBoundary } from './expiry'

const link = { ...fixture('part', 100), allowPartialPayments: true as const, minimumFirstPaymentPaise: 500 }
it.each(['', '0', '-4', '1.009', '12.31'])('rejects invalid minimum %j only when enabled', minimumFirstPayment => {
  const draft = { ...validDraft, minimumFirstPayment }
  expect(validateDraft({ ...draft, allowPartialPayments: true }, 0).ok).toBe(false)
  const result = validateDraft(draft, 0)
  expect(result.ok && !('minimumFirstPaymentPaise' in result.value)).toBe(true)
})
it('allows a minimum equal to the total', () => {
  const result = validateDraft({ ...validDraft, allowPartialPayments: true, minimumFirstPayment: validDraft.amount }, 0)
  expect(result.ok && result.value.minimumFirstPaymentPaise).toBe(1230)
})
it.each(['5', '6'])('accepts first payment at or above minimum: %s', raw => {
  expect(recordPayment([link], link.id, raw, 0).error).toBeUndefined()
})
it('enforces first-only minimum, exact settlement, precedence and expiry scheduling', () => {
  const original = [link]
  expect(recordPayment(original, link.id, '4.99', 0).links).toBe(original)
  const first = recordPayment(original, link.id, '5', 0).links
  const next = recordPayment(first, link.id, '.01', 1)
  expect(next.links).toBe(first)
  const second = recordPayment(first, link.id, '0.01', 1).links
  expect(second[0].amountPaidPaise).toBe(501)
  expect(visibleRows(second, 'Partially paid', 99)).toHaveLength(1)
  expect(nextBoundary(second, 1)).toBe(100)
  expect(effectiveStatus(second[0], 100)).toBe('Expired')
  expect(recordPayment(second, link.id, '7.29', 100).links).toBe(second)
  expect(recordPayment(second, link.id, '7.30', 99).links).toBe(second)
  const full = recordPayment(second, link.id, '7.29', 99).links
  expect(full[0].amountPaidPaise).toBe(link.amountPaise)
  expect(effectiveStatus(full[0], 100)).toBe('Paid')
  expect(nextBoundary(full, 0)).toBe(Infinity)
  expect(recordPayment(full, link.id, '0.01', 99).links).toBe(full)
})
it('requires full settlement for a full-only link', () => {
  const links = [fixture('full')]
  expect(recordPayment(links, 'full', '12.29', 0).links).toBe(links)
  expect(recordPayment(links, 'full', '12.30', 0).links[0].amountPaidPaise).toBe(1230)
})
