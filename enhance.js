// ============================================================
//  enhance.js: optional animation layer (ES module, no build step)
//
//  Loads pinned libraries, self-hosted in /vendor:
//    GSAP 3.13.0 (+ ScrollTrigger, Flip)  animation engine
//    Lenis 1.3.4                          smooth scrolling
//    Lucide 0.469.0                       icons (only the ones used)
//    Three.js 0.170.0                     hero 3D network (desktop only, lazy)
//
//  If GSAP can't load within the time limit, or the visitor prefers
//  reduced motion, main.js's built-in effects run instead, and every
//  feature (filters, popups, terminal, nav) keeps working.
// ============================================================

const P = window.Portfolio;
const VENDOR = "./vendor/"; // self-hosted copies of the pinned versions below
const V = { gsap: "3.13.0", lenis: "1.3.4", lucide: "0.469.0", three: "0.170.0" };
const LOAD_TIMEOUT = 2500;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- loaders ----------
function loadScript(src, integrity) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = false; // keep execution order (gsap before its plugins)
    s.crossOrigin = "anonymous";
    if (integrity) s.integrity = integrity;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`failed to load ${src}`));
    document.head.appendChild(s);
  });
}
const timeout = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms));

// Lucide: import createElement + only the icons on the page (~0.5 KB each).
let iconNodes = {};
let createIconEl = null;
async function loadIcons() {
  const base = `${VENDOR}lucide/`;
  const names = [...new Set($$("i[data-lucide]").map((el) => el.dataset.lucide))];
  const [ce, ...mods] = await Promise.all([import(`${base}createElement.js`), ...names.map((n) => import(`${base}icons/${n}.js`))]);
  createIconEl = ce.default;
  names.forEach((n, i) => (iconNodes[n] = mods[i].default));
  renderIcons(document);
}
function renderIcons(scope) {
  if (!createIconEl) return;
  $$("i[data-lucide]", scope).forEach((el) => {
    const node = iconNodes[el.dataset.lucide];
    if (!node) return;
    const svg = createIconEl(node);
    svg.setAttribute("class", `lucide lucide-${el.dataset.lucide} ${el.className}`.trim());
    svg.setAttribute("aria-hidden", "true");
    el.replaceWith(svg);
  });
}
P.renderIcons = renderIcons;

// Icons don't depend on motion settings or on GSAP.
loadIcons().catch((err) => console.info("[portfolio] icons unavailable, using text fallbacks:", err.message));

// ---------- boot ----------
if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
  P.runFallback(); // static, no animation libraries downloaded
} else {
  const core = Promise.all([
    loadScript(`${VENDOR}gsap.min.js`, "sha384-HOvlOYPIs/zjoIkWUGXkVmXsjr8GuZLV+Q+rcPwmJOVZVpvTSXQChiN4t9Euv9Vc"),
    loadScript(`${VENDOR}ScrollTrigger.min.js`, "sha384-P8VzCVnT9NBUkMrpcIZrJbA7EBjJvh/fJS6PmP+4nLIM284DtsImIv8D0fFjIkeh"),
  ]);
  // Optional extras: the site animates without them.
  const extras = Promise.all([
    loadScript(`${VENDOR}Flip.min.js`, "sha384-lg3+EgIwmxYq9YD4ix279pdUEasqmOS17fF+2mI/NEg6JHkawYaWYpJ6nKZenPOy").catch(() => null),
    loadScript(`${VENDOR}lenis.min.js`, "sha384-FKTX0CNJ8ngN1oGMBReVu7mvjTJyjFiD5etb1NKnYxc+8eFI2O0KWnksTN+oTFcu").catch(() => null),
  ]);
  Promise.race([Promise.all([core, extras]), timeout(LOAD_TIMEOUT)])
    .then(() => {
      if (!window.gsap || !window.ScrollTrigger) throw new Error("GSAP globals missing");
      init();
    })
    .catch((err) => {
      console.info("[portfolio] animation libraries unavailable, using built-in effects:", err.message);
      P.runFallback();
    });
}

// ============================================================
function init() {
  if (P.mode !== "pending") return; // fallback already took over
  const { gsap, ScrollTrigger } = window;
  const Flip = window.Flip || null;
  const D = P.data;
  gsap.registerPlugin(ScrollTrigger, ...(Flip ? [Flip] : []));
  gsap.defaults({ ease: "power3.out" });

  const ac = new AbortController(); // removes every listener added here on teardown
  const on = (target, type, fn, opts = {}) => target.addEventListener(type, fn, { ...opts, signal: ac.signal });

  // ---------- Lenis smooth scrolling ----------
  let lenis = null;
  let lenisRaf = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    lenisRaf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(lenisRaf);
    gsap.ticker.lagSmoothing(0);

    // In-page links scroll smoothly, offset below the fixed nav.
    on(document, "click", (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href");
      const target = id === "#top" || id === "#" ? 0 : document.querySelector(id);
      if (target === null) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: target === 0 ? 0 : -72, duration: 1.2 });
      history.pushState(null, "", id === "#" ? "#top" : id);
    });
  }

  // ---------- hooks main.js calls ----------
  let navIndicatorMove = null;
  let globeSetTheme = null;
  let revealAllCards = () => {};
  let flipping = null;
  // Reveal whatever is already on screen (ScrollTrigger skips onEnter for
  // triggers that are already active when the browser restores the scroll).
  const revealers = [];
  const revealOnScreen = () => revealers.forEach((fn) => fn());

  const api = {
    navActive: (a) => navIndicatorMove?.(a),

    filter(cards, apply) {
      revealAllCards();
      gsap.set(cards, { rotationX: 0, rotationY: 0, y: 0 }); // drop any tilt before measuring
      if (!Flip) {
        apply();
        const shown = cards.filter((c) => !c.classList.contains("hide"));
        gsap.fromTo(shown, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.04, onComplete: () => ScrollTrigger.refresh() });
        return;
      }
      flipping?.progress(1); // finish any running filter so rapid clicks stay clean
      const state = Flip.getState(cards, { props: "opacity" });
      apply();
      flipping = Flip.from(state, {
        duration: 0.55,
        ease: "power2.inOut",
        absolute: true,
        onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 0.45, delay: 0.12, stagger: 0.04 }),
        onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.92, duration: 0.3, ease: "power2.in" }),
        onComplete: () => { flipping = null; ScrollTrigger.refresh(); },
      });
    },

    modalOpen(m) {
      lenis?.stop();
      gsap.killTweensOf(m);
      gsap.fromTo(m, { autoAlpha: 0, y: 28, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.45 });
      gsap.from($$("#modal-body > :not(ul), #modal-body li", m), { y: 12, autoAlpha: 0, duration: 0.4, stagger: 0.035, delay: 0.08, ease: "power2.out" });
    },
    modalClose(m, done) {
      gsap.killTweensOf(m);
      gsap.to(m, {
        autoAlpha: 0, y: 16, scale: 0.97, duration: 0.22, ease: "power2.in",
        onComplete: () => { done(); gsap.set(m, { clearProps: "opacity,visibility,transform" }); },
      });
    },
    modalClosed: () => lenis?.start(),

    themeChanged: (t) => globeSetTheme?.(t),

    termLine: (el) => gsap.from(el, { autoAlpha: 0, y: 6, duration: 0.28, ease: "power1.out" }),
  };

  // ---------- animations, scoped so they revert cleanly ----------
  // Switch CSS into GSAP mode first: from() tweens read their end state
  // from the current styles, so .reveal must already be opacity 1.
  document.documentElement.classList.add("gsap");
  const mm = gsap.matchMedia();

  // A) Core motion: hero, reveals, counters, timeline, terminal
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    heroIntro();
    typingLoop();
    scrollReveals();
    const stopNav = floatingNav();
    return () => {
      stopNav();
      // put final text back when these animations are reverted
      $("#typed").textContent = D.roles[0];
      $$(".hero-name .line-in").forEach((l, i) => (l.textContent = i === 0 ? D.name.split(" ")[0] : D.name.split(" ").slice(1).join(" ")));
      $$("[data-count]").forEach((el) => (el.textContent = el.dataset.count));
      $$(".tl-item").forEach((el) => el.classList.remove("lit"));
      revealAllCards = () => {};
    };
  });

  // B) Pointer effects: tilt, cursor glow, hero parallax (mouse/trackpad only)
  mm.add("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)", () => {
    const local = new AbortController();
    pointerEffects(local.signal);
    const stopGlow = glowingCards(local.signal);
    const stopEver = evervault(local.signal);
    return () => { local.abort(); stopGlow(); stopEver(); };
  });

  // E) 3D sections and the project card stack (tablet/desktop, motion allowed)
  mm.add("(prefers-reduced-motion: no-preference) and (min-width: 721px)", () => {
    tiltSections();
    cardStack();
  });

  // C) Sliding nav indicator (desktop nav layout only)
  mm.add("(min-width: 721px)", () => {
    const local = new AbortController();
    navIndicator(local.signal);
    return () => { local.abort(); navIndicatorMove = null; $(".nav-indicator")?.remove(); };
  });

  // D) Three.js hero visual (wide screens, motion allowed, loaded lazily)
  mm.add("(prefers-reduced-motion: no-preference) and (min-width: 900px)", () => {
    let dispose = null;
    let cancelled = false;
    const start = setTimeout(async () => {
      try {
        const [THREE, { createDataShield }] = await Promise.all([import(`${VENDOR}three.module.min.js`), import(`./hero3d.js${new URL(import.meta.url).search}`)]);
        if (cancelled) return;
        // 3D journey: the data shield lives behind the whole page and the
        // camera moves around it as you scroll, section by section.
        const host = document.createElement("div");
        host.className = "scene3d";
        host.setAttribute("aria-hidden", "true");
        $("#net-bg").after(host);
        const journey = scrollJourney();
        dispose = createDataShield(THREE, host, gsap, document.documentElement.dataset.theme, { journey: journey.target });
        globeSetTheme = dispose?.setTheme || null;
        if (dispose) {
          document.documentElement.classList.add("has-scene3d");
          gsap.fromTo(host.querySelector("canvas"), { autoAlpha: 0, scale: 0.85 }, { autoAlpha: 1, scale: 1, duration: 1.6, ease: "power2.out" });
          const prevDispose = dispose;
          dispose = () => { prevDispose(); journey.stop(); host.remove(); document.documentElement.classList.remove("has-scene3d"); };
        } else { journey.stop(); host.remove(); }
      } catch (err) {
        console.info("[portfolio] 3D hero skipped:", err.message);
      }
    }, 700);
    return () => { cancelled = true; clearTimeout(start); dispose?.(); globeSetTheme = null; };
  });

  // ---------- pieces ----------
  function heroIntro() {
    const lines = $$(".hero-name .line-in");
    const finals = lines.map((l) => l.textContent);
    const glyphs = "!<>-_\\/[]{}=+*^?#01ABCDEF";
    const decode = { p: 0 };
    const tl = gsap.timeline({ delay: 0.15 });
    tl.from(lines, { yPercent: 115, rotate: 2.5, duration: 1.2, stagger: 0.14, ease: "expo.out" })
      .to(decode, {
        p: 1, duration: 1.3, ease: "power2.inOut",
        onUpdate: () => {
          lines.forEach((l, li) => {
            const t = finals[li];
            const shown = Math.floor(decode.p * (t.length + 4)) - li * 3;
            l.textContent = t.split("").map((c, i) => (i < shown || c === " " ? c : glyphs[(Math.random() * glyphs.length) | 0])).join("");
          });
        },
        onComplete: () => lines.forEach((l, i) => (l.textContent = finals[i])),
      }, 0)
      .from([".kicker", ".hero-role", ".hero-tagline"], { y: 18, autoAlpha: 0, duration: 0.8, stagger: 0.08 }, 0.4)
      .from([".hero-ctas", "#hero-socials"], { y: 16, autoAlpha: 0, duration: 0.7, stagger: 0.1 }, 0.65)
      .from(".stat", { y: 24, autoAlpha: 0, duration: 0.7, stagger: 0.07 }, 0.8)
      .from(".scroll-hint", { autoAlpha: 0, duration: 0.6 }, 1.3);
    if ($(".byte-hero svg")) tl.from(".byte-hero svg", { y: 40, scale: 0.85, autoAlpha: 0, duration: 1.1, ease: "back.out(1.6)" }, 0.9);
  }

  function typingLoop() {
    const el = $("#typed");
    const caret = $(".caret");
    const st = { n: 0 };
    const tl = gsap.timeline({ repeat: -1, delay: 1.1 });
    D.roles.forEach((role) => {
      const write = () => (el.textContent = role.slice(0, Math.round(st.n)));
      tl.fromTo(st, { n: 0 }, { n: role.length, duration: role.length * 0.055, ease: "none", onUpdate: write, onStart: () => caret.classList.add("solid") })
        .call(() => caret.classList.remove("solid"))
        .to({}, { duration: 1.7 })
        .to(st, { n: 0, duration: role.length * 0.025, ease: "none", onUpdate: write })
        .to({}, { duration: 0.3 });
    });
    el.textContent = "";
  }

  // Reveal a group of elements as they scroll in. Elements that never reach
  // the trigger point (end of page) are revealed when the footer shows.
  function batchReveal(targets, from, to = {}) {
    if (!targets.length) return;
    targets.forEach((t) => (t.dataset.rv = "0"));
    gsap.set(targets, { autoAlpha: 0, ...from });
    const reveal = (batch) => {
      batch = batch.filter((t) => t.dataset.rv === "0" && !t.classList.contains("hide"));
      if (!batch.length) return;
      batch.forEach((t) => (t.dataset.rv = "1"));
      // Only animate what this reveal set up, and never overwrite other
      // tweens: GSAP's "auto" overwrite treats transform parts as one group
      // and would cut the card fan-out off mid-flight.
      const rest = { x: 0, y: 0, scale: 1, rotationX: 0 };
      const props = Object.fromEntries(Object.keys(from).filter((k) => k in rest).map((k) => [k, rest[k]]));
      gsap.to(batch, { autoAlpha: 1, ...props, duration: 0.8, stagger: 0.09, overwrite: false, ...to });
    };
    revealers.push(() => reveal(targets.filter((t) => t.getBoundingClientRect().top < innerHeight * 0.9)));
    ScrollTrigger.batch(targets, { start: "top 90%", onEnter: reveal });
  }

  function scrollReveals() {
    const handled = new Set();
    const take = (sel) => $$(sel).filter((el) => !handled.has(el) && handled.add(el));

    // Section titles: slide in, then draw the rule line
    take(".section-title").forEach((title) => {
      const text = encryptedTitle(title);
      gsap.timeline({ scrollTrigger: { trigger: title, start: "top 88%", onEnter: () => text?.decode() } })
        .from(title, { x: -24, autoAlpha: 0, duration: 0.8 })
        .fromTo(title, { "--line": 0 }, { "--line": 1, duration: 0.9, ease: "power2.out" }, 0.2);
    });

    // Project cards: staggered, slight 3D lift
    const cards = take(".project");
    batchReveal(cards, { y: 40, scale: 0.97, rotationX: 8, transformPerspective: 900 }, { duration: 0.9, stagger: 0.1 });
    revealAllCards = () => {
      cards.forEach((c) => (c.dataset.rv = "1"));
      ScrollTrigger.getAll().forEach((st) => cards.includes(st.trigger) && st.kill());
      gsap.set(cards.filter((c) => !c.classList.contains("hide")), { autoAlpha: 1, y: 0, scale: 1, rotationX: 0 });
    };

    // Skills: groups rise, then chips fade in one by one
    take(".skill-group").forEach((g) => {
      const chips = $$(".chip", g);
      gsap.set(chips, { autoAlpha: 0 });
      gsap.timeline({ scrollTrigger: { trigger: g, start: "top 90%" } })
        .from(g, { y: 30, autoAlpha: 0, duration: 0.7 })
        .to(chips, { autoAlpha: 1, duration: 0.3, stagger: 0.03, ease: "none" }, 0.25);
    });

    // Timeline: progress line draws with scroll, items slide in, dots light up
    const timeline = $("#timeline");
    // Tracing beam: the line fills with scroll and a glowing head rides its tip
    const head = document.createElement("span");
    head.className = "tl-beam-head";
    head.setAttribute("aria-hidden", "true");
    timeline.appendChild(head);
    gsap.timeline({ scrollTrigger: { trigger: timeline, start: "top 75%", end: "bottom 60%", scrub: 0.6, invalidateOnRefresh: true } })
      .fromTo(".tl-progress", { scaleY: 0 }, { scaleY: 1, ease: "none" }, 0)
      .fromTo(head, { y: 0 }, { y: () => timeline.offsetHeight - 12, ease: "none" }, 0)
      .fromTo(head, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, 0);
    take(".tl-item").forEach((item) => {
      gsap.from(item, {
        x: -28, autoAlpha: 0, duration: 0.8,
        scrollTrigger: { trigger: item, start: "top 82%", onEnter: () => item.classList.add("lit") },
      });
    });

    // Achievements + certification cards
    batchReveal(take(".ach"), { x: 28 });
    batchReveal(take(".cert"), { y: 16, scale: 0.96 }, { duration: 0.6, stagger: 0.07 });

    // Terminal window boots up
    const term = $("#term");
    handled.add(term);
    gsap.from(term, { y: 36, scale: 0.98, autoAlpha: 0, duration: 0.9, scrollTrigger: { trigger: term, start: "top 88%" } });

    // Everything else marked .reveal (about, filters, contact…)
    batchReveal(take(".reveal"), { y: 28 });

    // Counters count up when the stats come into view
    $$("[data-count]").forEach((el) => {
      const end = +el.dataset.count;
      const o = { v: 0 };
      el.textContent = "0";
      gsap.to(o, {
        v: end, duration: 1.6, delay: 0.9, ease: "power2.out",
        onUpdate: () => (el.textContent = Math.round(o.v)),
        scrollTrigger: { trigger: "#stats", start: "top bottom" }, // container never moves, unlike the stat cards
      });
    });

    // Safety net for content at the very bottom of the page
    ScrollTrigger.create({
      trigger: ".footer", start: "top bottom",
      onEnter: () => gsap.to($$('[data-rv="0"]'), { autoAlpha: 1, x: 0, y: 0, scale: 1, rotationX: 0, duration: 0.6, stagger: 0.05 }),
    });
  }

  function pointerEffects(signal) {
    const opt = { signal, passive: true };

    // Project cards: smooth 3D tilt + lift
    $$(".project").forEach((card) => {
      gsap.set(card, { transformPerspective: 900 });
      const rx = gsap.quickTo(card, "rotationX", { duration: 0.5, ease: "power3" });
      const ry = gsap.quickTo(card, "rotationY", { duration: 0.5, ease: "power3" });
      const ty = gsap.quickTo(card, "y", { duration: 0.4, ease: "power3" });
      card.addEventListener("mousemove", (e) => {
        if (flipping) return;
        const r = card.getBoundingClientRect();
        rx(((e.clientY - r.top) / r.height - 0.5) * -7);
        ry(((e.clientX - r.left) / r.width - 0.5) * 7);
        ty(-5);
      }, opt);
      card.addEventListener("mouseleave", () => { rx(0); ry(0); ty(0); }, opt);
    });

    // Soft glow following the cursor
    const glow = $(".cursor-glow");
    gsap.set(glow, { left: 0, top: 0, xPercent: -50, yPercent: -50, x: -600, y: -600 });
    const gx = gsap.quickTo(glow, "x", { duration: 0.6, ease: "power3" });
    const gy = gsap.quickTo(glow, "y", { duration: 0.6, ease: "power3" });
    addEventListener("mousemove", (e) => { gx(e.clientX); gy(e.clientY); }, opt);

    // Hero content drifts a few pixels against the mouse
    const hero = $(".hero");
    const inner = $(".hero-inner");
    const hx = gsap.quickTo(inner, "x", { duration: 1, ease: "power3" });
    const hy = gsap.quickTo(inner, "y", { duration: 1, ease: "power3" });
    hero.addEventListener("mousemove", (e) => {
      hx((e.clientX / innerWidth - 0.5) * -10);
      hy((e.clientY / innerHeight - 0.5) * -8);
    }, opt);
    hero.addEventListener("mouseleave", () => { hx(0); hy(0); }, opt);
  }

  // ---------- 3D scroll journey ----------
  // One camera "pose" per stop; between stops the pose is interpolated from
  // the scroll position. gx/gy move the shield, camZ is camera distance,
  // cluster splits it into four segments, focus makes it pulse, opacity
  // keeps text readable. The hero pose is measured so the shield sits
  // right behind Byte.
  function scrollJourney() {
    const FOV = 42;
    const POSES = {
      hero:     { gx: 2.6,  gy: 0.2,  camZ: 9.5,  cluster: 0, focus: 0, opacity: 0.9 },
      projects: { gx: 0,    gy: 0,    camZ: 12,   cluster: 1, focus: 0, opacity: 0.3 },
      journey:  { gx: 3.2,  gy: 0.1,  camZ: 11,   cluster: 0, focus: 0, opacity: 0.32 },
      contact:  { gx: 0,    gy: 0.6,  camZ: 8.5,  cluster: 0, focus: 1, opacity: 0.6 },
    };
    const heroFromByte = () => {
      const b = $(".byte-hero");
      if (!b || !b.offsetWidth || document.documentElement.classList.contains("byte-off")) return;
      const r = b.getBoundingClientRect();
      const sx = r.left + r.width / 2, sy = r.top + scrollY + r.height * 0.5; // page position at scroll 0
      const halfH = POSES.hero.camZ * Math.tan((FOV / 2) * (Math.PI / 180));
      POSES.hero.gx = (sx / innerWidth * 2 - 1) * halfH * (innerWidth / innerHeight);
      POSES.hero.gy = -(sy / innerHeight * 2 - 1) * halfH + 0.25; // shield's visual centre sits below its origin
    };
    let stops = [];
    const measure = () => {
      heroFromByte();
      stops = Object.keys(POSES)
        .map((id) => [id === "hero" ? $(".hero") : document.getElementById(id), POSES[id]])
        .filter(([el]) => el && el.offsetParent !== null && !el.hidden)
        .map(([el, pose]) => ({ at: el.getBoundingClientRect().top + scrollY - innerHeight * 0.35, pose }))
        .sort((a, b) => a.at - b.at);
      if (stops.length) stops[0].at = 0;
    };
    measure();
    ScrollTrigger.addEventListener("refresh", measure);
    document.addEventListener("portfolio:byte", measure);
    const out = {};
    return {
      target() {
        const y = scrollY;
        if (!stops.length) return POSES.hero;
        const i = stops.findIndex((s) => s.at > y);
        if (i === -1) return stops[stops.length - 1].pose;
        if (i === 0) return stops[0].pose;
        const a = stops[i - 1], b = stops[i];
        const t = Math.min(1, Math.max(0, (y - a.at) / (b.at - a.at || 1)));
        const e = t * t * (3 - 2 * t);
        for (const k in a.pose) out[k] = a.pose[k] + (b.pose[k] - a.pose[k]) * e;
        return out;
      },
      stop: () => { ScrollTrigger.removeEventListener("refresh", measure); document.removeEventListener("portfolio:byte", measure); },
    };
  }

  // 3D sections: each section rises from a tilted, receding plane as it enters.
  function tiltSections() {
    $$("main > .section").forEach((sec) => {
      gsap.fromTo(sec,
        { rotationX: 12, z: -140, transformPerspective: 1400, transformOrigin: "50% 0%" },
        { rotationX: 0, z: 0, ease: "none", scrollTrigger: { trigger: sec, start: "top bottom", end: "top 40%", scrub: 0.8 } });
    });
  }

  // 3D card stack: project cards start gathered in a tilted stack in the
  // middle of the grid and fan out to their places as you scroll.
  function cardStack() {
    const grid = $("#project-grid");
    const cards = $$(".project", grid);
    if (!grid || !cards.length) return;
    const offset = (card, axis) => {
      const g = grid.getBoundingClientRect(), c = card.getBoundingClientRect();
      return axis === "x" ? (g.left + g.width / 2 - (c.left + c.width / 2)) * 0.82 : ((g.top + Math.min(g.height, innerHeight) / 2 - (c.top + c.height / 2)) * 0.82 / c.height) * 100;
    };
    gsap.timeline({ scrollTrigger: { trigger: grid, start: "top 98%", end: "top 45%", scrub: 0.8, invalidateOnRefresh: true } })
      .fromTo(cards,
        { x: (i, c) => offset(c, "x"), yPercent: (i, c) => offset(c, "y"), rotationZ: (i) => ((i % 5) - 2) * 4, z: (i) => -60 - i * 18 },
        { x: 0, yPercent: 0, rotationZ: 0, z: 0, ease: "power2.out", stagger: 0.03 });
  }

  // ---------- Effects ported from Aceternity UI (vanilla re-implementations) ----------

  // Encrypted Text: a title decodes from cipher glyphs into its real text.
  function encryptedTitle(title) {
    const node = [...title.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    if (!node) return null;
    const final = node.textContent;
    const span = document.createElement("span");
    span.className = "enc";
    span.textContent = final;
    node.replaceWith(span);
    title.setAttribute("aria-label", title.textContent.trim().replace(/\s+/g, " "));
    span.setAttribute("aria-hidden", "true");
    const glyphs = "!<>-_/[]{}=+*^?#01ABCDEFxz";
    const rnd = () => glyphs[(Math.random() * glyphs.length) | 0];
    span.textContent = final.replace(/\S/g, rnd);
    let decoded = false;
    return {
      decode() {
        if (decoded) return;
        decoded = true;
        const o = { p: 0 };
        gsap.to(o, {
          p: 1, duration: 0.9, ease: "power1.inOut",
          onUpdate: () => {
            const done = Math.floor(o.p * final.length);
            span.textContent = [...final].map((ch, i) => (i < done || ch === " " ? ch : rnd())).join("");
            span.classList.toggle("enc-live", o.p < 1);
          },
          onComplete: () => { span.textContent = final; span.classList.remove("enc-live"); },
        });
      },
    };
  }

  // Floating Navbar: slides away while scrolling down, returns on scroll up.
  function floatingNav() {
    const nav = $(".nav");
    const show = () => gsap.to(nav, { yPercent: 0, duration: 0.35, ease: "power2.out", overwrite: "auto" });
    const hide = () => gsap.to(nav, { yPercent: -110, duration: 0.35, ease: "power2.in", overwrite: "auto" });
    let hidden = false, lastY = scrollY;
    const onScroll = () => {
      const y = scrollY, dir = Math.sign(y - lastY);
      lastY = y;
      if (!dir) return;
      const keep = y < 140 || nav.matches(":focus-within") || $(".nav-links").classList.contains("open") || !!$("dialog[open]");
      const want = !keep && dir === 1;
      if (want !== hidden) { hidden = want; want ? hide() : show(); }
    };
    const onFocus = () => { if (hidden) { hidden = false; show(); } };
    addEventListener("scroll", onScroll, { passive: true });
    nav.addEventListener("focusin", onFocus);
    return () => { removeEventListener("scroll", onScroll); nav.removeEventListener("focusin", onFocus); gsap.set(nav, { clearProps: "transform" }); };
  }

  // Glowing Effect: project card borders light up on the side nearest the cursor.
  function glowingCards(signal) {
    const cards = $$(".project");
    let raf = 0, mx = -1e4, my = -1e4;
    const PROX = 140;
    const update = () => {
      raf = 0;
      for (const c of cards) {
        if (c.classList.contains("hide")) continue;
        const r = c.getBoundingClientRect();
        if (r.bottom < -PROX || r.top > innerHeight + PROX) { c.style.setProperty("--glow", 0); continue; }
        const dx = Math.max(r.left - mx, 0, mx - r.right), dy = Math.max(r.top - my, 0, my - r.bottom);
        const g = Math.max(0, 1 - Math.hypot(dx, dy) / PROX);
        c.style.setProperty("--glow", g.toFixed(3));
        if (g > 0) c.style.setProperty("--angle", ((Math.atan2(my - (r.top + r.height / 2), mx - (r.left + r.width / 2)) * 180) / Math.PI + 90).toFixed(1) + "deg");
      }
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; queue(); }, { signal, passive: true });
    addEventListener("scroll", queue, { signal, passive: true });
    document.documentElement.addEventListener("pointerleave", () => { mx = my = -1e4; queue(); }, { signal });
    return () => { cancelAnimationFrame(raf); cards.forEach((c) => { c.style.removeProperty("--glow"); c.style.removeProperty("--angle"); }); };
  }

  // Evervault Card: achievement cards reveal shifting cipher text around the cursor.
  function evervault(signal) {
    const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    const cipher = (n) => { let t = ""; for (let i = 0; i < n; i++) t += glyphs[(Math.random() * glyphs.length) | 0]; return t; };
    const layers = $$(".ach").map((card) => {
      const layer = document.createElement("span");
      layer.className = "ever";
      layer.setAttribute("aria-hidden", "true");
      card.prepend(layer);
      let raf = 0;
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--ex", e.clientX - r.left + "px");
        card.style.setProperty("--ey", e.clientY - r.top + "px");
        if (!raf) raf = requestAnimationFrame(() => { raf = 0; layer.textContent = cipher(1400); });
      }, { signal, passive: true });
      return layer;
    });
    return () => layers.forEach((l) => l.remove());
  }

  function navIndicator(signal) {
    const ul = $(".nav-links");
    const ind = document.createElement("span");
    ind.className = "nav-indicator";
    ind.setAttribute("aria-hidden", "true");
    ul.appendChild(ind);
    gsap.set(ind, { autoAlpha: 0 });
    const moveTo = (a, alpha = 1) => {
      if (!a || a.classList.contains("nav-cta")) return gsap.to(ind, { autoAlpha: 0, duration: 0.25, overwrite: true });
      gsap.to(ind, { x: a.offsetLeft, width: a.offsetWidth, autoAlpha: alpha, duration: 0.45, overwrite: true });
    };
    navIndicatorMove = moveTo;
    $$(".nav-links a:not(.nav-cta)").forEach((a) => a.addEventListener("mouseenter", () => moveTo(a, 0.45), { signal }));
    ul.addEventListener("mouseleave", () => moveTo(P.activeLink), { signal });
    addEventListener("resize", () => P.activeLink && gsap.set(ind, { x: P.activeLink.offsetLeft, width: P.activeLink.offsetWidth }), { signal, passive: true });
    moveTo(P.activeLink);
  }

  // ---------- go ----------
  if (!P.enhance(api)) { mm.revert(); ac.abort(); document.documentElement.classList.remove("gsap"); return; }
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  // The browser may restore the scroll position (reload, back button) after the
  // triggers exist; one update lets anything already on screen reveal.
  const resync = () => setTimeout(() => { ScrollTrigger.refresh(); revealOnScreen(); }, 150);
  requestAnimationFrame(revealOnScreen);
  document.readyState === "complete" ? resync() : addEventListener("load", resync, { once: true });
  addEventListener("pageshow", (e) => e.persisted && resync());

  // Full teardown (for debugging/tests): reverts every animation and listener.
  P.teardown = () => {
    mm.revert();
    ac.abort();
    if (lenis) { gsap.ticker.remove(lenisRaf); lenis.destroy(); }
    ScrollTrigger.getAll().forEach((st) => st.kill());
    P.anim = null;
    P.mode = "torn-down";
    document.documentElement.classList.remove("gsap");
    $$(".reveal").forEach((el) => el.classList.add("in"));
  };
}
