# 0004 - Multi-school fundraising and individual review

2026-12-24, UTC-06:00 | main at 6e3cce1 | Stage 0, planning only

## Owner decisions

These answers update 0002 and questions 1 through 4 of 0003.

- The first use case is a multi-school organization fundraising for
  Make-A-Wish. The product tracks volunteer time. Donation processing
  has not been requested.
- Each installation initially serves one organization with multiple
  teams or chapters. Revisit independent organizations sharing an
  installation later. Test different organizations on separate installs.
- Members submit hours. Officers review and approve submissions individually.
- Exactly one server operator is the superuser, with a personal account
  and name. They can change sensitive server settings through the UI.
  Developers can make deeper changes. The separate organization admin
  in 0002 remains unconfirmed. Developer access to source does not imply
  an additional privileged account.

## Proposed changes to the stages

0. Replace the pantry walkthrough with the joint fundraiser below.
   Confirm whether schools correspond to chapters. Keep chapter labels
   configurable so other groups can use the same structure.
1. Map officer authority separately from team membership. Decide who can
   appoint officers, update ordinary settings and see cross-school reports.
   Define what happens when officers graduate or a member changes schools.
2. Plan first-run setup, recovery and transfer of the sole operator role.
   Test that a handover leaves exactly one operator and that officers
   cannot change sensitive settings.
3. Make individual review central to the first working release. Track the
   reviewer, time, outcome and any correction reason. Propose returning
   errors to the member and keeping revision history. Avoid self-approval.
4. Verify that renaming chapters and changing form fields preserves
   historical totals. The cleanup case in 0002 is optional. Bulk entry
   and automatic approval are outside the confirmed first workflow.
5. Before a pilot, review what student information is actually needed,
   who can see it and when it should be removed. Test officer turnover.
6. Include a fictional multi-school setup in public examples. Do not use
   real student records. The other release criteria in 0002 still apply.

## Proposed acceptance example

Two members attend the same fundraiser. North submits 90 minutes and
South submits 60. An officer approves North's entry. South's entry stays
pending. Only 90 minutes count. South corrects the entry to 45 minutes
after a review request. Once approved, the report shows North 90, South
45 and the organization 135 minutes. Neither the original 60 minutes nor
the correction is counted twice. These figures assume credit follows
the member's school and only approved hours count.

## Handoff

Read 0001 through 0003 and AGENTS.md and checked Git status. Prior planning
files remain untracked. Added only this entry. Checked totals by hand.
No application tests apply. No implementation, commits or remote changes.

Next ask about officer scope, cross-school credit, how activities are
identified and who reviews officers' own hours. Then resolve reporting,
membership, privacy, customization, hosting and licensing questions.
No plan approval yet.
