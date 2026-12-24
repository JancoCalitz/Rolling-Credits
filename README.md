# Rolling Credits

A personal game journal: what you're playing, what you've finished, and how much you liked it. Works on phone and PC.

## Local development

1. Copy `.env.example` to `.env.local` and fill in the Supabase URL and publishable key.
2. `npm install`
3. `npm run dev` and open the printed URL (it ends in `/Rolling-Credits/`).

`npm test` runs the unit tests. `npm run build` produces the static site in `dist/`.

## Deployment

Pushing to `main` builds and deploys to GitHub Pages through `.github/workflows/deploy.yml`.
The build reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY` from the repository's Actions variables.

Cover art comes from [RAWG](https://rawg.io).
