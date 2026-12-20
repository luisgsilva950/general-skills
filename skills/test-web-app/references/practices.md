# Browser checks that can fail for the right reason

## A save that appears to work

Seed a draft named “Harbor” and rename it “Quay” in an isolated fixture. The UI shows an optimistic success toast before the request finishes. Wait for the matching write, verify its outcome, then reopen the record through a fresh read. Check the saved name. If local storage restores the draft, use a separate authenticated context or query the fixture's authoritative state before claiming server persistence.

A mocked rejection can establish that the UI retains the edit and offers recovery. It says nothing about how the production service stores the record. Inspect traces locally for the failed step and redact cookies, tokens and personal content from reports.

## Two identical buttons

In Playwright Test, scope the event to the item whose state matters. Assume two distinct rows and a status cell that initially reads “Draft”.

```ts
const row = page.getByRole('row').filter({ hasText: 'Order A-17' })
const state = row.getByRole('status')
await expect(state).toHaveText('Draft')
await row.getByRole('button', { name: 'Preview', exact: true }).click()
await expect(state).toHaveText('Preview ready')
```

If the page polls continuously, these assertions can still succeed. On failure, inspect the locator count, blocked controls, relevant request and rendered error before changing the timeout. A retry that sometimes passes leaves the race unexplained.

## Sources

Reviewed 2026-12-19.

- [Anthropic webapp-testing](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/webapp-testing) inspired the distinction between local setup and inspecting the rendered page. Its Apache-2.0 examples use Python. This procedure follows the installed runner and uses product state for readiness.
- [Playwright best practices](https://playwright.dev/docs/best-practices) covers isolation and user-facing locators. [Assertions](https://playwright.dev/docs/test-assertions) describes retries in Playwright Test. The [Page API](https://playwright.dev/docs/api/class-page#page-wait-for-load-state) discourages using network idleness as a testing signal. Check the installed binding and version before adapting the example.
