# Rolling Credits

A personal game journal that replaces one person's Excel log of video games. One user. It must be quick and simple to use, on both phone and PC.

The repo is public. Never commit the spreadsheet, its comments, `.env.local`, or any password or secret key. Add `*.xlsx` to `.gitignore`.

## Stack

- React, TypeScript, Vite
- Supabase (Postgres). The project and `games` table already exist. **No login**: the owner chose a fully open app, so the front end uses the anonymous role and anyone with the link can read and edit
- Hosted on GitHub Pages (static files only), installable as a web app (PWA)
- SheetJS for reading Excel. Install the current release from https://cdn.sheetjs.com, not the outdated npm registry version
- RAWG for cover art

## Environment

`.env.local` for local work (the owner fills this in):

    VITE_SUPABASE_URL=
    VITE_SUPABASE_KEY=          # publishable key only

`RAWG_API_KEY` is a Supabase Edge Function secret. It never goes in the front end or in any `VITE_` variable.

## Deployment

The repo is `JancoCalitz/Rolling-Credits`, served by GitHub Pages at `/Rolling-Credits/`.

- Set Vite `base: '/Rolling-Credits/'`, and use the same path for the PWA manifest scope and start URL.
- Use a hash router, so refreshing a page does not give a 404.
- Deploy with a GitHub Actions workflow on push to `main`. Ask the owner to set the Pages source to "GitHub Actions" and to add `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY` as repository variables.

## Database

Already run:

```sql
create table games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  title text not null,
  status text not null check (status in ('playing','finished','dropped','wishlist')),
  started_on date,
  finished_on date,
  date_precision text default 'month' check (date_precision in ('month','day')),
  hours numeric(6,2),
  fun_rating numeric(3,1) check (fun_rating between 0 and 10),
  comment text,
  played_with text,
  cover_url text
);
alter table games enable row level security;
grant select, insert, update, delete on games to authenticated;
create policy "own games" on games for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
```

`fun_rating` was later widened to `numeric(4,2)` for quarter points (`supabase/quarter-ratings.sql`).

Already run in the Supabase SQL Editor: `supabase/setup.sql`. It replaces `date_precision` with `started_precision` and `finished_precision`, adds `created_at` and `import_raw`, makes `user_id` nullable with no default, and replaces the `own games` policy with open access for `anon`. The owner does not want a migrations workflow: any future schema change is one SQL paste in the SQL Editor, with numbered steps.

## Two layouts

The owner wants a separate phone view and PC view, not one stretched layout.

- Choose by screen width with `matchMedia` (below 768px is the phone layout) and update when it changes. Do not sniff the user agent.
- Share all data, types and logic. Only layout components differ (`layouts/mobile`, `layouts/desktop`).
- Phone: bottom navigation (Home, Add, Stats), two or three column cover grid, full-screen pages, large touch targets.
- PC: sidebar, wide cover grid, game details in a side panel, grid/table toggle, sortable table.

## Screens

1. **Home**: currently playing, then the shelf. Filter by status, search, sort by date, rating or hours.
2. **Add / edit**: only title and status are required. Ratings allow quarter points (0.25 steps). Hours accept `68.5` or `68:34`.
3. **Game page**: cover, dates (month and year when precision is `month`), hours, rating, comment, edit, finish.
4. **Import**: see below.
5. **Stats** (later): games and hours per year, top rated, longest.
6. **Credits roll** (later): title, hours and rating scroll up when a game is finished. Skippable, and respects reduced motion.

Look: dark background, large cover art, one warm accent colour.

## Excel import

The user uploads the `.xlsx` in the app. Nothing may be lost.

Layout of the source file: first sheet, header row is row 2, data starts at B3. Find the header row by the cell `Game name`, and match columns by header text (the rating and hours headers are long, so match on `rating` and `Time spent`).

| Column | Maps to |
| --- | --- |
| Game name | `title`, kept exactly as written |
| Completed? | `Yes` = finished, `In Progress` = playing, `No` = dropped. A `No` row with no dates, hours or rating = wishlist |
| Date started | `started_on` |
| Date completed | `finished_on`. The text `Never completed` means no date |
| Time spent in game | `hours` |
| Rating | `fun_rating` |
| Comments | `comment`, full text |

Traps in the real file:

- Dates are Excel serials. Day 1 of a month means month precision, any other day means day precision. Convert with `XLSX.SSF.parse_date_code`, not through a JavaScript `Date`, so the timezone (UTC+2) cannot shift the month.
- Some hours are formulas such as `=24+10.5`. Use the calculated value.
- One hours cell is a duration formatted `d [hh]:mm:ss`. Its raw value is in days: multiply by 24 (it should give 68.57). Read with `cellNF: true` to detect the format.
- Blank means `null`, never zero.
- Skip rows without a title.

Behaviour:

- Show a preview of every row, with warnings, before saving.
- Save the original row values in `import_raw`.
- Importing again must not create duplicates: skip titles that already exist (ignore case) and list what was skipped. Never overwrite an existing entry.
- Insert all rows in one request so a failure saves nothing.

Acceptance check for the current file: 17 games (14 finished, 1 playing, 1 dropped, 1 wishlist), 12 with hours totalling about 413.8, 15 with a rating, 15 with a comment.

## Cover art

- Call RAWG from a Supabase Edge Function (`supabase/functions/covers`) that accepts the anonymous role (there is no login) and allows requests only from the GitHub Pages origin and localhost.
- Covers are attached automatically (the owner's decision, to save time): any game with `cover_url` null gets RAWG's best match, which is an exact title match ignoring case and punctuation, otherwise RAWG's top result. `''` means deliberately no cover (removed by the user, or nothing found) and is never looked up again.
- The user can always replace a cover: **Change cover** on the game page and in the edit form opens the picker, where the search text can be changed without renaming the game.
- A missing cover shows a tidy title card.
- RAWG requires a visible link to https://rawg.io on every page that shows its data or images.

## Build order

Finish and check each step before the next.

1. Scaffold, setup SQL, and the GitHub Pages workflow (deploy early)
2. Excel import, with unit tests for the traps above
3. Shelf, game page and add/edit, in both layouts
4. Cover art
5. Installable web app
6. Stats and credits roll

Not in scope: login or sign-up, social features, achievements, Xbox syncing.

## Working with the owner

- Whenever the owner has to do something by hand (Supabase, GitHub settings, API keys, `.env.local`), stop and give numbered steps: the exact page or file, what to paste or click, where each value comes from, and how to check it worked.
- Do not carry on past a step that depends on it until the owner confirms it is done.
- Never ask for the database password or secret key in chat. Have the owner put values straight into the file or dashboard.
- At the end of each build step, say what was built, how to test it, and what is next.
