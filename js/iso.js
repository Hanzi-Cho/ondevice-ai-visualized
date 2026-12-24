// 입체 장면 엔진: 블록을 그리고, 대본(script)에 따라 데이터를 움직인다.
const NS = 'http://www.w3.org/2000/svg';
const U = 34, ZU = 30;
export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const proj = (x, y, z = 0) => [(x - y) * U, (x + y) * U / 2 - z * ZU];
const pts = a => a.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ');
const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.append(e);
  return e;
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

// 블록 한 면의 좌표계 (단위: 격자 한 칸)
function faceMatrix(n, face) {
  const z = (n.z || 0) + n.h;
  if (face === 'x') { const [e, f] = proj(n.x + n.w, n.y + n.d, z); return [U, -U / 2, 0, ZU, e, f]; }
  if (face === 'y') { const [e, f] = proj(n.x, n.y + n.d, z); return [U, U / 2, 0, ZU, e, f]; }
  const [e, f] = proj(n.x, n.y, z); return [U, U / 2, -U, U / 2, e, f];
}
const faceSize = (n, face) => face === 'x' ? [n.d, n.h] : face === 'y' ? [n.w, n.h] : [n.w, n.d];

function cat(g, w, h) {
  const s = Math.min(w, h);
  el('rect', { x: .08, y: .08, width: w - .16, height: h - .16, class: 'pic-bg' }, g);
  const c = el('g', { class: 'pic', transform: `translate(${w / 2} ${h / 2}) scale(${s / 2.6})` }, g);
  el('path', { d: 'M-.72-.2-.66-1-.16-.6zM.72-.2.66-1 .16-.6z', class: 'cat' }, c);
  el('ellipse', { cx: 0, cy: 0, rx: .78, ry: .66, class: 'cat' }, c);
  el('circle', { cx: -.3, cy: -.05, r: .1, class: 'cat-eye' }, c);
  el('circle', { cx: .3, cy: -.05, r: .1, class: 'cat-eye' }, c);
  el('path', { d: 'M-.1.18H.1L0 .3zM-.45.25-.95.18M-.45.34-.93.42M.45.25.95.18M.45.34.93.42', class: 'cat-line' }, c);
  el('rect', { x: -1.02, y: -1.1, width: 2.04, height: 1.9, class: 'bbox' }, c);
}

function cells(g, w, h, cols, rows, pad = .22, gap = .3) {
  const cw = (w - pad * 2) / cols, ch = (h - pad * 2) / rows, out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
    out.push(el('rect', { x: pad + c * cw + cw * gap / 2, y: pad + r * ch + ch * gap / 2, width: cw * (1 - gap), height: ch * (1 - gap), class: 'cell' }, g));
  return out;
}

const TOKENS = { image: '사진', weight: '가중치', cmd: '명령', result: '결과', answer: '정답', file: '모델 파일' };

export class Stage {
  constructor(host, { onEvent = () => {}, onNode = () => {} } = {}) {
    this.host = host; this.onEvent = onEvent; this.onNode = onNode;
    this.svg = el('svg', { class: 'iso', role: 'group', preserveAspectRatio: 'xMidYMid meet' });
    host.append(this.svg);
    this.speed = 1; this.playing = !reduced.matches; this.view = null;
    this.ro = new ResizeObserver(() => this.fitLabels()); this.ro.observe(host);
    this.last = 0; this.dead = false;
    const loop = t => { if (this.dead) return; const dt = Math.min(64, t - (this.last || t)); this.last = t; this.tick(dt); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  destroy() { this.dead = true; this.ro.disconnect(); this.svg.remove(); }

  setWorld(world) {
    if (this.world === world) return;
    this.world = world; this.svg.replaceChildren(); this.nodes = {}; this.view = null;
    const gSlab = el('g', {}, this.svg), gLink = el('g', { class: 'links' }, this.svg);
    const gNode = el('g', {}, this.svg);
    this.gTok = el('g', {}, this.svg); this.gLab = el('g', { class: 'labels' }, this.svg);
    this.wires = this.traces().map(([ids, line]) => [ids, el('polyline', { points: pts(line.map(p => proj(p[0], p[1], world.z || 0))), class: 'trace' }, gLink)]);
    const order = Object.entries(world.nodes).sort(([, a], [, b]) => (a.slab ? 0 : 1) - (b.slab ? 0 : 1) || (a.slab ? 0 : 1) * ((a.x + a.w / 2 + a.y + a.d / 2) - (b.x + b.w / 2 + b.y + b.d / 2)));
    for (const [id, n] of order) this.drawNode(id, n, n.slab ? gSlab : gNode);
  }
  traces() {
    const w = this.world, out = Object.entries(w.links || {}).map(([k, l]) => [k.split('>'), l]);
    if (w.bus) { out.push([[], w.bus]); for (const [id, n] of Object.entries(w.nodes)) if (n.via) out.push([[id], n.via]); }
    return out;
  }
  drawNode(id, n, parent) {
    const z0 = n.z || 0, z1 = z0 + n.h, x1 = n.x + n.w, y1 = n.y + n.d;
    const g = el('g', { class: `node ${n.slab ? 'slab' : ''}`, style: `--c0:var(--${n.color || "body"})` }, parent);
    el('polygon', { class: 'f-y', points: pts([proj(n.x, y1, z1), proj(x1, y1, z1), proj(x1, y1, z0), proj(n.x, y1, z0)]) }, g);
    el('polygon', { class: 'f-x', points: pts([proj(x1, n.y, z1), proj(x1, y1, z1), proj(x1, y1, z0), proj(x1, n.y, z0)]) }, g);
    el('polygon', { class: 'f-t', points: pts([proj(n.x, n.y, z1), proj(x1, n.y, z1), proj(x1, y1, z1), proj(n.x, y1, z1)]) }, g);
    const rec = { n, g, cells: [], glow: 0 };
    if (n.art) {
      const face = n.face || 't', [fw, fh] = faceSize(n, face);
      const f = el('g', { transform: `matrix(${faceMatrix(n, face)})`, class: 'art' }, g);
      if (n.art === 'cat') cat(f, fw, fh);
      else if (n.art === 'lens') { el('circle', { cx: fw / 2, cy: fh / 2, r: fw * .34, class: 'lens' }, f); el('circle', { cx: fw / 2, cy: fh / 2, r: fw * .17, class: 'lens-in' }, f); }
      else rec.cells = cells(f, fw, fh, n.art[0], n.art[1]);
    }
    if (n.label) {
      const [lx, ly] = n.lp === 'back' ? proj(n.x, n.y, z1) : proj(x1, y1, z0);
      rec.lab = el('text', { x: lx, y: ly, class: 'lab', 'text-anchor': 'middle' }, this.gLab); rec.lab.textContent = n.label;
      rec.lx = lx; rec.ly = ly; rec.back = n.lp === 'back';
      const [bx] = proj(n.x + n.w / 2, n.y + n.d / 2, z1); rec.bx = bx; rec.by = proj(n.x, n.y, z1)[1] - 4;
      rec.badge = el('g', { class: 'badge' }, this.gLab); el('rect', { rx: 6 }, rec.badge); el('text', { 'text-anchor': 'middle' }, rec.badge);
    }
    if (n.desc) {
      g.classList.add('tap'); g.setAttribute('tabindex', 0); g.setAttribute('role', 'button'); g.setAttribute('aria-label', `${n.label} 설명 보기`);
      g.addEventListener('click', () => this.onNode(n));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); this.onNode(n); } });
    }
    this.nodes[id] = rec;
  }

  // 두 부품 사이의 길. 직통 선이 없으면 공용 통로(bus)를 거친다.
  route(a, b) {
    const w = this.world, L = w.links || {};
    if (L[`${a}>${b}`]) return L[`${a}>${b}`];
    if (L[`${b}>${a}`]) return [...L[`${b}>${a}`]].reverse();
    const A = w.nodes[a].via, B = w.nodes[b].via;
    if (A && B) return [...A, ...[...B].reverse()];
    const c = n => [n.x + n.w / 2, n.y + n.d / 2]; return [c(w.nodes[a]), c(w.nodes[b])];
  }
  path(ids) {
    const z = (this.world.tz ?? this.world.z ?? 0) + .1; let p = [];
    for (let i = 1; i < ids.length; i++) p = p.concat(this.route(ids[i - 1], ids[i]));
    p = p.map(q => proj(q[0], q[1], z)).filter((q, i, a) => !i || q[0] !== a[i - 1][0] || q[1] !== a[i - 1][1]);
    const acc = [0]; for (let i = 1; i < p.length; i++) acc.push(acc[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    return { p, acc, len: acc.at(-1) };
  }
  at(P, t) {
    const d = P.len * t; let i = 1; while (i < P.acc.length - 1 && P.acc[i] < d) i++;
    const k = (d - P.acc[i - 1]) / (P.acc[i] - P.acc[i - 1] || 1), a = P.p[i - 1], b = P.p[i];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  }

  setStep({ script = [], focus, hide = [], off = [], cam }) {
    this.off = new Set(off);
    for (const [id, r] of Object.entries(this.nodes)) {
      const dim = focus && !r.n.slab && !focus.includes(id);
      const hidden = hide.includes(id);
      for (const e of [r.g, r.lab, r.badge]) if (e) { e.classList.toggle('dim', !!dim); e.classList.toggle('gone', hidden); e.classList.toggle('off', this.off.has(id)); }
      if (r.n.desc) r.g.setAttribute('tabindex', hidden ? -1 : 0);
    }
    for (const [ids, e] of this.wires) e.classList.toggle('gone', ids.some(i => hide.includes(i)));
    this.script = script.map(ev => {
      const acts = [ev, ...(ev.with || [])].map(a => ({ ...a, P: a.go && this.path(a.go) }));
      const long = Math.max(0, ...acts.map(a => a.P ? a.P.len * 4.2 + (a.n || 1) * 120 : 0));
      const ms = ev.ms || clamp(Math.max(long, (ev.say || '').length * 62), 1700, 4200);
      return { ...ev, acts, ms };
    });
    this.script.init = script.init; this.done = false;
    this.lookAt(cam); this.seek(0);
  }
  lookAt(ids) {
    const box = [1e9, 1e9, -1e9, -1e9];
    for (const [id, { n }] of Object.entries(this.nodes)) {
      if (ids && !ids.includes(id)) continue;
      for (const x of [n.x, n.x + n.w]) for (const y of [n.y, n.y + n.d]) for (const z of [n.z || 0, (n.z || 0) + n.h]) {
        const [a, b] = proj(x, y, z); box[0] = Math.min(box[0], a); box[1] = Math.min(box[1], b); box[2] = Math.max(box[2], a); box[3] = Math.max(box[3], b);
      }
    }
    const pad = 46; this.target = [box[0] - pad, box[1] - pad - 14, box[2] - box[0] + pad * 2, box[3] - box[1] + pad * 2 + 22];
    this.from = this.view && [...this.view]; this.camT = this.from && !reduced.matches ? 0 : 1;
    if (this.camT === 1) this.applyView(this.target);
  }
  applyView(v) { this.view = [...v]; this.svg.setAttribute('viewBox', v.map(n => n.toFixed(1)).join(' ')); this.fitLabels(); }
  fitLabels() {
    if (!this.view || !this.nodes) return;
    const r = this.host.getBoundingClientRect(); if (!r.width || !r.height) return;
    const scale = Math.min(r.width / this.view[2], r.height / this.view[3]);
    const fs = (r.width < 560 ? 11.5 : 14.5) / scale; this.fs = fs;
    this.svg.style.setProperty('--fs', `${fs}px`);
    for (const rec of Object.values(this.nodes)) if (rec.lab) { rec.lab.setAttribute('y', rec.back ? rec.ly - fs * .7 : rec.ly + fs * 1.15); this.placeBadge(rec); }
  }
  placeBadge(rec) {
    const [box, t] = rec.badge.children, s = t.textContent, fs = this.fs || 14;
    rec.badge.style.display = s ? '' : 'none'; if (!s) return;
    const w = [...s].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 1 : .6), 0) * fs * .9 + fs * 1.1, y = rec.by - fs * .5 - (rec.back ? fs * 1.75 : 0);
    t.setAttribute('x', rec.bx); t.setAttribute('y', y);
    box.setAttribute('x', rec.bx - w / 2); box.setAttribute('y', y - fs * 1.15); box.setAttribute('width', w); box.setAttribute('height', fs * 1.65);
  }

  // i번째 사건 직전까지의 상태를 다시 만든다 → 어느 지점으로든 건너뛸 수 있다.
  seek(i) {
    this.i = i; this.t = 0; this.done = false;
    const set = { ...(this.script.init || {}) }, state = {};
    for (let k = 0; k < i; k++) { Object.assign(set, this.script[k]?.set); Object.assign(state, this.script[k]?.state); }
    this.applySet(set, true); this.applyState(state, true);
    this.gTok.replaceChildren(); this.live = null; this.announce();
    if (!this.playing) this.paint(this.stillT());
  }
  stillT() { return .55; }
  announce() { const ev = this.script[this.i]; if (ev) this.onEvent(this.i, ev, this.script.length); }
  applySet(set, reset) {
    for (const [id, r] of Object.entries(this.nodes)) { if (!r.badge) continue; if (reset || id in set) { r.badge.lastChild.textContent = set[id] || ''; this.placeBadge(r); } }
  }
  applyState(st, reset) {
    for (const [id, r] of Object.entries(this.nodes)) if (reset || id in st) { if (st[id]) r.g.dataset.state = st[id]; else delete r.g.dataset.state; }
  }
  toggle(p = !this.playing) { this.playing = p; }

  tick(dt) {
    if (this.camT < 1) { this.camT = Math.min(1, this.camT + dt / 650); const k = ease(this.camT); this.applyView(this.target.map((v, i) => this.from[i] + (v - this.from[i]) * k)); }
    if (!this.script?.length || !this.playing) return;
    const ev = this.script[this.i]; this.t += dt * this.speed;
    if (this.t < ev.ms) return this.paint(this.t / ev.ms);
    if (!this.done) { this.paint(1); this.applySet(ev.set || {}); this.applyState(ev.state || {}); this.done = true; }
    if (this.t < ev.ms + (this.i === this.script.length - 1 ? 2200 : 260)) return;
    this.done = false; const next = (this.i + 1) % this.script.length;
    if (next === 0) this.seek(0); else { this.i = next; this.t = 0; this.live = null; this.gTok.replaceChildren(); this.announce(); }
  }
  paint(t) {
    const ev = this.script[this.i]; if (!ev) return;
    if (!this.live) {
      this.live = ev.acts.map(a => a.P ? Array.from({ length: a.n || 1 }, (_, k) => this.token(a, k)) : null);
      this.busy = new Set(ev.acts.flatMap(a => a.work ? [].concat(a.work) : []));
      for (const [id, r] of Object.entries(this.nodes)) r.g.classList.toggle('busy', this.busy.has(id));
    }
    ev.acts.forEach((a, k) => {
      if (a.P) this.live[k].forEach((g, j, all) => {
        const lag = .09 * j, tt = clamp((t - lag) / (1 - .09 * (all.length - 1)) * 1.08, 0, 1), [x, y] = this.at(a.P, ease(tt));
        g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); g.style.opacity = t < lag ? 0 : 1;
      });
    });
    for (const [id, r] of Object.entries(this.nodes)) if (r.cells.length) this.light(r, this.busy.has(id) ? t : -1);
    this.onProgress?.(this.i, t);
  }
  // 계산 방식의 차이를 불빛으로: 하나씩(serial) / 줄 단위(rows) / 한꺼번에(all)
  light(r, t) {
    const N = r.cells.length, mode = r.n.mode || 'all', cols = r.n.art[0];
    r.cells.forEach((c, i) => {
      let o = 0;
      if (t >= 0) {
        if (mode === 'serial') o = Math.floor(t * 3.999 * N) % N === i ? 1 : 0;
        else if (mode === 'rows') { const rows = N / cols; o = Math.floor(t * 2.999 * rows) % rows === Math.floor(i / cols) ? 1 : 0; }
        else o = .35 + .65 * Math.max(0, Math.sin((t * 4 - (i % cols + Math.floor(i / cols)) / cols * .35) * Math.PI));
      }
      c.style.setProperty('--on', o.toFixed(2));
    });
  }
  token(a, k) {
    const g = el('g', { class: `tok tok-${a.tok || 'image'}` }, this.gTok), s = .46, q = (x, y, z) => proj(x - s / 2, y - s / 2, z);
    el('polygon', { class: 'f-y', points: pts([q(0, s, s), q(s, s, s), q(s, s, 0), q(0, s, 0)]) }, g);
    el('polygon', { class: 'f-x', points: pts([q(s, 0, s), q(s, s, s), q(s, s, 0), q(s, 0, 0)]) }, g);
    el('polygon', { class: 'f-t', points: pts([q(0, 0, s), q(s, 0, s), q(s, s, s), q(0, s, s)]) }, g);
    if (!k) { const t = el('text', { class: 'tok-lab', 'text-anchor': 'middle' }, g); t.setAttribute('y', -24); t.textContent = a.label || TOKENS[a.tok || 'image']; }
    return g;
  }
}
