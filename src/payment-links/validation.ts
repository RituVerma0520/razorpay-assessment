import { parseAmount } from './money'
import { expirationBoundary } from './expiry'
import type { FieldErrors, PaymentLinkDraft, ValidationResult } from './model'

export const emailPattern = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/
export const mobilePattern = /^(?:\+91 ?)?([6-9]\d{9})$/
export const DESCRIPTION_LIMIT = 100
export const descriptionLength = (text: string) => Array.from(text.trim()).length

export function validateDraft(draft: PaymentLinkDraft, now: number, incompleteDate = false): ValidationResult {
  const errors: FieldErrors = {}
  const amountPaise = parseAmount(draft.amount)
  const description = draft.description.trim()
  const email = draft.email.trim()
  const phone = draft.phone.trim()
  const mobile = mobilePattern.exec(phone)
  const localDate = draft.expiry.trim()
  const end = expirationBoundary(localDate)

  if (amountPaise === undefined) errors.amount = 'Enter ₹0.01 to ₹5,00,000 with up to two decimal places, without commas.'
  if (!description || descriptionLength(description) > DESCRIPTION_LIMIT)
    errors.description = 'Enter a description of 1 to 100 characters.'
  if (!email && !phone) errors.email = errors.phone = 'Enter an email address or mobile number.'
  if (email && !emailPattern.test(email)) errors.email = 'Enter a valid email address.'
  if (phone && !mobile) errors.phone = 'Enter a 10-digit Indian mobile number, optionally starting with +91.'
  if (incompleteDate || (localDate && (end === undefined || end <= now))) errors.expiry = 'Choose today or a later valid date.'
  const minimum = draft.allowPartialPayments ? parseAmount(draft.minimumFirstPayment) : undefined
  if (draft.allowPartialPayments && (minimum === undefined || (amountPaise !== undefined && minimum > amountPaise)))
    errors.minimumFirstPayment = 'Enter a positive minimum no greater than the total, with up to two decimal places.'
  if (amountPaise === undefined || Object.keys(errors).length) return { ok: false, errors }
  return { ok: true, value: {
    ...(minimum === undefined ? { allowPartialPayments: false } : { allowPartialPayments: true, minimumFirstPaymentPaise: minimum }),
    amountPaise, description, email: email || undefined, phone: mobile ? '+91' + mobile[1] : undefined,
    expiry: end === undefined ? undefined : { localDate, expiresAtMs: end },
  } }
}
