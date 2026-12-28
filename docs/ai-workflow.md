# AI workflow

## Tools

- **Claude Code** (Claude Opus): research and issue plan, the shared API contract, the frontend, the Markdown export, a test of the whole flow, and a first draft of these documents.
- **Codex**: the backend (database, sessions, documents, sharing and import) and the deployment to Vercel and Neon.

I chose the scope and stack: Next.js with Neon, seeded users instead of sign-up, and view and edit roles and Markdown export as the stretch features. I also decided to split the work between two agents.

## Where it saved time

- **Working in parallel.** The API contract was written and merged first. Each agent then had its own folders, listed in `AGENTS.md`, and worked from its own GitHub issues without waiting for the other. The frontend was built against the contract before most of the API existed.
- **Testing risky parts early.** A short experiment with the import libraries, before any import code was written, changed the design.
- **Tests alongside features.** Each pull request came with its tests and was merged after CI passed.

## What was changed or rejected

- **Tiptap's own Markdown parser was rejected.** The experiment showed that it produced invalid documents for tables, task lists, standalone images and empty files. Import goes through HTML instead.
- **Underline was lost in Word imports.** `mammoth` ignores it by default, so the import now maps it explicitly.
- **Opening a document could change it.** The editor's default settings add an empty paragraph after a list, so a single click would have triggered a save. That setting is off, with a test to keep it that way.
- **The share dialog could show the wrong role** when a failed removal was followed by a successful change. This was found and fixed before merging, with a test.
- **Exported text could turn into formatting.** Tiptap's Markdown export does not escape a line of plain text such as `1. a` or `---`, so it came back as a list or a divider. The export now escapes these.
- **A test that proved nothing was rewritten.** The download has to wait for a rename in progress. Removing that wait on purpose did not make the test fail, so the test was fixed.
- **A wrong claim in the plan was corrected.** It said that any 2 MB file fits the 4 MB content limit. A file with very many short lines does not, so the server checks the converted size as well.

## How it was verified

- **Automated checks:** linting, type checking, 136 tests and a production build, on every pull request. The API tests run the real migrations and queries on an in-memory Postgres.
- **Breaking the code on purpose:** overlapping saves, a missing rollback and a skipped version check were introduced temporarily, to confirm that the tests fail when they should.
- **The whole flow:** the real screens were run against the real API handlers, covering editing, autosave, conflicts, both roles, removed access and all three file types.
- **The live site:** create, rename, save, sharing and imports were exercised through the deployed API. The main screens were opened as each user, at desktop and phone width, with no browser errors.
