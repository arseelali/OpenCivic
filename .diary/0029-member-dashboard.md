# 0029 - v0.2.1 member dashboard
2026-12-25 UTC-06:00 | main at 529ecaa

The planning checkpoint committed cleanly. Added shared role-aware
workspace navigation, member hours history and personal totals to
views, public/style.css and src/app.ts. Desktop sidebar switches to
bottom links on narrow screens. src/store.ts adds schema 3 and
member-scoped queries. Updated scripts/snapshot.mjs for restore.
Existing chapter tools remain on Home. No invented activity.

Strict build, eight HTTP tests including two-account isolation and
Chrome onboarding passed. Inspected the 320px dark ledger screenshot.
Tests in tests/foundation.test.mjs and tests/onboarding.spec.mjs use
temporary databases. Next add entry and draft handling. Before starting
the new server back up the existing native installation.
