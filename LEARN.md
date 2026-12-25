# How caltabled works

One section per milestone: what was built, how a request moves through it, the tradeoffs, and three questions you should be able to answer. Answers are at the end.

## 1. Setup, schema and access rules

**Built.** A Next.js app, a Postgres database that runs inside it (PGlite), eight tables, and five made-up clubs marked as test data.

**A request.** The first page that needs data calls `getDb()` in `src/server/db.ts`. That opens `.data/pglite/`, creates the roles, and runs any new file in `db/migrations/`. After that, every query goes through one of two doors:
- `asAnon` for public reads. Postgres itself hides unpublished clubs and every private table.
- `asService` for trusted server code, such as saving answers.

**Tradeoffs.** PGlite needs no account and costs nothing, but only one server can open the database at a time. The SQL is written to work on Supabase later. The connection and sign-in code would need replacing.

**Can you answer?**
1. If a page forgot to check `published`, why would an unapproved club still stay hidden?
2. Why does the browser never talk to the database directly?
3. What happens if you run two copies of the app on the same data folder?

## 2. Matching

**Built.** Pure functions in `src/lib/matching/`: `filter.ts`, `score.ts`, `pick.ts` and `explain.ts`.

**A request.** `matchClubs(answers, clubs)` runs five steps:
1. **Filter.** Drop clubs that need more hours than you have, need an application when you want open clubs, or sit at the opposite end of the size range.
2. **Score.** Vibe is worth 40 points, interests 30, goals 20 and background 10. Vibe includes size and format.
3. **Pick.** Take the top three. If all three share a main interest, swap the third for a close alternative.
4. **Wild card.** Take the best goals, vibe and hours fit from clubs with none of your interests.
5. **Explain.** Turn the strongest traits into sentences. A trait already used for an earlier match counts for less, so matches don't all read the same.

**Tradeoffs.** Fixed rules are predictable, free and easy to test, but they only know what's in the club files. An unlisted fact earns half points and a visible note, because punishing it would bury most real clubs.

**Can you answer?**
1. A club doesn't list its hours. Does it pass the filter, and what does the student see?
2. Why is the wild card's score usually lower than the others?
3. Where would you change how much size matters?

## 3. Quiz, API and results

**Built.** The 14-question quiz, the results page, and the routes in `src/app/api/`.

**A request.** Answers stay in the browser's local storage until the end. Then:
1. The browser sends them to `POST /api/matches` with a random attempt id.
2. The route checks the rate limit, confirms the request came from this site, and validates the body with Zod.
3. The server matches, saves everything in one transaction, and sets a random owner cookie.
4. The browser opens `/results/<random id>`, which reads the saved outcome.

The "still in play" counter uses the same filter code in the browser, so it can't disagree with the server about size, hours or applications. It also needs a shared interest, which is why the results page can show a higher number.

**Tradeoffs.** The result is saved, not recalculated, so an old link keeps showing the same matches after the weights change. Anyone with a link can view a result, but only the owner cookie or a signed-in owner can delete or email it.

**Can you answer?**
1. What stops a double tap from saving two results?
2. Why does the server check answers the quiz has already checked?
3. How does the server know you own a result when you never signed in?

## 4. Club data and review

**Built.** One JSON file per club, a page fetcher that respects robots.txt, a validator, and the `/review` page.

**A request.** Claude reads a club's own pages in a Claude Code session and writes a draft marked `pending`. You open `/review` and approve it, which rewrites the file. Within a second the app notices, checks the file again, and updates the database. A rule in the database also refuses to publish a real club without a source and a date.

**Tradeoffs.** Files are easy to read, edit and track in Git, but they suit dozens of clubs better than thousands. Facts and opinions are kept apart: size, hours and applications need a source, while goal and vibe scores are a reading of the club's pages.

**Can you answer?**
1. What are the separate things that must be true before a real club goes live?
2. Why is an unknown fact `null` and not a guess?
3. When do the test clubs disappear?

## 5. Design and sprites

**Built.** The page styles in `src/app/globals.css`, and pixel art drawn by code in `scripts/sprites/`.

**A request.** `npm run sprites` draws each 32 by 32 image, then writes PNG files to `public/sprites/`. A club's icon comes from what the club does (its `sprite_motif`), with colors picked from its name. The page shows it at a whole-number scale, so the pixels stay sharp.

**Tradeoffs.** Drawing in code makes the art original, tiny and repeatable, but changing a sprite means editing code. Adding a club can recolor another one that shares its motif.

**Can you answer?**
1. Why are sprites only shown at 3x or 6x, never 2.5x?
2. Why can't a club's icon be a pixel version of its logo?
3. What do you run after adding a club?

## 6. Club pages, email and deleting data

**Built.** Club detail pages, corrections, a sign-in link, the Saved page, and delete buttons.

**A request.** "Email me my results" creates a random token, stores only its hash, and saves a message to `.data/outbox/`. Opening the link shows a button. Pressing it uses up the token and sets a session cookie. Nothing is sent over the internet.

**Tradeoffs.** The extra button press exists because some mail apps open links to scan them, which would use up a one-time link. Deleting your account removes your email, sessions and saved results. Anonymous question counts stay.

**Can you answer?**
1. If someone copied the database, why couldn't they use it to sign in as you?
2. Why doesn't the link sign you in as soon as it opens?
3. What has to change before real email can be sent?

## 7. Analytics, limits and launch checks

**Built.** Four anonymous events, the `/stats` page, rate limits, error pages, and tests.

**A request.** The browser reports quiz start, question reached, quiz finish and club click to `POST /api/events`. Each one carries a random attempt id, never a name or email. `/stats` works out the success metric: the share of finishers who click through to a club.

**Tradeoffs.** Rate limits live in memory, so they reset on restart. That's fine for one local server, but not for a hosted site with several. `/review` and `/stats` have no password, so they only exist under `npm run dev`, which listens on this computer only.

**Can you answer?**
1. Which number tells you whether the quiz is useful?
2. If many people stop at one question, where would you see it?
3. Why would the rate limiter need replacing on a hosted site?

## Before a public launch

This build is local only. These gates from the plan still need people:
- Five students finish the quiz unaided in under three minutes.
- At least four of the five say one match is worth checking out.
- Every club is reviewed by you, and `BT_TEST_CLUBS=0` is set.
- You've checked UC Berkeley's rules on names. "Cal" is a university name too.
- `/review` and `/stats` need a real sign-in, and email and rate limits need hosted versions.

## Answers

1. **Setup:** (1) Postgres applies the rule to every public read. (2) So all rules and secrets stay on the server. (3) The second one stops with a message naming the process that has it open.
2. **Matching:** (1) It passes, with a note to ask about hours. (2) It earns no interest points. (3) `VIBE_SPLIT.size` in `src/config/weights.ts`.
3. **Quiz:** (1) The button locks, and the same attempt id updates one row. (2) Anyone can send a request without using the quiz. (3) By the random cookie set when you submitted; the database holds its hash.
4. **Clubs:** (1) A valid file, your approval, at least one source, and a verified date. (2) Students act on it, and a wrong guess costs trust. (3) Once four real clubs are approved.
5. **Sprites:** (1) Part-pixels would blur or look uneven. (2) Logos belong to the clubs, and the plan rules it out. (3) `npm run clubs:check`, then `npm run sprites`.
6. **Email:** (1) It only holds hashes, which can't be turned back into tokens. (2) So a mail scanner can't use it up. (3) `src/server/mail.ts` needs an email service.
7. **Analytics:** (1) The share of finishers who click a club. (2) The per-question counts on `/stats`. (3) Each server would keep its own count, and restarts would clear it.
