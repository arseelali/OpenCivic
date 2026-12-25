# 0037 - Feature sequence and v0.3 member management

2026-12-25 UTC-06:00 | main at c7535b0 | Planning

The checkout was clean, nine commits ahead of origin. The latest commit
matches 0036. The owner wants the planned features in place before the
final design pass. This supersedes the request in 0036 for another visual
review before moving to v0.3. Keep the current interface as a working
baseline. The palette and typography remain provisional.

## Sequence

Follow the approved scope in 0018 and 0019. Finish v0.3 member management,
v0.4 events, v0.5 communications, v0.6 reports, v0.7 customization and
v0.8 operator tools. Check for any missing v0 requirements, including the
installable PWA, before calling the product feature complete. Keep the
post-v0 ideas in section 8 of 0018 separate. No change to pilot or release
authorization.

Reserve a dedicated UX and visual design pass after v0.8 and before the
v0.9 release candidate. Repeated redesigns while navigation is changing
would leave important journeys untested. Keep fixing blockers, accessible
interaction, mobile usability and error recovery in each feature. Record
friction as it appears. At feature completion review the whole journey
for members, both levels of officers and the operator with both examples
from 0017. Check busy, empty, restricted and interrupted states. Base the
layout and visual identity on those tasks. Check the default and customized
themes, remove generic decoration and verify any improvements by repeating
the same tasks before the release candidate.

## Proposed v0.3 checkpoints

These are proposed implementation boundaries. They refine the member
management row in 0018. No new access or deletion policies are approved here.

| Checkpoint | Deliver and demonstrate |
| --- | --- |
| 0.3.1 | Private profiles and optional photos. Reuse the existing roster. A member can replace or remove their own photo. Test direct access by another member and an officer outside the chapter. |
| 0.3.2 | Separate membership status from role. Test active, inactive, suspended and alumni access, reinstatement, revocation of open sessions and unchanged totals. |
| 0.3.3 | Requests and approval for chapter transfers, with dated membership history. End previous chapter privileges, keep historical credit and test backdated submissions. |
| 0.3.4 | Operator-defined registration and hour fields. Test text, dropdown, checkbox, date and file fields, optional and required validation, private downloads and retiring a field without losing answers. |
| 0.3.5 | Member and hour CSV imports with mapping, preview, row errors and duplicate prevention. Correct a failed row and rerun the import twice. Confirm existing accounts and credited minutes stay intact. |
| 0.3.6 | Permanent removal and historical totals after resolving retention. Test scope, confirmation, irreversible effects and restore behavior separately from reversible alumni archiving. |
| 0.3.7 | Verify upgrades, backups, browser paths and permissions across both installations. Check the chapter and organization totals independently. |

## Decisions to settle

Recommend members edit their own name, photo and permitted profile fields.
Changing a personal email should require reauthentication. Recommend
read-only personal history for inactive members and alumni, with no officer
actions. Suspension should immediately end sessions and prevent login.
Ask whether officers should edit profiles and whether alumni can sign in.

For a transfer, use the approved working default of organization officer
or operator approval. The previous chapter retains the minutes earned
there. Decide who finishes pending reviews and can access those files.
Recommend the original chapter reviewers finish existing submissions
without access to the current profile. The receiving chapter should not
inherit past private evidence. The pantry needs no transfer UI with one
chapter. The school test should include work done in North, submitted
after moving to South. Inspection of src/store.ts and src/hours.ts shows
the current account holds one chapter ID and new entries take this current
chapter. A dated membership record will be needed to resolve late claims.

Decide who may run imports and whether previously verified hours can
arrive approved. Recommend operator-only imports, pending by default with
an explicit audited option for approved history. Before permanent removal
agree on contact data, files, free text, audit records and existing backups
as required by 0019. Preserve de-identified historical totals per 0009.
Entry deletion in 0036 does not establish a member removal policy.

## Handoff

Updated this entry and INDEX.md. Check coverage with npm.cmd run check:diary
and inspect the Git diff. No runtime changes or application tests in this
planning session. Next settle the profile and access questions and start
with 0.3.1 using synthetic accounts. Record each tested feature checkpoint
separately. No push, deployment or live data.
