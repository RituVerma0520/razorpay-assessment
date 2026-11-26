# Payment Links Manager

A frontend-only merchant dashboard for creating payment requests and reviewing them in a newest-first register. Filter by All, Active, Partially paid, Paid, or Expired. The form supports keyboard entry, inline errors, and optional end-of-day expiry. The register stacks its details on narrow screens.

## Screenshots

| Link register | Amount above the limit |
| --- | --- |
| ![Active payment request in the link register](docs/screenshots/link-register.png) | ![Amount field focused with the INR range error](docs/screenshots/amount-validation.png) |
| **Missing contact details** | **Invalid contact details** |
| ![Empty email and mobile fields with the required-contact message](docs/screenshots/required-contact.png) | ![Separate validation errors for an invalid email and mobile number](docs/screenshots/invalid-contacts.png) |

These screenshots show the earlier register before payment recording and persistence. The current register shows the local creation time alongside the date, and a failed submission clears the previous success message.

## Run locally

The verified development environment is Node 25.8.1 with npm 11.12.0 on macOS ARM64. Use this combination to reproduce the checks. Installation requires access to the npm registry and package tarball URLs in the lockfile.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a production preview, run `npm run build` followed by `npm run preview`.

## Architecture and behavior

Vite builds a strict TypeScript and React application with plain CSS. App owns the restored collection, selected filter, and submission feedback. PaymentLinkForm owns drafts and field errors. PaymentLinkList renders the register. Modules in `src/payment-links/` validate drafts, parse money, resolve expiry, and derive filtered rows. The expiry hook provides one shared clock snapshot.

- Enter ₹0.01 through ₹5,00,000 using ungrouped decimal digits and up to two fractional digits. Parsing produces integer paise. Display uses Indian digit grouping.
- Descriptions accept 1–100 trimmed Unicode code points. Supply an email address, an Indian mobile number, or both. Every supplied contact must validate. Mobile numbers normalize to +91 followed by ten digits.
- Each created link gets its own UUID. Identical requests are allowed. Failed submissions retain the draft. Creating a record preserves the selected filter.
- Today is a valid expiry date until local midnight. The boundary is the start of the next local calendar day. It stays fixed if the device changes timezone. A single capped timer updates the register and reconciles overdue links when the page resumes. Paid takes precedence over expiry.
- Select **Allow partial payments** to require a minimum first payment. An eligible row accepts an inline **Record payment**. Full-only links require the entire balance; partial links accept any positive amount up to the balance after the first successful payment. Recording updates cumulative paid and due without moving the row or transferring money.
- Links are saved in this browser’s localStorage. Reload restores the register and recalculates status; drafts and filter selection reset. An unreadable snapshot is preserved and the tab switches to session-only operation. If a write fails, accepted changes stay in memory and the next accepted change retries the full snapshot.
- Use one tab for edits. Concurrent tabs do not synchronize. There is no transaction history, authentication, gateway, backend, or external storage service.

## Verification

```sh
npm run lint
npm run typecheck
npm run test:unit
npm run build
npm exec -- playwright install chromium
npm run test:e2e
git diff --check
```

Vitest runs domain tests and React Testing Library component tests. Playwright starts a dedicated production preview on port 4178 and tests Chromium at 1440px and 320px widths. Build before running E2E and keep that port free. The browser install is needed only when the matching revision is absent. Browser coverage is limited to Chromium; keyboard tests do not establish screen-reader compatibility.
