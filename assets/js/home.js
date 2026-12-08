/* Home page */
(function () {
  const UI = window.SiteUI;
  const Store = window.PortfolioStore;
  const { esc, safeUrl } = UI;
  const $ = (id) => document.getElementById(id);
  let data = Store.getLocalData();
  let activeCat = "ALL";

  UI.initChrome();

  /* ---------- Intro loader (once per browser session) ---------- */
  function runIntro(done) {
    const el = $("loader");
    const seen = document.documentElement.classList.contains("intro-seen");
    if (!el || seen || UI.reduceMotion) {
      if (el) el.remove();
      return done();
    }
    document.body.style.overflow = "hidden";
    const num = $("loaderNum");
    const bar = $("loaderBar");
    const start = performance.now();
    const dur = 1150;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      num.textContent = Math.round(eased * 100);
      bar.style.setProperty("--lp", eased);
      if (t < 1) return requestAnimationFrame(tick);
      try { sessionStorage.setItem("iktadarul_intro", "1"); } catch (e) {}
      el.classList.add("is-done");
      document.body.style.overflow = "";
      setTimeout(done, 280);
      setTimeout(() => el.remove(), 1100);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Hero ---------- */
  function firstYear() {
    const years = (data.experiences || [])
      .map((x) => (String(x.period || "").match(/\b(19|20)\d{2}\b/) || [])[0])
      .filter(Boolean)
      .map(Number);
    return years.length ? Math.min(...years) : new Date().getFullYear();
  }

  function renderHero() {
    const p = data.profile;
    UI.applyBranding(p);
    $("heroPill").textContent = p.statusPill;
    $("heroMain").textContent = p.heroTitleMain;
    $("heroItalic").textContent = p.heroTitleItalic;
    $("heroLead").textContent = p.heroLead;
    $("portraitRole").textContent = p.role || "";
    $("factCity").textContent = (p.currentCity || "").split(",").pop().trim() + ", Bangladesh";
    $("passSince").textContent = firstYear();
    document.querySelectorAll("[data-brand-short]").forEach((el) => (el.textContent = p.shortName || p.fullName.split(" ").pop()));
    const img = $("heroImg");
    const src = safeUrl(p.portraitUrl);
    if (src && img.getAttribute("src") !== src) img.src = src;
    img.alt = "Portrait of " + p.fullName;
    renderBarcode(p.fullName);
  }

  // A barcode drawn from the name, so it is unique to him and never random.
  function renderBarcode(seed) {
    const svg = $("barcode");
    if (!svg) return;
    let h = 2166136261;
    let x = 0;
    let bars = "";
    const next = () => {
      h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
      return (h >>> 0) / 4294967296;
    };
    for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    while (x < 180) {
      const w = 1 + Math.floor(next() * 3.2);
      bars += `<rect x="${x}" y="0" width="${w}" height="34" fill="currentColor"/>`;
      x += w + 1 + Math.floor(next() * 3);
    }
    svg.innerHTML = bars;
  }

  // Tilt + glare on the pass (desktop pointers only)
  (function tilt() {
    const fig = $("portrait");
    const frame = $("portraitFrame");
    if (!UI.finePointer || UI.reduceMotion || !fig) return;
    fig.addEventListener("pointermove", (e) => {
      const r = fig.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      frame.style.setProperty("--ry", x * 14 + "deg");
      frame.style.setProperty("--rx", -y * 12 + "deg");
      frame.style.setProperty("--rz", "0deg");
      frame.style.setProperty("--gx", (x + 0.5) * 100 + "%");
      frame.style.setProperty("--gy", (y + 0.5) * 100 + "%");
    });
    fig.addEventListener("pointerleave", () => {
      frame.style.setProperty("--ry", "0deg");
      frame.style.setProperty("--rx", "0deg");
      frame.style.setProperty("--rz", "2deg");
    });
  })();

  /* ---------- Hero canvas: a living sea chart ----------
     A dot grid that swells like water, ports on the chart, and vessels
     sailing arcs out of Chattogram. Pauses off-screen and in hidden tabs. */
  function initSeaChart() {
    const canvas = $("heroCanvas");
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    const ports = [
      { code: "CTG", x: 0.62, y: 0.6, home: true },
      { code: "SIN", x: 0.9, y: 0.86 },
      { code: "CMB", x: 0.5, y: 0.97 },
      { code: "SHA", x: 0.97, y: 0.3 },
      { code: "DXB", x: 0.4, y: 0.1 },
      { code: "RTM", x: 0.22, y: 0.03 },
      { code: "BUS", x: 0.86, y: 0.08 }
    ];
    let W = 0, H = 0, dpr = 1, colors = {}, running = false, visible = true, raf = 0;
    const mouse = { x: -9999, y: -9999 };
    const ships = ports.filter((p) => !p.home).map((p, i) => ({ to: p, t: (i * 0.23) % 1, speed: 0.0011 + (i % 3) * 0.0004, out: i % 2 === 0 }));

    function readColors() {
      const cs = getComputedStyle(document.documentElement);
      colors = {
        dot: cs.getPropertyValue("--ink-3").trim() || "#848a96",
        ink: cs.getPropertyValue("--ink").trim() || "#0d1321",
        accent: cs.getPropertyValue("--accent").trim() || "#ff5a1f",
        line: cs.getPropertyValue("--line-3").trim() || "rgba(13,19,33,.3)"
      };
    }

    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width;
      H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const P = (p) => ({ x: p.x * W, y: p.y * H });
    function arcPoint(a, b, t) {
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - Math.hypot(b.x - a.x, b.y - a.y) * 0.28;
      const u = 1 - t;
      return { x: u * u * a.x + 2 * u * t * mx + t * t * b.x, y: u * u * a.y + 2 * u * t * my + t * t * b.y, cx: mx, cy: my };
    }

    function draw(time) {
      ctx.clearRect(0, 0, W, H);
      const gap = W < 700 ? 26 : 30;
      const t = time / 1000;
      // Swell
      ctx.fillStyle = colors.dot;
      for (let y = gap / 2; y < H; y += gap) {
        for (let x = gap / 2; x < W; x += gap) {
          const wave = Math.sin(x * 0.012 + t * 0.9) * Math.cos(y * 0.016 + t * 0.6);
          const dx = x - mouse.x, dy = y - mouse.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          const push = d < 160 ? (1 - d / 160) : 0;
          const r = 0.7 + (wave + 1) * 0.55 + push * 2.2;
          ctx.globalAlpha = 0.22 + (wave + 1) * 0.12 + push * 0.5;
          ctx.beginPath();
          ctx.arc(x + (push ? (dx / (d || 1)) * push * 8 : 0), y + (push ? (dy / (d || 1)) * push * 8 : 0), r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      const home = P(ports[0]);
      // Lanes
      ctx.setLineDash([3, 6]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = colors.line;
      ports.slice(1).forEach((p) => {
        const b = P(p);
        const m = arcPoint(home, b, 0.5);
        ctx.beginPath();
        ctx.moveTo(home.x, home.y);
        ctx.quadraticCurveTo(m.cx, m.cy, b.x, b.y);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      // Vessels with wakes
      ships.forEach((s) => {
        s.t += s.speed;
        if (s.t > 1) { s.t = 0; s.out = !s.out; }
        const a = s.out ? home : P(s.to);
        const b = s.out ? P(s.to) : home;
        for (let k = 0; k < 14; k++) {
          const tt = Math.max(0, s.t - k * 0.008);
          const q = arcPoint(a, b, tt);
          ctx.globalAlpha = (1 - k / 14) * 0.6;
          ctx.fillStyle = colors.accent;
          ctx.beginPath();
          ctx.arc(q.x, q.y, 2.6 - k * 0.15, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      });
      // Ports
      ctx.font = "500 10px 'JetBrains Mono', ui-monospace, monospace";
      ports.forEach((p) => {
        const q = P(p);
        if (p.home) {
          const pulse = (t % 2.2) / 2.2;
          ctx.strokeStyle = colors.accent;
          ctx.globalAlpha = 1 - pulse;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(q.x, q.y, 6 + pulse * 26, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = p.home ? colors.accent : colors.ink;
        ctx.beginPath();
        ctx.arc(q.x, q.y, p.home ? 5 : 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = p.home ? 1 : 0.55;
        ctx.fillStyle = colors.ink;
        ctx.fillText(p.code, q.x + 10, q.y + 4);
        ctx.globalAlpha = 1;
      });
    }

    function loop(time) {
      raf = 0;
      if (!running) return;
      draw(time);
      raf = requestAnimationFrame(loop);
    }
    function setRunning() {
      const want = visible && !document.hidden && !UI.reduceMotion;
      if (want && !running) { running = true; raf = requestAnimationFrame(loop); }
      if (!want) { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    }

    readColors();
    resize();
    draw(0);
    window.addEventListener("resize", () => { resize(); draw(performance.now()); }, { passive: true });
    document.addEventListener("themechange", () => { readColors(); draw(performance.now()); });
    document.addEventListener("visibilitychange", setRunning);
    const hero = canvas.parentElement;
    hero.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((en) => { visible = en[0].isIntersecting; setRunning(); }).observe(hero);
    }
    setRunning();
  }

  /* ---------- Marquee ---------- */
  function renderMarquee() {
    const items = (data.expertise || []).map((t) => `<span class="marquee__item">${esc(t)}</span>`).join("");
    $("marquee").innerHTML = items + items.replace(/class="marquee__item"/g, 'class="marquee__item" aria-hidden="true"');
  }

  /* ---------- Departures board with split-flap digits ---------- */
  const FLAP_CHARS = " 0123456789.ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  function flaps(text, cls) {
    return `<span class="flaps ${cls || ""}" aria-hidden="true">${[...text].map((c) => `<span class="flap" data-ch="${esc(c)}">${c === " " ? "&nbsp;" : esc(c)}</span>`).join("")}</span>`;
  }

  function statValue(s) {
    const dec = s.decimals || 0;
    const v = Number(s.value).toFixed(dec);
    return (dec ? v : v.padStart(2, "0")).padStart(4, " ");
  }

  function renderStats() {
    const codes = ["CTY", "IND", "DEG", "GPA", "YRS", "OPS"];
    const status = ["Cleared", "Cleared", "Landed", "Filed", "On time", "On time"];
    $("stats").innerHTML = (data.stats || [])
      .map((s, i) => {
        const code = (s.code || codes[i] || "S0" + (i + 1)).toUpperCase().slice(0, 3);
        const value = statValue(s);
        return `<div class="board__row" role="row">
          ${flaps(code, "flaps--sm")}
          <span class="board__label" role="cell">${esc(s.label)}</span>
          <span role="cell"><span class="visually-hidden">${esc(Number(s.value).toFixed(s.decimals || 0))}</span>${flaps(value)}</span>
          <span class="board__status" role="cell">${esc(s.status || status[i] || "On time")}</span>
        </div>`;
      })
      .join("");
    scrambleWhenSeen();
  }

  function scrambleWhenSeen() {
    const board = $("board");
    if (!board || UI.reduceMotion) return;
    const all = [...board.querySelectorAll(".flap")];
    all.forEach((f) => (f.textContent = f.dataset.ch === " " ? " " : FLAP_CHARS[1 + Math.floor(Math.random() * 10)]));
    const run = () => {
      all.forEach((f, i) => {
        const target = f.dataset.ch;
        let n = 6 + (i % 7) * 2;
        const step = () => {
          if (n-- <= 0) {
            f.textContent = target === " " ? " " : target;
            f.classList.remove("is-flip");
            return;
          }
          f.textContent = target === " " ? " " : FLAP_CHARS[1 + Math.floor(Math.random() * (FLAP_CHARS.length - 1))];
          f.classList.remove("is-flip");
          void f.offsetWidth;
          f.classList.add("is-flip");
          setTimeout(step, 55 + Math.random() * 30);
        };
        setTimeout(step, i * 22);
      });
    };
    if (!("IntersectionObserver" in window)) return run();
    const io = new IntersectionObserver((en) => {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      run();
    }, { threshold: 0.35 });
    io.observe(board);
  }

  /* ---------- About bento & trademark reel ---------- */
  function renderAbout() {
    const a = data.about || {};
    if (a.title) $("aboutTitle").innerHTML = `${esc(a.title)} <em>${esc(a.titleItalic || "")}</em>`;
    $("aboutBody").innerHTML = (a.paragraphs || []).map((p) => `<p class="lead">${esc(p)}</p>`).join("");
    const cur = (data.experiences || [])[0];
    if (cur) {
      $("nowRole").textContent = cur.role;
      $("nowCompany").textContent = [cur.company, cur.location].filter(Boolean).join(" · ");
    }
    const list = data.principles || [];
    $("principleList").innerHTML = list
      .map(
        (p, i) => `
        <article class="tm__panel">
          <span class="tm__no" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
          <span class="tm__label">Trademark ${String(i + 1).padStart(2, "0")}</span>
          <div>
            <h3 class="tm__quote">${esc(p.quote)}</h3>
            <p class="tm__text">${esc(p.text)}</p>
          </div>
        </article>`
      )
      .join("");
    $("principles").style.setProperty("--n", Math.max(1, list.length));
    $("tmAll").textContent = String(list.length).padStart(2, "0");
  }

  // Vertical scroll drives the horizontal reel while the section is pinned.
  function initReel() {
    const sec = $("principles");
    const track = $("principleList");
    const mq = window.matchMedia("(min-width: 901px)");
    if (!sec || !track || UI.reduceMotion) return;
    let ticking = false;
    const update = () => {
      ticking = false;
      if (!mq.matches) {
        track.style.removeProperty("--x");
        return;
      }
      const r = sec.getBoundingClientRect();
      const span = sec.offsetHeight - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      const dist = Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
      track.style.setProperty("--x", (-p * dist).toFixed(1) + "px");
      $("tmBar").style.setProperty("--tp", p.toFixed(4));
      const n = track.children.length || 1;
      $("tmNow").textContent = String(Math.min(n, 1 + Math.floor(p * n * 0.999))).padStart(2, "0");
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();
  }

  /* ---------- Journal preview with live topic filter ---------- */
  function renderJournal() {
    const posts = UI.sortPosts(UI.published(data));
    const cats = UI.categoriesWithCounts(data).filter((c) => c.count > 0);
    $("homeCats").innerHTML =
      `<button type="button" class="chip chip--plain" data-cat="ALL" aria-pressed="${activeCat === "ALL"}">All <span class="count">${posts.length}</span></button>` +
      cats
        .map(
          (c) =>
            `<button type="button" class="chip" style="--c:${esc(c.color)}" data-cat="${esc(c.name)}" aria-pressed="${activeCat === c.name}">${esc(c.name)} <span class="count">${c.count}</span></button>`
        )
        .join("");

    const filtered = activeCat === "ALL" ? posts : posts.filter((p) => p.category === activeCat);
    if (!filtered.length) {
      $("homeFeature").innerHTML = "";
      $("homeGrid").innerHTML = `<div class="empty" style="grid-column:1/-1"><strong>New essays are on the way.</strong>Check back soon.</div>`;
      return;
    }
    const feature = filtered.find((p) => p.featured) || filtered[0];
    const rest = filtered.filter((p) => p !== feature).slice(0, 3);
    $("homeFeature").innerHTML = UI.essayCard(feature, data, { feature: true });
    $("homeGrid").innerHTML = rest.map((p, i) => UI.essayCard(p, data, { delay: i })).join("");
    $("homeGrid").style.display = rest.length ? "" : "none";
    UI.reveal($("journal"));
  }

  $("homeCats").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    activeCat = b.dataset.cat;
    renderJournal();
  });

  /* ---------- Journey teaser & next chapter ---------- */
  function renderJourney() {
    const list = data.origins || [];
    $("routeTeaser").innerHTML = list
      .map(
        (o, i) => `
        <article class="card spot stop reveal ${i === list.length - 1 ? "is-now" : ""}" style="--d:${i}">
          <span class="stop__no">${esc(o.step)}</span>
          <h3 class="stop__city">${esc(o.city)}</h3>
          <p class="stop__sub">${esc(o.subtitle)}</p>
          <p class="stop__text">${esc(o.description)}</p>
          <p class="stop__hl">${esc(o.highlight)}</p>
        </article>`
      )
      .join("");

    const n = data.nextChapter || {};
    $("nextTitle").innerHTML = `${esc(n.title)} <em>${esc(n.titleItalic || "")}</em>`;
    $("nextLead").textContent = n.lead || "";
    $("nextGoals").innerHTML = (n.goals || [])
      .map(
        (g, i) => `
        <div class="goal">
          <span class="goal__no">${String(i + 1).padStart(2, "0")} / ${String(n.goals.length).padStart(2, "0")}</span>
          <h3>${esc(g.title)}</h3>
          <p>${esc(g.text)}</p>
        </div>`
      )
      .join("");
  }

  /* ---------- Contact ---------- */
  function renderContact() {
    const p = data.profile;
    $("cEmail").textContent = p.email;
    $("cEmail").href = "mailto:" + p.email;
    $("cPhone").textContent = p.phone;
    $("cPhone").href = "tel:" + String(p.phone || "").replace(/[^\d+]/g, "");
    const fb = safeUrl(p.facebookUrl);
    if (fb) {
      $("cFb").href = fb;
      $("cFb").textContent = fb.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
    }
    $("cLoc").textContent = p.currentCity;
  }

  $("copyEmail").addEventListener("click", async () => {
    UI.toast((await UI.copyText(data.profile.email)) ? "Email address copied" : data.profile.email);
  });

  $("contactForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    if ($("msgWebsite").value) return; // a bot filled the hidden field
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const entry = {
      name: $("msgName").value.trim(),
      contact: $("msgContact").value.trim(),
      subject: form.querySelector("input[name=topic]:checked").value,
      message: $("msgText").value.trim()
    };
    const btn = $("msgSubmit");
    btn.disabled = true;
    btn.firstChild.textContent = "Sending… ";
    const res = await Store.submitInquiry(entry);
    btn.disabled = false;
    btn.firstChild.textContent = "Send message ";
    if (res.ok) {
      form.reset();
      $("msgNote").textContent = "Delivered. Thank you, you'll hear back soon.";
      UI.toast("Message sent. Thank you!");
      return;
    }
    // No message backend yet (or it failed): hand off to the visitor's email app.
    const body = `${entry.message}\n\n${entry.name}\n${entry.contact}`;
    const href = `mailto:${data.profile.email}?subject=${encodeURIComponent(entry.subject)}&body=${encodeURIComponent(body)}`;
    $("msgNote").innerHTML = `Opening your email app… If nothing opens, write to <a href="${esc(href)}">${esc(data.profile.email)}</a>.`;
    window.location.href = href;
  });

  /* ---------- Render ---------- */
  function renderAll() {
    renderHero();
    renderMarquee();
    renderStats();
    renderAbout();
    renderJournal();
    renderJourney();
    renderContact();
  }

  renderAll();
  initSeaChart();
  initReel();
  // Hold the headline back until the intro curtain lifts.
  $("heroTitle").style.visibility = "hidden";
  runIntro(() => {
    $("heroTitle").style.visibility = "";
    UI.splitText($("heroTitle"));
    UI.reveal();
  });

  Store.load().then(({ data: fresh, source }) => {
    if (source !== "cloud") return;
    data = fresh;
    renderHero();
    renderStats();
    renderAbout();
    renderJournal();
    renderJourney();
    renderContact();
    UI.reveal();
  });
})();
