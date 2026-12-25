# 0021 - Development checkpoint and password feedback

2026-12-25 UTC-06:00 | main at c1de082, then d7eeb51

The owner requested a commit before new changes. Checked diary coverage,
staged the 27 foundation files from 0020 with Git write access, checked
whitespace and committed d7eeb51. Verified a clean working tree before
editing. No push. The changes below follow that checkpoint.

The owner requested live crosses and checks, password visibility,
re-entry and a direct instruction against school-issued email. Specific
complexity rules were delegated by implication. Chose 12–256 Unicode
code points and at least one uppercase letter, lowercase letter, decimal
digit and punctuation or symbol character. Applies to new operator and
member accounts only. Existing accounts retain their original sign-in.

Updated src/app.ts to validate both fields and supply one set of rules
to views/access.ejs and views/passwords.ejs. public/passwords.js updates
checkmarks, live feedback and independent eye buttons. public/style.css
uses theme colors. Updated README.md, tests and the diary index.

HTTP tests cover missing complexity and confirmation, mismatch and valid
registration. The initial shortened browser run timed out after reaching
the signed-in page. Updated fixture cleanup to close browser and server
connections explicitly. Extended the test to member sign-up. Chrome passed
operator setup, sign-in and registration with corrections, repeated edits,
keyboard submission and visibility toggles. Inspected desktop, narrow
phone and dark mode screenshots using synthetic accounts.

Restarted only the identified local app on port 3000 to load server rules.
This expires in-memory sessions. Verified /login and /join respond with
the correct controls. No schema change. Next continue v0.1 officer scope
and recovery work from 0020.
