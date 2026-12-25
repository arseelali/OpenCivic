# 0009 - Membership, event credit and reporting

2026-12-24, UTC-06:00 | main at 6e3cce1 | Stage 0, planning only

## Owner decisions

These decisions update 0007 and 0008. Numbers match the discovery questions.

1. Registration asks for full name, personal email, password and chapter
   join code, plus configured fields. Explicitly instruct members to use
   a PERSONAL email address, not a school-issued address.
2. Support profile picture uploads.
3. Email verification is a possible future addition. It is not required now.
4. Members can transfer chapters with officer approval.
5. Archive departing or graduating members as alumni.
6. Retain historical volunteer hours in organization statistics after
   permanent removal. The owner has not specified personal data retention.
7. A setting chooses between automatic credit for officer-confirmed
   attendance and manual submission. This qualifies the individual review
   rule in 0004. Ordinary manual submissions still require approval.
8. Support QR code check-in.
9. Event creators choose chapter or organization visibility within their
   account's authority. Chapter officers cannot create organization events.
10. Support recurring events.
11. Members can download PDF verification letters for approved hours.
12. Officers can export CSV, Excel and PDF reports within their scope.
13. Support academic years, semesters and custom date ranges.
14. Individual leaderboard participation requires opt-in, even when the
    organization enables rankings. Chapter rankings remain supported.
15. Announcements belong in v0. This supersedes the later timing in 0008.
16. Distinguish active, inactive, suspended and alumni membership.
17. Allow optional membership requirements combining hours and attendance
    over a period. Twenty hours and three meetings is an example only.
18. Allow the superuser to view the system as a member for troubleshooting.
    Record every such action in the audit log.

## Proposed roadmap changes

Keep 0008's stage order. The version numbers suggested in the previous
conversation were illustrative, not commitments.

- Stage 1 adds the membership lifecycle, picture uploads and transfers.
  Suggested helper text under "Personal email" is "Use a personal address
  you can keep after graduation. Do not use a school-issued email."
  Do not assume a domain filter can identify every school address.
  Separate membership status from role. A transfer should not carry
  chapter officer permissions into the new chapter automatically.
- Stage 2 adds member verification letters, period filters and officer
  exports. Include announcements in v0 alongside the notification center.
  A proposed first report shows member, chapter at time of service,
  reporting period and approved hours. Exclude private evidence.
- Stage 3 adds recurring events, separate attendance per occurrence, QR
  check-in, the two credit policies, opt-in rankings and optional rules
  combining approved time and meetings attended. Treat a scan as check-in
  until confirmed by an officer. Default to manual approval. Prevent
  duplicate credit for the same attendance through either path.
- Stage 4 adds superuser troubleshooting. Propose read-only access with
  a persistent banner, reason, explicit exit and timeout. Log the real
  operator, viewed member, start, actions and end in the installation's
  private audit history. Never put real member activity in the public diary.
- Stage 5 tests the example below on synthetic data and verifies privacy
  across reports, announcements, exports, rankings and role changes.
  Cloudflare storage and full Workers hosting remain later work.

## Proposed acceptance walkthrough

A North member attends two occurrences of a weekly fundraiser. For the
first, the member scans twice, leaves early and submits 45 minutes for
approval. For the second, the organization enables automatic credit and
an officer confirms 60 minutes. The first record stays at 45 minutes.
The PDF letter and all three officer exports show 105 minutes (1 h 45 min).
The member never opts into the leaderboard and does not appear there.

An officer approves a move to South. The member earns 30 more minutes
there. Proposed historical credit is 105 minutes for North and 30 for
South, totaling 135 minutes. Archiving and then removing the account leaves the
organization total at 135. Propose retaining de-identified totals while
removing personal contact details, photos and evidence on permanent
removal. Decide retention rules before implementing deletion.

## Handoff

Reviewed the previous two entries and Git state. Added this entry only.
Checked the example by hand and mapped all 18 replies. No runtime tests
apply. No code, dependencies, commits, pushes or deployments. Prior files
remain local. Confirm transfer authority, historical attribution, removal
rules and the meaning of QR check-in. Resolve remaining stage 0 items in
0008 before requesting plan approval. Development is not authorized.
