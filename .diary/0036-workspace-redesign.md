# 0036 - Portal redesign, entry deletion and private note controls

2026-12-25 UTC-06:00 | main at 22f8c6e | v0.2 owner feedback

The clean checkout at 0035 was eight commits ahead of origin, as expected.
The owner requested an overhaul of density, hierarchy, typography, colors
and disclosure controls, plus deleting pending work and drafts and managing
private messages. Interpreted messages as private notes on a submission.
There is no separate messaging system in this release.

## Layout and behavior

Reviewed the original Home and review screenshots and used the web-ui-ux
skill and its design, product, interaction and verification references.
The old sidebar competed with the content, invite codes occupied Home,
and every review action looked the same. Kept the hour ledger as the main
work area. A grid of summary cards would have pushed the ledger down.
This replaces the teal and system font defaults in 0016 and 0017.
The blue and slate theme, Newsreader headings and DM Sans controls are
implementation choices pending feedback. Both fonts ship as local OFL
Fontsource dependencies. The browser remembers its light or dark override.

Updated views, public/style.css, neighborhood.svg, workspace.js, identity.js,
src/ui.ts, src/app.ts, package manifests and README. The organization and
chapter stay visible. Home shows totals, recent activity, review updates
and the staff queue count. Home → Manage chapters opens invite management.
Member search stays within the rendered roster. Role choices explain access.
Record links restore review filters. Settings has section navigation.
Labeled buttons and native dialogs replace disclosure arrows. JavaScript
is required for dialogs. Phone navigation remains fixed at the bottom.

## Data decisions

Updated src/hours.ts, store.ts, review.ts and public/drafts.js. No schema
migration. Only the owner can delete a current draft or pending revision.
A transaction removes evidence and associated private notes, clears the
working data and reserves the entry ID with deleted status to prevent
an old save from recreating it. Keeps administrative metadata, audit events
and committed submission history and decisions. No updates, totals, queue,
record, file or CSV access remains. Withdrawal still preserves visible history.
This distinction extends 0026 and 0030. Deletion cannot be undone in the UI.
Existing snapshots are unchanged. Do not downgrade to builds unaware of
deleted status. For recovery follow README snapshot instructions in a
separate empty directory using this build or newer.

Only a note author with current reviewer access can edit or delete that
note. Check entry, author, SQLite row ID and update time in one transaction.
A stale note or deletion request returns a conflict. Note edits leave hour
revisions and member history alone. No separate note body archive.

## Verification and handoff

Extended tests/foundation.test.mjs and tests/onboarding.spec.mjs. Ran
npm.cmd test (strict build and all 16 native tests passed) and npm.cmd run
test:browser (build and two Chrome journeys passed). Synthetic pantry
and school fundraiser scenarios covered 320 through 1440 CSS pixels,
light and dark, long activity names, keyboard return from dialogs, aborted
autosave and retry, edit and deletion after reload, filters, reviewer
notes, role changes and ownership transfer. Checked horizontal overflow
at 200% root type on the fundraiser overview. HTTP tests cover stale and
unauthorized writes, deleted evidence, exports and isolation.

Early Chrome runs found duplicate feedback and ambiguous text matches
between hidden dialog content and launch controls. Centralized notices
and targeted visible roles. Screenshots exposed an inherited form width,
an early table breakpoint and a wrapping Edit label. Corrected them and
added a regression check. Reproduce screenshots under ignored test-results
with the browser command. Fixed navigation may appear midway through
full-page screenshots. Also checked actual viewport captures. Calculated
sample text contrast on the tinted summary above 5 to 1 in both themes.
No physical devices, screen reader or participant study. Docker and SMTP
were not rerun for this native UI change.

Restarted the verified localhost preview on port 3000 after building.
Sessions ended. Health returned ok and login, fonts and script returned
200. No production deployment, public push or pilot. Keep this as one
tested follow-up checkpoint. Next review the portal with the owner before
starting v0.3. Confirm the retention choice before any live pilot.
