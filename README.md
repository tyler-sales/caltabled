# caltabled

A quiz that matches UC Berkeley students with tech and consulting clubs. You answer 14 quick questions and get three matches plus a wild card.

It runs entirely on your computer. Everything it uses is a free npm package: no accounts, API keys or hosted services.

caltabled is an independent student project. It isn't affiliated with UC Berkeley or any club.

## Run it

You need Node 22.12 or newer.

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:3000.

| Page | What it's for |
|---|---|
| `/` | Start the quiz |
| `/about` | How matching works and what is stored |
| `/review` | Approve or reject club drafts (owner only) |
| `/stats` | Quiz counts and reported corrections (owner only) |

`/review` and `/stats` only exist under `npm run dev`, which sets `BT_LOCAL_ADMIN=1`.

## Club data

Each club is one file in `data/clubs/`. The app picks up changes within a second.

- Facts come from the club's own site or official campus pages. Anything a source doesn't state is `null` and shows as "Not listed".
- Goal and vibe scores are a reading of those pages, not facts.
- A club stays hidden until it's approved at `/review`, and it can't be approved without a source and a date.
- Five made-up clubs in `data/test-clubs/` fill in until four real clubs are approved. Set `BT_TEST_CLUBS=0` to hide them.

```bash
npm run clubs:fetch -- https://example.org   # read a public page, respecting robots.txt
npm run clubs:check                          # validate every club file
npm run sprites                              # redraw all pixel art, including new club icons
```

Drafts are written by Claude in a Claude Code session. The app itself never calls an AI model.

## Change the quiz or the matching

- `src/config/quiz.ts`: question wording, order and options
- `src/config/weights.ts`: how much each trait counts
- `src/lib/matching/`: filters, scoring, the wild card and explanations

## Test

```bash
npm run typecheck
npm run lint
npm test
npm run build && npm run test:e2e
```

The end-to-end test needs a browser once: `npx playwright install chromium`.

## Where things are stored

Everything is in `.data/`, which Git ignores. Stop the server and delete that folder to start over.

- `.data/pglite/`: the database, a real Postgres that runs inside the app
- `.data/outbox/`: "emailed" results. Nothing is sent; open the newest `.html` file to use its link.

Only one server can use the database at a time.

See [docs/PLAN.md](docs/PLAN.md) for the build brief and [LEARN.md](LEARN.md) for how each part works.
