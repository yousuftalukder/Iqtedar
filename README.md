# Md. Iktadarul Hoque — Personal Journal & Portfolio

A static, no-build personal website: a front page, a categorised essay journal,
a career "journey" page with a scroll-drawn route map, a desk explorer and a
small "clear the shipment" game, and a private writer studio (`admin.html`) for
editing everything from the browser.

| Page | What it is |
| --- | --- |
| `index.html` | Front page: hero, trademarks, journal preview, what's next, contact |
| `journal.html` | Reading room. Topic shelves, search (`?q=`), topic pages (`?cat=`), essays (`?post=<id>`) |
| `journey.html` | Route map, career timeline, desk explorer, mini game, education, skills |
| `admin.html` | Writer studio: essays, portrait, profile, career, inbox, settings |

### Project layout

| File | Purpose |
| --- | --- |
| `assets/css/site.css` | The whole design system: light and dark theme tokens, components, pages |
| `assets/js/content.js` | **Default content**: profile, trademarks, career, topics, essays |
| `assets/js/store.js` | Saving and loading (browser storage or Supabase) |
| `assets/js/ui.js` | Shared UI: header, theme toggle, custom cursor, command palette (Ctrl K), animations, essay cards |
| `assets/js/home.js` | Home: intro loader, sea-chart canvas, departures board, trademark reel |
| `journal.js`, `journey.js`, `admin.js` | One script per page |
| `assets/iktadarul-portrait.jpg` | Portrait photo |

### Writing essays

Essays are written in the studio. Pick an existing topic or type a new one; a
new topic gets its own shelf automatically. The editor supports simple
Markdown: `## Heading`, `**bold**`, `*italic*`, `> quote`, `- list` and
`[link](https://…)`. Tick **Feature** to put an essay at the top of the journal.
To change the built-in topics or their colours, edit `categories` in
`assets/js/content.js`.

## Run it locally

Any static file server works, for example:

```powershell
npx serve .
```

Then open the printed address. (Opening the files directly with `file://` also
works, but the studio can't load the SQL preview that way.)

## Change the portrait

The portrait lives at `assets/iktadarul-portrait.jpg` (square or portrait
orientation, at least 640 px wide). Replace that file, or upload a photo from
the studio's **Profile & photo** tab.

## Publishing modes

**Local mode (default).** `config.js` has no Supabase keys. Studio edits are
saved only in the browser you edit from, so visitors keep seeing the content in
`assets/js/content.js`. The contact form opens the visitor's email app, addressed to the
email in the profile.

**Live mode (recommended).** With Supabase connected, studio edits are
published for every visitor, contact messages land in the studio inbox, and
essay applause is counted across all readers.

### Turn on live mode

1. Create a free project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, paste and run all of [`supabase/setup.sql`](supabase/setup.sql).
3. In **Authentication → Users**, click **Add user** and create the admin login
   (email + password).
4. In **Authentication → Sign In / Providers**, turn **off** "Allow new users to
   sign up".
5. Back in the SQL Editor, give that user admin rights (use the real email):

   ```sql
   insert into public.site_admins (user_id)
   select id from auth.users where email = 'you@example.com'
   on conflict do nothing;
   ```

6. In **Project Settings → API**, copy the Project URL and the `anon` public key
   into `config.js`, then commit and deploy.
7. Open `admin.html`, sign in, and click **Publish Live** once. This copies the
   current content to the database.

### Security model

The `anon` key in `config.js` is public by design. The database enforces who
can do what:

- **Anyone** can read site content and applause counts, send a contact message
  (insert only), and applaud an essay through the `applaud()` function.
- **Only users listed in `site_admins`** can change site content, or read and
  delete messages.

Earlier versions used a client-side PIN and "anyone can write" policies, which
let any visitor overwrite the whole site. `setup.sql` removes those old
policies, so re-run it if the project was set up with the old snippet.

## Deploying

The site is plain HTML/CSS/JS, so it runs on any static host: GitHub Pages,
Netlify, Cloudflare Pages, or Vercel. On GitHub Pages, go to **Settings → Pages →
Deploy from branch → `main` / root**.
