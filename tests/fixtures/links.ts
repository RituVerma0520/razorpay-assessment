import type { PaymentLink, PaymentLinkDraft } from '../../src/payment-links/model'

export const validDraft: PaymentLinkDraft = {
  allowPartialPayments: false, minimumFirstPayment: '', amount: '12.30', description: 'Invoice', email: 'a@example.com', phone: '', expiry: '',
}
export function fixture(id: string, end?: number, paid = false): PaymentLink {
  return {
    id, createdAtMs: 0, amountPaise: 1230, description: id, email: validDraft.email,
    allowPartialPayments: false, amountPaidPaise: paid ? 1230 : 0,
    expiry: end === undefined ? undefined : { localDate: '2026-01-01', expiresAtMs: end },
  }
}
