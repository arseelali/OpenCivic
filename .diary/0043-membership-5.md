# 0043 - Operator CSV and Excel imports
2026-12-25 UTC-06:00 | main at 40dd972 | Owner requested separate tested checkpoints per 0038

Added src/imports.ts, views/imports.ejs, settings link, app upload path,
schema 12, snapshot support and package dependencies. Use trusted files
only. First XLSX sheet or CSV, header mapping, 2 MB and 500 data rows,
one ten-minute preview per installation. A newer preview replaces it.
Validation blocks bad rows. Retry skips existing emails and prior hour
keys. Distinguish identical shifts with a reference. Operator may audit
approved history. Imports bypass interactive evidence and custom fields.
New accounts use private single-use reset codes valid for 15 minutes.
Strict build, migration and targeted import tests passed including a
generated workbook preview and CSV retries. No external files or emails.
Next reversible removal then erasure.
