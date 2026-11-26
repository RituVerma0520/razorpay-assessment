// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { StrictMode } from 'react'
import App from './App'
import { restoreLinks, STORAGE_KEY } from './payment-links/storage'
import { fixture } from '../tests/fixtures/links'
import { MAX_DELAY } from './payment-links/useExpiryClock'

it('preserves invalid drafts, reports accessible errors and creates only accepted duplicates', async () => {
  const user = userEvent.setup()
  const ids = vi.spyOn(crypto, 'randomUUID')
  try {
    render(<App />)
    const button = screen.getByRole('button', { name: 'Create payment link' })
    const amount = screen.getByLabelText(/amount/i)
    const description = screen.getByLabelText(/description/i)
    const email = screen.getByLabelText('Email address')
    await user.type(description, 'Deposit')
    await user.click(button)
    expect(document.activeElement).toBe(amount)
    expect(screen.getByRole('textbox', { name: 'Email address', description: /Enter an email address or mobile number/ })).toBe(email)
    expect(email.getAttribute('aria-describedby')).toContain('email-error')
    expect(screen.getByLabelText('Mobile number').getAttribute('aria-describedby')).toContain('phone-error')
    expect((description as HTMLInputElement).value).toBe('Deposit')
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
    await user.click(screen.getByRole('button', { name: 'Paid' }))
    for (let i = 0; i < 2; i++) {
      await user.type(amount, '123.01')
      if (i) await user.type(description, 'Deposit')
      await user.type(email, 'm@example.com')
      await user.click(button)
      expect(document.activeElement).toBe(amount)
      expect(screen.getByRole('status').textContent).toContain('View it under All or Active')
    }
    expect(ids.mock.results).toHaveLength(2)
    expect(new Set(ids.mock.results.map(result => result.value)).size).toBe(2)
    expect(screen.getByText('No paid payment links')).toBeTruthy()
    screen.getByRole('button', { name: 'Show all links' }).focus()
    await user.keyboard('{Enter}')
    const all = screen.getByRole('button', { name: 'All' })
    expect(all.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getAllByText('Deposit')).toHaveLength(2)
    expect(document.activeElement).toBe(all)
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  } finally { ids.mockRestore() }
})

it('reconciles simultaneous and staggered expiry, paid fixtures and long delays', () => {
  vi.useFakeTimers()
  vi.setSystemTime(0)
  const links = [fixture('a', 5), fixture('b', 5), fixture('c', MAX_DELAY + 20), fixture('settled', 5, true)]
  const view = render(<App initialLinks={links} />)
  const active = screen.getByRole('button', { name: 'Active' })
  active.focus()
  act(() => active.click())
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
  act(() => vi.advanceTimersByTime(5))
  expect(screen.getAllByRole('listitem')).toHaveLength(1)
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Active' }))
  act(() => vi.advanceTimersByTime(MAX_DELAY))
  expect(screen.getByText('c')).toBeTruthy()
  act(() => vi.advanceTimersByTime(15))
  expect(screen.getByText('No active payment links')).toBeTruthy()
  act(() => screen.getByRole('button', { name: 'Paid' }).click())
  expect(within(screen.getByRole('listitem')).getByText('settled')).toBeTruthy()
  view.unmount()
  expect(vi.getTimerCount()).toBe(0)
})

it.each(['focus', 'pageshow', 'visibilitychange'])('recovers overdue links on %s and cancels outstanding work', event => {
  vi.useFakeTimers()
  vi.setSystemTime(0)
  const view = render(<StrictMode><App initialLinks={[fixture('early', 100), fixture('later', 500)]} /></StrictMode>)
  vi.setSystemTime(200)
  const dispatch = () => { (event === 'visibilitychange' ? document : window).dispatchEvent(new Event(event)) }
  act(dispatch)
  expect(within(screen.getAllByRole('listitem')[0]).getByText('Expired')).toBeTruthy()
  expect(vi.getTimerCount()).toBe(1)
  view.unmount()
  expect(vi.getTimerCount()).toBe(0)
  act(dispatch)
  expect(vi.getTimerCount()).toBe(0)
})

it('keeps successive submissions at the same instant and reschedules for the earlier expiry', () => {
  vi.useFakeTimers()
  const now = new Date(2026, 0, 1, 23, 59, 59).getTime()
  vi.setSystemTime(now)
  render(<App />)
  const amount = screen.getByLabelText(/amount/i)
  const description = screen.getByLabelText(/description/i)
  const email = screen.getByLabelText('Email address')
  const expiry = screen.getByLabelText(/expiry date/i)
  for (const [name, day] of [['Later', '2026-01-10'], ['Sooner', '2026-01-01']]) {
    for (const [field, value] of [[amount, '10'], [email, 'a@example.com'], [description, name], [expiry, day]] as const) {
      fireEvent.change(field, { target: { value } })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Create payment link' }))
  }
  const rows = screen.getAllByRole('listitem')
  expect(within(rows[0]).getByText('Sooner')).toBeTruthy()
  expect(within(rows[1]).getByText('Later')).toBeTruthy()
  act(() => vi.advanceTimersByTime(0))
  expect(vi.getTimerCount()).toBe(1)
  act(() => vi.advanceTimersByTime(1000))
  expect(within(rows[0]).getByText('Expired')).toBeTruthy()
  expect(within(rows[1]).getByText('Active')).toBeTruthy()
})

it('rejects an incomplete native date even when the browser exposes an empty value', () => {
  render(<App />)
  fireEvent.change(screen.getByLabelText(/amount/i), { target: { value: '25' } })
  fireEvent.change(screen.getByLabelText(/description/i), { target: { value: 'Deposit' } })
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'a@example.com' } })
  const date = screen.getByLabelText(/expiry date/i)
  Object.defineProperty(date, 'validity', { value: { badInput: true } })
  fireEvent.click(screen.getByRole('button', { name: 'Create payment link' }))
  expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  expect(document.activeElement).toBe(date)
  expect(date.getAttribute('aria-invalid')).toBe('true')
})

it('focuses Email for missing contacts and preserves the complete draft', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.type(screen.getByLabelText(/amount/i), '12.30')
  await user.type(screen.getByLabelText(/description/i), 'Invoice')
  const form = screen.getByRole('button', { name: 'Create payment link' }).closest('form')!
  const draft = Array.from(new FormData(form))
  await user.click(screen.getByRole('button', { name: 'Create payment link' }))
  expect(Array.from(new FormData(form))).toEqual(draft)
  expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  for (const name of ['Email address', 'Mobile number']) {
    const field = screen.getByRole('textbox', { name })
    expect(field.getAttribute('aria-invalid')).toBe('true')
    const errorId = field.id + '-error'
    expect(field.getAttribute('aria-describedby')?.split(' ')).toContain(errorId)
    expect(document.getElementById(errorId)?.textContent).toBe('Enter an email address or mobile number.')
  }
  expect(document.activeElement).toBe(screen.getByLabelText('Email address'))
})

it('validates the conditional minimum and ignores a disabled minimum draft', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.type(screen.getByLabelText(/amount/i), '10')
  await user.type(screen.getByLabelText(/description/i), 'Service')
  await user.type(screen.getByLabelText('Email address'), 'a@example.com')
  const checkbox = screen.getByRole('checkbox', { name: 'Allow partial payments' })
  await user.click(checkbox)
  const minimum = screen.getByLabelText(/Minimum first payment/)
  const submit = screen.getByRole('button', { name: 'Create payment link' })
  await user.click(submit)
  expect(document.activeElement).toBe(minimum)
  await user.type(minimum, '11')
  await user.click(submit)
  expect(minimum.getAttribute('aria-invalid')).toBe('true')
  await user.click(checkbox)
  expect(screen.queryByLabelText(/Minimum first payment/)).toBeNull()
  await user.click(submit)
  expect(screen.getByRole('listitem').textContent).toContain('Full balance required')
})

it('validates batched payments against the latest remaining balance and reports the last attempt', () => {
  const link = { ...fixture('invoice'), allowPartialPayments: true as const, minimumFirstPaymentPaise: 100 }
  render(<StrictMode><App initialLinks={[link]} /></StrictMode>)
  const input = screen.getByLabelText('Payment amount (INR)') as HTMLInputElement
  fireEvent.change(input, { target: { value: '10' } })
  const form = screen.getByRole('button', { name: 'Record payment' }).closest('form')!
  act(() => { fireEvent.submit(form); fireEvent.submit(form) })
  expect(screen.getByRole('listitem').textContent).toContain('Paid ₹10.00 · Due ₹2.30')
  expect(screen.getByRole('status').textContent).toContain('up to ₹2.30')
  expect(input.value).toBe('10')
  expect(document.activeElement).toBe(input)
})

it.each(['malformed', 'read exception'])('blocks all writes after %s while allowing local creation', failure => {
  window.localStorage.setItem(STORAGE_KEY, '{')
  if (failure === 'read exception') vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => { throw new Error('denied') })
  const save = vi.spyOn(window.localStorage, 'setItem')
  render(<StrictMode><App /></StrictMode>)
  expect(screen.getByRole('alert').textContent).toContain('this tab only')
  createInvoice('Session only')
  expect(screen.getByRole('listitem').textContent).toContain('Session only')
  expect(save).not.toHaveBeenCalled()
  if (failure === 'malformed') expect(window.localStorage.getItem(STORAGE_KEY)).toBe('{')
})

function createInvoice(name: string) {
  fireEvent.change(screen.getByLabelText(/^Amount/), { target: { value: '10' } })
  fireEvent.change(screen.getByLabelText(/Description/), { target: { value: name } })
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'a@example.com' } })
  fireEvent.click(screen.getByRole('button', { name: 'Create payment link' }))
}
it('retains a failed write and retries the full snapshot only after an accepted mutation', () => {
  const save = vi.spyOn(window.localStorage, 'setItem').mockImplementationOnce(() => { throw new Error('quota') })
  render(<App />)
  createInvoice('First')
  expect(screen.getByRole('alert').textContent).toContain('could not be saved')
  expect(screen.getByRole('listitem').textContent).toContain('First')
  fireEvent.click(screen.getByRole('button', { name: 'Create payment link' }))
  expect(save).toHaveBeenCalledTimes(1)
  createInvoice('Second')
  expect(save).toHaveBeenCalledTimes(2)
  expect(restoreLinks().links.map(link => link.description)).toEqual(['Second', 'First'])
  expect(screen.queryByRole('alert')).toBeNull()
})

it('reconciles the visible row when a payment reaches expiry ahead of the timer callback', () => {
  vi.useFakeTimers()
  vi.setSystemTime(0)
  render(<App initialLinks={[fixture('late payment', 100)]} />)
  const save = vi.spyOn(window.localStorage, 'setItem')
  const input = screen.getByLabelText('Payment amount (INR)')
  fireEvent.change(input, { target: { value: '12.30' } })
  vi.setSystemTime(100)
  fireEvent.click(screen.getByRole('button', { name: 'Record payment' }))
  expect(screen.getByRole('status').textContent).toContain('expired')
  const row = within(screen.getByRole('listitem'))
  expect(row.getByText('Expired')).toBeTruthy()
  expect(row.queryByRole('button', { name: 'Record payment' })).toBeNull()
  expect(row.getByText('Paid ₹0.00 · Due ₹12.30')).toBeTruthy()
  expect(save).not.toHaveBeenCalled()
})
