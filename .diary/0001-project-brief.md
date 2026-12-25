# 0001 - Project brief and starting state

2026-12-24, UTC-06:00 | main at 6e3cce1 | Planning only

## Owner requirements

OpenCivic will be a free, open-source web application that organizations
self-host to track members' volunteer hours. The owner wants every aspect
to be changeable. The project is intended for public release. Ease of
adoption and contribution should inform the plan.

Brainstorm the stages with the owner before developing the application.
No implementation has been authorized in this session. The owner requires
a complete project diary in `.diary/`, one file per entry, so a new agent
can understand the project by reading the entries in sequence.

## Inspection and actions

The owner reported an existing GitHub connection. Local Git showed a clean
main tracking origin/main, with commits 13d6215 and 6e3cce1. The only tracked
files were README.md containing the project name and .gitignore containing
agent-specific exclusions. No remote fetch or GitHub changes were needed.
There was no existing application, license file, diary or agent guide.
Git did not report an ignore rule for a sample diary path.

Created this entry and AGENTS.md to make the diary requirement discoverable
to incoming agents. The guide calls for reading all entries, documenting
decisions and failures alongside changes, and protecting private information
in a public repository. The diary is project history, separate from any
future organization's volunteer records.

## Next

Draft stages with completion criteria. Asked the owner about the first
organization, how hours are recorded, who customizes the system and how
many organizations share an installation. Treat examples as provisional
until answered. No stack, license or delivery schedule has been selected.
