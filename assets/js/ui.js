/**
 * SiteUI: shared interface engine used by every page.
 * Header, mobile menu, command palette (⌘K or /), scroll reveals, counters,
 * pointer spotlight, magnetic buttons, local clock, essay cards, categories
 * and a small, safe Markdown renderer for essays.
 */
window.SiteUI = (function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Safety helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /** Allow only http(s), mailto, tel, relative paths and image data URLs. */
  function safeUrl(url) {
    const u = String(url || "").trim();
    if (!u) return "";
    if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
    if (/^data:image\//i.test(u)) return u;
    if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return "";
    return u;
  }

  function slugify(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg, ms) {
    let el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-on"), ms || 3200);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    }
  }

  /* ---------- Content helpers ---------- */
  const FALLBACK_COLORS = ["#ff5a1f", "#0f766e", "#2747d6", "#7c3aed", "#b45309", "#db2777", "#15803d", "#475569", "#0891b2", "#9333ea"];

  // Colours saved by the earlier dark design, mapped to the current palette.
  const LEGACY_COLORS = { "#d4af6a": "#ff5a1f", "#6fb3ad": "#0f766e", "#7ea6f0": "#2747d6", "#a48df0": "#7c3aed", "#e0928a": "#b45309", "#e58fb6": "#db2777", "#8cc49a": "#15803d", "#c9b48a": "#475569" };

  function catMeta(name, data) {
    const list = (data && data.categories) || [];
    const found = list.find((c) => c.name.toLowerCase() === String(name || "").toLowerCase());
    if (found) return { ...found, color: LEGACY_COLORS[String(found.color).toLowerCase()] || found.color, slug: slugify(found.name) };
    let h = 0;
    for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return { name: name || "Uncategorised", slug: slugify(name), color: FALLBACK_COLORS[h % FALLBACK_COLORS.length], blurb: "" };
  }

  function published(data) {
    return (data.blogs || []).filter((b) => b.status !== "draft");
  }

  function postTime(p) {
    const t = Date.parse(p.date);
    return isNaN(t) ? 0 : t;
  }

  function sortPosts(posts, mode) {
    const list = posts.slice();
    if (mode === "oldest") return list.sort((a, b) => postTime(a) - postTime(b));
    if (mode === "short") return list.sort((a, b) => parseInt(a.readTime) - parseInt(b.readTime));
    return list.sort((a, b) => postTime(b) - postTime(a));
  }

  /** Categories that have posts, plus the curated list, with counts. */
  function categoriesWithCounts(data) {
    const posts = published(data);
    const names = new Map();
    (data.categories || []).forEach((c) => names.set(c.name, 0));
    posts.forEach((p) => names.set(p.category, (names.get(p.category) || 0) + 1));
    return [...names.entries()].map(([name, count]) => ({ ...catMeta(name, data), count }));
  }

  function readMinutes(post) {
    const n = parseInt(post.readTime, 10);
    return isNaN(n) ? "" : n + " min";
  }

  function essayCard(post, data, opts) {
    const o = opts || {};
    const meta = catMeta(post.category, data);
    const cover = safeUrl(post.coverImage);
    const glyph = (meta.name.match(/[A-Za-z]/) || ["·"])[0];
    return `
      <a class="card spot e-card ${o.feature ? "e-card--feature" : ""} reveal" data-cursor="Read" style="--c:${esc(meta.color)}; --d:${o.delay || 0}" href="journal.html?post=${encodeURIComponent(post.id)}">
        <div class="e-card__art" aria-hidden="true">
          ${cover ? `<img src="${esc(cover)}" alt="" loading="lazy" />` : `<span class="e-card__glyph">${esc(glyph)}</span>`}
        </div>
        <div class="e-card__body">
          ${o.feature ? `<span class="badge-feature">Featured essay</span>` : ""}
          <span class="tag" style="--c:${esc(meta.color)}">${esc(meta.name)}</span>
          <h3 class="e-card__title">${esc(post.title)}</h3>
          <p class="e-card__excerpt">${esc(post.excerpt)}</p>
          <div class="e-card__foot">
            <span>${esc(post.date)} · ${esc(readMinutes(post))}</span>
            <span class="e-card__go">Read →</span>
          </div>
        </div>
      </a>`;
  }

  /* ---------- Markdown-lite renderer (escapes first, then formats) ---------- */
  function inline(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, text, url) => {
        const safe = safeUrl(url.replace(/&amp;/g, "&"));
        return safe ? `<a href="${esc(safe)}" target="_blank" rel="noopener noreferrer">${text}</a>` : text;
      });
  }

  function renderProse(content, pullQuote) {
    const blocks = (Array.isArray(content) ? content : String(content || "").split(/\n\s*\n/))
      .map((b) => String(b).trim())
      .filter(Boolean);
    const toc = [];
    let html = "";
    let paraCount = 0;
    let pullDone = !pullQuote;
    const used = new Set();
    blocks.forEach((block) => {
      const h = block.match(/^(#{2,3})\s+(.+)$/);
      if (h) {
        let id = slugify(h[2]) || "section";
        while (used.has(id)) id += "-x";
        used.add(id);
        const level = h[1].length;
        if (level === 2) toc.push({ id, text: h[2] });
        html += `<h${level} id="${id}">${inline(h[2])}</h${level}>`;
        return;
      }
      const lines = block.split("\n");
      if (lines.every((l) => /^>\s?/.test(l))) {
        html += `<blockquote><p>${lines.map((l) => inline(l.replace(/^>\s?/, ""))).join("<br>")}</p></blockquote>`;
        return;
      }
      if (lines.every((l) => /^[-*]\s+/.test(l))) {
        html += `<ul>${lines.map((l) => `<li>${inline(l.replace(/^[-*]\s+/, ""))}</li>`).join("")}</ul>`;
        return;
      }
      if (lines.every((l) => /^\d+[.)]\s+/.test(l))) {
        html += `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\d+[.)]\s+/, ""))}</li>`).join("")}</ol>`;
        return;
      }
      html += `<p>${lines.map(inline).join("<br>")}</p>`;
      paraCount++;
      if (!pullDone && paraCount === 2) {
        html += `<p class="pull">${esc(pullQuote)}</p>`;
        pullDone = true;
      }
    });
    if (!pullDone) html += `<p class="pull">${esc(pullQuote)}</p>`;
    return { html, toc };
  }

  /* ---------- Motion ---------- */
  let revealObserver;
  function reveal(root) {
    const els = (root || document).querySelectorAll(".reveal:not(.is-in)");
    if (reduceMotion || !("IntersectionObserver" in window)) {
      els.forEach((el) => {
        el.classList.add("is-in");
        runCounters(el);
      });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            e.target.classList.add("is-in");
            runCounters(e.target);
            revealObserver.unobserve(e.target);
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
      );
    }
    const vh = window.innerHeight || document.documentElement.clientHeight;
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      // Already on screen: show now rather than waiting for the observer.
      if (r.top < vh * 0.95 && r.bottom > 0) {
        requestAnimationFrame(() => {
          el.classList.add("is-in");
          runCounters(el);
        });
      } else {
        revealObserver.observe(el);
      }
    });
  }

  function runCounters(scope) {
    const nodes = scope.matches && scope.matches("[data-count]") ? [scope] : scope.querySelectorAll("[data-count]");
    nodes.forEach((el) => {
      if (el.dataset.counted) return;
      el.dataset.counted = "1";
      const target = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.decimals || "0", 10);
      if (reduceMotion) {
        el.textContent = target.toFixed(dec);
        return;
      }
      const start = performance.now();
      const dur = 1600;
      const tick = (now) => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 4);
        el.textContent = (target * eased).toFixed(dec);
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  /** Wrap each word in spans so it can rise into view. Keeps <em> styling. */
  function splitText(el) {
    if (!el || reduceMotion) return;
    let i = 0;
    const wrap = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(part));
            const w = document.createElement("span");
            w.className = "w";
            const inner = document.createElement("span");
            inner.style.setProperty("--i", i++);
            inner.textContent = part;
            w.appendChild(inner);
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          wrap(child);
        }
      });
    };
    wrap(el);
    el.classList.add("split");
  }

  function initSpotlight() {
    if (!finePointer) return;
    document.addEventListener(
      "pointermove",
      (e) => {
        const card = e.target.closest && e.target.closest(".spot");
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", e.clientX - r.left + "px");
        card.style.setProperty("--my", e.clientY - r.top + "px");
      },
      { passive: true }
    );
  }

  function initMagnetic() {
    if (!finePointer || reduceMotion) return;
    document.querySelectorAll("[data-magnetic]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.22;
        const y = (e.clientY - r.top - r.height / 2) * 0.3;
        el.style.transform = `translate(${x}px, ${y}px)`;
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });
  }

  /* ---------- Header & navigation ---------- */
  function initHeader() {
    const hdr = document.getElementById("hdr");
    if (hdr) {
      const bar = document.createElement("span");
      bar.className = "hdr__progress";
      bar.setAttribute("aria-hidden", "true");
      hdr.appendChild(bar);
      let lastY = window.scrollY;
      let ticking = false;
      const update = () => {
        ticking = false;
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        hdr.classList.toggle("is-scrolled", y > 12);
        bar.style.setProperty("--sp", max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
        // Tuck the header away while reading downwards; bring it back on any scroll up.
        const menuOpen = document.getElementById("navMenu") && document.getElementById("navMenu").classList.contains("is-open");
        if (!menuOpen) hdr.classList.toggle("is-hidden", y > 480 && y > lastY + 4);
        if (Math.abs(y - lastY) > 4) lastY = y;
      };
      update();
      window.addEventListener("scroll", () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      }, { passive: true });
      hdr.addEventListener("focusin", () => hdr.classList.remove("is-hidden"));
    }
    const page = document.body.dataset.page;
    document.querySelectorAll("[data-nav]").forEach((a) => {
      if (a.dataset.nav === page) a.setAttribute("aria-current", "page");
    });
    const btn = document.getElementById("menuToggle");
    const menu = document.getElementById("navMenu");
    if (btn && menu) {
      const set = (open) => {
        menu.classList.toggle("is-open", open);
        btn.setAttribute("aria-expanded", String(open));
        document.body.style.overflow = open ? "hidden" : "";
      };
      btn.addEventListener("click", () => set(!menu.classList.contains("is-open")));
      menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => set(false)));
      document.addEventListener("keydown", (e) => e.key === "Escape" && set(false));
    }
  }

  function applyBranding(profile) {
    if (!profile) return;
    document.querySelectorAll("[data-brand-name]").forEach((el) => (el.textContent = profile.fullName));
    document.querySelectorAll("[data-brand-seal]").forEach((el) => (el.textContent = profile.monogram || "IH"));
    document.querySelectorAll("[data-email]").forEach((el) => {
      el.textContent = profile.email;
      if (el.tagName === "A") el.href = "mailto:" + profile.email;
    });
    document.querySelectorAll("[data-facebook]").forEach((el) => {
      const fb = safeUrl(profile.facebookUrl);
      if (fb) el.href = fb;
    });
  }

  function initClock(profile) {
    const els = document.querySelectorAll("[data-clock]");
    if (!els.length) return;
    const tz = (profile && profile.timezone) || "Asia/Dhaka";
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: tz });
    const tick = () => els.forEach((el) => (el.textContent = fmt.format(new Date())));
    tick();
    setInterval(tick, 15000);
    document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
  }

  /* ---------- Command palette ---------- */
  const ICON_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';

  function initPalette() {
    const root = document.createElement("div");
    root.className = "pal";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Search the site");
    root.innerHTML = `
      <div class="pal__panel">
        <div class="pal__search">${ICON_SEARCH}
          <input class="pal__input" type="text" placeholder="Search essays, topics and pages…" aria-label="Search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="palList" />
          <kbd>Esc</kbd>
        </div>
        <div class="pal__list" id="palList" role="listbox"></div>
        <div class="pal__foot"><span><kbd>↑</kbd> <kbd>↓</kbd> to move</span><span><kbd>↵</kbd> to open</span></div>
      </div>`;
    document.body.appendChild(root);
    const input = root.querySelector(".pal__input");
    const list = root.querySelector(".pal__list");
    let items = [];
    let shown = [];
    let sel = 0;
    let lastFocus = null;

    function buildItems() {
      const data = window.PortfolioStore ? window.PortfolioStore.getLocalData() : window.DEFAULT_PORTFOLIO_DATA;
      const out = [
        { group: "Pages", label: "Home", hint: "Start here", href: "index.html" },
        { group: "Pages", label: "The Journal", hint: "All essays", href: "journal.html" },
        { group: "Pages", label: "The Journey", hint: "Career, story, credentials", href: "journey.html" },
        { group: "Pages", label: "Clear the shipment (game)", hint: "Journey", href: "journey.html#desk-game" },
        { group: "Pages", label: "Contact", hint: "Send a message", href: "index.html#contact" }
      ];
      categoriesWithCounts(data)
        .filter((c) => c.count > 0)
        .forEach((c) => out.push({ group: "Topics", label: c.name, hint: c.count + (c.count === 1 ? " essay" : " essays"), href: "journal.html?cat=" + c.slug, color: c.color }));
      sortPosts(published(data)).forEach((p) =>
        out.push({ group: "Essays", label: p.title, hint: p.category, href: "journal.html?post=" + encodeURIComponent(p.id), color: catMeta(p.category, data).color, keywords: p.excerpt })
      );
      out.push({ group: "Actions", label: "Copy email address", hint: data.profile.email, action: async () => toast((await copyText(data.profile.email)) ? "Email copied" : data.profile.email) });
      return out;
    }

    function render() {
      const q = input.value.trim().toLowerCase();
      shown = !q
        ? items
        : items.filter((it) => (it.label + " " + (it.hint || "") + " " + (it.keywords || "")).toLowerCase().includes(q));
      sel = Math.min(sel, Math.max(0, shown.length - 1));
      if (!shown.length) {
        list.innerHTML = `<div class="pal__empty">Nothing matches “${esc(input.value)}”.</div>`;
        return;
      }
      let html = "";
      let group = "";
      shown.forEach((it, i) => {
        if (it.group !== group) {
          group = it.group;
          html += `<div class="pal__group">${esc(group)}</div>`;
        }
        html += `<button type="button" class="pal__item" role="option" id="pal-${i}" data-i="${i}" aria-selected="${i === sel}">
          <i style="--c:${esc(it.color || "var(--text-3)")}"></i><span>${esc(it.label)}</span><small>${esc(it.hint || "")}</small></button>`;
      });
      list.innerHTML = html;
      input.setAttribute("aria-activedescendant", "pal-" + sel);
      const active = list.querySelector('[aria-selected="true"]');
      if (active) active.scrollIntoView({ block: "nearest" });
    }

    function choose(i) {
      const it = shown[i];
      if (!it) return;
      close();
      if (it.action) return it.action();
      window.location.href = it.href;
    }

    function open() {
      lastFocus = document.activeElement;
      items = buildItems();
      input.value = "";
      sel = 0;
      render();
      root.classList.add("is-open");
      document.body.style.overflow = "hidden";
      setTimeout(() => input.focus(), 10);
    }

    function close() {
      root.classList.remove("is-open");
      document.body.style.overflow = "";
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    input.addEventListener("input", () => {
      sel = 0;
      render();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        sel = Math.min(shown.length - 1, sel + 1);
        render();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        sel = Math.max(0, sel - 1);
        render();
      } else if (e.key === "Enter") {
        e.preventDefault();
        choose(sel);
      } else if (e.key === "Escape") {
        close();
      } else if (e.key === "Tab") {
        e.preventDefault();
      }
    });
    list.addEventListener("click", (e) => {
      const b = e.target.closest(".pal__item");
      if (b) choose(Number(b.dataset.i));
    });
    list.addEventListener("pointermove", (e) => {
      const b = e.target.closest(".pal__item");
      if (b && Number(b.dataset.i) !== sel) {
        sel = Number(b.dataset.i);
        list.querySelectorAll(".pal__item").forEach((x) => x.setAttribute("aria-selected", String(Number(x.dataset.i) === sel)));
      }
    });
    root.addEventListener("click", (e) => e.target === root && close());

    document.addEventListener("keydown", (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        root.classList.contains("is-open") ? close() : open();
      } else if (e.key === "/" && !typing && !root.classList.contains("is-open")) {
        e.preventDefault();
        open();
      }
    });
    document.querySelectorAll("[data-palette-open]").forEach((b) => b.addEventListener("click", open));
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
    document.querySelectorAll("[data-kbd-mod]").forEach((k) => (k.textContent = isMac ? "⌘K" : "Ctrl K"));
    return { open, close };
  }

  /* ---------- Theme (light / dark) ---------- */
  const THEME_KEY = "iktadarul_theme";
  const ICON_SUN = '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const ICON_MOON = '<svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/></svg>';

  function currentTheme() {
    return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  }

  function setTheme(next, origin) {
    const apply = () => {
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = next === "dark" ? "#090d16" : "#f3f0e9";
      document.querySelectorAll(".theme-btn").forEach((b) => {
        b.setAttribute("aria-pressed", String(next === "dark"));
        b.setAttribute("aria-label", next === "dark" ? "Switch to light theme" : "Switch to dark theme");
      });
      document.dispatchEvent(new CustomEvent("themechange", { detail: next }));
    };
    if (!document.startViewTransition || reduceMotion || !origin) return apply();
    // Circular wipe from the button that was pressed.
    const x = origin.clientX || window.innerWidth - 40;
    const y = origin.clientY || 40;
    const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    document.documentElement.classList.add("theme-swap");
    const t = document.startViewTransition(apply);
    t.ready.then(() => {
      document.documentElement.animate(
        { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + r + "px at " + x + "px " + y + "px)"] },
        { duration: 650, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    });
    t.finished.finally(() => document.documentElement.classList.remove("theme-swap"));
  }

  function initTheme() {
    const actions = document.querySelector(".hdr__actions");
    if (!actions || actions.querySelector(".theme-btn")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-btn";
    btn.innerHTML = ICON_SUN + ICON_MOON;
    const menu = actions.querySelector(".menu-btn");
    actions.insertBefore(btn, menu || null);
    btn.addEventListener("click", (e) => setTheme(currentTheme() === "dark" ? "light" : "dark", e));
    setTheme(currentTheme());
  }

  /* ---------- Custom cursor ---------- */
  function initCursor() {
    if (!finePointer || reduceMotion) return;
    const c = document.createElement("div");
    c.className = "cursor";
    c.setAttribute("aria-hidden", "true");
    c.innerHTML = "<span></span>";
    document.body.appendChild(c);
    document.documentElement.classList.add("has-cursor");
    const label = c.firstChild;
    let x = -100, y = -100, cx = x, cy = y, raf = 0;
    const loop = () => {
      cx += (x - cx) * 0.22;
      cy += (y - cy) * 0.22;
      c.style.transform = "translate3d(" + cx + "px," + cy + "px,0)" + (c.classList.contains("is-down") ? " scale(.8)" : "");
      raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.1 ? requestAnimationFrame(loop) : 0;
    };
    document.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      c.classList.add("is-on");
      if (!raf) raf = requestAnimationFrame(loop);
      const t = e.target;
      const lab = t.closest && t.closest("[data-cursor]");
      const link = t.closest && t.closest("a, button, [role=tab], label, summary, select");
      const text = t.closest && t.closest("input[type=text], input[type=search], input[type=email], input[type=password], textarea, [contenteditable]");
      c.classList.toggle("is-label", !!lab);
      if (lab) label.textContent = lab.dataset.cursor;
      c.classList.toggle("is-link", !lab && !!link);
      c.classList.toggle("is-text", !lab && !link && !!text);
    }, { passive: true });
    document.addEventListener("pointerdown", () => c.classList.add("is-down"));
    document.addEventListener("pointerup", () => c.classList.remove("is-down"));
    document.documentElement.addEventListener("pointerleave", () => c.classList.remove("is-on"));
  }

  /* ---------- Boot ---------- */
  function initChrome() {
    const data = window.PortfolioStore ? window.PortfolioStore.getLocalData() : window.DEFAULT_PORTFOLIO_DATA;
    initHeader();
    initTheme();
    initCursor();
    applyBranding(data.profile);
    initClock(data.profile);
    initSpotlight();
    initMagnetic();
    initPalette();
    reveal();
  }

  return {
    esc,
    safeUrl,
    slugify,
    toast,
    copyText,
    catMeta,
    published,
    sortPosts,
    categoriesWithCounts,
    essayCard,
    renderProse,
    reveal,
    runCounters,
    splitText,
    applyBranding,
    initChrome,
    setTheme,
    reduceMotion,
    finePointer
  };
})();
