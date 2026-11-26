export const MAX_PAISE = 50_000_000
const maxDigits = String(MAX_PAISE)
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

export function parseAmount(raw: string): number | undefined {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(raw.trim())
  if (!match) return
  const digits = (match[1] + (match[2] ?? '').padEnd(2, '0')).replace(/^0+/, '')
  if (!digits || digits.length > maxDigits.length ||
      (digits.length === maxDigits.length && digits > maxDigits)) return
  return Number(digits)
}

export function formatAmount(paise: number) {
  return currency.format(paise / 100)
}
