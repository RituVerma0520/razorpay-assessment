import { useState } from 'react'
import { PaymentLinkForm } from './payment-links/PaymentLinkForm'
import { PaymentLinkList } from './payment-links/PaymentLinkList'
import type { PaymentLink, StatusFilter, ValidatedPaymentLinkInput } from './payment-links/model'
import { visibleRows } from './payment-links/selectors'
import { useExpiryClock } from './payment-links/useExpiryClock'

export default function App({ initialLinks = [] }: { initialLinks?: PaymentLink[] }) {
  const [links, setLinks] = useState(initialLinks)
  const [filter, setFilter] = useState<StatusFilter>('All')
  const [notice, setNotice] = useState<{ id: string; text: string } | null>(null)
  const now = useExpiryClock(links)
  function create(value: ValidatedPaymentLinkInput, createdAtMs: number) {
    const link: PaymentLink = { ...value, createdAtMs, id: crypto.randomUUID(), paymentState: 'unpaid' }
    setLinks(previous => [link, ...previous])
    const hidden = filter === 'Paid' || filter === 'Expired'
    setNotice({ id: link.id, text: hidden ? 'Payment link created. View it under All or Active.' : 'Payment link created.' })
  }
  return <>
    <header><div className="bar"><span className="brand"><i aria-hidden="true">↗</i> Merchant workspace</span></div></header>
    <main><h1>Payment links</h1><p className="intro">Create and track payment requests for your customers.</p>
      <div className="workspace"><PaymentLinkForm onCreate={create} onInvalidSubmission={() => setNotice(null)} />
        <PaymentLinkList rows={visibleRows(links, filter, now)} filter={filter} onFilter={setFilter} total={links.length} />
      </div>
      <div role="status" aria-live="polite">{notice && <p className="notice" key={notice.id}>{notice.text}</p>}</div>
    </main>
  </>
}
