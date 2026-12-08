/**
 * PortfolioStore — content, auth, inbox & applause.
 *
 * Two modes:
 *  • Local mode (no Supabase configured): everything lives in this browser's
 *    localStorage. Handy for drafting, but visitors never see these edits.
 *  • Cloud mode (SUPABASE_URL + SUPABASE_ANON_KEY set in config.js):
 *    – anyone can READ the site content,
 *    – only signed-in site admins can WRITE it (enforced by Row Level Security),
 *    – visitors can only INSERT contact messages and call the applaud() function.
 *  Run supabase/setup.sql once to create the tables and policies.
 */
window.PortfolioStore = (function () {
  const STORAGE_KEY = "iktadarul_editorial_v3";
  const SUPABASE_CFG_KEY = "iktadarul_sb_cfg_v2";
  const SESSION_KEY = "iktadarul_admin_session_v1";
  const LOCAL_LIKES_KEY = "iktadarul_local_likes_v1";
  const APPLAUDED_KEY = "iktadarul_applauded_v1";

  function cloneDefault() {
    return JSON.parse(JSON.stringify(window.DEFAULT_PORTFOLIO_DATA));
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false; // storage full or blocked (private mode)
    }
  }

  /* ---------------- Configuration ---------------- */

  function getSupabaseConfig() {
    const base = window.PORTFOLIO_CONFIG || {};
    const saved = readJSON(SUPABASE_CFG_KEY, {});
    return {
      url: (base.SUPABASE_URL || saved.url || "").trim().replace(/\/$/, ""),
      anonKey: (base.SUPABASE_ANON_KEY || saved.anonKey || "").trim(),
      table: base.TABLE_NAME || "portfolio_content",
      rowId: base.ROW_ID || "iktadarul_main",
      adminPin: saved.adminPin || base.DEFAULT_ADMIN_PIN || "2026"
    };
  }

  function saveSupabaseConfig(cfg) {
    const current = readJSON(SUPABASE_CFG_KEY, {});
    const merged = { ...current, ...cfg };
    writeJSON(SUPABASE_CFG_KEY, merged);
    return getSupabaseConfig();
  }

  function isCloudConfigured() {
    const cfg = getSupabaseConfig();
    return Boolean(cfg.url && cfg.anonKey);
  }

  function headers(token, extra) {
    const cfg = getSupabaseConfig();
    return {
      apikey: cfg.anonKey,
      Authorization: `Bearer ${token || cfg.anonKey}`,
      "Content-Type": "application/json",
      ...(extra || {})
    };
  }

  async function errorText(res) {
    try {
      const body = await res.json();
      return body.msg || body.message || body.error_description || body.error || "HTTP " + res.status;
    } catch (e) {
      return "HTTP " + res.status;
    }
  }

  /* ---------------- Admin authentication (Supabase Auth) ---------------- */

  function getStoredSession() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    } catch (e) {
      return null;
    }
  }

  function storeSession(s) {
    if (!s) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    const session = {
      access_token: s.access_token,
      refresh_token: s.refresh_token,
      expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600),
      email: (s.user && s.user.email) || s.email || ""
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  }

  async function authRequest(grantType, body) {
    const cfg = getSupabaseConfig();
    let res;
    try {
      res = await fetch(`${cfg.url}/auth/v1/token?grant_type=${grantType}`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify(body)
      });
    } catch (e) {
      throw new Error("couldn't reach Supabase. Check SUPABASE_URL in config.js and your connection.");
    }
    if (!res.ok) throw new Error(await errorText(res));
    return storeSession(await res.json());
  }

  function signIn(email, password) {
    return authRequest("password", { email, password });
  }

  async function signOut() {
    const s = getStoredSession();
    storeSession(null);
    if (s && isCloudConfigured()) {
      try {
        await fetch(`${getSupabaseConfig().url}/auth/v1/logout`, {
          method: "POST",
          headers: headers(s.access_token)
        });
      } catch (e) {}
    }
  }

  /** Returns a valid session (refreshing it if close to expiry) or null. */
  async function getSession() {
    const s = getStoredSession();
    if (!s) return null;
    if (s.expires_at - 60 > Date.now() / 1000) return s;
    try {
      return await authRequest("refresh_token", { refresh_token: s.refresh_token });
    } catch (e) {
      storeSession(null);
      return null;
    }
  }

  /* ---------------- Site content ---------------- */

  function getLocalData() {
    const saved = readJSON(STORAGE_KEY, null);
    return saved ? { ...cloneDefault(), ...saved } : cloneDefault();
  }

  function setLocalData(data) {
    return writeJSON(STORAGE_KEY, data);
  }

  async function load() {
    const localData = getLocalData();
    const cfg = getSupabaseConfig();
    if (!isCloudConfigured()) return { data: localData, source: "local" };
    try {
      const url = `${cfg.url}/rest/v1/${cfg.table}?id=eq.${encodeURIComponent(cfg.rowId)}&select=payload`;
      const res = await fetch(url, { headers: headers() });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length && rows[0].payload) {
        const merged = { ...cloneDefault(), ...rows[0].payload };
        setLocalData(merged);
        return { data: merged, source: "cloud" };
      }
      return { data: localData, source: "local" };
    } catch (e) {
      return { data: localData, source: "local" };
    }
  }

  /**
   * Save site content. In cloud mode this needs a signed-in admin session;
   * the database rejects writes from anyone else.
   */
  async function save(data) {
    const payload = { ...data };
    delete payload.inquiries; // messages live in their own private table
    const storedLocally = setLocalData(data);
    if (!isCloudConfigured()) {
      return storedLocally
        ? { ok: true, mode: "local" }
        : { ok: false, mode: "local", error: "Browser storage is full — try a smaller image." };
    }
    const session = await getSession();
    if (!session) return { ok: false, mode: "local-only", error: "Sign in again to publish." };
    const cfg = getSupabaseConfig();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/${cfg.table}`, {
        method: "POST",
        headers: headers(session.access_token, { Prefer: "resolution=merge-duplicates,return=minimal" }),
        body: JSON.stringify({ id: cfg.rowId, payload, updated_at: new Date().toISOString() })
      });
      if (!res.ok) throw new Error(await errorText(res));
      return { ok: true, mode: "cloud" };
    } catch (err) {
      return { ok: false, mode: "local-only", error: err.message };
    }
  }

  function resetToDefaults() {
    const fresh = cloneDefault();
    setLocalData(fresh);
    return fresh;
  }

  /* ---------------- Contact messages ---------------- */

  /**
   * Cloud mode: stores the message in the private `inquiries` table.
   * Local mode: returns { ok:false, mode:"email" } so the page can open the
   * visitor's mail app instead — a localStorage "inbox" would never reach anyone.
   */
  async function submitInquiry(entry) {
    if (!isCloudConfigured()) return { ok: false, mode: "email" };
    const cfg = getSupabaseConfig();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/inquiries`, {
        method: "POST",
        headers: headers(null, { Prefer: "return=minimal" }),
        body: JSON.stringify({
          name: String(entry.name || "").slice(0, 120),
          contact: String(entry.contact || "").slice(0, 160),
          subject: String(entry.subject || "").slice(0, 160),
          message: String(entry.message || "").slice(0, 4000)
        })
      });
      if (!res.ok) throw new Error(await errorText(res));
      return { ok: true, mode: "cloud" };
    } catch (err) {
      return { ok: false, mode: "email", error: err.message };
    }
  }

  async function listInquiries() {
    if (!isCloudConfigured()) return { ok: true, items: getLocalData().inquiries || [] };
    const session = await getSession();
    if (!session) return { ok: false, items: [], error: "Not signed in." };
    const cfg = getSupabaseConfig();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/inquiries?select=*&order=created_at.desc&limit=200`, {
        headers: headers(session.access_token)
      });
      if (!res.ok) throw new Error(await errorText(res));
      const rows = await res.json();
      return {
        ok: true,
        items: rows.map((r) => ({ ...r, date: new Date(r.created_at).toLocaleString() }))
      };
    } catch (err) {
      return { ok: false, items: [], error: err.message };
    }
  }

  async function deleteInquiry(id) {
    if (!isCloudConfigured()) {
      const d = getLocalData();
      d.inquiries = (d.inquiries || []).filter((m) => String(m.id) !== String(id));
      setLocalData(d);
      return { ok: true };
    }
    const session = await getSession();
    if (!session) return { ok: false, error: "Not signed in." };
    const cfg = getSupabaseConfig();
    const res = await fetch(`${cfg.url}/rest/v1/inquiries?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: headers(session.access_token)
    });
    return res.ok ? { ok: true } : { ok: false, error: await errorText(res) };
  }

  /* ---------------- Applause ---------------- */

  function hasApplauded(postId) {
    return readJSON(APPLAUDED_KEY, []).includes(postId);
  }

  function markApplauded(postId) {
    const list = readJSON(APPLAUDED_KEY, []);
    if (!list.includes(postId)) list.push(postId);
    writeJSON(APPLAUDED_KEY, list);
  }

  /** Map of postId -> number of reader applause (not including the seed count). */
  async function fetchApplause() {
    if (!isCloudConfigured()) return readJSON(LOCAL_LIKES_KEY, {});
    const cfg = getSupabaseConfig();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/essay_likes?select=post_id,likes`, { headers: headers() });
      if (!res.ok) throw new Error();
      const map = {};
      (await res.json()).forEach((r) => (map[r.post_id] = r.likes));
      return map;
    } catch (e) {
      return {};
    }
  }

  /** One applause per browser per essay. Returns the new reader count. */
  async function applaud(postId) {
    if (hasApplauded(postId)) return { ok: false, reason: "already" };
    if (!isCloudConfigured()) {
      const map = readJSON(LOCAL_LIKES_KEY, {});
      map[postId] = (map[postId] || 0) + 1;
      writeJSON(LOCAL_LIKES_KEY, map);
      markApplauded(postId);
      return { ok: true, count: map[postId] };
    }
    const cfg = getSupabaseConfig();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/rpc/applaud`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({ p_post_id: postId })
      });
      if (!res.ok) throw new Error(await errorText(res));
      markApplauded(postId);
      return { ok: true, count: await res.json() };
    } catch (err) {
      return { ok: false, reason: "error", error: err.message };
    }
  }

  return {
    load,
    save,
    getLocalData,
    resetToDefaults,
    getSupabaseConfig,
    saveSupabaseConfig,
    isCloudConfigured,
    signIn,
    signOut,
    getSession,
    submitInquiry,
    listInquiries,
    deleteInquiry,
    fetchApplause,
    applaud,
    hasApplauded
  };
})();
