# 0007 - Organization management and release notifications

2026-12-24, UTC-06:00 | main at 6e3cce1 | Stage 0, planning only

The owner wants OpenCivic to grow into an all-in-one organization,
volunteer and member management system. Start with a multi-school
fundraising organization. This entry resolves questions from 0006.

## Confirmed decisions

| Action | Authority or behavior |
| --- | --- |
| Appoint organization officers | Superuser only |
| Create, archive or delete chapters | Superuser only |
| Promote members to chapter officer | Organization officers can do this |
| Regenerate chapter join code | Chapter officers can do this for their own chapter |
| Suspend or permanently remove members | Officers can do this within their scope |
| RSVP and browse calendar | Members can sign up for upcoming events and see a calendar |
| Configure event | Capacity, location, description and signup deadline are optional |
| Mark attendance | Officers can record attendance |
| Enable leaderboards | Support both individual and chapter rankings |
| Notify users | Email approval and rejection decisions and provide an in-app notification center |
| Install | Prioritize Docker Compose |
| Cloudflare | Defer D1 and R2 beyond v0. Eventually support running the entire app on Workers |
| Attribution | Add a small logo or credit in the end user's browser JavaScript console alongside the footer and Easter eggs |
| Updates | Notify the superuser of a new version at login or by banner and allow muting |

Officer removal authority applies to ordinary members. No decision yet on
removing peers, demoting officers, retention of hours or deletion of files.
Earlier suggestions about who manages general settings remain proposals.
Only the superuser controls sensitive server settings.

## Proposed behavior to review

- Keep RSVP, actual attendance and credited time distinct. A member who
  leaves early can submit their actual duration. Attendance can prefill
  a draft. Only an approved submission contributes to totals.
- Keep rankings off by default. If enabled, show chapter totals and let
  members opt into displaying a name and total. Never link a ranking to
  another member's private profile or evidence.
- Print a small text logo, "Powered by OpenCivic" and the project URL
  once per page load in the browser console. No remote assets, tracking,
  member information or server configuration. This is distinct from a
  server startup message.
- Check published stable releases from the server at most once a day
  automatically, cache the result and never block login. Display the
  installed and available versions, release notes and upgrade guide only
  to the superuser. "Mute this release" survives login and restart. A
  newer release can appear. Offer global mute, disable network checks
  separately and allow manual checks. Never install an update automatically.
  Verify behavior offline, after upgrade, with prereleases and when muted.
  Do not include member or organization information in the request.

## Handoff

Checked Git status, starting revision and prior settings entry. Recorded
the owner's answers in this file. Next consolidate the stages and identify
the remaining product decisions. No software exists to test yet.
