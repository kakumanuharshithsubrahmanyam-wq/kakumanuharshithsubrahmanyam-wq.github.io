// ============================================================
//  main.js: renders the content and runs all core functionality
//  (filters, project popup, terminal, nav). Works on its own.
//
//  The animation layer (enhance.js) loads GSAP, ScrollTrigger, Lenis,
//  Lucide and Three.js from a CDN. If it loads, it calls
//  Portfolio.enhance(api) and takes over the visual effects. If it fails,
//  is slow, or the visitor prefers reduced motion, Portfolio.runFallback()
//  runs the built-in vanilla effects below instead.
// ============================================================
(() => {
  const D = window.PORTFOLIO;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const root = document.documentElement;
  const CAT_LABEL = { security: "security", software: "software", blockchain: "blockchain", "ai-iot": "ai · iot" };
  const repoUrl = (p) => (p.repo ? `${D.links.github}/${p.repo}` : null);
  // Lucide placeholder: the text inside is shown if the icon library fails to load.
  const icon = (name, fallback = "", cls = "") => `<i data-lucide="${name}" class="ic ${cls}" aria-hidden="true">${fallback}</i>`;

  // Shared state + hooks for the animation layer
  const P = (window.Portfolio = { data: D, mode: "pending", anim: null, activeLink: null });

  const ICONS = {
    github: '<svg viewBox="0 0 24 24"><path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24"><path d="M20.4 20.5h-3.6v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9v5.7H9.3V9h3.4v1.6c.5-.9 1.6-1.9 3.4-1.9 3.6 0 4.3 2.4 4.3 5.5v6.3ZM5.3 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2ZM7.1 20.5H3.5V9h3.6v11.5ZM22.2 0H1.8C.8 0 0 .8 0 1.7v20.6c0 .9.8 1.7 1.8 1.7h20.4c1 0 1.8-.8 1.8-1.7V1.7C24 .8 23.2 0 22.2 0Z"/></svg>',
    tryhackme: '<svg viewBox="0 0 24 24"><path d="M12 1 3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5l-9-4Zm0 2.2 7 3.1V11c0 4.4-2.9 8.6-7 9.8-4.1-1.2-7-5.4-7-9.8V6.3l7-3.1Zm-1 4.8v5h2V8h-2Zm0 7v2h2v-2h-2Z"/></svg>',
    email: '<svg viewBox="0 0 24 24"><path d="M2 4h20a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm10 8.2L3.4 6H3v.5l9 6.3 9-6.3V6h-.4L12 12.2Z"/></svg>',
  };

  // ---------- RENDER ----------
  const [first, ...rest] = D.name.split(" ");
  const last = rest.join(" ");
  $("#logo-name").textContent = D.shortName.toLowerCase();
  $("#hero-tagline").textContent = D.tagline;
  $("#footer-name").textContent = D.shortName;
  $("#year").textContent = new Date().getFullYear();
  $("#email-btn").href = `mailto:${D.email}`;
  if (D.resumeUrl) Object.assign($("#resume-btn"), { href: D.resumeUrl, hidden: false, download: "" });

  // Hero name: each line sits in an overflow mask so it can be revealed.
  const heroName = $("#hero-name");
  heroName.setAttribute("aria-label", D.name);
  heroName.innerHTML = `<span class="line" aria-hidden="true"><span class="line-in first">${esc(first)}</span></span><span class="line" aria-hidden="true"><span class="line-in last">${esc(last)}</span></span>`;
  $("#typed").textContent = D.roles[0];

  const socialsHTML = [
    ["github", D.links.github, "GitHub", ICONS.github],
    ["linkedin", D.links.linkedin, "LinkedIn", ICONS.linkedin],
    ["tryhackme", D.links.tryhackme, "TryHackMe", ICONS.tryhackme],
    ["email", `mailto:${D.email}`, "Email", icon("mail", ICONS.email)],
  ]
    .map(([k, href, label, svg]) => `<a class="social" href="${esc(href)}" ${k !== "email" ? 'target="_blank" rel="noopener"' : ""} aria-label="${label}" title="${label}">${svg}</a>`)
    .join("");
  $("#hero-socials").innerHTML = socialsHTML;
  $("#contact-socials").innerHTML = socialsHTML;

  $("#stats").innerHTML = D.stats
    .map((s) => `<div class="stat"><div class="stat-value">${esc(s.prefix || "")}<span class="hl" data-count="${s.value}">${s.value}</span>${esc(s.suffix || "")}</div><div class="stat-label">${esc(s.label)}</div></div>`)
    .join("");

  $("#about-text").innerHTML =
    D.about.map((p) => `<p>${esc(p)}</p>`).join("") +
    (D.currently?.length
      ? `<div class="now"><h3 class="mono"><span class="dot" aria-hidden="true"></span> currently</h3><ul>${D.currently.map((c) => `<li>${esc(c)}</li>`).join("")}</ul></div>`
      : "");
  if (D.photo) {
    // Portrait shows as ASCII art generated from the photo; hover, focus or tap reveals the photo.
    const fig = $("#portrait");
    fig.innerHTML = `<button type="button" class="portrait-btn" aria-pressed="false" aria-label="Show photo of ${esc(D.name)} (currently ASCII art)">
        <img src="${esc(D.photo)}" alt="Photo of ${esc(D.name)}" width="512" height="640" decoding="async" />
        <pre class="ascii mono" aria-hidden="true"></pre>
        <span class="portrait-hint mono" aria-hidden="true"><span class="ph-ascii">hover to decrypt</span><span class="ph-photo">ascii mode</span></span>
      </button>`;
    fig.hidden = false;
    const btn = $(".portrait-btn", fig), img = $("img", fig), pre = $(".ascii", fig);
    if (!finePointer) $(".ph-ascii", fig).textContent = "tap to decrypt";
    btn.addEventListener("click", () => {
      const on = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", on);
      btn.setAttribute("aria-label", on ? `Show ${D.name} as ASCII art (currently photo)` : `Show photo of ${D.name} (currently ASCII art)`);
    });
    const build = () => {
      const art = asciiFrom(img, D.asciiCols || 52);
      fitAscii(pre, btn, art.cols);
      if (reduceMotion) { pre.textContent = art.text; return; }
      // scramble in, then settle top-to-bottom when it scrolls into view
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const lines = art.text.split("\n"), glyphs = "01<>/\\#*+=-:.";
        const t0 = performance.now(), dur = 1400;
        const tick = (t) => {
          const p = Math.min(1, (t - t0) / dur);
          const settled = Math.floor(p * lines.length * 1.15);
          pre.textContent = lines.map((ln, i) => (i < settled ? ln : ln.replace(/[^ ]/g, () => glyphs[(Math.random() * glyphs.length) | 0]))).join("\n");
          if (p < 1) requestAnimationFrame(tick); else pre.textContent = art.text;
        };
        requestAnimationFrame(tick);
      }, { threshold: 0.25 });
      io.observe(btn);
    };
    img.complete && img.naturalWidth ? build() : img.addEventListener("load", build, { once: true });
    new ResizeObserver(() => pre.dataset.cols && fitAscii(pre, btn, +pre.dataset.cols)).observe(btn);
  }

  // Turn an image into ASCII art tuned for a portrait:
  //  - dark areas get dense glyphs (the subject reads as a solid silhouette on the dark page)
  //  - contrast is stretched on the area around the subject, with extra local contrast on the face
  //  - light sharpening brings out glasses/hairline; a soft vignette fades the background out
  function asciiFrom(image, cols) {
    const CELL = 0.5; // monospace cell is ~0.6em wide × 1.2em tall
    const rows = Math.round(cols * (image.naturalHeight / image.naturalWidth) * CELL);
    const c = document.createElement("canvas");
    c.width = cols; c.height = rows;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(image, 0, 0, cols, rows);
    const px = g.getImageData(0, 0, cols, rows).data;
    let L = new Float32Array(cols * rows);
    for (let i = 0; i < L.length; i++) L[i] = 0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2];
    const SHARP = 0.4, S = L.slice();
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
      const i = y * cols + x;
      S[i] = L[i] * (1 + 4 * SHARP) - SHARP * (L[i - 1] + L[i + 1] + L[i - cols] + L[i + cols]);
    }
    L = S;
    const smooth = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
    const vignette = (x, y) => smooth((Math.hypot((x / cols - 0.5) / 0.42, (y / rows - 0.48) / 0.55) - 0.55) / 0.5);
    const faceW = (x, y) => 0.9 * Math.max(0, 1 - Math.hypot((x / cols - 0.5) / 0.16, (y / rows - 0.27) / 0.17));
    const range = (pick, a, b) => { const v = []; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (pick(x, y)) v.push(L[y * cols + x]); v.sort((m, n) => m - n); return [v[Math.floor(v.length * a)], v[Math.floor(v.length * b)]]; };
    const [lo, hi] = range((x, y) => vignette(x, y) < 0.2, 0.04, 0.96);
    const [flo, fhi] = range((x, y) => x > 0.36 * cols && x < 0.64 * cols && y > 0.12 * rows && y < 0.42 * rows, 0.05, 0.95);
    const ramp = D.asciiRamp || " .:-=+*#%@";
    let text = "";
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const l = L[y * cols + x], w = faceW(x, y);
        let v = ((l - lo) / (hi - lo || 1)) * (1 - w) + ((l - flo) / (fhi - flo || 1)) * w;
        v = (1 - Math.min(1, Math.max(0, v))) * (1 - vignette(x, y));
        text += ramp[Math.min(ramp.length - 1, Math.floor(v * ramp.length))];
      }
      if (y < rows - 1) text += "\n";
    }
    return { text, cols, rows };
  }
  function fitAscii(pre, box, cols) {
    pre.dataset.cols = cols;
    pre.style.fontSize = (box.clientWidth / (cols * 0.6)).toFixed(2) + "px";
  }
  const profile = {
    name: D.name,
    location: D.location,
    degree: "B.Tech CSE (Cyber Security)",
    year: 3,
    cgpa: 7.7,
    focus: ["network security", "threat detection", "applied crypto"],
    status: "open_to_internships",
  };
  $("#about-json").innerHTML = JSON.stringify(profile, null, 2)
    .replace(/"([^"]+)":/g, '<span class="j-key">"$1"</span>:')
    .replace(/: "([^"]*)"/g, ': <span class="j-str">"$1"</span>')
    .replace(/(\n\s+)"([^"]*)"(,?)/g, '$1<span class="j-str">"$2"</span>$3')
    .replace(/: (\d+\.?\d*)/g, ': <span class="j-num">$1</span>');

  $("#project-grid").innerHTML = D.projects
    .map(
      (p, i) => `
      <button class="project reveal ${p.featured ? "featured" : ""}" data-cat="${p.category}" data-i="${i}" aria-label="${esc(p.name)}: ${esc(p.subtitle)}. Open details" aria-haspopup="dialog" style="transition-delay:${(i % 3) * 60}ms">
        <div class="project-top">
          <span class="p-cat cat-${p.category}">${CAT_LABEL[p.category]}</span>
          ${p.featured ? '<span class="p-star">★ featured</span>' : ""}
        </div>
        <h3>${esc(p.name)}</h3>
        <div class="p-sub">${esc(p.subtitle)}</div>
        <p class="p-sum">${esc(p.summary)}</p>
        <div class="tags">${p.stack.slice(0, 5).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
        <span class="p-more">details ${icon("arrow-right", "→")}</span>
      </button>`
    )
    .join("");

  $("#skills-list").innerHTML = D.skills
    .map((g, i) => `<div class="skill-group reveal" style="transition-delay:${i * 70}ms"><h3>${esc(g.group)}</h3><div class="chips">${g.items.map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div></div>`)
    .join("");

  $("#timeline").innerHTML =
    '<span class="tl-progress" aria-hidden="true"></span>' +
    D.timeline
      .map((t) => `<li class="tl-item reveal"><div class="tl-when">${esc(t.when)}</div><h3>${esc(t.title)}</h3><div class="tl-org">${esc(t.org)}</div><p class="tl-detail">${esc(t.detail)}</p></li>`)
      .join("");
  $("#achievements").innerHTML = D.achievements
    .map((a) => `<div class="ach reveal"><span class="ach-icon">${a.lucide ? icon(a.lucide, a.icon) : a.icon}</span><div><b>${esc(a.title)}</b><span>${esc(a.detail)}</span></div></div>`)
    .join("");
  if (D.tryhackmeBadgeId) {
    const b = $("#thm-badge");
    b.innerHTML = `<iframe src="https://tryhackme.com/api/v2/badges/public-profile?userPublicId=${encodeURIComponent(D.tryhackmeBadgeId)}" title="TryHackMe profile badge" width="329" height="88" loading="lazy" referrerpolicy="no-referrer"></iframe>`;
    b.hidden = false;
  }
  if (D.writeups?.length) {
    $("#writeup-grid").innerHTML = D.writeups
      .map((w) => `<a class="writeup reveal" href="${esc(w.url)}" target="_blank" rel="noopener">
          <div class="w-meta mono">${esc(w.platform || "")}${w.date ? " · " + esc(w.date) : ""}</div>
          <h3>${esc(w.title)}</h3>
          <p>${esc(w.summary || "")}</p>
          <div class="tags">${(w.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
          <span class="p-more">read write-up ${icon("arrow-right", "→")}</span></a>`)
      .join("");
    $("#writeups").hidden = false;
    $('a[href="#writeups"]').parentElement.hidden = false;
  }
  // Number visible section titles in order (01., 02., …)
  $$("main section[id]:not([hidden]) .section-title .num").forEach((n, i) => (n.textContent = String(i + 1).padStart(2, "0") + "."));

  $("#certs").innerHTML = D.certifications.map((c) => `<li class="cert reveal">${icon("badge-check", "✓")}<span>${esc(c)}</span></li>`).join("");

  // ---------- ANIMATED NETWORK BACKGROUND (always on) ----------
  (function network() {
    const cv = $("#net-bg");
    const ctx = cv.getContext("2d");
    let w, h, nodes, dpr, rafId = 0;
    const mouse = { x: -9999, y: -9999 };
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cv.width = innerWidth * dpr;
      h = cv.height = innerHeight * dpr;
      const count = Math.min(90, Math.floor((innerWidth * innerHeight) / 16000));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.25 * dpr, vy: (Math.random() - 0.5) * 0.25 * dpr,
        r: (Math.random() * 1.4 + 0.6) * dpr,
      }));
    };
    const link = 130;
    // Colors follow the theme (set by applyTheme below).
    const NET = { dark: { line: "60,240,160", alpha: 0.18, node: "rgba(120,220,255,0.55)" }, light: { line: "15,118,110", alpha: 0.22, node: "rgba(3,105,161,0.45)" } };
    let col = NET[root.dataset.theme] || NET.dark;
    P.setNetTheme = (t) => (col = NET[t] || NET.dark);
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const L = link * dpr;
      for (const n of nodes) {
        if (!reduceMotion) { n.x += n.vx; n.y += n.vy; }
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;
        const dx = n.x - mouse.x, dy = n.y - mouse.y, md = Math.hypot(dx, dy);
        if (md < 160 * dpr && md > 0) { n.x += (dx / md) * 0.6; n.y += (dy / md) * 0.6; }
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < L) {
            ctx.strokeStyle = `rgba(${col.line},${(1 - d / L) * col.alpha})`;
            ctx.lineWidth = dpr * 0.8;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        const n = nodes[i];
        ctx.fillStyle = col.node;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
      }
      rafId = requestAnimationFrame(draw);
    };
    // Pause the loop while the tab is hidden.
    document.addEventListener("visibilitychange", () => {
      cancelAnimationFrame(rafId);
      if (!document.hidden) rafId = requestAnimationFrame(draw);
    });
    addEventListener("resize", resize);
    addEventListener("mousemove", (e) => { mouse.x = e.clientX * dpr; mouse.y = e.clientY * dpr; }, { passive: true });
    document.addEventListener("mouseleave", () => { mouse.x = mouse.y = -9999; });
    resize(); draw();
  })();

  // ---------- NAV ----------
  const nav = $("#nav");
  addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 30), { passive: true });
  const menuBtn = $(".menu-btn"), links = $(".nav-links");
  menuBtn.addEventListener("click", () => { const o = links.classList.toggle("open"); menuBtn.setAttribute("aria-expanded", o); menuBtn.setAttribute("aria-label", o ? "Close menu" : "Open menu"); });
  $$(".nav-links a").forEach((a) => a.addEventListener("click", () => { links.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }));
  const sectionObs = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      $$(".nav-links a").forEach((a) => {
        const on = a.getAttribute("href") === "#" + e.target.id;
        a.classList.toggle("active", on);
        if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
        if (on) P.activeLink = a;
      });
      P.anim?.navActive?.(P.activeLink);
    }),
    { rootMargin: "-45% 0px -50% 0px" }
  );
  $$("main section[id]").forEach((s) => sectionObs.observe(s));

  // ---------- THEME (light / dark) ----------
  const themeBtn = $("#theme-btn");
  const metaTheme = $('meta[name="theme-color"]');
  function applyTheme(t, animate) {
    if (animate) {
      root.classList.add("theme-anim");
      clearTimeout(applyTheme._h);
      applyTheme._h = setTimeout(() => root.classList.remove("theme-anim"), 400);
    }
    root.dataset.theme = t;
    metaTheme.setAttribute("content", t === "light" ? "#f5f7fa" : "#07090d");
    themeBtn.setAttribute("aria-label", t === "light" ? "Switch to dark theme" : "Switch to light theme");
    themeBtn.setAttribute("aria-pressed", t === "light");
    P.setNetTheme?.(t);
    P.anim?.themeChanged?.(t);
  }
  P.applyTheme = applyTheme;
  applyTheme(root.dataset.theme || "dark", false);
  themeBtn.addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    try { localStorage.setItem("theme", next); } catch {}
    applyTheme(next, true);
  });
  // Follow the device setting until the visitor picks a theme themselves.
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", (e) => {
    let saved = null;
    try { saved = localStorage.getItem("theme"); } catch {}
    if (!saved) applyTheme(e.matches ? "light" : "dark", true);
  });

  // ---------- PROJECTS: spotlight, filter, modal ----------
  const cards = $$(".project");
  cards.forEach((card) => {
    // Cursor spotlight is a CSS variable, so it runs in every mode.
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", e.clientX - r.left + "px");
      card.style.setProperty("--my", e.clientY - r.top + "px");
    });
    card.addEventListener("click", () => openProject(+card.dataset.i));
  });

  const applyFilter = (f) => cards.forEach((card) => card.classList.toggle("hide", !(f === "all" || card.dataset.cat === f)));
  $$(".filter").forEach((btn) =>
    btn.addEventListener("click", () => {
      $$(".filter").forEach((b) => { b.classList.toggle("active", b === btn); b.setAttribute("aria-pressed", b === btn); });
      const f = btn.dataset.filter;
      const n = f === "all" ? cards.length : cards.filter((c) => c.dataset.cat === f).length;
      $("#filter-status").textContent = `Showing ${n} ${f === "all" ? "" : btn.textContent + " "}project${n === 1 ? "" : "s"}`;
      if (P.anim?.filter) return P.anim.filter(cards, () => applyFilter(f));
      applyFilter(f);
      // fallback: re-run the CSS reveal on the cards that are now shown
      cards.forEach((card) => {
        if (card.classList.contains("hide")) return;
        card.classList.remove("in");
        requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add("in")));
      });
    })
  );

  const modal = $("#modal");
  function openProject(i) {
    const p = D.projects[i];
    const url = repoUrl(p);
    $("#modal-body").innerHTML = `
      <span class="p-cat cat-${p.category}">${CAT_LABEL[p.category]}</span>
      <h3 id="modal-title">${esc(p.name)}</h3>
      <div class="p-sub">${esc(p.subtitle)}</div>
      <p class="p-sum">${esc(p.summary)}</p>
      ${(p.images || []).map((im) => `<figure class="shot"><img src="${esc(im.src)}" alt="${esc(im.alt || p.name)}" loading="lazy" decoding="async" /></figure>`).join("")}
      <ul>${p.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      ${p.results?.length ? `<h4 class="mono results-h">results</h4><ul class="results">${p.results.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      <div class="tags">${p.stack.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
      ${url ? `<a class="btn btn-primary" href="${esc(url)}" target="_blank" rel="noopener">${ICONS.github.replace("<svg", '<svg width="18" height="18" fill="currentColor"')} View on GitHub</a>` : ""}`;
    if (!modal.open) modal.showModal();
    P.anim?.modalOpen?.(modal);
  }
  function closeModal() {
    if (!modal.open) return;
    if (P.anim?.modalClose) P.anim.modalClose(modal, () => modal.close());
    else modal.close();
  }
  P.openProject = openProject;
  P.closeModal = closeModal;
  $(".modal-close").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  modal.addEventListener("cancel", (e) => { e.preventDefault(); closeModal(); }); // Esc key
  modal.addEventListener("close", () => P.anim?.modalClosed?.());

  // ---------- COPY EMAIL ----------
  const toast = (msg) => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 1800); };
  $("#copy-email").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(D.email); toast("email copied ✓"); }
    catch { toast(D.email); }
  });

  // ---------- TERMINAL ----------
  const out = $("#term-out"), input = $("#term-input"), body = $("#term-body"), term = $("#term");
  const hist = []; let hIdx = 0;
  let hintLevel = 0;
  const FLAG_SHA256 = "525d1031416bcafcc5af67b8a8efc547342d3ff613d2b08f16135dc2d0cc5e00";
  const print = (html, cls = "t-out") => {
    const d = document.createElement("div"); d.className = cls; d.innerHTML = html; out.appendChild(d);
    body.scrollTop = body.scrollHeight;
    P.anim?.termLine?.(d);
  };
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const link = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a>`;

  const commands = {
    help: () => [
      "available commands:",
      "  <span class='t-hl'>whoami</span>         who am I",
      "  <span class='t-hl'>projects</span>       list my projects",
      "  <span class='t-hl'>open</span> &lt;name&gt;    show project details (e.g. open netscope)",
      "  <span class='t-hl'>skills</span>         my toolkit",
      "  <span class='t-hl'>education</span>      where I study",
      "  <span class='t-hl'>achievements</span>   CTFs & rankings",
      "  <span class='t-hl'>contact</span>        how to reach me",
      "  <span class='t-hl'>socials</span>        GitHub, LinkedIn, TryHackMe",
      "  <span class='t-hl'>now</span>            what I'm working on",
      "  <span class='t-hl'>resume</span>         download my résumé",
      "  <span class='t-hl'>writeups</span>       CTF write-ups",
      "  <span class='t-hl'>theme</span> [light|dark]  switch colors",
      "  <span class='t-hl'>ctf</span>            a tiny challenge for you 🏁",
      "  <span class='t-hl'>byte</span>           show or hide my sentry bot",
      "  <span class='t-hl'>clear</span>          clear the screen",
    ].join("\n"),
    whoami: () => `${esc(D.name)}\n${esc(D.tagline)}`,
    projects: () => D.projects.map((p, _, all) => `  <span class='t-hl'>${esc(slug(p.name).padEnd(Math.max(...all.map((q) => slug(q.name).length)) + 3))}</span>${esc(p.subtitle)}`).join("\n") + "\n\ntype <span class='t-hl'>open &lt;name&gt;</span> for details",
    open: (arg) => {
      if (!arg) return "<span class='t-err'>usage: open &lt;project&gt;</span>";
      const i = D.projects.findIndex((p) => slug(p.name).startsWith(slug(arg)));
      if (i < 0) return `<span class='t-err'>open: ${esc(arg)}: no such project</span>`;
      const p = D.projects[i], url = repoUrl(p);
      setTimeout(() => openProject(i), 300);
      return `opening <span class='t-hl'>${esc(p.name)}</span>…${url ? "\nrepo: " + link(url, url) : ""}`;
    },
    skills: () => D.skills.map((g) => `<span class='t-hl'>${esc(g.group)}</span>\n  ${g.items.map(esc).join(", ")}`).join("\n"),
    education: () => D.timeline.filter((t) => /tech|school/i.test(t.title)).map((t) => `<span class='t-hl'>${esc(t.title)}</span> · ${esc(t.org)}\n  ${esc(t.when)} · ${esc(t.detail)}`).join("\n"),
    achievements: () => D.achievements.map((a) => `${a.icon}  ${esc(a.title)} (${esc(a.detail)})`).join("\n"),
    contact: () => `email: <a href="mailto:${esc(D.email)}">${esc(D.email)}</a>\nlocation: ${esc(D.location)}`,
    socials: () => Object.entries(D.links).map(([k, v]) => `${k.padEnd(10)} ${link(v, v)}`).join("\n"),
    ls: () => "about.txt  projects/  skills.md  resume.pdf  secrets.txt",
    cat: (arg) => (arg === "secrets.txt" ? "<span class='t-err'>cat: secrets.txt: Permission denied</span>  (nice try 😉)" : arg === "about.txt" ? commands.whoami() : "<span class='t-err'>cat: try `cat about.txt`</span>"),
    sudo: () => "<span class='t-err'>guest is not in the sudoers file. This incident will be reported.</span>",
    nmap: () => "Starting Nmap…\nPORT     STATE  SERVICE\n22/tcp   closed ssh\n443/tcp  open   portfolio\n1337/tcp open   curiosity\n\nHost seems friendly. Try <span class='t-hl'>contact</span>.",
    hack: () => "Access granted… just kidding. Ethical hackers only here 🛡️",
    date: () => new Date().toString(),
    echo: (arg) => esc(arg || ""),
    clear: () => { out.innerHTML = ""; return null; },
    byte: () => (P.byte ? (P.byte.toggle() ? "Byte is back on watch." : "Byte is hidden. Type <span class='t-hl'>byte</span> to bring it back.") : "Byte is offline."),
    now: () => (D.currently || []).map((c) => `  <span class='t-hl'>▹</span> ${esc(c)}`).join("\n") || "nothing listed yet",
    resume: () => {
      if (!D.resumeUrl) return "résumé PDF coming soon. Meanwhile: <span class='t-hl'>contact</span>";
      const a = document.createElement("a"); a.href = D.resumeUrl; a.download = ""; document.body.appendChild(a); a.click(); a.remove();
      return `downloading ${link(D.resumeUrl, D.resumeUrl)}…`;
    },
    writeups: () => (D.writeups?.length ? D.writeups.map((w) => `  ${link(w.url, w.title)}  <span class='t-hl'>${esc(w.platform || "")}</span>`).join("\n") : "write-ups are on the way. Try <span class='t-hl'>ctf</span> in the meantime"),
    theme: (arg) => {
      const t = arg === "light" || arg === "dark" ? arg : root.dataset.theme === "light" ? "dark" : "light";
      try { localStorage.setItem("theme", t); } catch {}
      applyTheme(t, true);
      return `theme set to <span class='t-hl'>${t}</span>`;
    },
    ctf: () => [
      "<span class='t-hl'>🏁 mini-CTF: recon</span>",
      "A flag in the format <span class='t-hl'>flag{...}</span> is hidden on this site.",
      "It's been encoded twice. Find it, decode it, then:",
      "  <span class='t-hl'>submit flag{...}</span>",
      "Stuck? <span class='t-hl'>hint</span> (3 levels)",
    ].join("\n"),
    hint: () => {
      const hints = ["Every recon starts with view-source.", "The blob ending in '=' is base64.", "After base64 you'll see text that looks shifted: ROT13."];
      const h = hints[Math.min(hintLevel++, hints.length - 1)];
      return `hint ${Math.min(hintLevel, 3)}/3: ${h}`;
    },
    submit: async (arg) => {
      if (!arg) return "<span class='t-err'>usage: submit flag{...}</span>";
      // Only the SHA-256 of the flag ships with the site, not the flag itself.
      try {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(arg.trim()));
        const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
        return hex === FLAG_SHA256
          ? "<span class='t-hl'>✔ correct!</span> Nice recon. You'd fit right in on a CTF team. Tell me you solved it: <span class='t-hl'>contact</span>"
          : "<span class='t-err'>✘ not quite.</span> Try <span class='t-hl'>hint</span>.";
      } catch { return "<span class='t-err'>this browser can't check flags (needs HTTPS)</span>"; }
    },
  };

  const run = (raw) => {
    const line = raw.trim();
    print(`<span class="t-user">guest@harshith</span>:<span class="t-path">~</span>$ <span class="t-cmd">${esc(line)}</span>`, "t-out");
    if (!line) return;
    hist.push(line); hIdx = hist.length;
    const [cmd, ...args] = line.split(/\s+/);
    const fn = commands[cmd.toLowerCase()];
    const res = fn ? fn(args.join(" ")) : `<span class='t-err'>command not found: ${esc(cmd)}</span>. type <span class='t-hl'>help</span>`;
    // byte.js listens for this to react to what was typed
    const tell = (r) => document.dispatchEvent(new CustomEvent("portfolio:term", { detail: { cmd: cmd.toLowerCase(), known: !!fn, output: typeof r === "string" ? r : "" } }));
    if (res instanceof Promise) res.then((r) => { if (r !== null) print(r); tell(r); });
    else { if (res !== null) print(res); tell(res); }
  };

  print(`Welcome to <span class='t-hl'>harshith-os v1.0</span> 🛡️\nType <span class='t-hl'>help</span> to see what you can do.`);
  $("#term-form").addEventListener("submit", (e) => { e.preventDefault(); run(input.value); input.value = ""; syncCursor(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && hIdx > 0) { input.value = hist[--hIdx]; e.preventDefault(); }
    else if (e.key === "ArrowDown") { hIdx = Math.min(hist.length, hIdx + 1); input.value = hist[hIdx] || ""; e.preventDefault(); }
    else if (e.key === "Tab") {
      e.preventDefault();
      const v = input.value;
      const [c, a] = v.split(/\s+/);
      if (v.includes(" ") && c === "open") {
        const m = D.projects.map((p) => slug(p.name)).find((s) => s.startsWith(slug(a || "")));
        if (m) input.value = `open ${m}`;
      } else {
        const m = Object.keys(commands).find((k) => k.startsWith(v));
        if (m) input.value = m + " ";
      }
    } else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); out.innerHTML = ""; }
    requestAnimationFrame(syncCursor);
  });
  body.addEventListener("click", () => { if (!getSelection().toString()) input.focus({ preventScroll: true }); });

  // Block cursor that follows the caret (monospace, so 1 char = 1ch).
  const cursor = $("#term-cursor");
  let typingTimer;
  function syncCursor() {
    const pos = input.selectionStart ?? input.value.length;
    cursor.style.transform = `translate(calc(${pos}ch - ${input.scrollLeft}px), -50%)`;
  }
  term.classList.add("has-cursor");
  input.addEventListener("input", () => {
    syncCursor();
    cursor.classList.add("typing"); // hold solid while typing, blink when idle
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => cursor.classList.remove("typing"), 500);
  });
  ["keyup", "click", "select", "focus", "scroll"].forEach((ev) => input.addEventListener(ev, syncCursor));
  syncCursor();

  // ---------- CONTACT FORM (Formspree; hidden until formspreeId is set) ----------
  if (D.formspreeId) {
    const form = $("#contact-form"), status = $(".cf-status", form);
    form.hidden = false;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { status.textContent = "Please fill in your name, a valid email and a message."; form.reportValidity(); return; }
      const btn = $("button[type=submit]", form);
      btn.disabled = true; status.textContent = "sending…";
      try {
        const r = await fetch(`https://formspree.io/f/${encodeURIComponent(D.formspreeId)}`, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        if (!r.ok) {
          // Formspree explains rejected fields, e.g. { errors: [{ field: "email", message: "should be an email" }] }
          const data = await r.json().catch(() => ({}));
          const errs = data.errors || [];
          $$("[name]", form).forEach((el) => el.removeAttribute("aria-invalid"));
          errs.forEach((er) => er.field && form.elements[er.field]?.setAttribute("aria-invalid", "true"));
          if (errs.length) { status.textContent = errs.map((er) => (er.field ? `${er.field}: ` : "") + er.message).join(" · "); return; }
          throw new Error(r.status);
        }
        form.reset(); status.textContent = "✔ Message sent. I'll get back to you soon.";
        document.dispatchEvent(new CustomEvent("portfolio:sent"));
      } catch {
        status.textContent = `Couldn't send right now. Email me at ${D.email}.`;
      } finally { btn.disabled = false; }
    });
  }

  // ============================================================
  //  MODE SWITCH: animation layer or built-in fallback
  // ============================================================
  P.enhance = (api) => {
    if (P.mode !== "pending") return false;
    P.mode = "gsap";
    P.anim = api;
    root.classList.add("gsap");
    root.classList.remove("anim-pending");
    return true;
  };

  P.runFallback = () => {
    if (P.mode !== "pending") return;
    P.mode = "fallback";
    root.classList.add("fallback");
    root.classList.remove("anim-pending");

    // Hero: decrypt the name, then loop the roles.
    const lines = $$(".hero-name .line-in");
    const finals = lines.map((l) => l.textContent);
    if (!reduceMotion) {
      const glyphs = "!<>-_\\/[]{}=+*^?#01ABCDEF";
      const total = finals.join(" ").length;
      let frame = 0;
      const tick = () => {
        const revealed = Math.floor(frame / 2);
        let offset = 0;
        lines.forEach((l, li) => {
          const t = finals[li];
          l.textContent = t.split("").map((c, i) => (offset + i < revealed || c === " " ? c : glyphs[(Math.random() * glyphs.length) | 0])).join("");
          offset += t.length + 1;
        });
        frame++;
        if (revealed < total) requestAnimationFrame(tick);
        else lines.forEach((l, i) => (l.textContent = finals[i]));
      };
      setTimeout(tick, 250);

      const el = $("#typed");
      let r = 0, c = D.roles[0].length, deleting = true;
      const step = () => {
        const word = D.roles[r];
        el.textContent = word.slice(0, c);
        if (!deleting && c === word.length) { deleting = true; return setTimeout(step, 1600); }
        if (deleting && c === 0) { deleting = false; r = (r + 1) % D.roles.length; }
        c += deleting ? -1 : 1;
        setTimeout(step, deleting ? 35 : 70);
      };
      setTimeout(step, 2400);
    }

    // Scroll reveals
    const revealObs = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); revealObs.unobserve(e.target); } }),
      { threshold: 0.12 }
    );
    $$(".reveal").forEach((el) => revealObs.observe(el));

    // Counters
    const countObs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target, end = +el.dataset.count, t0 = performance.now(), dur = 1400;
        const step = (t) => {
          const p = Math.min(1, (t - t0) / dur);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        };
        if (!reduceMotion) { el.textContent = "0"; requestAnimationFrame(step); }
        countObs.unobserve(el);
      });
    });
    $$("[data-count]").forEach((el) => countObs.observe(el));

    // Card tilt + cursor glow (mouse only)
    if (finePointer && !reduceMotion) {
      cards.forEach((card) => {
        card.addEventListener("mousemove", (e) => {
          const r = card.getBoundingClientRect();
          const x = e.clientX - r.left, y = e.clientY - r.top;
          card.style.transform = `perspective(900px) rotateX(${(y / r.height - 0.5) * -6}deg) rotateY(${(x / r.width - 0.5) * 6}deg) translateY(-4px)`;
        });
        card.addEventListener("mouseleave", () => (card.style.transform = ""));
      });
      const glow = $(".cursor-glow");
      addEventListener("mousemove", (e) => { glow.style.left = e.clientX + "px"; glow.style.top = e.clientY + "px"; }, { passive: true });
    }
  };

  // Safety net: if the animation layer never reports back, use the fallback.
  setTimeout(() => P.mode === "pending" && P.runFallback(), 3000);
})();
