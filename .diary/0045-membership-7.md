# 0045 - Membership integration, upgrade and recovery verification
2026-12-25 UTC-06:00 | main at 0f15a68 | Owner requested separate tested checkpoints per 0038

Completed owner sequence from 0038. Updated README with setup, scopes,
import headers and recovery behavior. Expanded tests/foundation.test.mjs
and tests/onboarding.spec.mjs. Verified mobile profile edit, bulk change,
schedule and restore, private registration upload and officer-initiated
reset to the saved address. Updated profile and answer views for read-only
visibility and suspension details. Adjusted header layout, draft file
feedback, migration version check and profile query.

Strict build and all 23 native tests passed via npm.cmd test. Both Chrome
journeys passed via Playwright onboarding.spec.mjs. Before the final
registration test the 22-test suite and Chrome also passed. Rehearsed
the migration on an isolated copy of backups/before-v03.sqlite restored
to data/verify-v03. Restarted verified native preview on localhost port
3000. Both copies reached schema 13, integrity ok and no foreign key
errors. Health ok and login 200. Existing sessions ended. Both data
directories and backup are private and ignored. Restore with the prior
build and a separate empty destination if a rollback is needed.

No Docker rebuild, external mail delivery, physical phone or real pilot.
Recovery tested with a synthetic transport. Excel coverage uses generated
XLSX, not legacy XLS. Imports assume trusted operator files. Archive
copies need separate lifecycle management. No push or release. Next
discuss v0.4 events with owner. Preserve the feature-first plan in 0037.
