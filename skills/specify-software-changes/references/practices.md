# From a request to a decision

## One question that changes the result

“Let a subscriber cancel online.” The account owner can already request cancellation through support. The billing policy says prepaid periods are not refunded. It says nothing about when access ends. A design mockup shows a confirmation banner.

An owner cancels on 10 May with access paid through 31 May. Can they still sign in on 11 May? Neither the refund policy nor the banner answers that question. Check existing support decisions before asking. If the answer is still missing, keep that part open. Do not invent a grace period, refund or account deletion.

## After the decision

Suppose the product owner confirms that only the owner can turn off renewal, access lasts until the existing expiry instant, and a second request has no further effect. Existing refunds and support cancellation stay unchanged. A useful specification could be:

| Criterion | Starting state and action | Observation that distinguishes success |
| --- | --- | --- |
| Renewal | The owner cancels a renewing plan paid until 1 June 00:00 UTC. | Reopening billing shows renewal off and the original expiry. A controlled renewal run produces no new charge. |
| Access | The subscriber tries a paid feature just before expiry and again at expiry. | Access works before the cutoff and is denied at the cutoff. |
| Repeat | The owner submits again after losing the first response. | The expiry and renewal state are unchanged; the account history shows one cancellation. |
| Role | A member who is not the owner tries to cancel another renewing plan. | The request is rejected and the owner still sees renewal enabled. |

These are proposed checks, not a report of execution. Use controlled time and a test billing boundary, not a real charge. A fake provider can establish the application's attempted calls, not live settlement. If only the renewal rule changes later, identify which other observations depend on it before reusing prior evidence.

## When a sentence suffices

“On the receipt, show the already formatted order number in the heading instead of the internal ID. For order `0007` with ID `42`, the heading must show `0007`; the existing detail link still opens order `42`.” No new data model, backlog item or written approval is implied.

## Sources

Reviewed 2026-12-26.

- [GOV.UK Service Manual: Writing user stories](https://www.gov.uk/service-manual/agile-delivery/writing-user-stories) connects actor, need and goal with acceptance outcomes. Its organizational mandates do not apply to this collection.
- [Cucumber: Gherkin reference](https://cucumber.io/docs/gherkin/reference) describes concrete examples, initial context, actions and observable outcomes. The examples above require neither Gherkin syntax nor a particular test runner.

Using a discriminating example to resolve a policy conflict is this collection's recommendation. The dates and business rules above are fictional.
