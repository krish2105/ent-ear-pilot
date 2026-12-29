---
description: Work on one phase of the ear pilot, for example /phase 2
argument-hint: <phase number>
---
Work on Phase $ARGUMENTS of `docs/IMPLEMENTATION_PLAN.md`.

1. Read `docs/BUILD_STATE.md` and the phase section. If an earlier phase has unmet exit checks, tell me and stop.
2. List what you will do in at most 8 lines, then start. Ask only for items under "Ask the owner before" in `CLAUDE.md`.
3. Build it, run the tests, and look at real screenshots in light and dark mode.
4. Check every exit check for this phase in `docs/ACCEPTANCE_CRITERIA.md`. Mark each one passed, failed, or not tested, with evidence.
5. Update `docs/BUILD_STATE.md` and commit.
6. Report in under 15 lines: what works, what does not, what needs me.
