/* Journey: scroll-drawn route, timeline, desk explorer, mini game. */
(function () {
  const UI = window.SiteUI;
  const Store = window.PortfolioStore;
  const { esc, safeUrl } = UI;
  const $ = (id) => document.getElementById(id);
  const BEST_KEY = "iktadarul_game_best";
  let data = Store.getLocalData();

  UI.initChrome();
  UI.splitText($("jyTitle"));

  /* ================= Route map ================= */
  const path = $("mapPath");
  const len = path.getTotalLength();
  path.style.strokeDasharray = len;
  path.style.strokeDashoffset = len;
  const nodes = [...document.querySelectorAll(".map-node")];

  function renderRoute() {
    $("routeSteps").innerHTML = (data.origins || [])
      .map(
        (o, i) => `
        <article class="route__step" data-step="${i}">
          <span class="stop__no">${esc(o.step)}</span>
          <h3>${esc(o.city)}</h3>
          <p class="stop__sub">${esc(o.subtitle)}</p>
          <p>${esc(o.description)}</p>
          <p class="stop__hl">${esc(o.highlight)}</p>
        </article>`
      )
      .join("");
    const steps = [...document.querySelectorAll(".route__step")];
    const setActive = (idx) => {
      steps.forEach((s, i) => s.classList.toggle("is-active", i === idx));
      nodes.forEach((n, i) => {
        n.classList.toggle("is-active", i === idx);
        n.classList.toggle("is-reached", i < idx);
      });
    };
    setActive(0);
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number(e.target.dataset.step))),
        { rootMargin: "-45% 0px -45% 0px" }
      );
      steps.forEach((s) => io.observe(s));
    }
  }

  function drawRoute() {
    const sec = $("route");
    const r = sec.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.6 - r.top) / (r.height - vh * 0.4)));
    path.style.strokeDashoffset = UI.reduceMotion ? 0 : len * (1 - p);
  }
  let raf = 0;
  window.addEventListener(
    "scroll",
    () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        drawRoute();
      });
    },
    { passive: true }
  );

  /* ================= Timeline ================= */
  function renderTimeline() {
    $("timeline").innerHTML = (data.experiences || [])
      .map(
        (x, i) => `
        <div class="role-item ${x.featured ? "is-current" : ""} reveal" style="--d:${i}">
          <article class="card spot role ${x.featured ? "is-current" : ""}">
            <div class="role__top">
              <div>
                ${x.featured ? `<span class="now"><span class="live-dot" aria-hidden="true"></span>Current role</span>` : ""}
                <div class="role__co">${esc(x.company)}</div>
                <h3 class="role__title">${esc(x.role)}</h3>
              </div>
              <div class="role__when">${esc(x.period)}<small>${esc(x.location)}</small>${x.note ? `<small>${esc(x.note)}</small>` : ""}</div>
            </div>
            <p class="role__sum">${esc(x.summary)}</p>
            ${(x.bullets || []).length ? `<ul class="role__list">${x.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}
          </article>
        </div>`
      )
      .join("");
    const cur = (data.experiences || []).find((x) => x.featured);
    if (cur) $("jyNow").textContent = cur.role.replace(/\s*\(.*\)/, "") + ", " + cur.company;
  }

  /* ================= Desk explorer ================= */
  let deskIdx = 0;
  let deskTimer = null;
  let deskPlaying = false;
  const DESK_MS = 5000;

  function renderDeskTabs() {
    const steps = data.vatWorkflow || [];
    $("deskTabs").innerHTML = steps
      .map(
        (s, i) => `
        <button type="button" class="desk__tab" role="tab" id="dtab-${i}" aria-controls="deskPanel" aria-selected="${i === deskIdx}" data-i="${i}" tabindex="${i === deskIdx ? 0 : -1}">
          <span class="n">0${i + 1}</span>
          <span><strong>${esc(s.shortTitle)}</strong><small>${esc(s.summary)}</small></span>
          <span class="bar" style="--dur:${DESK_MS}ms"></span>
        </button>`
      )
      .join("");
  }

  function showDesk(i, fromPlay) {
    const steps = data.vatWorkflow || [];
    if (!steps.length) return;
    deskIdx = (i + steps.length) % steps.length;
    const s = steps[deskIdx];
    document.querySelectorAll(".desk__tab").forEach((t, k) => {
      t.setAttribute("aria-selected", String(k === deskIdx));
      t.tabIndex = k === deskIdx ? 0 : -1;
      const bar = t.querySelector(".bar");
      bar.classList.remove("is-running");
      if (k === deskIdx && fromPlay) {
        void bar.offsetWidth; // restart the animation
        bar.classList.add("is-running");
      }
    });
    $("deskPanel").setAttribute("aria-labelledby", "dtab-" + deskIdx);
    const rows = (s.docRows || []).map((r) => `<div class="doc__row"><span>${esc(r)}</span><span>✓</span></div>`).join("");
    const panel = $("deskPanel");
    panel.classList.remove("swap");
    void panel.offsetWidth;
    panel.classList.add("swap");
    panel.innerHTML = `
      <div>
        <span class="tag">Stage 0${deskIdx + 1} · ${esc(s.stepLabel)}</span>
        <h3>${esc(s.shortTitle)}</h3>
        <p>${esc(s.details)}</p>
        ${s.why ? `<p class="why"><b>Why here:</b> ${esc(s.why)}</p>` : ""}
      </div>
      <div class="doc" aria-hidden="true">
        <div class="doc__hd"><span>Commercial desk</span><span>${esc(s.badge)}</span></div>
        <div class="doc__title">${esc(s.shortTitle)}</div>
        <div class="doc__line" style="width:80%"></div>
        <div class="doc__line" style="width:55%"></div>
        <div style="margin-top:0.9rem">${rows}</div>
        <span class="doc__stamp">Verified</span>
      </div>`;
    requestAnimationFrame(() => panel.querySelector(".doc").classList.add("is-stamped"));
  }

  function play() {
    stop();
    deskPlaying = true;
    $("deskPlay").textContent = "❚❚ Pause";
    showDesk(deskIdx, true);
    deskTimer = setInterval(() => showDesk(deskIdx + 1, true), DESK_MS);
  }
  function stop() {
    deskPlaying = false;
    clearInterval(deskTimer);
    $("deskPlay").textContent = "▶ Play the cycle";
    document.querySelectorAll(".desk__tab .bar").forEach((b) => b.classList.remove("is-running"));
  }

  $("deskPlay").addEventListener("click", () => (deskPlaying ? stop() : play()));
  $("deskTabs").addEventListener("click", (e) => {
    const t = e.target.closest(".desk__tab");
    if (!t) return;
    stop();
    showDesk(Number(t.dataset.i));
  });
  $("deskTabs").addEventListener("keydown", (e) => {
    if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    stop();
    const n = (data.vatWorkflow || []).length;
    let i = deskIdx;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") i++;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") i--;
    if (e.key === "Home") i = 0;
    if (e.key === "End") i = n - 1;
    showDesk(i);
    $("dtab-" + deskIdx).focus();
  });

  // Auto-play once when the desk first scrolls into view
  if ("IntersectionObserver" in window && !UI.reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          play();
          io.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    io.observe($("deskPanel"));
  }

  /* ================= Game: clear the shipment ================= */
  const game = { order: [], next: 0, mistakes: 0, start: 0, timer: null };

  function shuffle(a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    // never start already solved
    if (b.every((x, i) => x === a[i]) && b.length > 1) [b[0], b[1]] = [b[1], b[0]];
    return b;
  }

  function newGame() {
    const steps = data.vatWorkflow || [];
    game.next = 0;
    game.mistakes = 0;
    game.start = 0;
    clearInterval(game.timer);
    $("gMoves").textContent = "0";
    $("gTime").textContent = "0.0s";
    const best = parseFloat(localStorage.getItem(BEST_KEY));
    $("gBest").textContent = isNaN(best) ? "–" : best.toFixed(1) + "s";
    $("gHint").className = "game__hint";
    $("gHint").textContent = "Start with the document that has to exist before anything else can happen.";
    $("gDone").classList.remove("is-on");
    $("gPile").innerHTML = shuffle(steps.map((s, i) => i))
      .map((i) => {
        const s = steps[i];
        return `<button type="button" class="game__card" data-i="${i}">
          <span class="kind">${esc(s.badge)}</span>
          <span class="lines" aria-hidden="true"><i></i><i></i><i></i></span>
          <strong>${esc(s.shortTitle)}</strong>
        </button>`;
      })
      .join("");
  }

  $("gPile").addEventListener("click", (e) => {
    const card = e.target.closest(".game__card");
    if (!card || card.classList.contains("is-done")) return;
    const steps = data.vatWorkflow || [];
    if (!game.start) {
      game.start = performance.now();
      game.timer = setInterval(() => ($("gTime").textContent = ((performance.now() - game.start) / 1000).toFixed(1) + "s"), 100);
    }
    const i = Number(card.dataset.i);
    const hint = $("gHint");
    if (i === game.next) {
      game.next++;
      card.classList.add("is-done");
      card.dataset.order = game.next;
      hint.className = "game__hint is-good";
      hint.textContent = "✓ " + (steps[i].why || "Correct.");
      if (game.next === steps.length) finish();
    } else {
      game.mistakes++;
      $("gMoves").textContent = game.mistakes;
      card.classList.remove("shake");
      void card.offsetWidth;
      card.classList.add("shake");
      hint.className = "game__hint is-bad";
      hint.textContent = `Not yet: ${steps[i].shortTitle} can't come next. ${steps[game.next].why || ""}`;
    }
  });

  function finish() {
    clearInterval(game.timer);
    const secs = (performance.now() - game.start) / 1000;
    $("gTime").textContent = secs.toFixed(1) + "s";
    const best = parseFloat(localStorage.getItem(BEST_KEY));
    const isBest = game.mistakes === 0 && (isNaN(best) || secs < best);
    if (isBest) localStorage.setItem(BEST_KEY, secs.toFixed(2));
    const shownBest = isBest ? secs : best;
    $("gBest").textContent = isNaN(shownBest) ? "–" : shownBest.toFixed(1) + "s";
    const verdict =
      game.mistakes === 0
        ? "Flawless. That's exactly how a commercial desk runs the cycle."
        : game.mistakes <= 2
        ? `Cleared with ${game.mistakes} ${game.mistakes === 1 ? "mistake" : "mistakes"}. Nearly audit-ready.`
        : `Cleared, after ${game.mistakes} mistakes. The order matters because each document depends on the one before.`;
    $("gResult").textContent = `${verdict} Time: ${secs.toFixed(1)}s${isBest ? " (new best)" : ""}.`;
    $("gHint").textContent = "PI → LC/RTGS settlement → Mushak 6.3 → Challan, Tally & archive.";
    $("gDone").classList.add("is-on");
  }

  $("gAgain").addEventListener("click", newGame);

  /* ================= Skills, education, credentials ================= */
  function renderRest() {
    $("skillGrid").innerHTML = (data.skills || [])
      .map(
        (g, i) => `
        <div class="card spot skill-group reveal" style="--d:${i}">
          <h3>${esc(g.group)}</h3>
          <div class="skill-list">${g.items.map((s) => `<span class="skill">${esc(s)}</span>`).join("")}</div>
        </div>`
      )
      .join("");

    $("eduGrid").innerHTML = (data.education || [])
      .map((ed, i) => {
        const m = String(ed.result).match(/([\d.]+)\s*\/\s*([\d.]+)/);
        const pct = m ? Math.round((parseFloat(m[1]) / parseFloat(m[2])) * 100) : 0;
        return `
        <div class="card spot edu-card reveal" style="--d:${i % 2}">
          <span class="yr">${esc(ed.year)}</span>
          <h3>${esc(ed.degree)}</h3>
          <p class="inst">${esc(ed.institution)}</p>
          ${
            m
              ? `<div class="meter"><div class="meter__top"><span>Result</span><b>${esc(ed.result)}</b></div>
                 <div class="meter__track"><div class="meter__fill" style="--w:${pct}%"></div></div></div>`
              : `<p class="faint">${esc(ed.result)}</p>`
          }
        </div>`;
      })
      .join("");

    $("credGrid").innerHTML = (data.leadership || [])
      .map((c, i) => {
        const url = safeUrl(c.verifyUrl);
        return `
        <div class="card spot cred reveal" style="--d:${i}">
          <span class="tag">${esc(c.tag)}</span>
          <h3>${esc(c.title)}</h3>
          <p>${esc(c.description)}</p>
          ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Verify credential ↗</a>` : ""}
        </div>`;
      })
      .join("");
  }

  /* ================= Boot ================= */
  function renderAll() {
    renderRoute();
    renderTimeline();
    renderDeskTabs();
    showDesk(deskIdx);
    newGame();
    renderRest();
    drawRoute();
    UI.reveal();
  }

  renderAll();
  Store.load().then(({ data: fresh, source }) => {
    if (source !== "cloud") return;
    data = fresh;
    stop();
    renderAll();
  });
})();
