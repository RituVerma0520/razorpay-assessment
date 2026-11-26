import type { PaymentLink } from './model'

export function expirationBoundary(date: string): number | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return
  const [year, month, day] = date.split('-').map(Number)
  const local = new Date(0)
  local.setHours(0, 0, 0, 0)
  local.setFullYear(year, month - 1, day)
  if (!year || local.getFullYear() !== year || local.getMonth() !== month - 1 || local.getDate() !== day) return
  local.setDate(day + 1)
  local.setHours(0, 0, 0, 0)
  return local.getTime()
}

export function nextBoundary(links: readonly PaymentLink[], now: number) {
  let earliest = Infinity
  for (const link of links) {
    const end = link.expiry?.expiresAtMs
    if (link.amountPaidPaise < link.amountPaise && end !== undefined && end > now) earliest = Math.min(earliest, end)
  }
  return earliest
}
