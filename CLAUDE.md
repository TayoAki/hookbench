# Working on Hookbench

Hookbench shows research on short videos: which ones beat their creator's usual reach, how they're built, and what to film next. It runs in one of two ways:

- **Personal** (now): Vercel has no `DATABASE_URL`. The site shows what's in `public/data`. There are no accounts and no keys. Claude does the research in a chat and pushes it here.
- **Shared**: once `DATABASE_URL` and the keys in `.env.example` are set, the same code has accounts and does its own research on the server.

Pushing to `main` puts the change live.

## When asked to research a topic

1. Break the topic into 6 subtopics. Find 5 questions people really ask, with links.
2. Find 25 to 40 short videos on YouTube Shorts, TikTok or Reels. For each, read the views and the creator's followers from the page. Score = views / followers. Never guess a number. Leave a video out if either number is missing.
3. Put the 8 best that fit the topic in `vids`, at most 2 per creator, and the rest in `pool`.
4. For every video that passes 5x and has talking, read its transcript with times. Write a template with 5 to 11 timed parts.
5. Write 4 or more hooks of each kind (hear, read, see), 4 structures, and 6 videos. Every video needs all seven parts (topic, hooks, value, angle and structure, CTA, format, editing style) and a script.
6. Add the board to `public/data/boards.json` and the templates to `public/data/templates.json`. Run `npm run check`, then commit and push.

## Rules for the data

- Copy the shape of the "Meal prep for nurses" board. `npm run check` lists what's missing, and a failed check stops the deploy.
- Raise `rev` by 1 each time you change a board that's already live. The page then merges in the changes the person made in their browser.
- Keep ids stable. Changing an id loses the person's ticks and edits for it.
- Set `quiet: true` on a video where nobody talks.
- Titles, parts and templates are in your own words. Never put a transcript, or more than four of a video's words in a row, in this repo.
- Never invent the person's results. Write `[your ...]` where they need to add their own number or story.
- The repo is public. No keys, no private information.

## Code

Plain JavaScript in `public/board.js`, with no build step. `ours()` is the personal mode and `api()` is the shared one. Test the shared mode with `npm test` (see the README).
