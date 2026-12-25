# 0017 - Organization-neutral defaults and QR check-in

2026-12-24, UTC-06:00 | main at 6e3cce1 | Stage 0, planning only

## Owner decisions

- Support both QR directions, configurable per event. By default an
  officer displays the event code and members scan it. Alternatively,
  officers scan individual member codes.
- Expect a roughly even split between event and independent hours in
  the first organization. Avoid assuming this mix for every installation.
- Proceed with the teal and evergreen direction in 0016. Visual details
  remain delegated. Keep organization branding configurable.
- Design for many kinds of organizations from the outset. The school
  fundraiser is one example. Retain one organization per installation
  for v0 as agreed in 0004. Shared hosting of independent organizations
  remains a separate future question.

## Working design decisions

Use one Log hours action with equally visible options to select an event
or enter an independent activity. When launched from an event, preselect
that occurrence. With events disabled, open the independent form directly.
Switch the check-in control between Scan event code and Show my code to
match the configured direction. Keep officer attendance entry available
if a phone or camera is unavailable. Check-in and hour approval follow
separate rules from 0009. Repeated scans must not duplicate credit.

Use generic terms such as member, officer and chapter. Apply configured
labels to navigation, forms, emails, exports and letters. Use calendar
or custom dates by default and offer academic periods. Preserve the
personal email requirement and school-issued address warning from 0009.
General helper text can emphasize keeping access after leaving a group.
For a single team, propose one default chapter with its own join code
and hide redundant chapter selectors. This preserves the invitation
model without requiring a group to invent a hierarchy.

## Release check for the customization stage in 0008

Use the same build on two fresh installations with synthetic data.

| Test | School fundraising group | Community food pantry |
| --- | --- | --- |
| Setup | Two chapters labeled schools | One team, officers labeled coordinators |
| Attendance | Members scan a bake sale code | Coordinator scans volunteer codes at pickup |
| Time | Submit event time and independent flyer delivery | Approve an independent grocery run |
| Reports | Semester totals by school | Monthly totals with goals disabled |

Verify setup needs no source edits. No school-specific field should be
required at the pantry. Confirm private evidence stays restricted. Turn
off pantry events and check that independent entry and historical reports
still work. Reconcile both installations after a duplicate scan.

## Handoff

Updated AGENTS.md, this entry and INDEX.md. Checked entry coverage and
local links. No application code, runtime tests, commit or push. Continue
with the consolidated plan and open decisions before development approval.
