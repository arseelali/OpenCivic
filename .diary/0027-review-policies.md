# 0027 - Review policies and v0.2 acceptance tests

2026-12-25 UTC-06:00 | main at 9369201 | Planning

The checkout included the uncommitted 0026 entry and index update,
consistent with the last planning handoff. The owner answered all eight
remaining policy questions. These decisions refine 0026 and move part of
the communication work in 0018 forward.

## Owner decisions

1. Require an explanation for each officer adjustment.
2. Show members the original and revised values and the explanation.
   Keep internal notes private.
3. Escalate appeals to organization officers. The superuser has final authority.
4. Allow unlimited appeals on a rejected submission.
5. Flag time over the configured daily limit for review. Allow submission.
6. Warn about overlapping times or possible duplicates. Allow submission.
7. Automatically save unfinished submissions as drafts while typing.
8. Include basic in-app approval and rejection notifications in v0.2.
   Keep the full notification center and email preferences in v0.5.

## Proposed interpretation and checks

- One appeal can be open per entry at a time. A new appeal may follow
  any rejection. If no eligible organization officer is available, route
  to the superuser. After a superuser ruling, send further appeals directly
  to that role so a lower role cannot overturn it. Preserve every round.
- With a two-hour limit, 100 minutes already logged and a 30-minute
  submission, accept the entry and show the reviewer a 10-minute overage.
  A deliberate overlapping entry is allowed after warning. A retry of
  the same save after a timeout must never create a second record.
- Interrupt autosave, show that work is unsaved, retry and reopen the
  same private draft. Autosave never submits, notifies or changes totals.
- For the school example in 0026, block a 45-to-30-minute adjustment
  without a reason. After approval show both values, reason and a single
  notice linked to the record. Keep private notes out of messages and CSV.
- For the pantry example, reject, appeal, reject again and appeal again.
  Each rejection produces one notice. Credit the final 77 minutes once.

## Handoff

Updated this entry and INDEX.md only. Check index coverage and local links.
No runtime tests apply to planning. Next confirm the escalation interpretation
and permission to begin v0.2. Start with member navigation, private drafts,
minute-based entries and the scoped review queue. No commit or push.
