# Working on Hookbench

Hookbench shows research on short videos: which ones beat their creator's usual reach, how they're built, and what to film next. It runs in one of two ways:

- **Personal** (now): Vercel has no `DATABASE_URL`. The site shows what's in `public/data`. There are no accounts and no keys. Claude does the research in a chat and pushes it here.
- **Shared**: once `DATABASE_URL` and the keys in `.env.example` are set, the same code has accounts and does its own research on the server.

Pushing to `main` puts the change live.

## The strategy

This is what the person wants, in their words: take content that's already winning on another account, templatize it for our account, and vary things like the hook to see how well it performs.

So each idea is one winning video as a template (its structure, its parts and its opening), and each has a `test`: three real opening lines and three real first shots, on the same body. That's nine versions, posted three a day as trial reels. Every line and first shot gets three posts, one a day, in each spot of the day once. The person types in the views, and the page says which line and which first shot won.

- Change only the opening in round one. In round two, keep the winners and change one other thing the same way: the ending, the length, or talking against voiceover.
- With three posts each, call it a clear win only at about 3x the others. Smaller gaps can be luck.
- When the person shares results, use them to choose the next winners to templatize. Don't argue the odds with them, and don't add theory they didn't ask for.

## The experiment

The goal is a 50% chance, then a 90% chance, of a hit. The pass marks were set on December 27, 2026, before any results. Don't move them.

What already happened, for creators in the data (`batch` in `odds.json`): at least one hit in 57% of runs of 5 posts and 72% of runs of 9, on this topic and under a minute. Across all videos it was 84% of runs of 18 and 94% of runs of 24. Nine versions of one video did about as well as nine different ones (52% against 59%, only 28 creators).

1. **Three templates, nine ways each** (27 trial reels). Pass: 7 or more hits. At the average rate of 13%, luck does that 5 times in 100. A hit is double the average of the trial reels.
2. **Remake the three winners** (9 posts: share each one, plus two new takes). Pass: 4 or more hits. Luck does that 2 times in 100. If the true rate is 50%, it passes 75 times in 100, so repeat it before giving up on a near miss.
3. **Call it early.** Follow new Shorts from public feeds, from their first hours to 7 days. Set the rule on half of the creators and test it on the other half. Pass: 9 in 10 calls come true, over about 100 calls. This needs the person's yes before anything runs by itself.

Finding out whether one thing doubles the hit rate takes about 145 posts of each version. Comparing views takes about 31 of each. So use rounds of nine to find winners, not to prove why they won.

## When asked to research a topic

1. Break the topic into 6 subtopics. Find 5 questions people really ask, with links.
2. Find 25 to 40 short videos on YouTube Shorts, TikTok or Reels. For each, read the views and the creator's followers from the page. Never guess a number. Leave a video out if either number is missing. Then score it against its creator's usual (see "Scores" below).
3. **Watch how every hit opens**, meaning every video at 2x or more. Play it, and look at the frames at 0, 1, 2, 3, 4 and 6 seconds. Write what it really does in `open`: `v` is what they say, `w` is the words on screen and `s` is the first shot. Quote one line, and describe the rest. A title or a transcript isn't enough. If nobody talks, say so.
4. Put the biggest hits in `vids`, one for each idea, at most 2 per creator. The rest go in `pool`.
5. For every hit, write a template with 5 to 12 timed parts. Use its transcript, or the text on screen if nobody talks.
6. Write one idea for each of the biggest hits. **Nothing is made up.** Its three hooks, its structure and its first shot all come from that one video. Every idea needs all seven parts (topic, hooks, value, angle and structure, CTA, format, editing style) and a script that follows the video's parts in order.
7. **Then mix.** Add about 3 videos marked `mix` that take each piece from whichever hit did it best, going by `parts` in `odds.json`. Name the source of every piece: `mix: { topic, value, cta, fmt, edit }`, plus each hook's and structure's `from`. Keep the pieces about one subject, so it still makes sense as a video. Put mixes first in `plan`.
8. Draw a draft for every video (see "Drafts" below).
9. Add a forecast for every video (see "Forecasts" below).
10. Add the board to `public/data/boards.json` and the templates to `public/data/templates.json`. Run `npm run check`, then commit and push.

## Rules for the data

- Copy the shape of the "Meal prep for nurses" board. `npm run check` lists what's missing, and a failed check stops the deploy.
- Raise `rev` by 1 each time you change a board that's already live. The page then merges in the changes the person made in their browser.
- Keep ids stable. Changing an id loses the person's ticks and edits for it.
- Set `quiet: true` on a video where nobody talks.
- Every hook and structure has a `from` that points at a hit on the board, and the page shows what that video really does beside it. `npm run check` stops the deploy if one is missing. If the person asks for an idea that no hit supports, find a hit first, or tell them there isn't one.
- **The hook is the video's real opening line, word for word** (`q: true`). The person asked for this, so don't rewrite it. Take one line from each video, under 15 words, spoken or on screen. Use it for both Hear and Read, and describe the other one in `open`. If the line states something that may not be true for the person, like "my wife", say what to change in `fit`.
- Everything else is in your own words: titles, parts, templates and scripts. Never put a transcript in this repo.
- Never invent the person's results. Write `[your ...]` where they need to add their own number or story.
- The repo is public. No keys, no private information.

## Scores

The score is the person's own method: views / the average views of the 20 videos before it by the same creator. At 2x it's a hit on YouTube, at 5x on Instagram and TikTok.

`scripts/usual.js` works it out in the browser, on youtube.com. It gives each video a `norm`:

- `on`: the date it went up. Leave out everything else if that's under 7 days ago, because views are still climbing.
- `avg` and `of`: the average of the videos before it, and how many there were. It needs at least 5, and uses up to 20.
- `fb` and `fa`: the floor, which is the middle views of the 8 before and the 8 after. Leave one out if there aren't 8. A floor that goes up 90% or more suggests people stayed. It's a clue, never proof.
- `mid`: views / the middle one of those before it. The page shows it when one giant earlier video has pulled the average up.

Put the same `norm` on `from` in any template made from the video.

**Followers a video likely brought.** Put the channel's total views on the video as `all`, from the channel's About page, read on the same day as `foll`. The site works out followers × the video's views ÷ all the channel's views. A channel starts at zero followers, so today's count and the day it opened are the two counts this needs. For Instagram, find two real, dated counts. Never guess one.

- Order the templates by this number, biggest first. The site picks the first one whose floor also went up 90% or more.
- It gives every view on a channel the same worth, so it can't tell which video's viewers were keener. On the one account we could check, it came out at about half of what the creator said.
- Don't change the estimate to fit the floor. The floor measures views, and on that same account it fell after the biggest video.

## Forecasts

`public/data/odds.json` holds seven small models. Each one gives the chance that a Short reaches some share of the creator's usual views (0.1x up to 10x). The page joins them up into odds, a typical result and a range. `scripts/forecast.js` makes and tests them.

To make one for a new board:

1. **Collect widely.** Run about 18 searches around the topic, then get every Short from every creator you find. Aim for 200 creators, flops included. Save it as `{creator: [[id, views, title], ...newest first]}` outside this repo.
2. **Leave out the ones that would flatter it.** Put these in the skip list: every video a search turned up (search favors hits), the board's own videos, and anything under 7 days old.
3. **Describe the topic** in `scripts/topics/<board>.json`: the two halves of the topic, and the words that mark each idea. Watch for words inside words. "eat" also matches "great".
4. **Run it.** `node scripts/forecast.js creators.json scripts/topics/<board>.json scripts/topics/hooks.json skip.json > model.json`. If the videos are in a browser tab, paste the function there instead.
5. **Read `test` first.** Each creator is forecast by models that never saw them. Compare `miss` with `missIfAverage`: if it isn't lower, the model does no better than guessing the average, so say so on the page. `picks` is how often a hit gets better odds than a miss, and 0.5 is a coin flip.
6. **List a hook style in `pick` only if** its `luck` is under 0.02. With 18 styles, about one looks good by chance at 0.05.
7. Each idea gets `hit`, `rest` and `luck`: how videos like it did against the same creators' other videos on the topic. Several ideas can be the same `kind`. The page calls an idea promising, or weak, only when `luck` is under 0.1. Say how many ideas were compared, because the best of nine can look good by chance.
8. For `bench`, use TikTok, the only place where saves and shares are public. Store the middle, top quarter and top tenth, per 1,000 views. Skip rate and retention are private to each creator, so they can only come from the person's own videos.
9. Store the models and counts only. No titles, names, links or transcripts.

A change to the method stays only if it lowers `miss` on creators it hasn't seen. What's been tried so far:

- Kept, and the strongest signal: **momentum**. Within the same creator, the video right after a hit hits 19 times in 100, against 12. After two hits in three it's 23 against 11. A remake of the creator's own hit gets 17 against 13, and a remake of a flop 9 against 11. Adding these raised `picks` on the same videos from 0.58 to 0.62, in 99% of resamples.
- Kept: account size, how spiky the last 20 views are, and recent form. Changing which videos count as on topic moved `picks` from 0.62 to 0.55, so don't lean on small differences.
- Dropped: the creator's average record on the topic, on each idea, or with each hook. Within one creator it was a coin flip (0.50). What counts is how recent the hits are, and whether this is a remake of one.
- Topic and hook words alone are a coin flip on unseen creators (0.51). So don't rank ideas by the forecast. Use `hit` against `rest`.
- Dropped: matching past videos by idea and copying their results (the first two versions). It looked fine on the creators it came from, and on new ones it was close to a coin flip.
- Dropped: guessing saves from the caption. It predicts saves a little, but those guesses don't predict views.
- Looked at only the top fifth of forecasts: those hit 16 to 22 times in 100, against 10 to 13 for the rest. The gap wasn't reliable with the current idea kinds, and inside that group the order was no better.
- Views settle fast. In a snapshot of 1,864 Shorts, typical views were 0.18x the creator's usual under 12 hours old, 0.53x at 12 to 24 hours, and flat after that. That compares different videos by age. Following the same videos over a week would confirm it.
- After posting, a real save rate does help. In 452 TikToks, videos under 0.7x their creator's usual save rate hit 13 times in 100, and the rest 22.

The person's own results are in their browser (`hookbench:me`, `hookbench:log`), and the page feeds them into the models. They aren't in this repo. If they share them in chat, use them, but don't commit them.

## Which pieces work

`parts` in `odds.json` rates pieces of a video, by comparing each hit with a miss by the same creator from around the same time. `scripts/parts.mjs` does the sums. The page adds each piece to the forecast (`add`, in log odds), so swapping a piece changes the odds.

- **Keep every video to 60 seconds.** It's the clearest result so far. Over a minute hit 10 times in 100, and the same creator's nearest shorter video 20 (168 pairs, luck 0.009). `npm run check` stops a longer one.
- **Open on a face, with the words up from the first frame** (35% of hits, 27% of misses). Don't open on food or a box with nobody in the shot (25% against 32%). Put this in `open.look`: `face`, `text` and `thing`, each 1 or 0, going by the first frame.
- Together, the pieces picked the hit out of a pair 64 times in 100, on creators left out of the learning. The first-shot pieces were picked from ten, so expect a little less.
- No clear difference: talking or not, how fast it cuts, bright or dark, food held up to the camera.
- Not measured: value and calls to action. That needs transcripts from both hits and misses. YouTube started refusing requests after about 1,000 lookups in an hour, so collect slowly, over days, and stop when it says no.

## Short drama boards

A drama board has `kind: 'drama'`. It works like the others, with these differences:

- **The stories are original.** Take the pattern from a winner: how it opens, where it turns, where it cuts. Never take its title, characters, setting, object or plot. The one thing quoted is its first spoken line, word for word, and only when that line could open many stories. If the line only fits that one scene, keep the video as a reference and write no idea from it.
- **Titles carry the hook.** The forecast reads the idea's title (`reads: 'title'`), because it learned from titles. Topics and title styles are in `scripts/topics/drama.json` and `drama-hooks.json`.
- **First frame.** Each first shot has its own `look`: `two` (two or more people), `crowd` (others watching) and `text` (words on it), going by the shot you plan. Pooled over two blind studies, 188 pairs by 93 creators, `two` was in 48% of hits and 36% of misses (luck 0.006) and `crowd` in 12% and 6% (0.036). `text` was 26% and 31% (0.12). It looked bad in the first study and made no difference in the second, so it counts for nothing now. Together they pick the hit 57 times in 100, so they're a small nudge.
- **No clear difference:** story type, length (150 pairs, 52 seconds against 56), a close-up face, a wedding, a visible fight, a child, a uniform. The one-minute rule from the nurses board didn't show up here. Pilots still stay near 30 seconds, since that's cheaper to make.
- **Titles with a family member** looked strong at first (16 against 11). Without the videos found by searching, it was 14 against 12 (luck 0.127), so don't claim it.
- Each idea has `eps`: full episode scripts in the format the video generator takes, with the characters repeated word for word. The idea with the best odds goes first and gets a whole season (`season`).
- **The strongest drama is a `mix`**: the opening line, setting, reveal, object and ending each come from the winner that did it best, and `mix` names them. Score 10 or more titles with the forecast first. First person with a family member scores best, and episode numbers score worst, so each episode has its own title in `up`. These are gaps of a few points.
- **Sexy titles didn't help.** Kiss, bed and obsession words hit 10 times in 100, against 12 for the same creators' other videos (291 videos, 88 creators, luck 0.21). So put the heat in the scenes, not the title. "Wedding dress" hit 31 against 11 (32 videos, 20 creators, luck under 0.001), and "husband" 10 against 14 (424 videos, luck 0.02). About 25 words were checked, so only "wedding dress" would survive that many tries, and it's a small group. The forecast doesn't use any of these.
- **Long series fade.** In 73 series, episodes 9 to 14 got about half of episode 1's views. So the strongest idea goes in the pilot, and every episode has to make sense on its own.
- **Study the flops, not just the hits.** `dont` in odds.json holds the "never" rules, and `threw` holds what looked like a rule and wasn't. A flop is under a third of the creator's *median* of the last 20 videos. Don't use the average for this: one viral hit makes the next 20 look like flops. A rule needs to show up in both halves of the creators. `npm run check` blocks titles under 20 characters, titles with no person in them, and openings on one person.
- **One video can't be sold as an 80% chance.** The forecast tops out near 30%. A season can: `run` in odds.json is how often real runs of videos with matching title forecasts included a hit, with small accounts shown apart. Use that, not a simulated season, which came out at 95% for 12 posts when real runs gave 87%. Never raise a forecast by changing what counts as a hit.
- **Ten title signals from the flops were added to the forecast and it predicted no better** (64.2 against 64.1 on unseen creators), so they stay out of it. Use them when writing.
- **Seasons work best as separate stories in one place**, like the fitting room: every episode has its own title, its own turn and its own ending, so nothing depends on the last one. `season.run` shows the season's chance, and `alt` is a second real opening for remaking an episode that did well.
- **Post dramas one a day.** Within 6 hours of the last one they hit 8 times in 100, against 25 (148 videos, 44 creators, both halves). Nurse creators showed no difference (296 videos), so that board still says three a day.
- **Every episode has `neg`, a negative prompt**: a short comma-separated list of things to keep out, without the word "no". The first part is the same for all of them and stops faults AI video makes. The rest is what would spoil that episode, like showing the groom's face early. This part is craft, not data, so say so.
- **Read the dialogue alone, start to finish, before shipping a season.** If a stranger would ask "why?" and no line answers it, add the answer. Check that a later reveal doesn't contradict an earlier line.
- **Keep heat within the rules.** Clothed, adults only, nothing past a kiss. YouTube age-restricts lingerie, which hides a video from anyone signed out or under 18.
- For a new account, `start` is the views to assume, and `fresh` is what new accounts did. They were found by searching, so say that it flatters them.
- Label AI videos as altered or synthetic when posting.

## The top 10

The site scores every mix of a spoken line, words on screen, first shot and video, and lists the best 10. Put `fits` on each idea: `{lines, words, shots}`, the ids of the openings that make sense with it. `words` lists the words on screen for each spoken line, and they have to say the same thing as the line. Leave out any opening that promises something the video doesn't show. Only use real lines and shots from the reference videos.

- The forecast only knows the topic, hook style, length and first shot, so many mixes tie. Ties go to pieces from bigger hits. That's a sensible order, not a tested one.
- The list is what to test first. Never call its first place the best video.
- Each pair of lines shows once per winning video, so the 10 aren't the same video with small changes to the shot.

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
