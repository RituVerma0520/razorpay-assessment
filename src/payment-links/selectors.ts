import type { EffectiveStatus, PaymentLink, StatusFilter } from './model'

export function effectiveStatus(link: PaymentLink, now: number): EffectiveStatus {
  if (link.amountPaidPaise === link.amountPaise) return 'Paid'
  if (link.expiry && now >= link.expiry.expiresAtMs) return 'Expired'
  return link.amountPaidPaise > 0 ? 'Partially paid' : 'Active'
}

export function visibleRows(links: readonly PaymentLink[], filter: StatusFilter, now: number) {
  return links.map(link => ({ link, status: effectiveStatus(link, now) }))
    .filter(row => filter === 'All' || row.status === filter)
}
