# 0031 - Private evidence and snapshot recovery
2026-12-25 UTC-06:00 | main at 1288b42 | Separate local milestone per owner

Owner requested completion through v0.2.7. Added multer and file-type,
bounded multipart uploads, protected downloads and schema 5 SQLite blobs
in src, views, public/drafts.js and scripts/snapshot.mjs. This adjusts
0018's disk-reference proposal for atomic snapshots. Larger DB files are
the tradeoff. Signature checks are not malware scanning. Save explicitly
to attach files. Nine native tests and Chrome passed, including native
restore, invalid format and anonymous denial. Next build scoped review.
