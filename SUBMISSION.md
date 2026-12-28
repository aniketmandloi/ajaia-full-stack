# Submission

**Live product:** https://ajaia-full-stack.vercel.app
**Walkthrough video:** https://www.loom.com/share/15dec1c8aac445e58fe1937ff68278f7
**Source:** https://github.com/aniketmandloi/ajaia-full-stack

## Test accounts

Choose **Alice**, **Bob** or **Carol** on the login page. There are no passwords.

To review sharing, open "Welcome to Ajaia Docs" as each user: Alice owns it, Bob can edit it and Carol can only view it.

## Included

| File | Contents |
|---|---|
| Source code | The complete application, with tests, database migrations and CI |
| `README.md` | Overview, supported files, local setup and checks |
| `docs/architecture.md` | Architecture note, priorities and tradeoffs |
| `docs/ai-workflow.md` | AI workflow note |
| `sample-files/` | One `.docx`, `.md` and `.txt` file for trying the import |
| `docs/screenshots/` | Document list, editor, share dialog, view-only page and phone layout |
| `video-url.txt` | Link to the walkthrough video |
| `SUBMISSION.md` | This file |

## What works

- Create, rename, edit and reopen documents, with automatic saving
- Bold, italic, underline, three heading levels, bulleted and numbered lists, undo and redo
- Import of `.txt`, `.md` and `.docx` files up to 2 MB as new documents
- Sharing with view or edit access, changing a role and removing access
- Download as Markdown, for everyone who can open the document
- Separate lists of owned and shared documents
- A warning, instead of a silent overwrite, when two people edit at the same time

## Incomplete or simplified

- Sign-in is simulated, and all visitors share the same demo data
- Two people cannot type together in real time: the second one to save has to load the latest version and add their changes again
- Documents cannot be deleted
- Imports leave out images and turn tables into plain text

## Next, with another 2-4 hours

1. Delete documents, with a way to undo it
2. Show who else has the document open, to avoid conflicts before they happen
3. Automated browser tests of the main flow
