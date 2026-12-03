'use strict';
// Pärlmasken: a worm of coloured pearls. Steer it with a thumb (a floating joystick, like Roblox), eat the
// right pearl: the next one in the pattern, the one that makes ten, the one that follows the rule.
// A wrong pearl costs the last pearl – nothing is lost for good. Lgr22 MA.1-3.2.3 (mönster), MA.1-3.1.6.
const COLORS = { röd: '#e63946', blå: '#2f6fd1', gul: '#f6c343', grön: '#2a9d5c', lila: '#8e4fd0', orange: '#f08a24' };
const NUMCOL = ['#e63946', '#f08a24', '#f6c343', '#2a9d5c', '#2f6fd1', '#8e4fd0'];
const repeat = (unit, n) => Array.from({ length: n }, (_, i) => unit[i % unit.length]);
const growing = (a, b, n) => { const out = []; for (let k = 1; out.length < n; k++) { for (let i = 0; i < k; i++) out.push(a); out.push(b); } return out.slice(0, n); };

// the worlds and their levels
const WORLDS = {
  monster: { voice: 'monster', levels: [['röd', 'blå'], ['blå', 'blå', 'röd'], ['röd', 'gul', 'blå'], ['gul', 'gul', 'grön', 'grön'], ['lila', 'röd', 'röd', 'gul']].map((u) => ({ kind: 'pattern', seq: repeat(u, 40), start: Math.max(3, u.length + 1), goal: 6 })) },
  vaxer: { voice: 'vaxer', levels: [growing('röd', 'blå', 40), growing('gul', 'grön', 40), growing('blå', 'lila', 40)].map((seq) => ({ kind: 'pattern', seq, start: 5, goal: 5 })) },
  rakna: { voice: 'rakna', levels: [10, 10, 12, 15].map((target) => ({ kind: 'sum', target })) },
  logik: { voice: 'logik', levels: [
    { kind: 'rule', text: 'Ät bara <b>jämna</b> tal', test: (n) => n % 2 === 0, goal: 6 },
    { kind: 'rule', text: 'Ät bara tal <b>större än 5</b>', test: (n) => n > 5, goal: 6 },
    { kind: 'rule', text: 'Ät bara <b>udda</b> tal', test: (n) => n % 2 === 1, goal: 6 },
    { kind: 'rule', text: 'Ät bara tal i <b>3:ans tabell</b>', test: (n) => n % 3 === 0, goal: 5 },
  ] },
};
const maxOf = (w) => WORLDS[w].levels.length * 3;
const BANK = [
  ['🔴🔵🔴🔵🔴 … Vilken färg kommer sen?', '🔵 Blå', '🔴 Röd', '🟡 Gul', 'Mönstret är röd–blå om och om igen. Efter röd kommer blå.'],
  ['🔵🔵🔴🔵🔵🔴🔵 … Vilken kommer sen?', '🔵 Blå', '🔴 Röd', '🟢 Grön', 'Mönstret är blå–blå–röd. Efter en blå efter röd kommer en blå till.'],
  ['🟡🟢🟡🟢 … Vilken färg har pärla nummer 9?', '🟡 Gul', '🟢 Grön', '🔴 Röd', 'Udda nummer är gula: 1, 3, 5, 7, 9.'],
  ['🔴🔵🔴🔴🔵🔴🔴🔴🔵 … Hur många röda kommer sen?', '4', '3', '1', 'Det växer: 1 röd, 2 röda, 3 röda – sen 4.'],
  ['Masken har 3 + 4. Vilken pärla gör den till 10?', '3', '4', '6', '3 + 4 = 7, och 7 + 3 = 10.'],
  ['2, 4, 6, 8 … Vilket tal kommer sen?', '10', '9', '12', 'Talen ökar med 2 varje gång.'],
  ['5, 10, 15 … Vilket tal kommer sen?', '20', '16', '25', 'Talen ökar med 5 varje gång.'],
  ['Vilket tal är jämnt?', '8', '7', '5', 'Jämna tal går att dela i två lika delar: 8 = 4 + 4.'],
];
const G = game({ id: 'parlmasken', stations: [
  ...Object.keys(WORLDS).map((id) => ({ id, max: maxOf(id), start: () => play(id) })),
  { id: 'quiz', bank: BANK, n: 6 },
] });
const { feedback, finish, tone, cleanups, store } = G;
/* a voice line is never cut off and never talks over another: a new one waits for its turn
   (at most 2 wait, the oldest is dropped, the same line is not queued twice in a row) */
const voice = (() => { let last = 0, cur = null, curId = null, t0 = 0, queue = [];
  const idle = () => !cur || cur.ended || (cur.paused && performance.now() - t0 > 1000);
  const start = (id) => { try { const a = new Audio(`ljud/${id}.mp3`); cur = a; curId = id; t0 = performance.now();
    const next = () => { if (cur !== a) return; cur = null; curId = null; const n = queue.shift(); if (n && store.get('sound', true)) start(n); };
    a.addEventListener('ended', next); a.addEventListener('error', next); a.play().catch(() => setTimeout(next, 0)); } catch { /* no audio */ } };
  const f = (id, force) => {
  if (!store.get('sound', true)) return; const now = performance.now(); if (!force && now - last < 1800) return; last = now;
  if (idle()) { queue = []; start(id); return; }
  const prev = queue.length ? queue[queue.length - 1] : curId; if (prev === id) return;
  queue.push(id); if (queue.length > 2) queue.shift(); };
  /* leaving a game for the menu stops the line and empties the queue */
  f.stop = () => { queue = []; if (cur) { try { cur.pause(); } catch { /* no audio */ } } cur = null; curId = null; };
  return f; })();
$('back').addEventListener('click', () => voice.stop());
$('sound').addEventListener('click', () => { if (!store.get('sound', true)) voice.stop(); });
document.querySelectorAll('[data-go="quiz"]').forEach((b) => b.addEventListener('click', () => voice('quiz', true)));

function play(world) {
  const W = WORLDS[world]; const cv = $(`${world}-canvas`); const ctx = cv.getContext('2d'); const hud = $(`${world}-hud`); const fb = $(`${world}-fb`);
  let level = 0; let total = 0; let raf = 0; let alive = true;
  cleanups.push(() => { alive = false; cancelAnimationFrame(raf); });
  // sizes follow the canvas on screen
  let w = 0; let h = 0; let r = 16;
  const resize = () => { const dpr = Math.min(2, devicePixelRatio || 1); const b = cv.getBoundingClientRect(); w = b.width; h = b.height; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); r = Math.max(13, Math.min(w, h) / 22); };
  resize(); addEventListener('resize', resize); cleanups.push(() => removeEventListener('resize', resize));

  // the worm: a head, a trail of where it has been, and its pearls (colours or numbers)
  let head; let ang; let trail; let body; let pearls; let lv; let got; let errors; let pause = 0;
  const steer = { x: 0, y: 0, on: false, ox: 0, oy: 0, cx: 0, cy: 0, id: null, boost: false, boostId: null };
  const keys = {};
  const kd = (e) => { keys[e.key] = true; if (e.key === ' ') { steer.boost = true; e.preventDefault(); } if (e.key.startsWith('Arrow')) e.preventDefault(); };
  const ku = (e) => { keys[e.key] = false; if (e.key === ' ') steer.boost = false; };
  addEventListener('keydown', kd); addEventListener('keyup', ku); cleanups.push(() => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); });
  const pos = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.onpointerdown = (e) => { const [x, y] = pos(e); cv.setPointerCapture(e.pointerId); G.audio();
    if (x < w * 0.6 && steer.id === null) Object.assign(steer, { id: e.pointerId, on: true, ox: x, oy: y, cx: x, cy: y });
    else { steer.boost = true; steer.boostId = e.pointerId; } };
  cv.onpointermove = (e) => { if (e.pointerId !== steer.id) return; const [x, y] = pos(e); steer.cx = x; steer.cy = y; };
  const up = (e) => { if (e.pointerId === steer.id) Object.assign(steer, { id: null, on: false }); if (e.pointerId === steer.boostId) Object.assign(steer, { boost: false, boostId: null }); };
  cv.onpointerup = up; cv.onpointercancel = up;

  const value = (p) => (lv.kind === 'pattern' ? p.color : p.n);
  const want = () => lv.seq[body.length];                       // the next colour in the pattern
  const sum = () => body.reduce((a, b) => a + b, 0);
  function hudText() {
    const pips = lv.kind === 'sum' ? '' : ` · ${'●'.repeat(got)}${'○'.repeat(Math.max(0, lv.goal - got))}`;
    if (lv.kind === 'pattern') hud.innerHTML = `Ät nästa pärla i mönstret${pips}`;
    else if (lv.kind === 'sum') hud.innerHTML = `Gör masken till <b>${lv.target}</b> – nu: <b>${sum()}</b>`;
    else hud.innerHTML = `${lv.text}${pips}`;
    $(`${world}-level`).textContent = `bana ${level + 1}/${W.levels.length}`;
  }
  function newPearl() {
    const m = r * 2; let x; let y; let tries = 0;
    do { x = m + Math.random() * (w - 2 * m); y = m + Math.random() * (h - 2 * m); tries++; }
    while (tries < 40 && (Math.hypot(x - head.x, y - head.y) < r * 6 || pearls.some((p) => Math.hypot(p.x - x, p.y - y) < r * 3)));
    let p = { x, y, born: performance.now() };
    if (lv.kind === 'pattern') { const names = [...new Set(lv.seq)]; const extra = Object.keys(COLORS).filter((c) => !names.includes(c));
      const need = pearls.filter((q) => q.color === want()).length < 2; p.color = need ? want() : Math.random() < 0.8 ? names[Math.floor(Math.random() * names.length)] : extra[Math.floor(Math.random() * extra.length)]; }
    else if (lv.kind === 'sum') { const left = lv.target - sum(); const fit = pearls.filter((q) => q.n <= left).length;
      p.n = fit < 2 && left > 0 ? 1 + Math.floor(Math.random() * Math.min(5, left)) : 1 + Math.floor(Math.random() * 6); }
    else { const ok = pearls.filter((q) => lv.test(q.n)).length < 2; let n; do { n = 1 + Math.floor(Math.random() * 12); } while (ok && !lv.test(n)); p.n = n; }
    return p;
  }
  function startLevel() {
    lv = W.levels[level]; got = 0; errors = 0; head = { x: w * 0.3, y: h * 0.5 }; ang = 0; trail = [];
    body = lv.kind === 'pattern' ? lv.seq.slice(0, lv.start) : [];
    for (let i = 0; i < 400; i++) trail.push({ x: head.x - i * 2, y: head.y });
    pearls = []; for (let i = 0; i < 7; i++) pearls.push(newPearl());
    fb.textContent = ''; hudText(); pause = performance.now() + 600;
  }
  function eat(p) {
    const ok = lv.kind === 'pattern' ? p.color === want() : lv.kind === 'sum' ? sum() + p.n <= lv.target : lv.test(p.n);
    pearls.splice(pearls.indexOf(p), 1);
    if (ok) { body.push(value(p)); got++; tone(520 + got * 60, 0.12, 0.12); if (Math.random() < 0.35) voice(Math.random() < 0.5 ? 'ratt' : 'ratt2');
      feedback(fb, true, lv.kind === 'sum' ? `${sum() - p.n} + ${p.n} = ${sum()}` : 'Rätt pärla!'); fb.className = 'feedback ok';
    } else { errors++; G.sk('hint'); const lost = body.length > (lv.kind === 'pattern' ? lv.start : 0) ? body.pop() : null; tone(200, 0.12, 0.25, 'triangle');
      if (lv.kind === 'pattern') { voice('hoppsan'); fb.className = 'feedback no'; fb.innerHTML = `Hoppsan – nästa i mönstret var <span class="bead" style="background:${COLORS[want()]}"></span>${lost ? ' (masken tappade en pärla)' : ''}.`; }
      else if (lv.kind === 'sum') { voice('formycket'); fb.className = 'feedback no'; fb.innerHTML = `${sum()} + ${p.n} blir mer än ${lv.target}. Det fattas <b>${lv.target - sum()}</b>.`; }
      else { voice('fel-regel'); fb.className = 'feedback no'; fb.innerHTML = `${p.n} följer inte regeln.`; } }
    pearls.push(newPearl()); hudText();
    const done = lv.kind === 'sum' ? sum() === lv.target : got >= lv.goal;
    if (done) {
      const stars = errors === 0 ? 3 : errors <= 2 ? 2 : 1; total += stars; G.fanfare(); voice('klar', true);
      fb.className = 'feedback ok'; fb.innerHTML = `Banan klar! ${'⭐'.repeat(stars)}`; pause = Infinity;
      setTimeout(() => { if (!alive) return; level++; if (level < W.levels.length) startLevel(); else end(); }, 2200);
    }
  }
  function end() {
    alive = false; cancelAnimationFrame(raf); hud.textContent = '';
    finish(world, total, maxOf(world), fb, `stjärnor! ${total === maxOf(world) ? 'Full pott – Kotten jublar!' : 'Spela igen och samla fler.'}`);
    fb.insertAdjacentHTML('afterbegin', '<img class="result-kotten" src="kotten/jublar.svg" alt="Kotten jublar">');
  }
  // one frame: steer, move, eat, draw
  let last = performance.now();
  function frame(now) {
    if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (now > pause) {
      let tx = 0; let ty = 0;
      if (steer.on) { tx = steer.cx - steer.ox; ty = steer.cy - steer.oy; }
      tx += (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0); ty += (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
      if (Math.hypot(tx, ty) > 6 || (!steer.on && (tx || ty))) { const target = Math.atan2(ty, tx); let d = target - ang; d = Math.atan2(Math.sin(d), Math.cos(d)); ang += Math.max(-5 * dt, Math.min(5 * dt, d)); }
      const speed = r * (steer.boost ? 7.5 : 4.2);
      head.x += Math.cos(ang) * speed * dt; head.y += Math.sin(ang) * speed * dt;
      if (head.x < r) { head.x = r; ang = Math.PI - ang; } if (head.x > w - r) { head.x = w - r; ang = Math.PI - ang; }   // a soft bounce, never a crash
      if (head.y < r) { head.y = r; ang = -ang; } if (head.y > h - r) { head.y = h - r; ang = -ang; }
      trail.unshift({ x: head.x, y: head.y }); if (trail.length > 2000) trail.pop();
      for (const p of [...pearls]) if (Math.hypot(p.x - head.x, p.y - head.y) < r * 1.7 && pause !== Infinity) { eat(p); break; }
    }
    draw(now); raf = requestAnimationFrame(frame);
  }
  function pearl(x, y, v, rr = r, label = true) {
    const col = typeof v === 'number' ? NUMCOL[(v - 1) % NUMCOL.length] : COLORS[v];
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, rr, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = '#ffffff66'; ctx.beginPath(); ctx.arc(x - rr * 0.35, y - rr * 0.35, rr * 0.3, 0, 2 * Math.PI); ctx.fill();
    if (typeof v === 'number' && label) { ctx.fillStyle = '#fff'; ctx.font = `800 ${rr * 1.05}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = '#0005'; ctx.lineWidth = 3; ctx.strokeText(v, x, y + 1); ctx.fillText(v, x, y + 1); }
  }
  function draw(now) {
    ctx.clearRect(0, 0, w, h);
    for (let x = r * 2; x < w; x += r * 4) for (let y = r * 2; y < h; y += r * 4) { ctx.fillStyle = '#d7edc8'; ctx.beginPath(); ctx.arc(x + (y / (r * 4) % 2) * r * 2, y, r * 0.18, 0, 7); ctx.fill(); }
    for (const p of pearls) { const s = Math.max(0.01, Math.min(1, (now - p.born) / 250)); pearl(p.x, p.y + Math.sin(now / 400 + p.x) * 2, value(p), r * s); }
    // the body: pearls along the trail, the last first
    const gap = r * 1.85; const pts = []; let dist = 0; let k = 0;
    for (let i = 1; i < trail.length && pts.length < body.length; i++) { dist += Math.hypot(trail[i].x - trail[i - 1].x, trail[i].y - trail[i - 1].y); if (dist >= gap * (k + 1)) { pts.push(trail[i]); k++; } }
    for (let i = pts.length - 1; i >= 0; i--) pearl(pts[i].x, pts[i].y, body[i], r * 0.92);
    // the head with eyes, and a bubble with what comes next
    ctx.fillStyle = '#7a4a22'; ctx.beginPath(); ctx.arc(head.x, head.y, r * 1.08, 0, 7); ctx.fill();
    for (const s of [-1, 1]) { const ex = head.x + Math.cos(ang) * r * 0.35 + Math.cos(ang + s * 1.2) * r * 0.45; const ey = head.y + Math.sin(ang) * r * 0.35 + Math.sin(ang + s * 1.2) * r * 0.45;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, r * 0.32, 0, 7); ctx.fill(); ctx.fillStyle = '#1c1408'; ctx.beginPath(); ctx.arc(ex + Math.cos(ang) * r * 0.1, ey + Math.sin(ang) * r * 0.1, r * 0.17, 0, 7); ctx.fill(); }
    const bx = Math.min(w - r * 1.6, Math.max(r * 1.6, head.x)); const by = head.y > r * 4 ? head.y - r * 2.6 : head.y + r * 2.6;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, r * 1.05, 0, 7); ctx.fill(); ctx.fillStyle = '#2b2116'; ctx.font = `800 ${r * 1.2}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(lv.kind === 'sum' ? `${lv.target - sum()}` : '?', bx, by + 1);
    // the controls: the floating stick under the left thumb, and the dash button
    const jx = steer.on ? steer.ox : r * 3.2; const jy = steer.on ? steer.oy : h - r * 3.2;
    ctx.globalAlpha = steer.on ? 0.55 : 0.25; ctx.strokeStyle = '#2b2116'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(jx, jy, r * 2.4, 0, 7); ctx.stroke();
    const kx = steer.on ? jx + Math.max(-r * 2.4, Math.min(r * 2.4, steer.cx - steer.ox)) : jx; const ky = steer.on ? jy + Math.max(-r * 2.4, Math.min(r * 2.4, steer.cy - steer.oy)) : jy;
    ctx.fillStyle = '#2b2116'; ctx.beginPath(); ctx.arc(kx, ky, r * 1.1, 0, 7); ctx.fill();
    ctx.globalAlpha = steer.boost ? 0.7 : 0.3; ctx.fillStyle = '#e2683b'; ctx.beginPath(); ctx.arc(w - r * 3.2, h - r * 3.2, r * 2.2, 0, 7); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.font = `800 ${r * 1.4}px system-ui`; ctx.fillText('⚡', w - r * 3.2, h - r * 3.1);
  }
  // for automatic play-throughs: what is on the field, and eat one pearl
  window.__parlmasken = { state: () => ({ world, level, kind: lv.kind, want: lv.kind === 'pattern' ? want() : null, left: lv.kind === 'sum' ? lv.target - sum() : null,
    pearls: pearls.map((p) => ({ color: p.color, n: p.n, ok: lv.kind === 'pattern' ? p.color === want() : lv.kind === 'sum' ? sum() + p.n <= lv.target : lv.test(p.n) })) }),
    eat: (i) => eat(pearls[i]) };
  voice(W.voice, true); startLevel(); raf = requestAnimationFrame(frame);
}
