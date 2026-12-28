// Byte: an original little sentry robot.
//  - Hero: big Byte in front of the data shield. Eyes follow the cursor,
//    head tilts toward it, squints up close, looks at the buttons you hover,
//    scans around when idle, and says hi when clicked. On touch screens the
//    eyes follow taps and the scroll direction.
//  - Terminal: keeps watch above the shell and reacts to commands and flags.
//  - Contact: waves when you arrive, cheers when a message is sent.
// Hideable (remembered), and still apart from blinking for reduced motion.
(() => {
  const P = window.Portfolio;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const KEY = "byte-hidden";
  let hidden = false;
  try { hidden = localStorage.getItem(KEY) === "1"; } catch {}

  let uid = 0;
  const svg = () => {
    const id = `byte-clip-${++uid}`;
    return `<svg viewBox="22 2 124 160" aria-hidden="true" focusable="false">
      <ellipse cx="80" cy="156" rx="34" ry="4" class="byte-shadow"/>
      <g class="byte-body">
        <g class="byte-head">
          <line x1="80" y1="22" x2="80" y2="40" class="bl"/><circle cx="80" cy="18" r="5" class="bf byte-led"/>
          <rect x="34" y="40" width="92" height="66" rx="26" class="bs"/>
          <rect x="46" y="56" width="68" height="32" rx="16" class="bv byte-visor"/>
          <clipPath id="${id}"><rect x="46" y="56" width="68" height="32" rx="16"/></clipPath>
          <rect x="40" y="56" width="8" height="32" class="byte-scan" clip-path="url(#${id})"/>
          <g class="byte-look"><g class="byte-squint"><g class="byte-open bf"><circle cx="66" cy="72" r="6"/><circle cx="94" cy="72" r="6"/></g></g>
            <g class="byte-happy bl"><path d="M59 75q7-10 14 0M87 75q7-10 14 0"/></g></g>
        </g>
        <rect x="56" y="110" width="48" height="36" rx="12" class="bs"/>
        <path d="M80 118l10 4v8c0 6-4 9-10 11-6-2-10-5-10-11v-8z" class="bsh"/>
        <path d="M54 118q-16 4-16 22" class="bl"/><path d="M106 118q16 4 16 22" class="bl byte-arm"/>
        <text x="122" y="42" class="byte-q">?</text>
      </g>
      <circle cx="80" cy="72" r="14" class="byte-ping"/>
    </svg>`;
  };

  const spots = [];
  function make(where, host, { label, before, tag = "div", hide } = {}) {
    if (!host) return null;
    const el = document.createElement(tag);
    el.className = `byte byte-${where}`;
    el.innerHTML = svg() + (label !== undefined ? `<span class="byte-say mono" aria-live="polite"></span>` : "") +
      (hide ? `<button type="button" class="byte-hide mono" aria-label="Hide Byte, the robot">hide</button>` : "");
    before ? host.insertBefore(el, before) : host.appendChild(el);
    const spot = {
      el, where, say: el.querySelector(".byte-say"), timer: 0, sayTimer: 0,
      look: el.querySelector(".byte-look"), head: el.querySelector(".byte-head"), svg: el.querySelector("svg"),
      cur: { x: 0, y: 0, tilt: 0 },
    };
    if (spot.say && label) spot.say.textContent = label;
    el.querySelector(".byte-hide")?.addEventListener("click", () => setHidden(true));
    spots.push(spot);
    return spot;
  }

  // --- the three Bytes ---
  const heroEl = document.querySelector(".hero");
  const hero = make("hero", heroEl, { label: "", tag: "button", before: document.querySelector(".hero .stats") });
  if (hero) {
    hero.el.type = "button";
    hero.el.setAttribute("aria-label", "Byte, the robot that guards this site. Press to say hi.");
  }
  const dockHost = document.createElement("div");
  dockHost.className = "byte-dock";
  document.querySelector("#term")?.before(dockHost);
  const dock = make("term", dockHost, { label: "I keep watch here. Try help.", hide: true });
  const contactTitle = document.querySelector("#contact .section-title");
  const bye = make("contact", contactTitle?.parentElement, { before: contactTitle });

  // --- moods ---
  function mood(spot, name, text, ms = 2600) {
    if (!spot) return;
    spot.el.classList.remove("cheer", "huh", "wave", "ping");
    void spot.el.offsetWidth; // restart the CSS animation
    if (name) spot.el.classList.add(name);
    if (text && spot.say) say(spot, text);
    clearTimeout(spot.timer);
    if (name) spot.timer = setTimeout(() => spot.el.classList.remove(name), ms);
  }
  function say(spot, text, ms) {
    spot.say.textContent = text;
    spot.el.classList.add("talking");
    clearTimeout(spot.sayTimer);
    if (ms) spot.sayTimer = setTimeout(() => spot.el.classList.remove("talking"), ms);
  }

  // Hero: click to say hi
  const HELLOS = [
    "Hi, I'm Byte. I guard this site.",
    "Every amber dot behind me? Blocked.",
    "Psst… the terminal below has a CTF.",
    "Scroll on, it's all secure.",
  ];
  let hello = 0;
  hero?.el.addEventListener("click", () => {
    mood(hero, "ping", "", 900);
    say(hero, HELLOS[hello++ % HELLOS.length], 3600);
  });

  // Hero: react to the call-to-action buttons
  let focusTarget = null;
  const [workBtn, touchBtn] = document.querySelectorAll(".hero-ctas a");
  const watch = (btn, on, off) => {
    if (!btn) return;
    const enter = () => { focusTarget = btn; on(); };
    const leave = () => { if (focusTarget === btn) focusTarget = null; off(); };
    btn.addEventListener("mouseenter", enter); btn.addEventListener("focus", enter);
    btn.addEventListener("mouseleave", leave); btn.addEventListener("blur", leave);
  };
  watch(workBtn, () => hero?.el.classList.add("alert"), () => hero?.el.classList.remove("alert"));
  watch(touchBtn, () => mood(hero, "wave", "", 3000), () => {});

  // Terminal reactions
  const LINES = {
    help: "Lots to explore. ctf is my favourite.",
    projects: "Built by my human. Try open netscope.",
    ctf: "A challenge! Start by viewing the source.",
    hint: "Some secrets hide in the source…",
    sudo: "Nice try. I'm watching.",
    hack: "Ethical only, please.",
    contact: "Say hello, he doesn't bite.",
    nmap: "Scan away. Nothing to hide.",
  };
  document.addEventListener("portfolio:term", (e) => {
    const { cmd, known, output } = e.detail;
    if (!cmd || !dock) return;
    if (!known) return mood(dock, "huh", "Hmm, I don't know that one. Try help.");
    if (cmd === "submit") {
      return output.includes("correct!")
        ? mood(dock, "cheer", "Access granted. Nice catch!", 4000)
        : mood(dock, "huh", "Not quite. Try hint.");
    }
    if (cmd !== "byte") say(dock, LINES[cmd] || "On watch.");
  });
  document.addEventListener("portfolio:sent", () => mood(bye, "cheer", "", 4000));
  if (bye && "IntersectionObserver" in window) {
    new IntersectionObserver(([en]) => en.isIntersecting && mood(bye, "wave", "", 3200), { threshold: 0.6 }).observe(bye.el);
  }

  // --- eyes: where should each Byte look? ---
  const pointer = { x: 0, y: 0, known: false, at: 0 };
  let scrollDir = 0, scrollAt = 0, lastY = scrollY;
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.known = true; pointer.at = performance.now();
    kick();
  }, { passive: true });
  addEventListener("pointerdown", (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.known = true; pointer.at = performance.now();
    kick();
  }, { passive: true });
  addEventListener("scroll", () => {
    const y = scrollY;
    scrollDir = Math.sign(y - lastY) || scrollDir; lastY = y; scrollAt = performance.now();
    kick();
  }, { passive: true });

  let raf = 0, idleScan = 0;
  const kick = () => { if (!raf && !hidden && !still.matches) raf = requestAnimationFrame(tick); };
  function tick(now) {
    raf = 0;
    let moving = false;
    const idle = fine.matches && now - pointer.at > 4000;
    for (const s of spots) {
      const r = s.svg.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
      const ex = r.left + r.width / 2, ey = r.top + r.height * 0.44;
      let lx = 0, ly = 0, close = false;
      if (focusTarget && s === hero) {
        const b = focusTarget.getBoundingClientRect();
        [lx, ly] = aim(b.left + b.width / 2 - ex, b.top + b.height / 2 - ey);
      } else if (idle && s === hero) {
        // glance around while nobody moves the mouse
        lx = Math.sin(now / 1100) * 4; ly = Math.cos(now / 1700) * 1.5;
        if (now - idleScan > 6000) { idleScan = now; s.el.classList.remove("scan"); void s.el.offsetWidth; s.el.classList.add("scan"); }
      } else if (pointer.known && (fine.matches || now - pointer.at < 2500)) {
        const dx = pointer.x - ex, dy = pointer.y - ey;
        [lx, ly] = aim(dx, dy);
        close = fine.matches && Math.hypot(dx, dy) < r.width * 0.42;
      } else if (now - scrollAt < 1200) {
        ly = scrollDir * 3; // touch: glance the way the page is moving
      }
      s.el.classList.toggle("squint", close);
      s.cur.x += (lx - s.cur.x) * 0.18;
      s.cur.y += (ly - s.cur.y) * 0.18;
      s.look.setAttribute("transform", `translate(${s.cur.x.toFixed(2)} ${s.cur.y.toFixed(2)})`);
      if (s === hero) {
        const tilt = Math.max(-7, Math.min(7, s.cur.x * 1.6));
        s.cur.tilt += (tilt - s.cur.tilt) * 0.15;
        s.head.setAttribute("transform", `rotate(${s.cur.tilt.toFixed(2)} 80 106)`);
      }
      if (Math.abs(lx - s.cur.x) > 0.02 || Math.abs(ly - s.cur.y) > 0.02) moving = true;
    }
    if (moving || idle || focusTarget) kick();
  }
  const aim = (dx, dy) => {
    const d = Math.hypot(dx, dy) || 1, k = Math.min(4.5, d / 25);
    return [(dx / d) * k, (dy / d) * k];
  };
  setInterval(() => { if (fine.matches) kick(); }, 1000); // wakes the idle glance

  // --- show / hide ---
  function setHidden(v) {
    hidden = v;
    try { v ? localStorage.setItem(KEY, "1") : localStorage.removeItem(KEY); } catch {}
    document.documentElement.classList.toggle("byte-off", v);
    window.ScrollTrigger?.refresh();
    document.dispatchEvent(new CustomEvent("portfolio:byte"));
    if (v) document.querySelector("#term-input")?.focus({ preventScroll: true });
    else kick();
  }
  document.documentElement.classList.toggle("byte-off", hidden);
  if (P) P.byte = { toggle: () => { setHidden(!hidden); return !hidden; } };
  kick();
})();
