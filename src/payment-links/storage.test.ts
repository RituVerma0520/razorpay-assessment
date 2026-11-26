// @vitest-environment jsdom
import { expect, it } from 'vitest'
import { fixture } from '../../tests/fixtures/links'
import { restoreLinks, saveLinks, STORAGE_KEY } from './storage'

const valid = fixture('example')
it.each([
  { amountPaise: 0 }, { amountPaidPaise: -1 }, { amountPaidPaise: 2.1 }, { amountPaidPaise: 1231 },
  { amountPaidPaise: 1 }, { allowPartialPayments: true }, { minimumFirstPaymentPaise: 1 },
  { allowPartialPayments: true, minimumFirstPaymentPaise: 100, amountPaidPaise: 99 },
  { email: 'bad' }, { phone: '+91undefined' }, { createdAtMs: 1e20 }, { expiry: {} }, { id: '' },
  { expiry: { localDate: '2026-02-31', expiresAtMs: Date.now() } },
])('rejects the entire snapshot for invalid record %j', patch => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, links: [valid, { ...valid, id: 'other', ...patch }] }))
  expect(restoreLinks()).toEqual({ links: [], warning: expect.any(String) })
  expect(restoreLinks().warning).toBeTruthy()
})
it.each(['{', '{"version":2,"links":[]}', JSON.stringify({ version: 1, links: [valid, valid] })])('preserves unsupported or corrupt data', raw => {
  window.localStorage.setItem(STORAGE_KEY, raw)
  expect(restoreLinks().warning).toBeTruthy()
  expect(window.localStorage.getItem(STORAGE_KEY)).toBe(raw)
})
it('round-trips ordered records with a fixed expiry instant from another timezone', () => {
  const links = [{ ...valid, allowPartialPayments: true as const, minimumFirstPaymentPaise: 5, amountPaidPaise: 15,
    expiry: { localDate: '2026-01-01', expiresAtMs: Date.parse('2026-01-02T00:00:00+05:30') } }, fixture('older')]
  expect(saveLinks(links)).toBe('')
  expect(restoreLinks()).toEqual({ warning: '', links })
})
