import { useEffect, useRef } from 'react'
import type { StatusFilter } from './model'
import type { visibleRows } from './selectors'
import { formatAmount } from './money'

import type { PaymentFeedback } from '../App'

const filters: StatusFilter[] = ['All', 'Active', 'Partially paid', 'Paid', 'Expired']
const createdDateTime = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true,
})

export function PaymentLinkList({ rows, filter, onFilter, total, onPayment, feedback }: {
  rows: ReturnType<typeof visibleRows>
  filter: StatusFilter
  onFilter: (value: StatusFilter) => void
  onPayment: (id: string, raw: string) => void
  feedback?: PaymentFeedback
  total: number
}) {
  const allFilter = useRef<HTMLButtonElement>(null)
  const selectedFilter = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!feedback) return
    const input = document.getElementById('payment-' + feedback.linkId)
    if (input instanceof HTMLInputElement) {
      if (!feedback.error) input.value = ''
      input.focus()
    } else {
      selectedFilter.current?.focus()
    }
  }, [feedback])
  function showAll() {
    onFilter('All')
    allFilter.current?.focus()
  }
  return <section className="panel register" aria-labelledby="register-title">
    <h2 id="register-title">Link register <span className="count">{total}</span></h2>
    <div className="filters" role="group" aria-label="Filter by status">{filters.map(value =>
      <button key={value} ref={button => {
        if (value === 'All') allFilter.current = button
        if (value === filter) selectedFilter.current = button
      }} type="button" aria-pressed={filter === value} onClick={() => onFilter(value)}>{value}</button>
    )}</div>
    {rows.length ? <ul className="records">{rows.map(({ link, status }) =>
      <li key={link.id}>
        <div className="record-head"><h3>{link.description}</h3><strong>Total {formatAmount(link.amountPaise)}</strong></div>
        <span className={'badge ' + status.toLowerCase().replace(' ', '-')}>{status}</span>
        <p className="balances">Paid {formatAmount(link.amountPaidPaise)} · Due {formatAmount(link.amountPaise - link.amountPaidPaise)}</p>
        <dl><div><dt>Customer contact</dt><dd>{link.email && <div>{link.email}</div>}{link.phone && <div>{link.phone}</div>}</dd></div>
          <div><dt>Created</dt><dd>{createdDateTime.format(link.createdAtMs)}</dd></div>
          <div><dt>Expiry</dt><dd>{link.expiry?.localDate ?? 'No expiry'}</dd></div></dl>
        {(status === 'Active' || status === 'Partially paid') &&
          <form className="payment-entry" onSubmit={event => {
            event.preventDefault()
            const input = event.currentTarget.elements.namedItem('payment')
            if (input instanceof HTMLInputElement) onPayment(link.id, input.value)
          }}>
            <label htmlFor={'payment-' + link.id}>Payment amount (INR)</label>
            <small id={'terms-' + link.id}>{!link.allowPartialPayments ? 'Full balance required.' :
              link.amountPaidPaise === 0 ? 'Minimum first payment: ' + formatAmount(link.minimumFirstPaymentPaise) : 'Partial payments allowed.'}</small>
            <input id={'payment-' + link.id} name="payment" inputMode="decimal"
              aria-describedby={'terms-' + link.id + (feedback?.linkId === link.id && feedback.error ? ' error-' + link.id : '')}
              aria-invalid={Boolean(feedback?.linkId === link.id && feedback.error)} />
            {feedback?.linkId === link.id && feedback.error && <small className="error" id={'error-' + link.id}>{feedback.error}</small>}
            <button type="submit">Record payment</button>
          </form>}
      </li>
    )}</ul> : <div className="empty">
      <div className="link-mark" aria-hidden="true"><i /><i /></div>
      <h3>{total ? 'No ' + filter.toLowerCase() + ' payment links' : 'No payment links yet'}</h3>
      {filter !== 'All' ? <button type="button" onClick={showAll}>Show all links</button>
        : <p>Create your first link using the form.</p>}
    </div>}
  </section>
}
