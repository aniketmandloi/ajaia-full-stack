# Ajaia Docs

A lightweight collaborative document editor, built with Next.js, Tiptap and Postgres. Write and format documents, import files, share them with view or edit access, and download them as Markdown.

**Live:** https://ajaia-full-stack.vercel.app

![Document list with owned and shared documents](docs/screenshots/documents.png)

## Try it

There are no passwords. Choose a user on the login page, and use **Switch user** at the top right to see a document as someone else.

| User | Email |
|---|---|
| Alice | alice@example.com |
| Bob | bob@example.com |
| Carol | carol@example.com |

On the live site, "Welcome to Ajaia Docs" belongs to Alice. Bob can edit it and Carol can only view it. All visitors share the same demo data, so use sample text only.

## Import files

**Import file** on the documents page turns a `.txt`, `.md` or `.docx` file into a new document.

- Files can be up to 2 MB.
- Headings, lists, bold, italic and underline are kept.
- Images are left out and tables become plain text.

The [`sample-files`](sample-files) folder has one file of each type to try.

## Run locally

Requires Node.js 22.12 or later, [pnpm](https://pnpm.io/installation) and a Postgres database.

1. Install the dependencies and create the environment file.

   ```sh
   pnpm install
   cp .env.example .env
   ```

2. Start Postgres. With Docker, this matches the `DATABASE_URL` already in `.env`:

   ```sh
   docker compose up -d
   ```

   Without Docker, set `DATABASE_URL` to any empty Postgres database, for example a free one from [Neon](https://neon.com).

3. Set `SESSION_SECRET` in `.env` to the output of:

   ```sh
   openssl rand -base64 32
   ```

4. Create the tables, add the demo users and start the app.

   ```sh
   pnpm db:migrate
   pnpm db:seed
   pnpm dev
   ```

Open http://localhost:3000. The seed adds the three users and one blank document that Alice shares with Bob. The sample documents exist only on the live site.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `SESSION_SECRET` | Signs the session cookie |

## Checks

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

The tests need no database or `.env` file: they run against an in-memory Postgres. CI runs all four on every pull request.

## More

- [Architecture](docs/architecture.md)
- [AI workflow](docs/ai-workflow.md)
- [Submission contents and status](SUBMISSION.md)
- [Production database](drizzle/README.md)
