/* Home page */
(function () {
  const UI = window.SiteUI;
  const Store = window.PortfolioStore;
  const { esc, safeUrl } = UI;
  const $ = (id) => document.getElementById(id);
  let data = Store.getLocalData();
  let activeCat = "ALL";

  UI.initChrome();

  /* ---------- Hero ---------- */
  function renderHero() {
    const p = data.profile;
    UI.applyBranding(p);
    $("heroPill").textContent = p.statusPill;
    $("heroMain").textContent = p.heroTitleMain;
    $("heroItalic").textContent = p.heroTitleItalic;
    $("heroLead").textContent = p.heroLead;
    $("portraitRole").textContent = p.role || "";
    $("factCity").textContent = (p.currentCity || "").split(",").pop().trim() + ", Bangladesh";
    document.querySelectorAll("[data-brand-short]").forEach((el) => (el.textContent = p.shortName || p.fullName.split(" ").pop()));
    const img = $("heroImg");
    const src = safeUrl(p.portraitUrl);
    if (src && img.getAttribute("src") !== src) img.src = src;
    img.alt = "Portrait of " + p.fullName;
  }

  // Tilt + glare on the portrait (desktop pointers only)
  (function tilt() {
    const fig = $("portrait");
    const frame = $("portraitFrame");
    if (!UI.finePointer || UI.reduceMotion || !fig) return;
    fig.addEventListener("pointermove", (e) => {
      const r = fig.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      frame.style.setProperty("--ry", x * 10 + "deg");
      frame.style.setProperty("--rx", -y * 10 + "deg");
      frame.style.setProperty("--gx", (x + 0.5) * 100 + "%");
      frame.style.setProperty("--gy", (y + 0.5) * 100 + "%");
    });
    fig.addEventListener("pointerleave", () => {
      frame.style.setProperty("--ry", "0deg");
      frame.style.setProperty("--rx", "0deg");
    });
  })();

  /* ---------- Marquee, stats, principles ---------- */
  function renderMarquee() {
    const items = (data.expertise || []).map((t) => `<span class="marquee__item">${esc(t)}</span>`).join("");
    $("marquee").innerHTML = items + items.replace(/class="marquee__item"/g, 'class="marquee__item" aria-hidden="true"');
  }

  function renderStats() {
    $("stats").innerHTML = (data.stats || [])
      .map((s) => {
        const dec = s.decimals || 0;
        return `<div class="stat">
          <div class="stat__num"><span data-count="${esc(s.value)}" data-decimals="${dec}">${Number(s.value).toFixed(dec)}</span>${s.suffix ? `<sup>${esc(s.suffix)}</sup>` : ""}</div>
          <p class="stat__label">${esc(s.label)}</p>
        </div>`;
      })
      .join("");
    // Start counters from zero once they scroll into view
    document.querySelectorAll("#stats [data-count]").forEach((el) => {
      if (!UI.reduceMotion) el.textContent = (0).toFixed(parseInt(el.dataset.decimals, 10));
    });
  }

  function renderAbout() {
    const a = data.about || {};
    if (a.title) $("aboutTitle").innerHTML = `${esc(a.title)} <em>${esc(a.titleItalic || "")}</em>`;
    $("aboutBody").innerHTML = (a.paragraphs || []).map((p, i) => `<p class="lead reveal" style="--d:${i + 2}">${esc(p)}</p>`).join("");
    $("principleList").innerHTML = (data.principles || [])
      .map(
        (p, i) => `
        <article class="card spot principle reveal" style="--d:${i}">
          <span class="principle__no">${String(i + 1).padStart(2, "0")}</span>
          <div>
            <h3 class="principle__quote">${esc(p.quote)}</h3>
            <p class="principle__text">${esc(p.text)}</p>
          </div>
        </article>`
      )
      .join("");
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
    $("msgNote").innerHTML = `Opening your email app… If nothing opens, write to <a href="${esc(href)}" style="color:var(--brass-2)">${esc(data.profile.email)}</a>.`;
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
    UI.reveal();
  }

  renderAll();
  UI.splitText($("heroTitle"));

  Store.load().then(({ data: fresh, source }) => {
    if (source !== "cloud") return;
    data = fresh;
    renderHero();
    renderAbout();
    renderJournal();
    renderJourney();
    renderContact();
    UI.reveal();
  });
})();
