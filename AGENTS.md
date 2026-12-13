# Interactive Africa Map

When a change alters what the app does, which stage is current, or what comes next, update `docs/` in the same change so the docs match the code.

- `docs/decisions.md` — append a log entry when the work departs from a locked decision. Do not rewrite earlier entries.
- `docs/technical.md` — stage status and how the running app behaves.
- `docs/tutorial.md` — what a person can do now, and what is still coming.
- `README.md` — the current-stage description, when that line would otherwise be stale.

Skip the docs when a change does not affect those descriptions.

When asked for a commit message, give one concise semantic message for everything since the last commit. Do not create the commit unless also asked to commit.

- Read the full diff since the last commit, then summarize that whole set.
- Use a semantic subject, then one or two sentences on why the changes exist.
- Name the stage or the part of the page when the change belongs to one, such as stage 8 or the sources list.
