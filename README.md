# Md. Iktadarul Hoque — Personal Journal & Portfolio

A static, no-build personal website: a front page, an essay journal, a career
"journey" page with an interactive VAT / trade-finance workflow, and a private
writer studio (`admin.html`) for editing everything from the browser.

| Page | What it is |
| --- | --- |
| `index.html` | Front page: hero, featured essays, contact form |
| `journal.html` | Reading room. Each essay has a shareable link (`journal.html?post=<id>`) |
| `journey.html` | Three-city story, animated VAT workflow, experience, education |
| `admin.html` | Writer studio: essays, portrait, profile, career, inbox |

Content defaults live in `data.js`; `styles.css` is the shared design system.

## Run it locally

Any static file server works, for example:

```powershell
npx serve .
```

Then open the printed address. (Opening the files directly with `file://` also
works, but the studio can't load the SQL preview that way.)

## Add the portrait

Put a portrait photo at `assets/iktadarul-portrait.jpg` (portrait orientation,
about 800×850 px). Until then a drawn placeholder with the monogram is shown.
You can also upload a photo from the studio's **Hero Photo & Profile** panel.

## Publishing modes

**Local mode (default).** `config.js` has no Supabase keys. Studio edits are
saved only in the browser you edit from, so visitors keep seeing the content in
`data.js`. The contact form opens the visitor's email app, addressed to the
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
