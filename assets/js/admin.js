/* Studio (admin): edit essays, profile, career; read the inbox. */
(function () {
  const UI = window.SiteUI;
  const Store = window.PortfolioStore;
  const { esc, safeUrl, toast } = UI;
  const $ = (id) => document.getElementById(id);
  const DEFAULT_PORTRAIT = "assets/iktadarul-portrait.jpg";
  const cloud = Store.isCloudConfigured();
  let state = null;
  const today = () => new Date().toLocaleDateString("en-US", { month: "long", day: "2-digit", year: "numeric" });

  function compressImageFile(file, maxDim, callback) {
    if (!file.type.startsWith("image/")) return toast("Please choose an image file.");
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        callback(c.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => toast("That image couldn't be read.");
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  /* ---------- Access gate ---------- */
  $("loginCloud").hidden = !cloud;
  $("loginLocal").hidden = cloud;
  $("gateIntro").textContent = cloud
    ? "Sign in with your admin account to publish essays, photos and career updates for every visitor."
    : "Local drafting mode. Supabase isn't connected yet, so edits are saved only in this browser.";

  async function openStudio() {
    $("pinGate").hidden = true;
    $("studioApp").hidden = false;
    await bootStudio();
  }

  $("loginCloud").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector("button[type=submit]");
    btn.disabled = true;
    $("loginError").textContent = "";
    try {
      await Store.signIn($("loginEmail").value.trim(), $("loginPassword").value);
      $("loginPassword").value = "";
      await openStudio();
    } catch (err) {
      $("loginError").textContent = "Sign-in failed: " + err.message;
    } finally {
      btn.disabled = false;
    }
  });

  $("pinForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if ($("pinField").value.trim() === Store.getSupabaseConfig().adminPin) {
      $("pinField").value = "";
      await openStudio();
    } else {
      $("loginError").textContent = "Incorrect PIN.";
    }
  });

  $("signOutBtn").addEventListener("click", async () => {
    await Store.signOut();
    location.reload();
  });

  /* ---------- Navigation ---------- */
  document.querySelectorAll(".studio-nav button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".studio-nav button").forEach((b) => b.setAttribute("aria-selected", "false"));
      document.querySelectorAll(".studio-panel").forEach((p) => (p.hidden = true));
      btn.setAttribute("aria-selected", "true");
      $(btn.dataset.panel).hidden = false;
      if (btn.dataset.panel === "p-inbox") renderInbox();
    });
  });

  async function saveAll(msg) {
    const res = await Store.save(state);
    const badge = $("syncBadge");
    if (res.ok && res.mode === "cloud") {
      badge.textContent = "Published live";
      badge.dataset.state = "ok";
      toast(msg || "Published live for every visitor");
    } else if (res.ok) {
      toast((msg || "Saved") + " (this browser only)");
    } else {
      badge.textContent = "Not published";
      badge.dataset.state = "bad";
      toast("Not published: " + (res.error || "unknown error"), 6000);
      if (/sign in/i.test(res.error || "")) setTimeout(() => location.reload(), 1500);
    }
    return res;
  }

  async function bootStudio() {
    const loaded = await Store.load();
    state = loaded.data;
    const cfg = Store.getSupabaseConfig();
    $("cfgUrl").value = cfg.url;
    $("cfgKey").value = cfg.anonKey;
    const session = cloud ? await Store.getSession() : null;
    $("syncBadge").textContent = cloud ? "Signed in" + (session && session.email ? " · " + session.email : "") : "Local browser mode";
    $("signOutBtn").hidden = !cloud;
    $("pinBox").hidden = cloud;
    $("bDate").value = today();
    fillCategoryList();
    syncPreview();
    renderPostsList();
    fillProfile();
    renderExpList();
    renderInbox();
  }

  /* ---------- Essays ---------- */
  function fillCategoryList() {
    $("catList").innerHTML = UI.categoriesWithCounts(state)
      .map((c) => '<option value="' + esc(c.name) + '"></option>')
      .join("");
  }

  function syncPreview() {
    const post = {
      id: "preview",
      title: $("bTitle").value.trim() || "Your headline appears here",
      category: $("bCat").value.trim() || "Reflections",
      readTime: $("bRead").value || "4 min read",
      date: $("bDate").value || "Today",
      excerpt: $("bExcerpt").value.trim() || "As you type, this preview shows exactly how readers will see the essay card.",
      coverImage: $("bCoverUrl").value.trim()
    };
    $("prevCard").innerHTML = UI.essayCard(post, state || window.DEFAULT_PORTFOLIO_DATA).replace(" reveal", "");
  }
  $("prevCard").addEventListener("click", (e) => e.preventDefault());
  ["bTitle", "bCat", "bRead", "bDate", "bExcerpt", "bCoverUrl"].forEach((id) => $(id).addEventListener("input", syncPreview));

  $("bBody").addEventListener("input", () => {
    const words = $("bBody").value.trim().split(/\s+/).filter(Boolean).length;
    $("wordCount").textContent = words + (words === 1 ? " word" : " words");
    if (words) {
      $("bRead").value = Math.max(1, Math.round(words / 200)) + " min read";
      syncPreview();
    }
  });

  $("bCoverFile").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    compressImageFile(file, 1400, (dataUrl) => {
      $("bCoverUrl").value = dataUrl;
      syncPreview();
      toast("Cover photo loaded.");
    });
  });

  function renderPostsList() {
    const posts = UI.sortPosts(state.blogs || []);
    $("postsManageList").innerHTML = posts.length
      ? posts
          .map((p) => {
            const meta = UI.catMeta(p.category, state);
            return `
            <div class="row">
              <div>
                <span class="tag" style="--c:${esc(meta.color)}">${esc(p.category)}</span>
                <h4>${esc(p.title)}</h4>
                <small>${esc(p.date)} · ${p.status === "draft" ? "Draft" : "Published"}${p.featured ? " · ★ Featured" : ""}</small>
              </div>
              <div class="row__actions">
                <button type="button" class="btn btn--ghost btn--sm" data-action="edit-post" data-id="${esc(p.id)}">Edit</button>
                <button type="button" class="btn btn--ghost btn--sm" data-action="delete-post" data-id="${esc(p.id)}" aria-label="Delete essay">✕</button>
              </div>
            </div>`;
          })
          .join("")
      : '<p class="faint">No essays yet. Write the first one.</p>';
  }

  function resetEditor() {
    $("blogEditorForm").reset();
    $("bId").value = "";
    $("bDate").value = today();
    $("editorTitle").textContent = "Write a new essay";
    $("cancelEditBtn").hidden = true;
    $("wordCount").textContent = "0 words";
    syncPreview();
  }

  function loadEditPost(id) {
    const p = state.blogs.find((x) => x.id === id);
    if (!p) return;
    $("bId").value = p.id;
    $("editorTitle").textContent = "Edit essay";
    $("bTitle").value = p.title;
    $("bCat").value = p.category;
    $("bStatus").value = p.status || "published";
    $("bDate").value = p.date;
    $("bRead").value = p.readTime || "4 min read";
    $("bCoverUrl").value = p.coverImage || "";
    $("bQuote").value = p.pullQuote || "";
    $("bFeatured").checked = !!p.featured;
    $("bExcerpt").value = p.excerpt;
    $("bBody").value = Array.isArray(p.content) ? p.content.join("\n\n") : p.content;
    $("bBody").dispatchEvent(new Event("input"));
    $("cancelEditBtn").hidden = false;
    syncPreview();
    $("blogEditorForm").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  $("postsManageList").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === "edit-post") loadEditPost(id);
    if (btn.dataset.action === "delete-post") {
      const post = state.blogs.find((x) => x.id === id);
      if (!post || !confirm("Delete “" + post.title + "”? This can't be undone.")) return;
      state.blogs = state.blogs.filter((x) => x.id !== id);
      renderPostsList();
      fillCategoryList();
      await saveAll("Essay deleted.");
    }
  });

  $("cancelEditBtn").addEventListener("click", resetEditor);

  function slugFor(title) {
    const base = UI.slugify(title).slice(0, 60) || String(Date.now());
    let slug = "post-" + base;
    let n = 2;
    while ((state.blogs || []).some((b) => b.id === slug)) slug = "post-" + base + "-" + n++;
    return slug;
  }

  $("blogEditorForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = $("bId").value;
    const paras = $("bBody").value.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
    const obj = {
      title: $("bTitle").value.trim(),
      category: $("bCat").value.trim() || "Reflections",
      status: $("bStatus").value,
      date: $("bDate").value.trim() || today(),
      readTime: $("bRead").value.trim() || "4 min read",
      coverImage: $("bCoverUrl").value.trim(),
      pullQuote: $("bQuote").value.trim(),
      excerpt: $("bExcerpt").value.trim(),
      content: paras,
      featured: $("bFeatured").checked
    };
    if (obj.featured) state.blogs.forEach((b) => (b.featured = false));
    if (id) {
      const i = state.blogs.findIndex((x) => x.id === id);
      if (i !== -1) state.blogs[i] = { ...state.blogs[i], ...obj }; // keeps id & applause
    } else {
      state.blogs.unshift({ id: slugFor(obj.title), likes: 0, ...obj });
    }
    resetEditor();
    fillCategoryList();
    renderPostsList();
    await saveAll(obj.status === "draft" ? "Draft saved." : "Essay published!");
  });

  /* ---------- Profile & portrait ---------- */
  function setHeroPreview(src) {
    $("portraitPreviewImg").src = safeUrl(src) || DEFAULT_PORTRAIT;
  }

  function fillProfile() {
    const p = state.profile;
    $("pName").value = p.fullName || "";
    $("pPill").value = p.statusPill || "";
    $("pMain").value = p.heroTitleMain || "";
    $("pItalic").value = p.heroTitleItalic || "";
    $("pLead").value = p.heroLead || "";
    $("pRole").value = p.role || "";
    $("pEmail").value = p.email || "";
    $("pPhone").value = p.phone || "";
    $("pFb").value = p.facebookUrl || "";
    $("pPhotoUrl").value = p.portraitUrl || DEFAULT_PORTRAIT;
    setHeroPreview(p.portraitUrl);
  }

  $("pPhotoUrl").addEventListener("input", (e) => setHeroPreview(e.target.value.trim()));

  $("pPhotoFile").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    compressImageFile(file, 900, (dataUrl) => {
      $("pPhotoUrl").value = dataUrl;
      setHeroPreview(dataUrl);
      toast("New portrait loaded. Click “Publish photo” to make it live.");
    });
  });

  $("savePhotoNowBtn").addEventListener("click", async () => {
    const val = $("pPhotoUrl").value.trim() || DEFAULT_PORTRAIT;
    state.profile.portraitUrl = val;
    setHeroPreview(val);
    await saveAll("Portrait updated!");
  });

  $("resetPhotoBtn").addEventListener("click", async () => {
    $("pPhotoUrl").value = DEFAULT_PORTRAIT;
    state.profile.portraitUrl = DEFAULT_PORTRAIT;
    setHeroPreview(DEFAULT_PORTRAIT);
    await saveAll("Default portrait restored.");
  });

  $("profEditForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    state.profile = {
      ...state.profile,
      fullName: $("pName").value.trim(),
      statusPill: $("pPill").value.trim(),
      heroTitleMain: $("pMain").value.trim(),
      heroTitleItalic: $("pItalic").value.trim(),
      heroLead: $("pLead").value.trim(),
      role: $("pRole").value.trim(),
      portraitUrl: $("pPhotoUrl").value.trim() || DEFAULT_PORTRAIT,
      email: $("pEmail").value.trim(),
      phone: $("pPhone").value.trim(),
      facebookUrl: $("pFb").value.trim()
    };
    await saveAll("Profile updated!");
  });

  /* ---------- Career ---------- */
  function renderExpList() {
    $("expManageList").innerHTML = (state.experiences || [])
      .map(
        (x) => `
        <div class="row">
          <div>
            <span class="tag">${esc(x.company)}</span>
            <h4>${esc(x.role)}</h4>
            <small>${esc(x.period)}${x.featured ? " · Current" : ""}</small>
          </div>
          <div class="row__actions">
            <button type="button" class="btn btn--ghost btn--sm" data-action="delete-exp" data-id="${esc(x.id)}">Remove</button>
          </div>
        </div>`
      )
      .join("");
  }

  $("expManageList").addEventListener("click", async (e) => {
    const btn = e.target.closest('[data-action="delete-exp"]');
    if (!btn) return;
    const exp = state.experiences.find((x) => x.id === btn.dataset.id);
    if (!exp || !confirm("Remove “" + exp.role + "” at " + exp.company + "?")) return;
    state.experiences = state.experiences.filter((x) => x.id !== exp.id);
    renderExpList();
    await saveAll("Role removed.");
  });

  $("expAddForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const featured = $("eCurrent").checked;
    if (featured) state.experiences.forEach((x) => (x.featured = false));
    state.experiences.unshift({
      id: "exp-" + Date.now(),
      featured,
      company: $("eComp").value.trim(),
      role: $("eRole").value.trim(),
      period: $("ePeriod").value.trim(),
      location: $("eLoc").value.trim(),
      summary: $("eSum").value.trim(),
      bullets: $("eBullets").value.split("\n").map((s) => s.replace(/^[-•*]\s*/, "").trim()).filter(Boolean)
    });
    e.target.reset();
    renderExpList();
    await saveAll("New role published!");
  });

  /* ---------- Settings ---------- */
  fetch("supabase/setup.sql")
    .then((r) => (r.ok ? r.text() : Promise.reject()))
    .then((sql) => ($("sqlText").textContent = sql))
    .catch(() => ($("sqlText").textContent = "-- Open supabase/setup.sql in the repository and run it in the Supabase SQL Editor."));

  $("copySql").addEventListener("click", async () => {
    toast((await UI.copyText($("sqlText").textContent)) ? "SQL copied" : "Copy failed. Select the text manually.");
  });

  $("sbConfigForm").addEventListener("submit", (e) => {
    e.preventDefault();
    Store.saveSupabaseConfig({ url: $("cfgUrl").value.trim(), anonKey: $("cfgKey").value.trim() });
    toast("Saved for this browser. Put the same values in config.js so visitors see live content.", 6000);
    setTimeout(() => location.reload(), 1800);
  });

  $("savePinBtn").addEventListener("click", () => {
    const pin = $("newPinInput").value.trim();
    if (pin.length < 4) return toast("PIN must be at least 4 characters.");
    Store.saveSupabaseConfig({ adminPin: pin });
    $("newPinInput").value = "";
    toast("Local PIN updated.");
  });

  $("resetBtn").addEventListener("click", async () => {
    if (!confirm("Replace ALL site content with the original built-in content? Your edits will be lost.")) return;
    state = Store.resetToDefaults();
    fillCategoryList();
    renderPostsList();
    fillProfile();
    renderExpList();
    await saveAll("Original content restored.");
  });

  /* ---------- Inbox ---------- */
  async function renderInbox() {
    const box = $("inboxBox");
    if (!cloud) {
      box.innerHTML = '<p class="faint">Messages are collected once Supabase is connected. Until then the contact form opens the visitor\'s email app, addressed to you.</p>';
      return;
    }
    box.innerHTML = '<p class="faint">Loading messages…</p>';
    const res = await Store.listInquiries();
    if (!res.ok) {
      box.innerHTML = '<p style="color:var(--signal)">Couldn\'t load messages: ' + esc(res.error) + "</p>";
      return;
    }
    $("inboxCount").textContent = res.items.length ? "(" + res.items.length + ")" : "";
    box.innerHTML = res.items.length
      ? res.items
          .map((m) => {
            const contact = String(m.contact || "");
            const reply = contact.includes("@")
              ? "mailto:" + contact + "?subject=" + encodeURIComponent("Re: " + (m.subject || "your message"))
              : "tel:" + contact.replace(/[^\d+]/g, "");
            return `
            <div class="row">
              <div>
                <span class="tag">${esc(m.subject)} · ${esc(m.date)}</span>
                <h4>${esc(m.name)} <a href="${esc(reply)}" class="reply">${esc(contact)} ↗</a></h4>
                <p class="msg">${esc(m.message)}</p>
              </div>
              <div class="row__actions">
                <button type="button" class="btn btn--ghost btn--sm" data-action="delete-msg" data-id="${esc(m.id)}" aria-label="Delete message">✕</button>
              </div>
            </div>`;
          })
          .join("")
      : '<p class="faint">No messages yet.</p>';
  }

  $("inboxBox").addEventListener("click", async (e) => {
    const btn = e.target.closest('[data-action="delete-msg"]');
    if (!btn || !confirm("Delete this message permanently?")) return;
    const res = await Store.deleteInquiry(btn.dataset.id);
    toast(res.ok ? "Message deleted." : "Couldn't delete: " + res.error);
    renderInbox();
  });
  $("refreshInboxBtn").addEventListener("click", renderInbox);

  $("pushLiveBtn").addEventListener("click", () => saveAll());

  /* ---------- Start ---------- */
  if (cloud) {
    Store.getSession().then((s) => {
      if (s) openStudio();
    });
  }
})();
