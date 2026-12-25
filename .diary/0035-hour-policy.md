# 0035 - Organization hour policies, warnings and end-to-end verification
2026-12-25 UTC-06:00 | main at 07adae6 | Separate local milestone per owner

Completed the requested v0.2 sequence locally. Settings now manages
self-approval, evidence limits and requirement, deadlines and daily minutes.
Schema 7 adds policy fields and a date index. src/hours.ts enforces
first submission deadlines and changed service dates. src/review.ts
flags likely duplicates, intersecting clock ranges and overages after
submission. Review includes scoped search and common image previews.
Updated README, templates, CSS, snapshots and integration tests.

Strict build, all 14 native tests and Chrome passed. Verified a 77-minute
phone submission through approval. Inspected narrow dark queue and record.
Tests cover cross-chapter denial for record, file, decision and CSV.
Saved ignored backups/before-v02-review.sqlite. Restored separately in
data/verify-v02-review. Verified schema 7 and integrity on that copy,
then restarted native localhost port 3000 and verified integrity and health.
Both copies contain private data. No Docker retest, real pilot, release or
push. Uploads buffer in memory and are signature checked only. PDF and
DOCX files download rather than preview. Next gather owner feedback
before v0.3.
