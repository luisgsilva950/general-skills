# Pilot search ranking for the support team

**Status** — Pilot approved. The default search route remains unchanged.

## Decision

Only accounts on the support team's pilot list may use the new ranking. Keep all other accounts on the existing ranking. If the list is unavailable or membership is uncertain, use the existing ranking.

## Why this scope

In a replay of 40 anonymized support queries, the new ranking placed the expected article first for 32 queries. The current ranking did so for 27. The sample contains no customer queries, so it cannot establish whether customers would see the same benefit.

| Option | What we learn | Who encounters a regression |
| --- | --- | --- |
| Continue offline replay | Ranking accuracy on labeled queries | Nobody using the live product |
| Pilot with support | Whether agents find relevant articles during real cases | Pilot participants |
| Switch the default | How the change affects every audience | All users |

## Review and recovery

The support lead will review failed searches after one week. If a pilot participant sees an article outside their access scope, pause the pilot and follow the access incident procedure. Keep the existing route available throughout the trial.

Expanding to customers requires a separate decision informed by a representative customer sample and the pilot findings. This record does not confirm that the pilot has started.
