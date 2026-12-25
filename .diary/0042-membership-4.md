# 0042 - Conditional registration and hour fields
2026-12-25 UTC-06:00 | main at 9a4be59 | Owner requested separate tested checkpoints per 0038

Schema 11 fields and answers in store and snapshots, src/fields.ts,
multipart app parsing and transactional saves in membership and hours.
Operator edits order, conditions, labels and availability in Settings.
Registration and hours use shared views and workspace logic. Disabled
fields retain answers. Visibility and type are fixed to avoid accidental
exposure. Staff answers use dedicated scoped forms. Conditions are single
level exact matches. Explicit saves upload files. Answer storage is current
per subject, not revision snapshots. Strict build and four targeted tests
passed including conditional requirements, staff privacy, profile images,
scope and migration. Browser suite deferred to integration. Next imports.
