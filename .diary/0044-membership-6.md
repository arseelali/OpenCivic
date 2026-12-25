# 0044 - Removal, recovery and historical totals
2026-12-25 UTC-06:00 | main at ba0e1b3 | Owner requested separate tested checkpoints per 0038

Added schema 13, src/removals.ts and store lifecycle, scoped membership
actions, roster and profile forms, snapshot handling and CSV aggregates.
Default 30 days, operator can set 1–365 for future removals. Invalidate
sessions. Restore prior status before deadline. Startup and minute timer
purge expired accounts, including owned records, photos and files. Keep
non-login numeric tombstone for audit references and aggregate approved
minutes by chapter and day. No edits to external backups or unrelated
free text, which may still identify people. This is application erasure,
not forensic deletion. Strict build and three targeted tests including
synthetic expiry on restart passed. No live account removals. Next full
browser, migration and restore verification.
