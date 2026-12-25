# caltabled: build brief

A retro quiz that matches UC Berkeley students with tech and consulting clubs. Result: top 3 clubs plus 1 wild card. Based on the owner's `berkleytable.md`, with the owner's later changes applied.

## Owner's changes to the original plan
- The site and repo name is **caltabled**.
- Localhost only. Everything is free and comes from npm. No accounts, no hosted services, no paid APIs.
- So Supabase is replaced by **PGlite** (real Postgres as an npm package, stored in `.data/`), and Vercel by `npm run dev`. The SQL stays Supabase-compatible.
- Email is written to a **local outbox** (`.data/outbox/`). Nothing is sent.
- The app never calls an LLM. Club drafts are written by Claude in a Claude Code session.
- Quiz questions focus on **narrowing the list**: size, hours, applications, format and vibe. The two high school questions are replaced by "what should a normal week look like" and "which room would you walk into".
- Conventional commits.

## Rules
- Never invent club facts. Unknown means `null`, shown as "Not listed".
- Facts come from each club's own website and official campus pages only. No Reddit. Berkeley Goggles may be used to find names, not copied. Respect robots.txt.
- Real clubs stay `pending` until the owner approves them. Only approved clubs (and test clubs) are published.
- Every draft is in our own words.
- Not in v1: personality types, share cards, club accounts, resume upload, Reddit data, live LLM calls, new-club suggestions.

## Matching
1. Filter: drop clubs whose `hours_min` exceeds the student's hours; clubs needing applications when "open clubs only"; clubs at the opposite end of the size range (small vs large). Unknown values pass, with a visible note.
2. Score with `src/config/weights.ts`: vibe 40, interests 30, goals 20, background 10.
3. Diversify: the top 3 should not all share a main interest when a close alternative exists.
4. Wild card: best goals + vibe + hours fit among clubs with none of the chosen interests.
5. Explain with templates from the highest-scoring traits. Never state an unknown as fact.
6. Fewer than 4 clubs pass: say so and show what to relax.

## Design
- Apple HIG principles: clarity, generous spacing, obvious hierarchy, restrained motion.
- System font stack. No pixel fonts. Pixel art only in sprites.
- Navy `#002676` primary, neutral backgrounds, one accent per question and category. WCAG AA.
- Mobile first, 44 px tap targets, full keyboard use, alt text, reduced motion respected.
- No club logos, university logos or mascots, not even pixelated.

## Contracts
`src/lib/types.ts`, `src/lib/contracts.ts`, `src/config/*`, `db/migrations/001_init.sql`.
