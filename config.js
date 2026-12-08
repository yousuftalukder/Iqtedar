/**
 * SITE CONFIGURATION
 *
 * Leave SUPABASE_URL / SUPABASE_ANON_KEY empty to run in local mode
 * (edits in admin.html stay in that one browser; the contact form opens
 * the visitor's email app).
 *
 * To publish edits for every visitor and receive contact messages:
 *   1. Create a free Supabase project and run supabase/setup.sql in its SQL Editor.
 *   2. Paste the Project URL and the anon (public) key below.
 *      The anon key is meant to be public — the database policies in
 *      setup.sql are what keep the site safe.
 *   See README.md for the full walkthrough.
 */
window.PORTFOLIO_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  TABLE_NAME: "portfolio_content",
  ROW_ID: "iktadarul_main",
  // Only used in local mode (no Supabase). In cloud mode the studio
  // requires a real Supabase admin login instead.
  DEFAULT_ADMIN_PIN: "2026"
};
