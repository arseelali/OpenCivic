# OpenCivic

OpenCivic is a self-hosted project for managing members, events, and volunteer
hours across an organization's chapters. The v0.3 development build supports
first-run setup, accounts, chapter invites, officer roles, organization
settings and password recovery. Use synthetic records on a local machine.

## Managing membership

Open **My profile** to update your name, optional bio and optional photo.
Use your current password to change your personal email or password.
Officers can select names in **Members** to edit subordinate profiles or
request a reset to the account's existing email when SMTP is available.
The operator can set the ID prefix, turn photos off and adjust the removal
window in their own profile. Turning photos off hides stored pictures.

Select ordinary members and use **Update status** to confirm a bulk change.
Inactive and alumni accounts can read personal history. Suspension ends
sessions and blocks sign-in. Include a reason and optionally an expiry
date at midnight UTC. Demote officers before changing membership status.
Removal is separate. Schedule or reverse it from a member profile.
After 30 days by default the server clears personal records at startup or
on its next minute check. Scoped reports keep approved totals by chapter
and service day. Numeric audit references remain. Manage existing backups
separately and check unrelated free text for identifying information.

With multiple chapters, request a move from your profile using a destination
join code. Organization officers and the operator review requests in
**Members**. Approval ends chapter privileges. A manual move can explicitly
retain them. Existing pending entries stay with their original reviewers.
Late claims use the chapter on the service date. The destination takes
effect on the transfer date in the organization’s time zone.

In **Settings**, the operator can configure profile and hour fields.
Choose a field type, order and optional condition. Conditions match one
unconditional field on the same form with the same visibility. Disable
fields to preserve old answers. Officer-only fields are separate from
member submissions. Uploads on registration and profiles allow up to
10 files at 5 MB each. Hour uploads use the organization limits.

### Imports

Open **Settings → Import members and hours**. Use a trusted CSV or the
first sheet of an XLSX workbook, up to 2 MB and 500 data rows. Map columns
by header name in any order. Use these headers for the two separate files.

```csv
name,email,chapter
Alex Rivera,alex@example.org,Central
```

```csv
email,activity,date,minutes,description,reference
alex@example.org,Sorting,2025-04-15,45,Prepared boxes,shift-01
```

Use existing chapter names. Import members first. Distribute each private
setup code individually for use on the reset page within 15 minutes.
Configure SMTP for subsequent recovery. For hours, description and
reference are optional. Use consistent references to distinguish identical
shifts. Historical imports bypass custom fields and evidence requirements.
Select approval only for verified time. Otherwise entries go to review.
Correct errors before confirming. Duplicates are skipped. A new preview
replaces the previous one and expires after ten minutes.

Back up the installation before upgrading. Schema 13 requires the matching
application. To roll back, restore the matching older snapshot in a fresh
directory with its original build. Never overwrite an active data directory.

Choose **My hours → Log hours** to record a duration or start and end times.
Use separate dates for overnight work. Wait for the private draft confirmation
before leaving or choose **Save draft**. Select an activity in My hours to
resume a draft or edit or withdraw a pending entry. The operator can add
categories in Settings. Attachments upload only on explicit save or
submission. If a form fails validation, reselect any new attachments.
Image preview is available for common web formats. Other files download.

Use the trash button in **My hours** or the delete action in an entry
to remove your own draft or pending submission. Confirm after checking
the activity name. Deleting removes files and private notes and clears
the entry from review, updates and exports. Submitted revisions and
decisions remain in the database for audit. A deleted draft retains
only administrative metadata. Existing backups are unaffected.
Choose **Withdraw** instead to keep the entry in your history.

Officers open **Review** to filter entries, approve, request a correction,
adjust minutes with a reason, reject or revoke. Each member sees their own
decision history and updates. Reviewer notes remain private. Members can
appeal a rejection or revocation. First appeals go to organization officers
and the operator. Repeated appeals go to the operator. CSV exports include
current submitted and credited minutes separately and omit drafts and notes.
Reviewers can edit or delete their own private notes while they have
access to the submission. The submitter cannot read those notes.

The portal follows your device theme. Use the moon or sun in the header
to switch themes on this browser. OpenCivic serves DM Sans and Newsreader
locally from the installed Fontsource packages. JavaScript enables dialogs,
draft autosave and member search.

The operator controls deadlines, daily warnings, self-approval and evidence
requirements in Settings. Suspected overlaps and daily overages flag
submitted records without blocking submission. File limits default to five
files of 10 MB each. Format checks are not malware scanning. Only open
trusted files. Larger uploads increase memory use and snapshot size.

Read the [development blueprint](.diary/0018-development-blueprint.md)
for proposed milestones and the [project diary](.diary/INDEX.md) for the
decisions behind them.

## Try it locally

Run these commands from the repository root with Node.js 24.14 or later
in the Node 24 line and npm.

```sh
npm ci
npm run build
npm start
```

Open [OpenCivic](http://127.0.0.1:3000). Read the one-time key in
`data/setup-key.txt` on the server. Keep it private. Enter it along with
your organization name, first chapter and time zone. For a single team,
use the team name as the chapter. Create your operator account with a
personal email. Do not use a school-issued email address. Enter and confirm
a unique password of 8–256 characters with uppercase and lowercase letters
and a number. Symbols are optional.

The wizard closes after successful setup. Open **Home → Manage chapters**.
Share a chapter code privately
to invite a member. To try joining without signing out, open a private
browser window and choose **Join with a chapter code**. Replacing a code
invalidates the old code immediately. Members already enrolled keep access.

Sessions expire after eight hours or a restart. SQLite data persists in
`data/`. Use `DATA_DIR` to select another private directory and `PORT`
to change the native port. Keep the default loopback binding during testing.

### Roles and settings

Open **Members** to manage access. The operator can appoint organization
officers, who can appoint chapter officers. Organization officers see all
chapters. Chapter officers can view their own roster and replace their
chapter code. Ordinary members cannot access rosters or invitation codes.
Changing someone's role signs them out.

The operator can edit the organization name and time zone in **Settings**.
To hand over the installation, appoint the successor as an organization
officer, verify their identity and access, then select **Transfer server
ownership**. Confirm with the current operator password. The previous
operator becomes an organization officer and both users must sign in again.

### Password recovery

Set server environment variables before starting OpenCivic. Provide
`SMTP_HOST`, `SMTP_FROM` and optionally `SMTP_PORT` (default 587).
Use `SMTP_USER` and `SMTP_PASSWORD` together for authenticated delivery.
Port 465 uses implicit TLS. Other ports require STARTTLS. Keep credentials
out of Git. The settings screen reports configuration, not delivery.
Test **Forgot password?** using your own test mailbox before a pilot.
Enter your account email and the six-digit code within 15 minutes.
Wait at least a minute before requesting a replacement. Only the latest
code works. After five incorrect guesses, wait for expiry. Restarting
the application clears emailed codes. A successful password reset also
triggers a notification to the registered address when SMTP is configured.

If mail is unavailable, the host administrator can run `npm run recover`
from the installed project after building, with the same `DATA_DIR`.
For Compose use `docker compose exec opencivic npm run recover`. This
prints a private code for the sole operator. Open [Reset password](http://127.0.0.1:3000/reset)
in a signed-out browser. Successful recovery signs the account out
everywhere and invalidates all its outstanding codes.

### Docker Compose

The Compose recipe is pending verification on a Docker host.

```sh
docker compose up --build -d
docker compose exec opencivic cat /app/data/setup-key.txt
```

Use the same local URL. Compose uses a separate named volume. Stop it
with `docker compose down`. Avoid deleting the volume if you need the data.
Run only one installation on port 3000 at a time.

### Native database recovery drill

Before upgrading, save a snapshot with the currently installed version.
Startup migrates earlier database schemas to version 7 automatically. For rollback, restore the
pre-upgrade snapshot with the previous build in a fresh data directory.
Snapshots from schema 2 onward exclude outstanding recovery codes.

After setup, save a snapshot into a new file. In PowerShell, restore it
to an unused directory, start a second local instance and verify login
and chapter codes there.

```powershell
npm run snapshot -- save backups/test.sqlite
$env:DATA_DIR = 'data/recovered'
npm run snapshot -- restore backups/test.sqlite
$env:PORT = '3001'
npm start
```

Use a fresh terminal to return to the defaults. Both commands refuse to
overwrite existing files. Protect snapshots like the original database.
SQLite snapshots include private evidence. Restrict access to snapshot files.

## Development

Use `npm run dev` for watch mode. Run `npm test` for the strict TypeScript
build and isolated HTTP and recovery tests, `npm run test:browser` for
the onboarding flow in installed Chrome, and `npm run check:diary` for
documentation links and index coverage. Browser screenshots go in
`test-results/`. Read [the contributor instructions](AGENTS.md) before
working on the project.

## Founder and contributors

[Arseel Ali](https://github.com/arseelali) founded OpenCivic in 2026.
The goal is for the community to maintain the project as it grows.

OpenCivic is released under the [MIT License](LICENSE).
