// ============================================================
//  hero3d.js: a slowly rotating network globe for the hero.
//  Nodes are hosts, edges are links, and bright dots are packets
//  travelling between them. Loaded lazily by enhance.js on wide screens
//  only. Returns a dispose() function, or null when WebGL is unavailable.
// ============================================================
export function createNetworkSphere(THREE, host, gsap, theme = "dark") {
  if (!host) return null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  } catch {
    return null; // no WebGL: the 2D background network is still there
  }

  const size = () => [host.clientWidth || 1, host.clientHeight || 1];
  const [w0, h0] = size();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(w0, h0);
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, w0 / h0, 0.1, 100);
  camera.position.z = 6.4;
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

  // --- nodes on a Fibonacci sphere (evenly spread) ---
  const N = 170, R = 2;
  const pts = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    const jitter = 1 + (Math.random() - 0.5) * 0.06;
    pts.push(new THREE.Vector3(Math.cos(th) * r * R * jitter, y * R * jitter, Math.sin(th) * r * R * jitter));
  }
  const nodeGeo = new THREE.BufferGeometry().setFromPoints(pts);
  const nodeMat = new THREE.PointsMaterial({
    size: 0.09, map: sprite, color: 0x7fdcff, transparent: true, opacity: 0.9,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  group.add(new THREE.Points(nodeGeo, nodeMat));

  // --- edges: link each node to its 3 nearest neighbours ---
  const edges = [];
  const seen = new Set();
  for (let i = 0; i < N; i++) {
    const near = pts
      .map((p, j) => [j, p.distanceToSquared(pts[i])])
      .filter(([j]) => j !== i)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 3);
    for (const [j] of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!seen.has(key)) { seen.add(key); edges.push([i, j]); }
    }
  }
  const linePos = new Float32Array(edges.length * 6);
  edges.forEach(([a, b], k) => {
    linePos.set([pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z], k * 6);
  });
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0x3cf0a0, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending });
  group.add(new THREE.LineSegments(lineGeo, lineMat));

  // --- packets travelling along edges ---
  const PK = 18;
  const packets = Array.from({ length: PK }, () => newPacket());
  function newPacket() {
    const e = edges[(Math.random() * edges.length) | 0];
    return { a: e[0], b: e[1], t: 0, speed: 0.006 + Math.random() * 0.012 };
  }
  const pkPos = new Float32Array(PK * 3);
  const pkGeo = new THREE.BufferGeometry();
  pkGeo.setAttribute("position", new THREE.BufferAttribute(pkPos, 3));
  const pkMat = new THREE.PointsMaterial({
    size: 0.16, map: sprite, color: 0x3cf0a0, transparent: true, opacity: 1,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  group.add(new THREE.Points(pkGeo, pkMat));

  group.rotation.set(0.35, 0, 0.12);

  // Glowing additive colors on dark; deeper, normal-blended colors on light.
  const THEMES = {
    dark: { node: 0x7fdcff, line: 0x3cf0a0, lineOpacity: 0.2, packet: 0x3cf0a0, blending: THREE.AdditiveBlending },
    light: { node: 0x0369a1, line: 0x0f766e, lineOpacity: 0.28, packet: 0x0d9488, blending: THREE.NormalBlending },
  };
  function setTheme(t) {
    const c = THEMES[t] || THEMES.dark;
    nodeMat.color.setHex(c.node);
    lineMat.color.setHex(c.line);
    lineMat.opacity = c.lineOpacity;
    pkMat.color.setHex(c.packet);
    [nodeMat, lineMat, pkMat].forEach((m) => { m.blending = c.blending; m.needsUpdate = true; });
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

  // --- render loop, paused when off-screen or the tab is hidden ---
  let spin = 0;
  const tmp = new THREE.Vector3();
  function frame() {
    spin += 0.0016;
    tilt.x += (mouse.y * 0.45 - tilt.x) * 0.04;
    tilt.y += (mouse.x * 0.7 - tilt.y) * 0.04;
    group.rotation.x = 0.35 + tilt.x;
    group.rotation.y = spin + tilt.y;

    for (let i = 0; i < PK; i++) {
      const p = packets[i];
      p.t += p.speed;
      if (p.t >= 1) packets[i] = newPacket();
      tmp.lerpVectors(pts[p.a], pts[p.b], Math.min(p.t, 1));
      pkPos[i * 3] = tmp.x; pkPos[i * 3 + 1] = tmp.y; pkPos[i * 3 + 2] = tmp.z;
    }
    pkGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }

  let onScreen = true;
  const setRunning = () => renderer.setAnimationLoop(onScreen && !document.hidden ? frame : null);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; setRunning(); });
  io.observe(host);
  document.addEventListener("visibilitychange", setRunning, { signal: ac.signal });

  const ro = new ResizeObserver(() => {
    const [w, h] = size();
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });
  ro.observe(host);

  // entrance: grow from the core
  group.scale.setScalar(0.6);
  const intro = gsap.to(group.scale, { x: 1, y: 1, z: 1, duration: 2, ease: "expo.out" });
  setRunning();

  dispose.setTheme = setTheme;
  return dispose;

  function dispose() {
    intro.kill();
    renderer.setAnimationLoop(null);
    ac.abort();
    io.disconnect();
    ro.disconnect();
    [nodeGeo, lineGeo, pkGeo].forEach((g) => g.dispose());
    [nodeMat, lineMat, pkMat].forEach((m) => m.dispose());
    sprite.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
