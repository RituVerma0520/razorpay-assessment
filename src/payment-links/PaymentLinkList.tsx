import { useRef } from 'react'
import type { StatusFilter } from './model'
import type { visibleRows } from './selectors'
import { formatAmount } from './money'

const filters: StatusFilter[] = ['All', 'Active', 'Paid', 'Expired']
const createdDateTime = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true,
})

export function PaymentLinkList({ rows, filter, onFilter, total }: {
  rows: ReturnType<typeof visibleRows>
  filter: StatusFilter
  onFilter: (value: StatusFilter) => void
  total: number
}) {
  const allFilter = useRef<HTMLButtonElement>(null)
  function showAll() {
    onFilter('All')
    allFilter.current?.focus()
  }
  return <section className="panel register" aria-labelledby="register-title">
    <h2 id="register-title">Link register <span className="count">{total}</span></h2>
    <div className="filters" role="group" aria-label="Filter by status">{filters.map(value =>
      <button key={value} ref={value === 'All' ? allFilter : undefined} type="button" aria-pressed={filter === value} onClick={() => onFilter(value)}>{value}</button>
    )}</div>
    {rows.length ? <ul className="records">{rows.map(({ link, status }) =>
      <li key={link.id}>
        <div className="record-head"><h3>{link.description}</h3><strong>{formatAmount(link.amountPaise)}</strong></div>
        <span className={'badge ' + status.toLowerCase()}>{status}</span>
        <dl><div><dt>Customer contact</dt><dd>{link.email && <div>{link.email}</div>}{link.phone && <div>{link.phone}</div>}</dd></div>
          <div><dt>Created</dt><dd>{createdDateTime.format(link.createdAtMs)}</dd></div>
          <div><dt>Expiry</dt><dd>{link.expiry?.localDate ?? 'No expiry'}</dd></div></dl>
      </li>
    )}</ul> : <div className="empty">
      <div className="link-mark" aria-hidden="true"><i /><i /></div>
      <h3>{total ? 'No ' + filter.toLowerCase() + ' payment links' : 'No payment links yet'}</h3>
      {filter !== 'All' ? <button type="button" onClick={showAll}>Show all links</button>
        : <p>Create your first link using the form.</p>}
    </div>}
  </section>
}
