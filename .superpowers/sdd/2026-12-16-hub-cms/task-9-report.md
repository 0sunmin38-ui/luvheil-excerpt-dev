# Task 9 report
Files: cms/check.py, tests/hub-cms/test_check.py, tests/hub-cms/run.sh (python line runs both), .claude/skills/publish-hub/SKILL.md
Real repo: `python3 cms/check.py` -> "통과", exit 0.
Tests: test_check 8/8 (ok, missing cover, unpaired **, unpaired [#], unused media warning, bad JSON, pair/post mismatch, drafts dir in hub). Full run.sh incl. browser tests: all ok (server started and stopped by PID).
Not covered by a test: oversize image (sips) check.

## Fix round 1
- Odd `**` and `[#색]`/`[/]` mismatch stay errors; odd `*`, `~~`, `++`, `==` are now `경고 · ` (exit 0).
- Image paths outside hub root -> error `이미지 경로가 공개 폴더 밖 · <p>`; post/pair ids validated against ^[A-Za-z0-9_-]+$; missing data/ -> error.
- SKILL.md: commands run from repo root.
- Tests added (literal markers warn, stray ** error, ../ cover, missing data dir). `python3 -m unittest tests/hub-cms/test_check.py` -> Ran 12, OK. `python3 cms/check.py` -> "통과", exit 0.
