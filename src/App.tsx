import { useEffect, useState } from 'react'
import { PaymentLinkForm } from './payment-links/PaymentLinkForm'
import { PaymentLinkList } from './payment-links/PaymentLinkList'
import type { PaymentLink, StatusFilter, ValidatedPaymentLinkInput } from './payment-links/model'
import { visibleRows } from './payment-links/selectors'
import { useExpiryClock } from './payment-links/useExpiryClock'

import { recordPayment } from './payment-links/payments'
import { restoreLinks, saveLinks } from './payment-links/storage'

export interface PaymentFeedback {
  linkId: string
  error?: string
}

export default function App({ initialLinks }: { initialLinks?: PaymentLink[] }) {
  const [initial] = useState(() => initialLinks ? { links: initialLinks, warning: '' } : restoreLinks())
  const [register, setRegister] = useState<{
    links: PaymentLink[]
    notice: { text: string; payment?: PaymentFeedback } | null
    revision: number
  }>({ links: initial.links, notice: null, revision: 0 })
  const { links, notice, revision } = register
  const [warning, setWarning] = useState(initial.warning)
  const [filter, setFilter] = useState<StatusFilter>('All')
  const [now, setClockSnapshot] = useExpiryClock(links)
  useEffect(() => {
    if (revision && !initial.warning) setWarning(saveLinks(links))
  }, [links, revision, initial.warning])

  function create(value: ValidatedPaymentLinkInput, createdAtMs: number) {
    const link: PaymentLink = { ...value, createdAtMs, id: crypto.randomUUID(), amountPaidPaise: 0 }
    const hidden = filter !== 'All' && filter !== 'Active'
    const text = hidden ? 'Payment link created. View it under All or Active.' : 'Payment link created.'
    setRegister(previous => ({ links: [link, ...previous.links], revision: previous.revision + 1, notice: { text } }))
  }
  function pay(linkId: string, raw: string) {
    const submittedAt = Date.now()
    setClockSnapshot(submittedAt)
    setRegister(previous => {
      const result = recordPayment(previous.links, linkId, raw, submittedAt)
      return {
        links: result.links,
        revision: result.error ? previous.revision : previous.revision + 1,
        notice: { text: result.error ?? 'Payment recorded.', payment: { linkId, error: result.error } },
      }
    })
  }
  return <>
    <header><div className="bar"><span className="brand"><i aria-hidden="true">↗</i> Merchant workspace</span></div></header>
    <main><h1>Payment links</h1><p className="intro">Create and track payment requests for your customers.</p>
      <div className="workspace"><PaymentLinkForm onCreate={create} onInvalidSubmission={() => setRegister(previous => ({ ...previous, notice: null }))} />
        <PaymentLinkList rows={visibleRows(links, filter, now)} filter={filter} onFilter={setFilter} total={links.length} onPayment={pay} feedback={notice?.payment} />
      </div>
      <div role="status" aria-live="polite">{notice && <p className="notice" key={revision}>{notice.text}</p>}</div>
      {warning && <p className="error" role="alert">{warning}</p>}
    </main>
  </>
}
