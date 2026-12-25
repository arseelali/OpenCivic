# 0039 - Private profiles, photos and account security
2026-12-25 UTC-06:00 | main at c8638ac | Owner requested separate tested checkpoints per 0038

After planning commit c8638ac saved ignored backups/before-v03.sqlite.
Initial index patch matched a shell warning and failed. Corrected and
verified the index before development. Added schema 8, snapshot support,
src/membership.ts, app and store integration, profile, roster, settings
and navigation views and password toggle. Prefix changes affect all IDs.
Optional photos use signature-checked private SQLite blobs, limit 5 MB.
Officers can edit subordinate name and bio and photo. Recovery goes only
to the saved address. Self-service credential changes invalidate sessions.
Strict build and three targeted foundation tests passed for profiles,
migration and snapshots. Browser and live mail deferred to final checks.
Next separate status from authority.
