import type { PaymentLink } from './model'
import { formatAmount, parseAmount } from './money'
import { effectiveStatus } from './selectors'

export function recordPayment(links: PaymentLink[], id: string, raw: string, now: number) {
  const link = links.find(item => item.id === id)
  if (!link) return { links, error: 'Payment link no longer exists.' }
  const status = effectiveStatus(link, now)
  if (status === 'Paid' || status === 'Expired') return { links, error: 'This link is ' + status.toLowerCase() + '.' }
  const amount = parseAmount(raw)
  const due = link.amountPaise - link.amountPaidPaise
  if (amount === undefined || amount > due) return { links, error: 'Enter a positive amount up to ' + formatAmount(due) + ' with up to two decimal places.' }
  if (!link.allowPartialPayments && amount !== due) return { links, error: 'Record the full balance of ' + formatAmount(due) + '.' }
  if (link.allowPartialPayments && !link.amountPaidPaise && amount < link.minimumFirstPaymentPaise)
    return { links, error: 'The first payment must be at least ' + formatAmount(link.minimumFirstPaymentPaise) + '.' }
  return { links: links.map(item => item === link ? { ...item, amountPaidPaise: item.amountPaidPaise + amount } : item) }
}
