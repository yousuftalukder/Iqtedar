/* Journal: categorised index + paper reader, with in-page routing. */
(function () {
  const UI = window.SiteUI;
  const Store = window.PortfolioStore;
  const { esc, safeUrl } = UI;
  const $ = (id) => document.getElementById(id);
  const FS_KEY = "iktadarul_reader_fs";

  let data = Store.getLocalData();
  let applause = {};
  let current = null;
  const state = { cat: "ALL", q: "", sort: "latest" };

  UI.initChrome();
  UI.splitText($("jTitle"));

  const posts = () => UI.published(data);
  const catBySlug = (slug) => UI.categoriesWithCounts(data).find((c) => c.slug === slug);
  const likeCount = (p) => (Number(p.likes) || 0) + (Number(applause[p.id]) || 0);

  /* ================= Routing ================= */
  function readUrl() {
    const sp = new URLSearchParams(location.search);
    const post = sp.get("post");
    const cat = sp.get("cat");
    state.q = sp.get("q") || "";
    const c = cat ? catBySlug(cat) : null;
    state.cat = c ? c.name : "ALL";
    return post;
  }

  function go(url, push) {
    if (push) history.pushState(null, "", url);
    route();
  }

  function route() {
    const postId = readUrl();
    const post = postId && posts().find((p) => p.id === postId);
    if (post) showReader(post);
    else showIndex();
  }

  window.addEventListener("popstate", route);

  // Same-page links (essay cards, topics) navigate without reloading.
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href^='journal.html']");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
    e.preventDefault();
    go(a.getAttribute("href"), true);
    window.scrollTo({ top: 0, behavior: "instant" });
  });

  function setUrl() {
    const sp = new URLSearchParams();
    if (state.cat !== "ALL") sp.set("cat", UI.slugify(state.cat));
    if (state.q) sp.set("q", state.q);
    const qs = sp.toString();
    history.replaceState(null, "", "journal.html" + (qs ? "?" + qs : ""));
  }

  /* ================= Index ================= */
  function showIndex() {
    current = null;
    $("readerView").hidden = true;
    $("indexView").hidden = false;
    $("progress").hidden = true;
    document.title = (state.cat !== "ALL" ? state.cat + ": " : "") + "The Journal: " + data.profile.fullName;
    $("jSearch").value = state.q;
    renderIndex();
  }

  function renderIndex() {
    const all = posts();
    const cats = UI.categoriesWithCounts(data);
    const withPosts = cats.filter((c) => c.count > 0);
    const sorted = UI.sortPosts(all, "latest");

    $("jCount").textContent = all.length;
    $("jTopics").textContent = withPosts.length;
    $("jLatest").textContent = sorted[0] ? sorted[0].date : "–";

    $("jCats").innerHTML =
      `<button type="button" class="chip chip--plain" data-cat="ALL" aria-pressed="${state.cat === "ALL"}">All <span class="count">${all.length}</span></button>` +
      withPosts
        .map(
          (c) =>
            `<button type="button" class="chip" style="--c:${esc(c.color)}" data-cat="${esc(c.name)}" aria-pressed="${state.cat === c.name}">${esc(c.name)} <span class="count">${c.count}</span></button>`
        )
        .join("");

    // Category header
    if (state.cat !== "ALL") {
      const m = UI.catMeta(state.cat, data);
      const n = all.filter((p) => p.category === state.cat).length;
      $("catHead").innerHTML = `
        <div class="cat-head" style="--c:${esc(m.color)}">
          <div>
            <h2><i aria-hidden="true"></i>${esc(m.name)}</h2>
            ${m.blurb ? `<p>${esc(m.blurb)}</p>` : ""}
          </div>
          <span class="tag" style="--c:${esc(m.color)}">${n} ${n === 1 ? "essay" : "essays"}</span>
        </div>`;
    } else {
      $("catHead").innerHTML = "";
    }

    // Filter + sort
    const q = state.q.trim().toLowerCase();
    let list = all.filter((p) => state.cat === "ALL" || p.category === state.cat);
    if (q) {
      list = list.filter((p) =>
        [p.title, p.excerpt, p.category, Array.isArray(p.content) ? p.content.join(" ") : p.content].join(" ").toLowerCase().includes(q)
      );
    }
    list = UI.sortPosts(list, state.sort);

    if (!list.length) {
      $("jFeature").innerHTML = "";
      $("jGrid").innerHTML = `<div class="empty" style="grid-column:1/-1"><strong>${q ? "No matches" : "Nothing here yet"}</strong>${
        q ? `No essays mention “${esc(state.q)}”. Try another word.` : "Essays on this topic are on the way."
      }</div>`;
    } else {
      const showFeature = !q && state.sort === "latest";
      const feature = showFeature ? list.find((p) => p.featured) || list[0] : null;
      $("jFeature").innerHTML = feature ? UI.essayCard(feature, data, { feature: true }) : "";
      $("jGrid").innerHTML = list
        .filter((p) => p !== feature)
        .map((p, i) => UI.essayCard(p, data, { delay: i % 3 }))
        .join("");
    }

    // Topic shelves (every topic, including upcoming ones)
    $("topicGrid").innerHTML = cats
      .map(
        (c) => `
        <a class="topic ${c.count ? "" : "is-empty"}" style="--c:${esc(c.color)}" href="journal.html?cat=${esc(c.slug)}">
          <span class="topic__count">${c.count ? c.count + (c.count === 1 ? " essay" : " essays") : "Coming soon"}</span>
          <span class="topic__name">${esc(c.name)}</span>
          <span class="topic__blurb">${esc(c.blurb || "")}</span>
        </a>`
      )
      .join("");

    UI.reveal();
  }

  $("jCats").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    state.cat = b.dataset.cat;
    setUrl();
    showIndex();
  });

  let searchTimer;
  $("jSearch").addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.q = e.target.value;
      setUrl();
      renderIndex();
    }, 120);
  });

  $("jSort").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderIndex();
  });

  /* ================= Reader ================= */
  function showReader(post) {
    current = post;
    $("indexView").hidden = true;
    $("readerView").hidden = false;
    $("progress").hidden = false;
    const meta = UI.catMeta(post.category, data);
    $("reader").style.setProperty("--c", meta.color);

    const cover = safeUrl(post.coverImage);
    $("rCover").hidden = !cover;
    if (cover) $("rCoverImg").src = cover;

    $("rCat").textContent = meta.name;
    $("rCat").style.setProperty("--c", meta.color);
    $("rCat").href = "journal.html?cat=" + meta.slug;
    $("rTitle").textContent = post.title;
    $("rDate").textContent = post.date;
    $("rRead").textContent = post.readTime || "";
    const avatar = safeUrl(data.profile.portraitUrl);
    if (avatar) $("rAvatar").src = avatar;

    const { html, toc } = UI.renderProse(post.content, post.pullQuote);
    $("rBody").innerHTML = html;
    $("rToc").innerHTML = toc.length > 1 ? `<h4>In this essay</h4>` + toc.map((t) => `<a href="#${esc(t.id)}">${esc(t.text)}</a>`).join("") : "";
    applyFont();
    updateApplause();

    // Prev / next in chronological order
    const list = UI.sortPosts(posts(), "latest");
    const i = list.findIndex((p) => p.id === post.id);
    const newer = list[i - 1];
    const older = list[i + 1];
    $("pager").innerHTML =
      (older ? `<a class="card spot" href="journal.html?post=${encodeURIComponent(older.id)}"><small>← Previous</small><strong>${esc(older.title)}</strong></a>` : "<span></span>") +
      (newer ? `<a class="card spot" href="journal.html?post=${encodeURIComponent(newer.id)}"><small>Next →</small><strong>${esc(newer.title)}</strong></a>` : "<span></span>");

    // Related: same topic first, then the most recent others
    const others = list.filter((p) => p.id !== post.id);
    const related = [...others.filter((p) => p.category === post.category), ...others.filter((p) => p.category !== post.category)].slice(0, 3);
    $("relatedWrap").hidden = !related.length;
    $("relatedTitle").innerHTML = related.some((p) => p.category === post.category) ? `More in <em>${esc(meta.name)}</em>` : "More essays";
    $("related").innerHTML = related.map((p, k) => UI.essayCard(p, data, { delay: k })).join("");

    document.title = post.title + ": " + data.profile.fullName;
    UI.reveal();
    $("rTitle").focus({ preventScroll: true });
    onScroll();
  }

  // Reading progress + active TOC heading
  function onScroll() {
    if (!current) return;
    const art = $("reader");
    const r = art.getBoundingClientRect();
    const total = r.height - window.innerHeight * 0.6;
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
    $("progress").style.setProperty("--p", p.toFixed(4));
    const heads = [...$("rBody").querySelectorAll("h2[id]")];
    let active = null;
    heads.forEach((h) => {
      if (h.getBoundingClientRect().top < 160) active = h.id;
    });
    $("rToc").querySelectorAll("a").forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + active));
  }
  let raf = 0;
  window.addEventListener(
    "scroll",
    () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        onScroll();
      });
    },
    { passive: true }
  );

  // Font size
  function applyFont() {
    const fs = parseFloat(localStorage.getItem(FS_KEY) || "1");
    $("rBody").style.setProperty("--fs", fs);
  }
  function stepFont(d) {
    const fs = Math.min(1.3, Math.max(0.85, parseFloat(localStorage.getItem(FS_KEY) || "1") + d));
    localStorage.setItem(FS_KEY, fs.toFixed(2));
    applyFont();
  }
  $("fsUp").addEventListener("click", () => stepFont(0.075));
  $("fsDown").addEventListener("click", () => stepFont(-0.075));

  // Applause with a little burst
  function updateApplause() {
    if (!current) return;
    const done = Store.hasApplauded(current.id);
    $("applause").classList.toggle("is-done", done);
    $("applause").setAttribute("aria-pressed", String(done));
    $("applauseLabel").textContent = done ? "Thanks for the applause" : "Applaud this essay";
    $("applauseCount").textContent = likeCount(current);
  }

  function burst() {
    if (UI.reduceMotion) return;
    const box = $("burst");
    box.innerHTML = "";
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      const d = 34 + Math.random() * 26;
      const s = document.createElement("i");
      s.style.setProperty("--tx", Math.cos(a) * d + "px");
      s.style.setProperty("--ty", Math.sin(a) * d + "px");
      box.appendChild(s);
    }
    setTimeout(() => (box.innerHTML = ""), 900);
  }

  $("applause").addEventListener("click", async () => {
    if (!current) return;
    if (Store.hasApplauded(current.id)) return UI.toast("You've already applauded this one. Thank you!");
    const post = current;
    burst();
    const res = await Store.applaud(post.id);
    if (res.ok) {
      applause[post.id] = res.count;
      if (current === post) updateApplause();
    } else {
      UI.toast("Couldn't record that right now. Please try again later.");
    }
  });

  async function share() {
    if (!current) return;
    const url = location.origin + location.pathname + "?post=" + encodeURIComponent(current.id);
    if (navigator.share) {
      try {
        await navigator.share({ title: current.title, text: current.excerpt, url });
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    UI.toast((await UI.copyText(url)) ? "Link copied" : url, 5000);
  }
  $("shareBtn").addEventListener("click", share);
  $("shareTop").addEventListener("click", share);

  /* ================= Boot ================= */
  route();
  Promise.all([Store.load(), Store.fetchApplause()]).then(([res, counts]) => {
    applause = counts || {};
    if (res.source === "cloud") {
      data = res.data;
      route();
    } else {
      updateApplause();
    }
  });
})();
