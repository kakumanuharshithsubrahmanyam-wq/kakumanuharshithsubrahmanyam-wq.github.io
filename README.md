# Harshith Subrahmanyam Kakumanu · Portfolio

A static, no-build portfolio site (HTML, CSS, vanilla JavaScript). Everything, libraries and fonts included, is self-hosted, so it runs as-is on GitHub Pages or any static host with no third-party requests.

## Files

| Path | What it does |
| --- | --- |
| `index.html` | Page structure, SEO/sharing metadata, Content-Security-Policy |
| `styles.css` | All styling: dark + light themes, animation-mode rules |
| `data.js` | **All content and settings.** Edit this to update the site. |
| `main.js` | Renders content; filters, project popup, terminal, theme toggle, contact form, 2D background, built-in fallback effects |
| `enhance.js` | Animation layer (ES module) |
| `hero3d.js` | Three.js network globe (desktop only, lazy-loaded) |
| `vendor/` | Self-hosted libraries and fonts (see below) |
| `assets/` | `photo.jpg` (metadata stripped), `og-image.png` (1200×630 sharing card), `favicon.svg` |
| `.well-known/security.txt` | Security contact (RFC 9116) |
| `robots.txt`, `sitemap.xml` | Search engine hints |
| `.nojekyll` | Tells GitHub Pages to serve files as-is (needed for `.well-known`) |

## Filling in your content (`data.js`)

| Setting | What to put there | Effect |
| --- | --- | --- |
| `resumeUrl` | `"resume.pdf"` (put the PDF next to `index.html`) | Shows the Résumé button + enables the `resume` terminal command |
| `photo` | `"assets/photo.jpg"` (already set) | Portrait in About, shown as ASCII art that decrypts into the photo on hover/tap/focus; `""` hides it |
| `asciiCols`, `asciiRamp` | optional, e.g. `60`, `" .:-=+*#%@"` | Detail level and characters of the ASCII portrait (defaults: 52 and that ramp) |
| `projects[].images` | `[{ src: "assets/netscope.png", alt: "NetScope dashboard" }]` | Screenshots/GIFs in the project popup |
| `projects[].results` | `["…a result you can back up…"]` | "results" list in the popup |
| `projects[].repo` | GitHub repo name | "View on GitHub" button |
| `writeups` | `{ title, platform, date, url, summary, tags }` entries | Shows the Write-ups section + nav link |
| `tryhackmeBadgeId` | Your numeric public ID (TryHackMe → Profile → Badges) | Live TryHackMe badge under Achievements |
| `formspreeId` | Form ID from formspree.io (free account) | Shows the contact form |
| `currently` | Short lines | "currently" box in About + terminal `now` |
| `siteUrl` | Your live URL | See "If your URL changes" |

## Libraries (all pinned, self-hosted in `vendor/`)

| Library | Version | License | Used for |
| --- | --- | --- | --- |
| [GSAP](https://gsap.com) + ScrollTrigger + Flip | 3.13.0 | GSAP Standard (free) | All animation, scroll reveals, filter re-layout |
| [Lenis](https://lenis.darkroom.engineering) | 1.3.4 | MIT | Smooth scrolling |
| [Lucide](https://lucide.dev) | 0.469.0 | ISC | Icons (only the 17 used, ~0.5 KB each) |
| [Three.js](https://threejs.org) | 0.170.0 | MIT | Hero globe (screens ≥ 900px only) |
| Space Grotesk, JetBrains Mono | variable, latin subset | OFL | Fonts (two files, ~54 KB total, preloaded) |

The classic scripts are still checked against their published SRI hashes.

To update a library: download the new version into `vendor/`, update the SRI hash in `enhance.js`, and test.

## Features

- **Light/dark theme:** follows the visitor's device setting, with a toggle in the nav (remembered). Both themes pass WCAG AA contrast. The terminal and code card stay dark in both.
- **Animations** (GSAP): hero name reveal and decode, role typing, scroll reveals, animated filters, popup transitions, card tilt, timeline progress, counters.
- **Interactive terminal:** `help`, `whoami`, `projects`, `open <name>`, `skills`, `education`, `achievements`, `now`, `writeups`, `resume`, `theme [light|dark]`, `contact`, `socials`, `clear`, plus a few easter eggs.
- **Mini-CTF:** `ctf` explains the challenge. The flag is hidden in the page source (base64 → ROT13). Only its SHA-256 ships with the site, so it can't be read from the JS.

### Effects inspired by Aceternity UI

Six components from [Aceternity UI](https://ui.aceternity.com/components) (free tier, which allows personal sites) are re-implemented in vanilla JS/CSS in `enhance.js` and `styles.css`. The originals are React, Tailwind and Framer Motion.

| Effect | Where | Notes |
|---|---|---|
| Encrypted Text | Section titles decode on scroll | `aria-label` keeps the real title for screen readers |
| Glowing Effect | Project card borders follow the cursor | Mouse/trackpad only |
| Evervault Card | Cipher text around the cursor on achievement cards | Mouse/trackpad only |
| Tracing Beam | Glowing head rides the Journey timeline line | Scroll-scrubbed |
| Moving Border | Orbiting light on "View my work" and "Say hello" | CSS `@property`; off with reduced motion |
| Floating Navbar | Nav hides on scroll down, returns on scroll up | Stays visible with the menu open, a modal open, or keyboard focus in the nav |

All of them are off with reduced motion. The moving border is pure CSS, so it also runs in fallback mode; the others need GSAP.

## Security

- **Content-Security-Policy** (meta tag): self-only scripts, plus a hash for the one inline boot script. Formspree and the TryHackMe badge are the only allowed third parties.
- **Referrer-Policy:** `strict-origin-when-cross-origin`.
- **`security.txt`** points to the contact section.
- GitHub Pages can't set HTTP headers (HSTS, `X-Frame-Options`, `frame-ancestors`). Put the site behind Cloudflare later if you want those.
- If you edit the inline `<script>` in `<head>`, recompute its hash in the CSP:

```bash
python3 -c "import re,hashlib,base64;s=open('index.html').read();m=re.search(r'<script>(.*?)</script>',s,re.S);print(base64.b64encode(hashlib.sha256(m.group(1).encode()).digest()).decode())"
```

## Accessibility

Skip link, visible keyboard focus everywhere, `aria-pressed` filters with a live "Showing N projects" announcement, `aria-current` on the active nav link, a live region for terminal output, labelled dialog, alt text, `prefers-reduced-motion` respected (no animation, and no animation libraries loaded).

## Fallbacks

`main.js` works on its own. If the animation layer fails to load or the visitor prefers reduced motion, the built-in effects run instead. If the icons fail, text glyphs show. The globe, Flip and Lenis are optional.

## Run locally

```bash
python3 -m http.server 5173
```

Then open http://localhost:5173. Use a server, because ES modules don't load from `file://`.

## Deploy to GitHub Pages

1. Create a repository named **`kakumanuharshithsubrahmanyam-wq.github.io`** and push these files to its root.
2. Go to **Settings → Pages → Deploy from a branch**, then pick `main` and `/ (root)`.
3. The site goes live at `https://kakumanuharshithsubrahmanyam-wq.github.io/`.

### If your URL changes (different repo name or custom domain)

Replace `https://kakumanuharshithsubrahmanyam-wq.github.io/` everywhere it appears:
`index.html` (canonical, `og:url`, `og:image`, JSON-LD), `robots.txt`, `sitemap.xml`, `.well-known/security.txt`, and `siteUrl` in `data.js`.

For a custom domain, add a `CNAME` file containing the domain and set it in Settings → Pages.
