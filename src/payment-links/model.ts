export interface PaymentLinkDraft {
  amount: string
  description: string
  email: string
  phone: string
  allowPartialPayments: boolean
  minimumFirstPayment: string
  expiry: string
}

type PaymentConfig =
  | { allowPartialPayments: false; minimumFirstPaymentPaise?: never }
  | { allowPartialPayments: true; minimumFirstPaymentPaise: number }

export type ValidatedPaymentLinkInput = PaymentConfig & {
  amountPaise: number
  description: string
  email?: string
  phone?: string
  expiry?: { localDate: string; expiresAtMs: number }
}

export type PaymentLink = ValidatedPaymentLinkInput & {
  id: string
  createdAtMs: number
  amountPaidPaise: number
}

export type EffectiveStatus = 'Active' | 'Partially paid' | 'Paid' | 'Expired'
export type StatusFilter = 'All' | EffectiveStatus
export type FieldErrors = Partial<Record<keyof PaymentLinkDraft, string>>
export type ValidationResult =
  | { ok: true; value: ValidatedPaymentLinkInput }
  | { ok: false; errors: FieldErrors }
