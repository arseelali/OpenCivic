# OpenCivic

OpenCivic is a self-hosted project for managing members, events, and volunteer
hours across an organization's chapters. The v0.1 development build supports
first-run setup, operator sign-in, chapters, join codes and member accounts.
Use synthetic records on a local machine. Volunteer hours, officer tools
and password recovery are still in development.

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
a unique password of 12–256 characters with uppercase and lowercase letters,
a number and a symbol.

The wizard closes after successful setup. Share a chapter code privately
to invite a member. To try joining without signing out, open a private
browser window and choose **Join with a chapter code**. Replacing a code
invalidates the old code immediately. Members already enrolled keep access.

Sessions expire after eight hours or a restart. SQLite data persists in
`data/`. Use `DATA_DIR` to select another private directory and `PORT`
to change the native port. Keep the default loopback binding during testing.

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
This covers the current SQLite data only. File attachments are future work.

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
