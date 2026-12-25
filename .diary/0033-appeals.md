# 0033 - Appeal escalation and approval revocation
2026-12-25 UTC-06:00 | main at 25d70a1 | Separate local milestone per owner

Updated src/review.ts and record and queue templates. Rejected and revoked
entries accept unlimited appeals, one round at a time. First round goes
to organization officers and the operator. Repeated appeals go directly
to the operator. Revoke requires a reason and removes credit. Initial patch
format failed before editing. Corrected it and passed strict build and
two targeted tests covering privacy, repeat appeals and stale revocation.
Next add notices and CSV.
