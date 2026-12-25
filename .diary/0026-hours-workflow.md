# 0026 - v0.2 hours decisions and acceptance plan

2026-12-25 UTC-06:00 | main at 9369201 | Planning

The previous push was verified against origin/main at 9369201. The
checkout was clean before this entry. The owner answered all 18 discovery
questions. This resolves the policy questions in 0025.

## Confirmed decisions

1. Offer both duration and start/end entry.
2. Allow past service dates and optional organization submission deadlines.
3. Provide a configurable daily maximum.
4. Save unfinished submissions as drafts.
5. Support organization-defined activity categories.
6. Members can edit or withdraw pending submissions.
7. Officers can directly edit submitted hours.
8. Rejection requires an explanation.
9. Members can appeal a rejection.
10. Officers can revoke approval with a mandatory explanation.
11. Enable officer self-approval by default, with an organization switch.
12. Organizations can require supporting evidence.
13. Allow multiple files per submission.
14. Default to five files per submission and 10 MB per file.
    The superuser can change both limits.
15. Officers can leave private internal notes.
16. Record individual minutes without rounding.
17. Members can export their own history as CSV.
18. Credit stays with the chapter where service was earned after transfer.

## Proposed workflow and tests

These details are recommendations pending owner feedback.

- Store one integer minute count per revision. Preserve entered times
  when supplied. 14:08 to 15:25 and a duration of 1 h 17 min both give
  77 minutes. Test local date boundaries and overnight shifts.
- Start with deadlines and daily caps off. Apply deadlines to first
  submission so timely entries can be corrected later. Check combined
  pending and approved minutes per member and service day. Exclude the
  revision being replaced. Reject stale reviews after a member edit.
- Drafts stay private. Only pending entries enter the review queue.
  Withdrawal removes the entry from review while preserving history.
  Require mandatory evidence at submission. A failed upload must leave
  the draft recoverable. Test file limits, access and backup restoration.
- Keep member-visible reasons separate from internal notes. Record the
  actor, time, previous and new values and reason for direct adjustments.
  Label self-approvals. Revoke before revising an approved record.
- Route appeals to another eligible reviewer when possible. Define the
  fallback for single-officer groups before implementing it. Pending
  appeals, rejected, withdrawn and revoked entries receive no credit.
- Show current status and credited minutes separately in member CSV.
  Never include internal notes or private attachment URLs. Enforce scope
  on the server for every read, review, download and export.
- School test: 750 approved minutes plus 45 pending remains 750. Adjust
  to 30 and approve once for 780. Transfer chapters and check attribution.
  Revoke once for 750. A repeated request must leave 750 unchanged.
- Pantry test: submit 77 minutes independently with optional evidence,
  reject with a reason, appeal and approve once. The CSV totals 77 and
  the member cannot see internal notes. Test without events or goals.

## Handoff

Updated this entry and INDEX.md only. Verify links and arithmetic.
No application tests apply to this discussion. Resolve appeal fallback,
adjustment transparency and cap enforcement, then obtain v0.2 go-ahead.
Previous live delivery verification predates the revised emails in 0024.
