# Payment Links Manager

## 1. Project overview and scope

Merchants create payment links and filter them by status in a frontend-only dashboard. Restore the local register on load and select All. Merchants record payments locally. Exclude money movement, gateways, authentication, external APIs, servers and databases.

Show total, paid and due in INR, description, supplied contacts, local creation date and time, expiry date or “No expiry,” and effective status. Distinguish “No payment links yet” from a filter-specific message such as “No paid payment links” with a way back to All. Local synchronous actions need no loading screen.

## 2. Technology stack

Use Vite, React, strict TypeScript, responsive CSS, npm, ESLint, Vitest, React Testing Library, Playwright, and Git. Verify runtime and dependency compatibility before declaring Node support. Keep package.json and package-lock.json consistent and commit the lockfile at the authorized implementation checkpoint.

## 3. Architectural principles

| File | Responsibility |
|---|---|
| src/main.tsx | Mount the dashboard. |
| src/App.tsx | Compose the UI. Own restored records, mutation outcomes, persistence and the selected filter. Derive badges and filtered rows from the collection and one shared clock snapshot. |
| src/styles.css | Style responsive layouts, statuses, and focus indicators. |

Keep the following modules under src/payment-links/. Colocate unit and component tests with their subjects. Use tests/fixtures/ for shared fixture builders and tests/e2e/ for browser workflows.

| Module | Responsibility |
|---|---|
| PaymentLinkForm.tsx | Own raw drafts and field errors. Validate on submit, pass accepted input to App, manage focus, and clear on success. |
| PaymentLinkList.tsx | Render filters, balances, statuses, empty states and inline payment forms for eligible links. |
| payments.ts | Apply pure payment transitions to the latest collection. |
| storage.ts | Validate and restore versioned snapshots and save accepted mutations. |
| model.ts | Define the section 4 types. |
| validation.ts | Validate a whole draft at the supplied submission time. |
| money.ts | Parse rupees to integer paise and format INR. |
| expiry.ts | Validate dates, resolve expiry instants, and find the next eligible boundary. |
| selectors.ts | Derive status and filter without changing collection order. |
| useExpiryClock.ts | Own the boundary timer and browser lifecycle listeners. |

Capture time once for validation and creation. Generate a stable ID with crypto.randomUUID() per accepted submission. Prepend the completed record with an immutable functional React useState update. Keep clock reads, UUID generation, timers, DOM operations, and other effects outside state updaters and pure business rules. A reducer, global store, or new architectural abstraction requires demonstrated need and approval.

## 4. Data models and business invariants

| Type | Contract |
|---|---|
| PaymentLinkDraft | Raw strings for amount, description, email, phone, and expiry date, plus a partial-payment checkbox and minimum amount draft. Preserve incomplete input. |
| ValidatedPaymentLinkInput | Integer amountPaise, trimmed description, optional normalized email and phone (at least one present), and optional expiry pairing localDate with expiresAtMs. Partial-enabled links require minimumFirstPaymentPaise; omit it otherwise. |
| PaymentLink | Validated input plus unique id, createdAtMs, and integer amountPaidPaise (initially zero). Timestamps are epoch milliseconds. |
| EffectiveStatus | Active, Partially paid, Paid, or Expired. |
| StatusFilter | All or an EffectiveStatus. |
| ValidationResult | Discriminated success with validated input or failure with field-keyed errors. |

Approved product rules and acceptance boundaries:

- **Amount.** Trim and accept ungrouped digits, including leading zeros, optionally followed by a decimal point and one or two digits. Reject signs, separators, exponents, missing digits on either side of a decimal point, and excess precision. Split the string, pad the fraction to two digits, and check normalized digit length and bounds before numeric conversion. Store 1–50,000,000 paise inclusive. Use Intl.NumberFormat with en-IN, INR, and two fraction digits. Endpoints display as ₹0.01 and ₹5,00,000.00.
- **Description.** After trimming, require 1–100 Unicode code points inclusive. Use the same count for guidance and validation.
- **Contacts.** Trim both fields. Blank means absent. Require at least one and validate every supplied value. Email requires a local part, @, a dotted domain, and no whitespace. Preserve trimmed email. Accept ten mobile digits starting with 6–9, optionally prefixed by +91 with an optional single space after it. Normalize to +91 followed by ten digits. Associate the missing-contact error with both controls.
- **Expiry.** Allow blank or a real YYYY-MM-DD date in the user's local timezone. Reject rollover dates. Calculate the start of the following local calendar day using calendar arithmetic. At submission, including after a draft sits overnight, require that instant to be strictly future. Today qualifies until midnight. Preserve the selected date for display and the resolved instant across timezone changes.
- **Creation.** Failure preserves the draft and collection. Each success adds exactly one unpaid, initially Active record. Accept duplicate details with distinct IDs. Keep newest-first submission order even for equal timestamps. Retain the filter and announce where to find the new link if hidden.
- **Payments.** Apply amount syntax to minimums and payments. When enabled require a minimum from one paise through the total; ignore the disabled minimum. Due equals total minus paid. Accept only Active or Partially paid links. Recheck expiry at submission time and balance in the latest functional update. Full-only links require exact settlement; partial links enforce the minimum only on the first accepted payment. Reject overpayment and preserve invalid drafts and records. Update cumulative paid in place in the ordering, retaining identity and original details.
- **Status.** Derive Paid for zero due, then Expired at or past expiry, then Partially paid for positive paid, otherwise Active. Use one snapshot for badges, eligibility and filtering.
- **Storage.** Persist only ordered business records in a versioned localStorage envelope. Validate the entire snapshot including unique IDs, safe paise, reachable balances, configuration, contacts, dates and timestamps. Preserve stored expiry instants. On read or validation failure warn, preserve the snapshot and suppress writes for the session. On write failure warn, retain memory state and retry the complete snapshot on the next accepted mutation. Keep drafts and feedback temporary.
- **Clock.** Schedule one timeout for the earliest strictly future expiry with a balance due, idle when none qualifies. Cap delays at 2,147,483,647 ms and re-arm as needed. Read the actual time at each wake-up to reconcile all overdue links. Recompute on collection changes and resynchronize on focus, pageshow, and return to visible. Clear obsolete timers before re-arming. Remove timers and listeners on unmount. Avoid continuous polling.

## 5. Coding conventions

- Use meaningful PascalCase component and type names, camelCase functions and variables, and section 3 filenames. Keep functions and components focused. Handle optional and invalid values explicitly. Name business and timing limits. Avoid unnecessary any, assertions, duplicated rules, excessive memoization, and premature optimization. Follow repository lint and formatting rules. Comment on non-obvious decisions.
- Use semantic HTML, native controls, associated labels, and visible keyboard focus. Link guidance and errors with aria-describedby, set aria-invalid, and focus the first invalid control. Announce success in a polite status region and return focus to Amount. Preserve filter focus when results change. Show status text alongside color. Announce payment outcomes and storage failures. On rejection replace stale success and associate errors with the input. When payment removes a row, focus the selected filter.
- Use one semantic list aligned on desktop and stacked with labels on mobile. Wrap long contacts. At 320 CSS pixels, all controls and details must be reachable without horizontal page scrolling.

## 6. Dependency and scope constraints

Prefer native browser APIs and pure TypeScript utilities. Use localStorage for single-tab bookkeeping. Cross-tab synchronization, transaction history and external state libraries are outside scope. Before adding any dependency outside section 2, including form, schema, date, money, or UI libraries, explain its purpose, alternatives, compatibility, and benefit and obtain approval. Avoid unrelated files, refactors, features, and architectural redesign.

## 7. Agent working process

1. Read this file and inspect the relevant code. Identify affected requirements, invariants, and acceptance criteria.
2. Choose a focused approach within the architecture. Reuse existing components and utilities, update tests, and run focused checks during development.
3. Diagnose failures, correct root causes, and run the complete relevant checks in section 9.
4. Review the diff and new files against section 12, then report using section 13.

Proceed independently on routine implementation, testing, debugging, and targeted corrections within an authorized task. Obtain explicit approval for business changes, significant architectural changes, destructive operations, system-wide configuration changes, and external services. Dependency and Git approvals are specified in sections 6 and 10.

## 8. Testing strategy

- **Vitest — pure rules.** Exercise section 4 boundaries for amount parsing and formatting (including zero, negatives, over-limit values, and invalid syntax), trimmed Unicode length, contact combinations and normalization, and date validity. Include leap days, past dates, today, and just before, at, and after local midnight. Use explicit timezones including a daylight-saving transition. Test status precedence, absent expiry, filtering, and next-boundary selection. Cover minimums, full settlement, competing transitions, exact balances and invalid stored records.
- **React Testing Library — UI and lifecycle.** Use accessible queries and realistic interactions. Verify submission, draft preservation, field-error associations, focus, announcements, keyboard use, rapid identical submissions with distinct IDs, ordering, filter retention, and both empty states. Test conditional minimums, inline payment validation, filter focus recovery and independent storage failure policies. Control time to test filter movement, staggered and simultaneous expiries, long-delay re-arming, rescheduling on collection changes, cleanup, and delayed timer or tab-return recovery.
- **Playwright — merchant workflows.** Exercise the normal entry point against the production build on a dedicated strict-port preview server with reuse disabled. Cover creation, rejection, visible order, filters, partial settlement, reload restoration, automatic expiry, keyboard flow, desktop layout, and 320 CSS-pixel layout. Control browser time and timezone for expiry. Keep fixture routes and test-only payment controls out of production.

## 9. Verification and regression requirements

Configure these checks during implementation. From a clean checkout, run the applicable sequence:

~~~sh
npm ci
npm run lint
npm run typecheck
npm run test:unit
npm run build
npm exec -- playwright install chromium  # when the matching browser is required
npm run test:e2e
git diff --check
~~~

Type-check the app and test configuration. Run unit and component tests once via test:unit. Assert business outcomes. For defects, reproduce where practical, demonstrate a failing regression before the fix, correct the cause, and rerun the test. Preserve meaningful assertions, justify skips, disclose failures, and avoid test-only workarounds.

## 10. Git commit practices

Committing, pushing, force-pushing, and rewriting history each require explicit approval. Before committing, inspect status, staged and unstaged diffs, and untracked files. Confirm relevant checks passed. Exclude credentials, sensitive information, generated dependencies, build outputs, and unrelated artifacts.

Use concise Conventional Commit-style messages (docs, feat, fix, test, refactor). Separate repository context, initial implementation, requirement changes, and targeted corrections into logical checkpoints.

## 11. Requirement-change management

Compare the request with this file and the implementation. Identify added, modified, removed, and unaffected requirements, obsolete assumptions or criteria, and affected components, models, utilities, state transitions, and tests. Propose the smallest suitable change and obtain approval for consequential decisions. Update this file before implementing approved changes and remove superseded guidance. Update outdated tests while preserving unaffected invariants and regression coverage. Track intentional changes as requirement changes.

## 12. Definition of Done

Verify valid and invalid workflows against all applicable acceptance criteria, data invariants, architecture, accessibility, and responsive requirements. Verify exact balances, terminal-state rejection, reload fidelity and preservation of unreadable storage. Cover important edge cases and pass relevant lint, type-check, build, and tests. Check scope, dependencies, conventions, and documentation accuracy. Disclose limitations and leave the diff ready for the authorized checkpoint.

## 13. Completion report expectations

Report requirements delivered, changed files and responsibilities, significant decisions, preserved invariants, defects corrected, commands actually run and their outcomes, and Git status. Identify limitations and unverified scenarios. Claim browser, runtime, or screen-reader compatibility only where supported by evidence.
