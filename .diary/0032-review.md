# 0032 - Scoped review and reasoned adjustments
2026-12-25 UTC-06:00 | main at 0bf3ecf | Separate local milestone per owner

Added src/review.ts, review and record templates, navigation and schema 6
decision and private note tables. Officers can review within their scope,
adjust with a visible reason, return for correction, approve or reject.
Use revision guards against simultaneous decisions. Self approval defaults
on. Updated snapshots and migration tests. Build and targeted HTTP test
passed for rejection of unauthorized or stale requests, notes hidden
from member and adjusted 45 to 30 minute approval. Next appeals.
