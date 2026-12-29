# Smart Interviews — Debugging Gym

A self-contained debugging practice gym for the Smart Interviews Primary Problems set.
66 verified buggy-Python exercises, a timed mock contest, a 15-minute sprint, a 20-item
debugging toolkit, and a mistake log. Python runs for real via Pyodide (CPython compiled
to WebAssembly) inside a Web Worker. No backend, no login, no database.

## Files

    index.html    page shell
    app.js        the whole app (React is bundled in — no CDN needed)
    data.js       problem catalogue, exercises, toolkit, sprint snippets
    style.css     styling
    pyworker.js   Pyodide Web Worker (fetches the Python runtime from jsDelivr on first use)

## Run it locally

A Web Worker will not start from a `file://` URL, so serve the folder:

    cd debugging-gym
    python3 -m http.server 8000

Then open <http://localhost:8000>. First load pulls ~6 MB of Python runtime from
jsDelivr and caches it; after that the only thing needing the network is that cache miss.

## Deploy it so others can use it

It is pure static files, so anything that serves static files works.

**GitHub Pages** (free, permanent URL)

    git init && git add . && git commit -m "Debugging Gym"
    git branch -M main
    git remote add origin https://github.com/<you>/debugging-gym.git
    git push -u origin main

Then in the repo: Settings → Pages → Source: *Deploy from a branch* → `main` / `/ (root)`.
Your URL becomes `https://<you>.github.io/debugging-gym/`.

**Netlify / Vercel / Cloudflare Pages** — drag this folder onto their drop zone, or point
them at the repo. No build command, publish directory is the folder itself.

**Any web host** — upload the five files to a directory. That is the whole deployment.

### One requirement

The page must be served over HTTPS or from `localhost`, and the host must not send a
Content-Security-Policy that blocks `worker-src blob:`/`self` or `connect-src
https://cdn.jsdelivr.net`. GitHub Pages, Netlify, Vercel and Cloudflare Pages all work
with no configuration.

### Fully offline (optional)

To remove the jsDelivr dependency, download the Pyodide distribution and host it yourself:

    npm pack pyodide@0.27.8 && tar xzf pyodide-0.27.8.tgz
    mv package pyodide

then change the first line of `pyworker.js` to:

    const BASE = './pyodide/';

That adds ~25 MB to the deployment but makes it work with no internet at all.

## Per-user data

Progress, the mistake log, mock results and any code edits live in each visitor's own
`localStorage` under the key `si-debugging-gym-v1`. Nothing is shared between visitors and
nothing leaves the browser. Each friend gets their own independent progress.
