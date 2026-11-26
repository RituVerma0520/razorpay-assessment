const MAX_PAISE = '50000000'
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

export function parseAmount(raw: string): number | undefined {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(raw.trim())
  if (!match) return
  const digits = (match[1] + (match[2] ?? '').padEnd(2, '0')).replace(/^0+/, '')
  if (!digits || digits.length > MAX_PAISE.length ||
      (digits.length === MAX_PAISE.length && digits > MAX_PAISE)) return
  return Number(digits)
}

export function formatAmount(paise: number) {
  return currency.format(paise / 100)
}
