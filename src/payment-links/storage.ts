import type { PaymentLink } from './model'
import { MAX_PAISE } from './money'
import { DESCRIPTION_LIMIT, descriptionLength, emailPattern, mobilePattern } from './validation'

export const STORAGE_KEY = 'payment-links-manager.register'
const READ_WARNING = 'Saved links could not be loaded. Changes will stay in this tab only.'
const WRITE_WARNING = 'Changes are in this tab but could not be saved. The next accepted change will retry saving.'

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function integer(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value)
}
function timestamp(value: unknown): value is number {
  return integer(value) && Number.isFinite(new Date(value).getTime())
}
function validExpiry(value: unknown, created: number) {
  if (value === undefined) return true
  if (!object(value) || Object.keys(value).length !== 2 || typeof value.localDate !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(value.localDate) || value.localDate.startsWith('0000') ||
      !timestamp(value.expiresAtMs) || value.expiresAtMs <= created) return false
  // Check the calendar date independently of the device's current timezone.
  const utc = new Date(value.localDate + 'T00:00:00Z')
  if (!Number.isFinite(utc.getTime()) || utc.toISOString().slice(0, 10) !== value.localDate) return false
  const dayMs = 86_400_000
  return Math.abs(value.expiresAtMs - (utc.getTime() + dayMs)) <= dayMs
}
const recordFields = new Set(['id', 'createdAtMs', 'amountPaise', 'amountPaidPaise', 'description', 'email',
  'phone', 'allowPartialPayments', 'minimumFirstPaymentPaise', 'expiry'])
function validLink(value: unknown): value is PaymentLink {
  if (!object(value) || Object.keys(value).some(key => !recordFields.has(key))) return false
  const { id, createdAtMs, amountPaise, amountPaidPaise, allowPartialPayments, minimumFirstPaymentPaise,
    description, email, phone, expiry } = value
  if (typeof id !== 'string' || !id.trim() || !timestamp(createdAtMs) || !validExpiry(expiry, createdAtMs)) return false
  if (typeof description !== 'string' || description !== description.trim() || !description ||
      descriptionLength(description) > DESCRIPTION_LIMIT) return false
  if (!email && !phone) return false
  if (email !== undefined && (typeof email !== 'string' || !emailPattern.test(email))) return false
  if (phone !== undefined && (typeof phone !== 'string' || !mobilePattern.test(phone) || phone !== '+91' + mobilePattern.exec(phone)?.[1])) return false
  if (!integer(amountPaise) || amountPaise < 1 || amountPaise > MAX_PAISE ||
      !integer(amountPaidPaise) || amountPaidPaise < 0 || amountPaidPaise > amountPaise) return false
  if (allowPartialPayments === false)
    return minimumFirstPaymentPaise === undefined && (amountPaidPaise === 0 || amountPaidPaise === amountPaise)
  return allowPartialPayments === true && integer(minimumFirstPaymentPaise) &&
    minimumFirstPaymentPaise >= 1 && minimumFirstPaymentPaise <= amountPaise &&
    (amountPaidPaise === 0 || amountPaidPaise >= minimumFirstPaymentPaise)
}
export function restoreLinks(): { links: PaymentLink[]; warning: string } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === null) return { links: [], warning: '' }
    const snapshot: unknown = JSON.parse(raw)
    if (object(snapshot) && snapshot.version === 1 && Array.isArray(snapshot.links) &&
        snapshot.links.every(validLink) && new Set(snapshot.links.map(link => link.id)).size === snapshot.links.length)
      return { links: snapshot.links, warning: '' }
  } catch { /* Storage access and JSON parsing can both fail. */ }
  return { links: [], warning: READ_WARNING }
}
export function saveLinks(links: PaymentLink[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, links }))
    return ''
  } catch {
    return WRITE_WARNING
  }
}
