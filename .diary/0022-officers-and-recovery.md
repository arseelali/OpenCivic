# 0022 - Officer access, handover, settings and password recovery

2026-12-25 UTC-06:00 | main at d7eeb51, then 7bba493

The owner approved the password work and asked to commit it before
continuing v0.1. Checked the index, staged 11 files, checked whitespace,
committed 7bba493 and verified a clean tree. No push. The following
changes are separate from the approved password checkpoint.

## Decisions and implementation

- src/store.ts migrates v1 to v2 in a transaction. Added account revisions,
  audit targets, a chapter index and expiring hashed reset codes. Role or
  password changes invalidate sessions and codes. scripts/snapshot.mjs
  accepts either schema and removes active reset records from copies.
- src/app.ts, src/auth.ts and views/home, members and settings implement
  scoped rosters, code rotation and officer appointments. Organization
  officers manage member and chapter officer roles. Only the operator
  controls organization officers and settings. Organization name and
  time zone apply globally. Handover requires the current password and
  an existing organization officer. The outgoing operator becomes an
  organization officer. Both accounts must sign back in. No changes to
  the v0.3 plan for lifecycle, transfers between chapters or removal.
- Added Nodemailer and types with registry access. src/server.ts and
  src/mail.ts read host SMTP settings. compose.yaml passes them through.
  views/access.ejs reuses password validation. Codes expire in 15 minutes.
  src/recover.ts provides local operator recovery without email. Keep
  credentials, codes and server data out of this public diary.
- Updated public/style.css, README, npm scripts, tests and this index.
  Added .github/workflows/verify.yml and scripts/compose-smoke.mjs for
  automated testing including a disposable installation and restart.

## Verification and handoff

Six native tests passed including scoped access denial, reauthentication,
handover, v1 migration, reset and restore. Used an injected mail delivery
function. No real email sent. The CLI generated an operator code, and a
successful email-code reset invalidated both that code and the original
session. Browser testing initially lost the transfer success notice with
the old session. Moved the notice to the replacement session. The Chrome
test then passed including the handover message. Inspected 320px dark
roster and settings screenshots.

Saved an ignored pre-upgrade snapshot in backups/pre-schema-2.sqlite,
restarted the identified loopback server, and checked HTTP 200 on login,
forgot, reset and health. Recovery instructions are in README.md.
Docker is absent on Windows and in the Debian WSL instance. CI has not
run. Verify Compose installation and volume persistence on a Docker host
and SMTP delivery with a test mailbox before signing off v0.1. No real
pilot or release. Next planned application milestone is manual hours.
