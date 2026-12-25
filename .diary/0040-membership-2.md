# 0040 - Member statuses, suspension and alumni access
2026-12-25 UTC-06:00 | main at 46d504e | Owner requested separate tested checkpoints per 0038

Updated store schema 9, snapshots, app middleware, membership, workspace,
roster, profile, record and ledger views and browser confirmation. Bulk
changes target scoped ordinary members only, require confirmation, invalidate
sessions and record an audit event. Suspension needs a reason. Optional
expiry uses midnight UTC and is applied on the next request. Inactive
and alumni can read history, export and secure their accounts.
Strict build and three targeted lifecycle, profile and role tests passed.
Full browser checks deferred to integration. Next chapter transfers.
