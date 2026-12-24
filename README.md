# Rolling Credits

A personal game journal: what you're playing, what you've finished, and how much you liked it.
Separate layouts for phone and PC, installable as an app.

## Local development

1. Copy `.env.example` to `.env.local` and fill in the Supabase URL and publishable key.
2. `npm install`
3. `npm run dev` and open the printed URL (it ends in `/Rolling-Credits/`).

`npm test` runs the unit tests (the Excel acceptance test runs only when the spreadsheet is in the project folder; it is never committed).
`npm run build` produces the static site in `dist/`. `node scripts/make-icons.mjs` regenerates every app icon size from `public/icons/icon.svg` (needs Edge or Chrome installed).

## Database

`supabase/setup.sql` was run once in the Supabase SQL Editor. The app has no login: the `games` table is open to the anonymous role.

## Cover art

`supabase/functions/covers` is a Supabase Edge Function that searches [RAWG](https://rawg.io). The RAWG key is the
function secret `RAWG_API_KEY` and never reaches the browser. The function answers only the GitHub Pages site and localhost,
and must be deployed with JWT verification off.

## Deployment

Pushing to `main` tests, builds and deploys to GitHub Pages through `.github/workflows/deploy.yml`.
The build reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY` from the repository's Actions variables.

Cover art from [RAWG](https://rawg.io).
