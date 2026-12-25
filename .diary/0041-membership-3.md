# 0041 - Chapter requests, manual moves and service credit
2026-12-25 UTC-06:00 | main at 8e0645b | Owner requested separate tested checkpoints per 0038

Added schema 10 requests and move history, snapshot support, membership
routes, roster flags and profile actions. Approval defaults to member.
Manual transfer can retain officer authority. Invalidate sessions. Hours
uses the first subsequent move for late work. Transfer day uses the new
chapter in local time. Old pending entries keep their chapter. Reject edits
across chapter periods to avoid exposing evidence. Strict build, profile
and migration checks passed. Transfer test initially reused a pre-login
CSRF token. Loaded the ledger after login and retested successfully.
Next custom fields. Browser checks deferred to integration.
