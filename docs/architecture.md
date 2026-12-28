# Architecture

One Next.js application serves the interface and the HTTP API. It runs on Vercel, with Neon Postgres in the same region (Singapore).

```
Browser                     Next.js on Vercel                   Neon
React + Tiptap  -- HTTP -->  src/app/api  -->  src/server  -->  Postgres
        \                       /
         src/shared (API contract, editor extensions)
```

The document list shows each document in miniature. A miniature loads its document through the normal API, and only once it is in view, so access rules are the same and long lists stay light.

| Path | Contents |
|---|---|
| `src/app`, `src/components`, `src/client` | Pages, interface, API client and autosave |
| `src/app/api`, `src/server` | Route handlers, access rules, import, export, database |
| `src/shared` | Zod schemas for every request and response, limits, error codes, and the editor extensions |

The interface uses the server only through the HTTP API. Both sides compile against `src/shared`, so a change to the contract shows up as a type error on whichever side has not followed.

## Data

- **users**: three seeded accounts.
- **documents**: owner, title, content as Tiptap JSON, version number, timestamps.
- **document_shares**: one row per document and user, with the role `viewer` or `editor`.

Content is stored as JSON because it is the editor's own format, so formatting survives a save exactly. Before storing it, the server checks it against the same Tiptap schema that the editor uses.

## Access

| | View and download | Edit and rename | Share |
|---|---|---|---|
| Owner | yes | yes | yes |
| Editor | yes | yes | no |
| Viewer | yes | no | no |

The server enforces this on every request; the interface only hides what would fail. A user without access gets "not found", so the API does not reveal which documents exist.

Sign-in is simulated: choosing a user sets a signed, HTTP-only cookie that lasts seven days. Anyone can sign in as any demo user.

## Saving

The editor saves one second after typing pauses, and only one save runs at a time. Each save sends the version it was based on, and the database update applies only if that version is still current and the user can still edit.

If someone else saved first, the server answers with a conflict. The editor then stops, keeps the unsaved text on screen so it can be copied, and offers to load the latest version. Renaming is not versioned, so it never conflicts with someone typing; the last rename wins.

## Import

| Type | Steps |
|---|---|
| `.txt` | Blank lines separate paragraphs; the text is kept literally |
| `.md` | `marked` to HTML, then Tiptap JSON |
| `.docx` | `mammoth` to HTML, then Tiptap JSON |

HTML is the common step because Tiptap parses it against the editor schema, which drops anything the editor does not support, including scripts. The original file is not stored. The 2 MB file limit and the 4 MB content limit stay below Vercel's 4.5 MB request limit.

## Export

**Download as Markdown** saves pending edits first, so the file matches the screen, and downloads nothing if that fails. Headings, lists, bold, italic and underline survive an export followed by an import. Markdown has no way to hold some details, such as blank paragraphs, so those are lost.

## Priorities

The aim was one complete flow that can be trusted: write, save, import, share. Most of the depth went into three things.

- **Not losing work:** conflict detection, retry after a failed save, and saving when leaving the page.
- **Access rules on the server**, with separate view and edit roles.
- **Clear states:** loading, empty, failed, conflict and lost access each have their own message.

Two small extras were added once this worked: the two sharing roles and the Markdown download.

## Deliberately left out

| Left out | Why |
|---|---|
| Real-time co-editing | It needs a sync server and a merge model such as CRDTs, and would have taken most of the timebox. Conflict detection covers the main risk |
| Passwords and sign-up | Seeded users show sharing faster and need no setup from reviewers |
| Deleting documents, folders, search | Not needed to show the main flow |
| Comments and version history | Useful, but only on top of a reliable editor |
| Images | They need file storage, and imports work without them |
