# 0020 - First working installation and membership path

2026-12-25 UTC-06:00 | main at c1de082 | v0.1 in progress

## Checkpoint and scope

The owner requested a commit before starting development. The sandbox
blocked Git index writes. With elevated Git access, staged the 24 planning
files, checked whitespace, committed c1de082 and verified a clean tree
one commit ahead of origin/main before writing application files. No push.
The work below remains separate from that checkpoint.

## Implementation decisions

- Added package.json, lockfile and strict tsconfig.json. Node 24, Express,
  EJS, Zod, Helmet, express-rate-limit and the Node SQLite module. The
  sandbox could not resolve npm. Installation with registry access and
  lifecycle scripts disabled reported zero known vulnerabilities.
- src/server.ts runs on loopback by default. src/store.ts creates the
  version 1 schema, including a singleton organization and unique operator.
  A setup key in the private data directory grants access to step two.
  The setup transaction checks initialization again before committing.
  Use one process. Account rows currently hold one role and one chapter.
  Add membership history and scoped assignments before transfers.
- src/auth.ts and src/app.ts implement scrypt password hashing, temporary
  in-memory sessions with renewal and CSRF tokens, authentication limits,
  wizard, login, logout, chapter creation, join code rotation and sign-up.
  The first path exposes operator and member accounts only. Invitations
  are reusable until replaced. Protect the database and backups as they
  contain active codes. No email verification or password reset yet.
- views/ and public/ contain accessible labeled forms, a two-step wizard,
  a responsive illustrated scene, system theme, chapter management and
  private member confirmation. Used the web-ui-ux skill. The chapter list
  gives operators a useful first task before hour tracking exists.
- scripts/snapshot.mjs validates and copies SQLite into a new target.
  scripts/check-diary.mjs checks links and numbering. README.md documents
  installation, recovery and test commands. Added Dockerfile, compose.yaml,
  .dockerignore and Git exclusions for secrets, data, builds and results.

## Verification and limits

- npm test passed three isolated HTTP suites. Covered concurrent setup,
  invalid inputs, stale CSRF, persisted credentials, logout, restart,
  invalidated codes, denied member actions and a fresh restore with
  overwrite refusal. tests/fixture.mjs uses temporary directories only.
- npm run test:browser passed in installed Chrome. Inspected desktop and
  phone-width setup screenshots and mobile chapter management. The test
  checks invalid-key recovery, field retention, successful setup and
  keyboard sign-in. Narrowed Playwright to onboarding.spec.mjs after
  default discovery also loaded Node tests. No physical device test.
- Docker, Podman and a standalone YAML parser were unavailable. The
  Compose recipe has not been built or run. Native Node 24.21.0 worked.
  The sandboxed server was unreachable across processes. Identified
  and stopped that specific test process and restarted npm start on
  host loopback. Verified HTTP 200 on /health and /setup at port 3000.
  Left setup unclaimed and verified the data directory is ignored.
  No key or credentials belong in the diary.

## Next

Complete officer assignment, permission boundaries, operator handover,
SMTP and operator recovery, settings and Compose verification before
calling v0.1 complete. Keep this development build local with synthetic
data. Re-run the README checks when changing these paths. No public pilot.
