export interface PaymentLinkDraft {
  amount: string
  description: string
  email: string
  phone: string
  expiry: string
}

export interface ValidatedPaymentLinkInput {
  amountPaise: number
  description: string
  email?: string
  phone?: string
  expiry?: { localDate: string; expiresAtMs: number }
}

export interface PaymentLink extends ValidatedPaymentLinkInput {
  id: string
  createdAtMs: number
  paymentState: 'unpaid' | 'paid'
}

export type EffectiveStatus = 'Active' | 'Paid' | 'Expired'
export type StatusFilter = 'All' | EffectiveStatus
export type FieldErrors = Partial<Record<keyof PaymentLinkDraft, string>>
export type ValidationResult =
  | { ok: true; value: ValidatedPaymentLinkInput }
  | { ok: false; errors: FieldErrors }
