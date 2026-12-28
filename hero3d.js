// ============================================================
//  hero3d.js: the 3D "data shield" behind the page.
//  A honeycomb shield made of nodes and links, gently curved and swaying.
//  Amber packets fly in from the edges; when one hits, the cell it struck
//  flashes and the hit ripples to its neighbours (blocked).
//  Loaded lazily by enhance.js on wide screens with motion allowed.
//  opts.journey: () => ({ gx, gy, camZ, cluster, focus, opacity }) is a
//  target the scene eases toward every frame (the scroll journey):
//  cluster splits the shield into four segments, focus makes it pulse.
//  Returns dispose(), with dispose.setTheme(t); null without WebGL.
// ============================================================
export function createDataShield(THREE, host, gsap, theme = "dark", opts = {}) {
  if (!host) return null;
  const journey = typeof opts.journey === "function" ? opts.journey : null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  } catch {
    return null; // no WebGL: the 2D background network is still there
  }

  const size = () => [host.clientWidth || 1, host.clientHeight || 1];
  const [w0, h0] = size();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.setSize(w0, h0);
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, w0 / h0, 0.1, 100);
  camera.position.z = 9.5;
  const group = new THREE.Group();
  scene.add(group);

  // Round, soft sprite for points
  const sprite = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.35, "rgba(255,255,255,0.65)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // --- shield silhouette: flat top, straight sides, curving to a point ---
  const TOP = 1.55, W = 1.5, TIP = -2.05;
  const halfWidth = (y) => (y >= 0 ? W : W * Math.pow(Math.cos((y / TIP) * (Math.PI / 2)), 0.75));
  const inside = (x, y, m) => y <= TOP - m && y >= TIP + m * 1.6 && Math.abs(x) <= halfWidth(y) - m;
  const bulge = (x, y) => 0.5 * (1 - (x / 1.9) ** 2) - 0.12 * (y / 2.2) ** 2; // convex toward the viewer

  // --- honeycomb: hexagon cells inside the silhouette ---
  const R = 0.2, HX = Math.sqrt(3) * R, HY = 1.5 * R;
  const flat = [];
  const index = new Map();
  const vid = (x, y) => {
    const k = `${Math.round(x * 1000)},${Math.round(y * 1000)}`;
    if (!index.has(k)) { index.set(k, flat.length); flat.push([x, y, 0]); }
    return index.get(k);
  };
  const seen = new Set();
  const addEdge = (list, a, b) => {
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (!seen.has(key)) { seen.add(key); list.push([a, b]); }
  };
  const hexEdges = [];
  for (let row = -12; row <= 12; row++) {
    for (let col = -8; col <= 8; col++) {
      const cx = col * HX + (row & 1 ? HX / 2 : 0), cy = row * HY;
      if (!inside(cx, cy, R * 0.9)) continue;
      const ids = [];
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + (k * Math.PI) / 3;
        ids.push(vid(cx + R * Math.cos(a), cy + R * Math.sin(a)));
      }
      for (let k = 0; k < 6; k++) addEdge(hexEdges, ids[k], ids[(k + 1) % 6]);
    }
  }
  const cellCount = flat.length;

  // --- rim: the shield's outline, slightly outside the cells ---
  const outline = [];
  const push = (x, y) => outline.push([x * 1.06, y > 0 ? y * 1.04 : y * 1.03]);
  for (let i = 0; i <= 14; i++) push(-W + (2 * W * i) / 14, TOP);
  for (let i = 1; i <= 7; i++) push(W, TOP - (TOP * i) / 7);
  for (let i = 1; i <= 20; i++) { const y = (TIP * i) / 20; push(halfWidth(y), y); }
  for (let i = 19; i >= 1; i--) { const y = (TIP * i) / 20; push(-halfWidth(y), y); }
  for (let i = 0; i < 7; i++) push(-W, (TOP * i) / 7);
  const rimStart = flat.length;
  outline.forEach(([x, y]) => flat.push([x, y, 0.04]));
  const rimEdges = [];
  for (let i = 0; i < outline.length; i++) addEdge(rimEdges, rimStart + i, rimStart + ((i + 1) % outline.length));

  const base = flat.map(([x, y, dz]) => new THREE.Vector3(x, y, bulge(x, y) + dz));
  const pts = base.map((p) => p.clone());
  const N = pts.length;

  // neighbours, for the hit ripple
  const nbrs = Array.from({ length: N }, () => []);
  [...hexEdges, ...rimEdges].forEach(([a, b]) => { nbrs[a].push(b); nbrs[b].push(a); });

  // --- four segments the shield can split into (one per project category) ---
  const SPLIT_Y = -0.25;
  const segOf = base.map((p) => (p.x > 0 ? 1 : 0) + (p.y > SPLIT_Y ? 2 : 0));
  const CENTERS = [[-2.5, -1.7], [2.5, -1.7], [-2.5, 1.5], [2.5, 1.5]].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const centroid = [0, 1, 2, 3].map((c) => {
    const v = new THREE.Vector3(); let n = 0;
    base.forEach((p, i) => { if (segOf[i] === c) { v.add(p); n++; } });
    return v.divideScalar(n || 1);
  });

  // --- nodes (per-vertex colour so hits can flash) ---
  const nodeGeo = new THREE.BufferGeometry().setFromPoints(pts);
  const colors = new Float32Array(N * 3);
  nodeGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const nodeMat = new THREE.PointsMaterial({ size: 0.075, map: sprite, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false });
  group.add(new THREE.Points(nodeGeo, nodeMat));

  // --- links: cell edges, the rim, and edges that cross segments (fade on split) ---
  const all = [...hexEdges.map((e) => [...e, 0]), ...rimEdges.map((e) => [...e, 1])];
  const cellIn = all.filter(([a, b, r]) => !r && segOf[a] === segOf[b]);
  const rimIn = all.filter(([a, b, r]) => r && segOf[a] === segOf[b]);
  const cross = all.filter(([a, b]) => segOf[a] !== segOf[b]);
  const makeLines = (list) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(list.length * 6), 3));
    return g;
  };
  const writeLines = (g, list) => {
    const a = g.attributes.position.array;
    list.forEach(([i, j], k) => a.set([pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z], k * 6));
    g.attributes.position.needsUpdate = true;
  };
  const cellGeo = makeLines(cellIn), rimGeo = makeLines(rimIn), crossGeo = makeLines(cross);
  const cellMat = new THREE.LineBasicMaterial({ transparent: true, depthWrite: false });
  const rimMat = new THREE.LineBasicMaterial({ transparent: true, depthWrite: false });
  const crossMat = new THREE.LineBasicMaterial({ transparent: true, depthWrite: false });
  group.add(new THREE.LineSegments(cellGeo, cellMat), new THREE.LineSegments(rimGeo, rimMat), new THREE.LineSegments(crossGeo, crossMat));
  const writeAll = () => { writeLines(cellGeo, cellIn); writeLines(rimGeo, rimIn); writeLines(crossGeo, cross); };
  writeAll();

  // --- incoming packets ---
  const PK = 14;
  const pkPos = new Float32Array(PK * 3);
  const pkGeo = new THREE.BufferGeometry();
  pkGeo.setAttribute("position", new THREE.BufferAttribute(pkPos, 3));
  const pkMat = new THREE.PointsMaterial({ size: 0.14, map: sprite, transparent: true, opacity: 1, depthWrite: false });
  scene.add(new THREE.Points(pkGeo, pkMat));
  const newPacket = (stagger = 0) => {
    const a = Math.random() * Math.PI * 2;
    return {
      from: new THREE.Vector3(Math.cos(a) * 7.5, Math.sin(a) * 4.5, 1 + Math.random() * 3),
      target: (Math.random() * cellCount) | 0,
      t: -stagger * Math.random(),
      speed: 0.004 + Math.random() * 0.005,
    };
  };
  const packets = Array.from({ length: PK }, () => newPacket(1));

  // --- beacon: pulses at the centre when the shield is "focused" (contact) ---
  const beaconGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3()]);
  const beaconMat = new THREE.PointsMaterial({ size: 0.6, map: sprite, transparent: true, opacity: 0, depthWrite: false });
  scene.add(new THREE.Points(beaconGeo, beaconMat));

  // --- theme ---
  const THEMES = {
    dark: { node: 0x7fdcff, flash: 0x3cf0a0, cell: 0x3cf0a0, cellOp: 0.22, rim: 0x3cf0a0, rimOp: 0.8, packet: 0xfbbf24, blending: THREE.AdditiveBlending },
    light: { node: 0x0369a1, flash: 0x059669, cell: 0x0f766e, cellOp: 0.38, rim: 0x0f766e, rimOp: 0.95, packet: 0xb45309, blending: THREE.NormalBlending },
  };
  let T = THEMES.dark;
  const cBase = new THREE.Color(), cFlash = new THREE.Color(), cMix = new THREE.Color();
  function setTheme(t) {
    T = THEMES[t] || THEMES.dark;
    cBase.setHex(T.node); cFlash.setHex(T.flash);
    cellMat.color.setHex(T.cell); rimMat.color.setHex(T.rim); crossMat.color.setHex(T.cell);
    pkMat.color.setHex(T.packet); beaconMat.color.setHex(T.flash);
    [nodeMat, cellMat, rimMat, crossMat, pkMat, beaconMat].forEach((m) => { m.blending = T.blending; m.needsUpdate = true; });
  }
  setTheme(theme);

  // --- interaction ---
  const ac = new AbortController();
  const mouse = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  addEventListener("pointermove", (e) => {
    mouse.x = e.clientX / innerWidth - 0.5;
    mouse.y = e.clientY / innerHeight - 0.5;
  }, { signal: ac.signal, passive: true });

  // --- state ---
  const heat = new Float32Array(N);
  const cur = { gx: 2.6, gy: 0, camZ: 9.5, cluster: 0, focus: 0, opacity: 1 };
  if (journey) Object.assign(cur, journey());
  const intro = { s: 0.6 };
  let lastSplit = -1, clock = 0;
  const tmp = new THREE.Vector3();

  function applySplit(k) {
    const e = k * k * (3 - 2 * k);
    for (let i = 0; i < N; i++) {
      const c = segOf[i];
      tmp.copy(base[i]).sub(centroid[c]).multiplyScalar(0.8).add(CENTERS[c]);
      pts[i].lerpVectors(base[i], tmp, e);
    }
    const arr = nodeGeo.attributes.position.array;
    pts.forEach((p, i) => { arr[i * 3] = p.x; arr[i * 3 + 1] = p.y; arr[i * 3 + 2] = p.z; });
    nodeGeo.attributes.position.needsUpdate = true;
    writeAll();
  }

  function frame() {
    clock += 0.016;
    if (journey) {
      const t = journey();
      for (const k in cur) cur[k] += (t[k] - cur[k]) * 0.06;
    }
    group.position.set(cur.gx, cur.gy, 0);
    camera.position.z = cur.camZ;
    host.style.opacity = cur.opacity.toFixed(3);
    const split = Math.min(1, Math.max(0, cur.cluster));
    if (Math.abs(split - lastSplit) > 1e-4) { lastSplit = split; applySplit(split); }

    // gentle sway + mouse tilt; settles while split
    tilt.x += (mouse.y * 0.35 - tilt.x) * 0.04;
    tilt.y += (mouse.x * 0.55 - tilt.y) * 0.04;
    group.rotation.y = (Math.sin(clock * 0.35) * 0.22 + tilt.y) * (1 - 0.6 * split);
    group.rotation.x = 0.06 + tilt.x;
    group.scale.setScalar(intro.s * (1 + cur.focus * 0.025 * Math.sin(clock * 3)));

    cellMat.opacity = T.cellOp;
    rimMat.opacity = T.rimOp;
    crossMat.opacity = T.cellOp * (1 - split);

    // packets fly in; a hit flashes the cell and ripples to its neighbours
    group.updateMatrixWorld();
    for (let i = 0; i < PK; i++) {
      const p = packets[i];
      p.t += p.speed;
      if (p.t >= 1) {
        heat[p.target] = 1;
        for (const n of nbrs[p.target]) {
          heat[n] = Math.max(heat[n], 0.6);
          for (const m of nbrs[n]) heat[m] = Math.max(heat[m], 0.25);
        }
        packets[i] = newPacket();
        continue;
      }
      const e = Math.max(0, p.t);
      tmp.copy(pts[p.target]).applyMatrix4(group.matrixWorld);
      tmp.lerpVectors(p.from, tmp, e * e);
      pkPos[i * 3] = tmp.x; pkPos[i * 3 + 1] = tmp.y; pkPos[i * 3 + 2] = p.t < 0 ? -50 : tmp.z;
    }
    pkGeo.attributes.position.needsUpdate = true;
    pkMat.opacity = 1 - split * 0.6;

    // focus: a ring of light pulses outward from the centre
    const wave = (clock * 1.4) % 3.2;
    for (let i = 0; i < N; i++) {
      if (cur.focus > 0.05) {
        const d = Math.hypot(base[i].x, base[i].y - SPLIT_Y);
        const w = Math.exp(-((d - wave) ** 2) / 0.03) * cur.focus;
        if (w > heat[i]) heat[i] = w;
      }
      heat[i] *= 0.94;
      cMix.copy(cBase).lerp(cFlash, Math.min(1, heat[i]));
      colors[i * 3] = cMix.r; colors[i * 3 + 1] = cMix.g; colors[i * 3 + 2] = cMix.b;
    }
    nodeGeo.attributes.color.needsUpdate = true;

    beaconGeo.attributes.position.setXYZ(0, cur.gx, cur.gy + SPLIT_Y, 0.9);
    beaconGeo.attributes.position.needsUpdate = true;
    beaconMat.opacity = cur.focus * (0.7 + 0.3 * Math.sin(clock * 3));

    renderer.render(scene, camera);
  }

  const setRunning = () => renderer.setAnimationLoop(document.hidden ? null : frame);
  document.addEventListener("visibilitychange", setRunning, { signal: ac.signal });

  const ro = new ResizeObserver(() => {
    const [w, h] = size();
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });
  ro.observe(host);

  // entrance: grow from the centre
  const introTween = gsap.to(intro, { s: 1, duration: 2, ease: "expo.out" });
  setRunning();

  dispose.setTheme = setTheme;
  return dispose;

  function dispose() {
    introTween.kill();
    renderer.setAnimationLoop(null);
    ac.abort();
    ro.disconnect();
    [nodeGeo, cellGeo, rimGeo, crossGeo, pkGeo, beaconGeo].forEach((g) => g.dispose());
    [nodeMat, cellMat, rimMat, crossMat, pkMat, beaconMat].forEach((m) => m.dispose());
    sprite.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  }
}
