# 0024 - Manual results and recovery changes

2026-12-25 UTC-06:00 | main at 7bba493 plus uncommitted 0022–23 work

The owner reported all eight 0023 checks passed on the previous build.
Docker build, health, wizard, persistence, SMTP configuration, delivery,
password reset and reuse prevention passed. These supersede the pending
results in 0022. They do not verify the new emails below.

The owner requested six-digit emailed codes, confirmation mail and an
eight-character minimum without mandatory symbols. This replaces 0021's
length and symbol rules. Retained uppercase, lowercase, number and 256
maximum. Updated src/app.ts, auth.ts, mail.ts, store.ts, views/access.ejs,
README.md, HTTP and Chrome tests and the index.

Six-digit codes use the account email, prefilled after a request. Limit
to five guesses and one issuance per minute. Resending replaces the code
without restoring guesses. A temporary SQLite table keeps digests out of
snapshots. Restart clears email codes. Keep the separate local operator
token long. After commit of a password change, send the registered address
an alert with immediate recovery instructions when SMTP is configured.
Delivery failure is logged without reversing a successful change.

All seven HTTP tests and Chrome onboarding passed. Tested message content,
recipient, reuse, attempt limits and an eight-character symbol-free reset
with an injected mail function. No live email sent. Started native build
on loopback port 3000. Docker CLI unavailable in this shell. Next repeat
0023's email check after rebuilding the test container and verify the new
notification arrives. No commit or push.
