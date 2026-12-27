# Working on Hookbench

Hookbench shows research on short videos: which ones beat their creator's usual reach, how they're built, and what to film next. It runs in one of two ways:

- **Personal** (now): Vercel has no `DATABASE_URL`. The site shows what's in `public/data`. There are no accounts and no keys. Claude does the research in a chat and pushes it here.
- **Shared**: once `DATABASE_URL` and the keys in `.env.example` are set, the same code has accounts and does its own research on the server.

Pushing to `main` puts the change live.

## When asked to research a topic

1. Break the topic into 6 subtopics. Find 5 questions people really ask, with links.
2. Find 25 to 40 short videos on YouTube Shorts, TikTok or Reels. For each, read the views and the creator's followers from the page. Never guess a number. Leave a video out if either number is missing. Then score it against its creator's usual (see "Scores" below).
3. Put the 8 best that fit the topic in `vids`, at most 2 per creator, and the rest in `pool`.
4. For every hit that has talking, read its transcript with times. Write a template with 5 to 11 timed parts.
5. Write 4 or more hooks of each kind (hear, read, see), 4 structures, and 6 videos. Every video needs all seven parts (topic, hooks, value, angle and structure, CTA, format, editing style) and a script.
6. Draw a draft for every video (see "Drafts" below).
7. Add a forecast for every video (see "Forecasts" below).
8. Add the board to `public/data/boards.json` and the templates to `public/data/templates.json`. Run `npm run check`, then commit and push.

## Rules for the data

- Copy the shape of the "Meal prep for nurses" board. `npm run check` lists what's missing, and a failed check stops the deploy.
- Raise `rev` by 1 each time you change a board that's already live. The page then merges in the changes the person made in their browser.
- Keep ids stable. Changing an id loses the person's ticks and edits for it.
- Set `quiet: true` on a video where nobody talks.
- Titles, parts and templates are in your own words. Never put a transcript, or more than four of a video's words in a row, in this repo.
- Never invent the person's results. Write `[your ...]` where they need to add their own number or story.
- The repo is public. No keys, no private information.

## Scores

The score is the person's own method: views / the average views of the 20 videos before it by the same creator. At 2x it's a hit on YouTube, at 5x on Instagram and TikTok.

`scripts/usual.js` works it out in the browser, on youtube.com. It gives each video a `norm`:

- `on`: the date it went up. Leave out everything else if that's under 7 days ago, because views are still climbing.
- `avg` and `of`: the average of the videos before it, and how many there were. It needs at least 5, and uses up to 20.
- `fb` and `fa`: the floor, which is the middle views of the 8 before and the 8 after. Leave one out if there aren't 8. A floor that goes up 90% or more suggests people stayed. It's a clue, never proof.
- `mid`: views / the middle one of those before it. The page shows it when one giant earlier video has pulled the average up.

Put the same `norm` on `from` in any template made from the video. Never estimate followers gained without two real, dated follower counts.

## Forecasts

`public/data/odds.json` holds what real Shorts did against their creator's usual, grouped by the idea they match. The page replays them at the person's own size. To make one for a new board:

1. Get every Short from every creator on the board, flops included. Leave out the board's own videos, which were picked for doing well, and anything under 7 days old.
2. For each idea, match past videos by what they're about, using words in the title. Give each creator at most 10 videos' worth of weight.
3. Test it before you trust it: forecast each creator from the others, then compare what it said with what happened. Put the result in `test`. If it does no better than guessing, say so on the page.
4. Group the same videos by hook style, and compare each style with the *same creators'* other videos, holding the topic constant. Shuffle the scores to see how good the best style looks by luck alone. Only list styles in `hooks` that beat that. `x` is how much the style multiplies views, pulled toward 1 when there's little data. Take each video's own hook effect out of its row, so the page can put any hook back in.
5. For `bench`, use TikTok, the only place where saves and shares are public. Store the middle, top quarter and top tenth, per 1,000 views. Skip rate and retention are private to each creator, so they can only come from the person's own videos.
6. Store scores, sizes and weights only. No titles, names, links or transcripts.

Say plainly what it can't do. In the first test it couldn't tell which idea would be a 5x breakout.

## Drafts

A draft shows what a planned video could look like: every shot, drawn, and played at the speed of the script. It sits on the video as `draft: { secs, shots: [...] }`. Each shot has:

- `at`: the second it starts. Allow about 2.6 spoken words a second, 2 seconds at least, and count a `[blank]` as two words.
- `pic`: a picture in `public/shots`, without `.svg`. `film`: what to film, in a few words. `say`: the words spoken over it.
- Optional: `title: true` (shows the video's read hook), `clock` (yellow, top left), `tag` (yellow label), `mark` (`yes` or `no`), `side` (`go` is a green frame, `stop` a red one).
- Optional `ref: { id, at }`: a video on the board and the second where its creator does the same thing. Only use times that come from the video's timed parts.

All the `say` lines together must match the spoken words of the script. If you change a script, change its draft too. `npm run check` tests both.

Pictures are drawn in code. Reuse one if it fits, or add one to `scripts/draw.mjs` from the parts in `scripts/draw-parts.mjs`, then run `npm run draw`. Look at every new picture before you push. Draw nobody recognizable, no logos, no real brands, and never trace a creator's video.

## Code

Plain JavaScript in `public/board.js`, with no build step. `ours()` is the personal mode and `api()` is the shared one. Test the shared mode with `npm test` (see the README).
