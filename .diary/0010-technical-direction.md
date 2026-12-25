# 0010 - Technical direction and license discussion

2026-12-24, UTC-06:00 | main at 6e3cce1 | Stage 0, planning only

## Owner decisions and preferences

- The owner requested a maintained topic index in the diary. This adds
  navigation to the full chronological reading requirement.
- Evaluate the stack independently. The owner has some experience with
  Python, Node.js, Express and EJS and is considering Node with Express.
  No framework is approved yet.
- Default to SQLite. Plan for PostgreSQL and Cloudflare D1 later.
  Docker Compose remains the priority. Support native installation too.
- Provide a first-run setup wizard, most configuration in the web UI,
  built-in backup and restore, and CSV imports for members and hours.
  This adds a general import feature despite the first group having
  no existing records. Decide which settings must remain host-controlled.
- Start with email and password and configurable SMTP password recovery.
  No authenticator-app two-factor feature planned. Google and Microsoft
  sign-in are possible future additions. Retain the personal email guidance.
- Paid third-party hosting is welcome. Discuss the license before choosing.
  Plan an official website with documentation, installation help and a demo.
- Responsive mobile design and installable PWA support are required.
  Design references are deferred. No existing logo or palette.

## Stack assessment for discussion

Recommend one Node.js application using TypeScript, Express and EJS,
organized by membership, events, hours, reporting and administration.
Begin with server-rendered forms and add browser interaction where useful
for the calendar, QR scanning and settings previews. Keep local disk,
SQLite and mail access separate from the rules for approving hours.
TypeScript adds a build step and learning curve but makes changes to
shared data shapes easier to review. Keep templates developer-controlled.
Expose customization through settings rather than executing user templates.

Express is small and familiar, but the project must choose and maintain
session, validation, authentication and migration components. Django is
the strongest alternative given built-in account and permission features
and the owner's Python experience. Either choice needs explicit tests
for chapter boundaries. Cloudflare documents hosting Express on Workers,
but that does not establish compatibility for local storage, templates
or the entire dependency set. Validate those before promising parity.

Proposed setup test: On both installation paths, create the operator,
import synthetic records with a preview, retry without duplicate hours,
recover a password and restore both files and records on a fresh host.

References checked:
- https://expressjs.com/en/guide/using-middleware.html
- https://ejs.co/
- https://docs.djangoproject.com/en/stable/topics/auth/default/
- https://developers.cloudflare.com/workers/tutorials/deploy-an-express-app/

## License decision still open

The central question is whether a modified hosted version must offer
its corresponding source to the people using it. Paid hosting fits all
three options. No license has been selected or added.

- MIT allows proprietary modifications with notice obligations for
  copies or substantial portions. https://opensource.org/license/mit
- GPLv3 imposes source obligations on distribution of covered binaries.
  Network use alone does not trigger this. https://opensource.org/license/gpl-3-0
- AGPLv3 section 13 requires modified network versions to prominently
  offer their corresponding source at no charge to remote users. This
  can include a school's internal users. It does not require a public
  upstream contribution. https://opensource.org/license/agpl-v3

Keep the official footer and console credit. Do not assume these licenses
guarantee a specific branded footer in forks. Discuss attribution separately.
The initial GNU pages were inaccessible. Reviewed OSI-hosted texts instead.

## Handoff

Added this entry and INDEX.md and updated AGENTS.md to keep the topic map
current. Verified coverage of all ten entries and local index links.
Git listed all planning files as untracked.
No runtime tests apply. No code, dependencies, commits or remote changes.
Next discuss source-sharing preferences for hosted modifications and
attribution. Keep planning until the owner approves development.
