# Hookbench

Type a topic. Hookbench finds short videos that beat their creator's usual reach, shows how they open, and plans six videos of your own with all seven parts: topic, hooks, value, angle and structure, call to action, format and editing style. It also turns any viral video into a fill-in-the-blank template you can reuse.

It runs on Vercel. Every push to `main` goes live by itself, and any new database file in `db/` runs during the build.

## Going live

1. **Import the repo.** In Vercel, choose Add New, Project, then pick this repo. Leave the build settings as they are.
2. **Add these under Environment Variables**, then deploy.

   | Name | What it is |
   | --- | --- |
   | `ANTHROPIC_API_KEY` | Your Claude API key, from platform.claude.com |
   | `SCRAPECREATORS_API_KEY` | Your ScrapeCreators key |
   | `BETTER_AUTH_SECRET` | Any long random text. It signs people's sessions |
   | `INVITE_CODE` | The code people need to make an account. Leave it out to close sign-up |

3. **Add the database.** In the project, open Storage, create a Neon Postgres database and connect it. Vercel fills in `DATABASE_URL`.
4. **Redeploy**, so the build can create the tables.
5. **Open the site and make your account first.** The first account is the owner. It gets the saved "Meal prep for nurses" search, and error messages with setup detail.

Keys go in Vercel only, never in this repo.

## What it costs to run

- One search uses about 32 ScrapeCreators credits. Follower counts are remembered for three days and transcripts are kept, so later searches on similar topics use fewer.
- One search asks Claude five times. A script, a template or three extra ideas asks once.
- Each account gets 30 searches and 300 scripts, templates or extra ideas a month. Change that with `SEARCHES_PER_MONTH` and `WRITES_PER_MONTH`.
- `CLAUDE_MODEL` changes the model. The default is `claude-sonnet-5-6`.

## Where things are

| Path | What it does |
| --- | --- |
| `public/board.js`, `public/board.css` | The board, the video player and the template bank |
| `src/board/page.ts` | The board's HTML |
| `src/lib/scrape.ts` | YouTube, TikTok, Instagram and Reddit, through ScrapeCreators |
| `src/lib/research.ts` | A search, step by step, with its prompts |
| `src/lib/template.ts` | Video to template, and template to new idea |
| `src/lib/auth.ts`, `src/lib/usage.ts` | Sign-in, invite code and monthly limits |
| `src/app/api` | The server routes the board calls |
| `db/*.sql` | Database changes. Add a new numbered file, never edit an old one |

## Testing

The stand-ins answer like ScrapeCreators and Claude, so tests cost nothing. You need a local Postgres database.

```sh
export DATABASE_URL=postgres://localhost/hookbench BETTER_AUTH_SECRET=any-long-text-for-testing INVITE_CODE=tape-measure \
  BETTER_AUTH_URL=http://localhost:3100 SEARCHES_PER_MONTH=6 \
  ANTHROPIC_API_KEY=test-claude ANTHROPIC_BASE_URL=http://127.0.0.1:4802 \
  SCRAPECREATORS_API_KEY=test-scrape SCRAPECREATORS_URL=http://127.0.0.1:4801
npm ci && npm run build
node test/stand-ins.mjs &
npx next start -p 3100 &
npm test
```

Use an empty database each time, because the test expects to create the first account.

## Not built yet

Payments, password reset by email, and reading the footage itself. Claude works from what is said in a video, so on-screen text, opening shots, format and editing style are its suggestions.
