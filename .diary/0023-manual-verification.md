# 0023 - Verify Docker Compose and email recovery on Windows

2026-12-25 UTC-06:00 | main at 7bba493 plus the working tree in 0022

The owner requested manual verification steps. Use the local working tree.
The native installation on port 3000 retains its own data. Use a separate
project, volume, port and private browser window with fictional names.
OpenCivic cookies are shared across ports on the same host.

## 1. Install and start Docker

Install [Docker Desktop for Windows](https://docs.docker.com/desktop/setup/install/windows-install/)
using WSL 2 and Linux containers. Open Docker Desktop and wait for its
engine to start. Open a fresh PowerShell window and keep it for the test.

```powershell
Set-Location C:\Users\arseel\OpenCivic
docker version
docker compose version
$project = 'ocverify-' + (Get-Date -Format yyyyMMddHHmmss)
Write-Output $project
$config = (Get-Content compose.yaml -Raw).Replace('127.0.0.1:3000:3000','127.0.0.1:3100:3000')
function Invoke-CivicVerification {
    $config | docker compose -p $project -f - @args
}
Invoke-CivicVerification up --build --wait --wait-timeout 120
Invoke-CivicVerification ps
Invoke-RestMethod http://127.0.0.1:3100/health
Invoke-CivicVerification exec -T opencivic cat /app/data/setup-key.txt
```

Expect a Docker client and server, a healthy service and status ok.
Save the printed project name in case the terminal closes. Keep the
setup key private. The function feeds the changed port mapping via
[Compose stdin](https://docs.docker.com/reference/cli/docker/compose/).

## 2. Prove persistence

Open http://127.0.0.1:3100 in a private browser window. Enter the key,
Test Pantry, Central and UTC. Use a test mailbox you can read and a
unique OpenCivic password. Create a second chapter named West. Sign out.

```powershell
Invoke-CivicVerification down
Invoke-CivicVerification up --wait --wait-timeout 120
```

Reload. Pass if the existing login works and Central and West remain.
Stop if setup reappears. Check the project name and volume before continuing.

## 3. Configure actual SMTP delivery

Use a dedicated test sender. For the Gmail example enable 2-Step Verification
and create a temporary OpenCivic app password at https://myaccount.google.com/apppasswords.
If unavailable, use a provider offering SMTP credentials. Use its sender,
username, secret and TLS port instead. See [Google app passwords](https://support.google.com/accounts/answer/185833)
and [SMTP settings](https://support.google.com/mail/answer/7104828?hl=en-3).

```powershell
$env:SMTP_HOST = 'smtp.gmail.com'
$env:SMTP_PORT = '587'
$env:SMTP_USER = Read-Host 'Gmail test sender address'
$env:SMTP_FROM = $env:SMTP_USER
$secret = Read-Host 'Temporary app password without spaces' -AsSecureString
$env:SMTP_PASSWORD = [PSCredential]::new($env:SMTP_USER,$secret).GetNetworkCredential().Password
Invoke-CivicVerification up --force-recreate --wait --wait-timeout 120
```

Use an app password, never the Gmail account password. The credential
is in the process and container environment until cleanup. Do not share
Compose config output, Docker inspection data, codes or credentials.

## 4. Verify actual delivery and code invalidation

Visit http://127.0.0.1:3100/forgot while signed out. Request a code for
the operator email from step 2. Check that mailbox, including spam, for
“Reset your OpenCivic password”. Enter the code within 15 minutes on
the reset page and set a different password. Verify the old password
fails and the new password works. Sign out and visit
http://127.0.0.1:3100/reset. Retry the same code with a valid matching
password pair. Expect an invalid or expired code message. The settings
screen and generic request confirmation alone do not prove delivery.

If needed run `Invoke-CivicVerification logs --tail 50 opencivic`.
Check the registered recipient, sender permissions and credentials.
Port 587 requires STARTTLS and 465 uses implicit TLS. Recreate the
container after changing environment variables.

## 5. Clean up

Run `Invoke-CivicVerification down` to remove the test container and keep
the volume. To delete only the disposable test data, verify the project
name starts with ocverify- and use `Invoke-CivicVerification down --volumes`
instead. Revoke the temporary app password and close PowerShell.

## Handoff

Checked the local Compose file, server mail transport, smoke test and
workflow against these instructions. Updated only the diary and index.
Neither runtime check has been performed here. Record each result and
redacted errors separately. Do not mark v0.1 verified until both pass.
