import { useRef, useState, type FormEvent } from 'react'
import { DESCRIPTION_LIMIT, descriptionLength, validateDraft } from './validation'
import type { FieldErrors, PaymentLinkDraft, ValidatedPaymentLinkInput } from './model'

const empty: PaymentLinkDraft = { amount: '', description: '', email: '', phone: '', expiry: '', allowPartialPayments: false, minimumFirstPayment: '' }
type Field = Exclude<keyof PaymentLinkDraft, 'allowPartialPayments'>
type Props = {
  onCreate: (value: ValidatedPaymentLinkInput, now: number) => void
  onInvalidSubmission: () => void
}

export function PaymentLinkForm({ onCreate, onInvalidSubmission }: Props) {
  const [draft, setDraft] = useState(empty)
  const [errors, setErrors] = useState<FieldErrors>({})
  const amountRef = useRef<HTMLInputElement>(null)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const now = Date.now()
    const expiryInput = event.currentTarget.elements.namedItem('expiry')
    // A partially entered native date has an empty value but reports badInput.
    const incompleteDate = expiryInput instanceof HTMLInputElement && expiryInput.validity.badInput
    const result = validateDraft(draft, now, incompleteDate)
    if (!result.ok) {
      onInvalidSubmission()
      setErrors(result.errors)
      const first = Array.from(event.currentTarget.elements).find(control =>
        control instanceof HTMLInputElement && Object.hasOwn(result.errors, control.name)
      )
      if (first instanceof HTMLElement) first.focus()
      return
    }
    onCreate(result.value, now)
    setDraft(empty)
    setErrors({})
    amountRef.current?.focus()
  }
  function input(field: Field, hint?: string) {
    const describedBy = [hint, errors[field] && field + '-error'].filter(Boolean).join(' ')
    return {
      id: field, name: field, value: draft[field],
      'aria-invalid': Boolean(errors[field]), 'aria-describedby': describedBy || undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        const value = event.target.value
        setDraft(previous => ({ ...previous, [field]: value }))
      },
    }
  }
  function error(field: Field) {
    return errors[field] && <small className="error" id={field + '-error'}>{errors[field]}</small>
  }
  return <section className="panel" aria-labelledby="create-title">
    <h2 id="create-title">Create a link</h2>
    <form noValidate onSubmit={submit}>
      <label htmlFor="amount">Amount <span>INR</span></label>
      <div className="amount"><b aria-hidden="true">₹</b><input {...input('amount')} ref={amountRef} required inputMode="decimal" placeholder="0.00" /></div>
      {error('amount')}
      <label htmlFor="description">Description <span id="length">{descriptionLength(draft.description)} / {DESCRIPTION_LIMIT}</span></label>
      <input {...input('description', 'length')} required placeholder="e.g. Invoice #1042" />
      {error('description')}
      <fieldset><legend>Customer contact</legend><p id="contact-hint">Enter an email address or mobile number.</p>
        <label htmlFor="email">Email address</label>
        <input {...input('email', 'contact-hint')} type="email" autoComplete="email" placeholder="customer@example.com" />
        {error('email')}
        <label htmlFor="phone">Mobile number</label>
        <input {...input('phone', 'contact-hint')} type="tel" autoComplete="tel" placeholder="+91 9876543210" />
        {error('phone')}
      </fieldset>
      <label htmlFor="expiry">Expiry date <span>Optional</span></label>
      <input {...input('expiry')} type="date" />
      {error('expiry')}
      <label className="partial-option"><input type="checkbox" checked={draft.allowPartialPayments}
        onChange={event => {
          const checked = event.target.checked
          setDraft(previous => ({ ...previous, allowPartialPayments: checked }))
          setErrors(previous => ({ ...previous, minimumFirstPayment: undefined }))
        }} /> Allow partial payments</label>
      {draft.allowPartialPayments && <>
        <label htmlFor="minimumFirstPayment">Minimum first payment <span>INR</span></label>
        <input {...input('minimumFirstPayment')} required inputMode="decimal" />
        {error('minimumFirstPayment')}
      </>}
      <button className="primary" type="submit">Create payment link <span aria-hidden="true">↗</span></button>
    </form>
  </section>
}
