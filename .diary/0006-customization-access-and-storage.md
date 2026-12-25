# 0006 - Organization settings, access and storage

2026-12-24, UTC-06:00 | main at 6e3cce1 | Stage 0, planning only

## Owner decisions and corrections

This entry supersedes the invitation and hierarchy portions of 0005.
The organization-wide officer role remains. Organization-wide invitation
codes are removed entirely. Each chapter has its own join code. A member
belongs to one chapter at a time.

The hierarchy, from highest to lowest, is the single named server operator
(superuser), organization officers, chapter officers and members.
Organization officers can see details across every chapter. Chapter
officers act within their chapter. Profiles are private to the member and
authorized officers, subject to superuser administration. Authority to
promote or demote people still needs confirmation. Officer self-approval
remains supported, with a setting to disable it.

Chapters inherit organization settings and branding. The operator can
change the application name, logo, favicon, primary and secondary colors,
fonts, login background, navigation layout, custom CSS, light and dark
themes and terminology throughout the application. Keep a visible
"Powered by OpenCivic" footer or equivalent and add subtle Easter eggs.
This is a product requirement. The license for downstream forks is open.

Provide independent feature switches including events, goals, document
uploads, self-approval and a leaderboard. Registration and hour forms
support custom text, dropdown, checkbox, date and upload fields.

Support PDF, DOCX and major image formats including PNG, JPEG and WebP.
Interpret JEPG as JPEG. Confirm remaining formats and size limits.
Keep local file storage and add optional S3-compatible storage with
Cloudflare R2 as a priority. The owner also wants D1 if feasible.

## Feasibility and recommendations

Checked the Cloudflare skill and official documentation. An initial
documentation lookup failed. The product compatibility guide and D1
tutorial resolved the question. No Cloudflare resources were accessed
or provisioned.

- https://developers.cloudflare.com/r2/api/s3/api/ describes R2's S3
  compatibility and differences. Verify upload, private retrieval and
  deletion with R2 in addition to local disk.
- https://developers.cloudflare.com/d1/tutorials/build-an-api-to-access-d1/
  describes using a Worker to access D1 from an external app. Cloudflare
  recommends its built-in REST API for administrative use due to rate
  limits. For self-hosted OpenCivic propose an optional authenticated
  Worker exposing only the application operations required for D1.
- https://developers.cloudflare.com/d1/platform/limits/ lists plan-specific
  database limits. Store file references and metadata in the database.
  Keep file contents in private file storage.

Propose local SQLite and disk as the simplest default, with independent
database and upload choices. This keeps a local installation usable
without a cloud account. Cloud options introduce network dependency and
possible provider costs. No stack or release date for D1 has been agreed.

## Proposed updates to the roadmap in 0002

1. Agree on role changes and leaderboard visibility. Default to disabled,
   then show only chapter totals unless individual sharing is approved.
   Separate public display information from private member profiles.
2. Test chapter-only registration, officer scope and storage choices.
   Before committing to D1 support, validate migrations, retry behavior,
   approvals, report totals and restore on both database options.
3. Use the 0005 walkthrough. Verify that a chapter officer cannot access
   another chapter's profiles or files and an organization officer can.
4. Preview themes with custom CSS while keeping attribution visible.
   Test inherited settings across two chapters. Check terminology in
   forms, errors and reports. Preserve old answers and evidence when
   disabling fields or features. Suggest a project credits Easter egg
   accessed from the footer, without tracking or privileged actions.
5. Verify backups restore records and files together. Document the limits,
   extra setup and recovery process for each supported storage combination.
6. Include a theme example and a guide to extending the application.

## Handoff

Reviewed prior decisions and Git status. Added only this entry. No code,
dependencies, tests, commits or deployment. The feasibility check was
documentation-only. Ask next about promotion rights, leaderboard privacy
and whether D1 must ship in v0. The owner has not approved development.
