# 0030 - v0.2.2 manual hours
2026-12-25 UTC-06:00 | main at 764f1ec

Built entry, draft autosave, submit, pending edits and withdrawal in
src/hours.ts, src/app.ts, public/drafts.js and entry, ledger, hours
and settings templates. Added responsive styles and operator categories.
src/store.ts schema 4 adds categories and committed revision history.
Updated snapshot compatibility, tests and README. Input accepts duration
or same-day local times. Split overnight work by date for now. Pending
changes require explicit save. Stale revisions cannot overwrite edits.

Chrome initially reopened an empty draft because named buttons shadowed
form.action. Read the explicit attribute and verify the saved revision.
Chrome retest passed after reload, including an exact 77 minute entry.
Inspected the phone layout. Nine HTTP tests passed including school
category, duration, conflicting retries, edit and withdrawal. Native
pre-upgrade snapshot saved outside Git in backups/before-v02.sqlite.
Restart the native build to apply migration and verify integrity.
Next v0.2.3 private evidence and backup coverage, then officer review.
Daily and duplicate flags remain for policy integration. No push.
