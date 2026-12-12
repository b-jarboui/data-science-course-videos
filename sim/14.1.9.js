// 14.1.9 Try it: silhouette score of each station.
// Tap a station to see a (own group) and b (other group); switch its group; move stations; see every score on a -1..+1 line.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const L = ['A', 'B', 'C', 'D', 'E', 'F'], COL = [C.cyan, C.amber], GN = ['blue', 'orange'];
  const P0 = [[1, 1], [2, 2], [3, 3], [7, 1], [8, 2], [9, 6]], G0 = [0, 0, 0, 1, 1, 1];
  let pts = P0.map(p => p.slice()), grp = G0.slice(), sel = 0, lesson = true, fresh = false;

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const W = NARROW ? 420 : 700, F = NARROW ? 1.2 : 1, X0 = 40 * F, U = (W - X0 - 20) / 10, Y0 = 30 + 7 * U;
  const grid = s('svg', { viewBox: `0 0 ${W} ${Y0 + 46 * F}` });
  const line = s('svg', { viewBox: `0 0 ${W} ${120 * F}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: does a station belong in its group?'),
    h('p', { class: 'sub' }, 'Tap a station to see its silhouette score. a is the mean distance to its own group, b to the other group. Switch its group or move it, and watch every score change.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, grid,
        h('div', { class: 'sim-row' },
          btn('Switch group of selected', switchGroup, 'go'),
          btn('←', () => move(-1, 0)), btn('→', () => move(1, 0)), btn('↓', () => move(0, -1)), btn('↑', () => move(0, 1))),
        h('div', { class: 'sim-row' },
          btn('New data', newData), btn('Lesson data', () => { pts = P0.map(p => p.slice()); grp = G0.slice(); sel = 0; lesson = true; fresh = false; draw(); })),
        line),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const r2 = x => Math.round(x * 100) / 100;
  function score(i) {
    const own = pts.filter((_, j) => j !== i && grp[j] === grp[i]), oth = pts.filter((_, j) => grp[j] !== grp[i]);
    if (!own.length) return { a: 0, b: 0, s: 0, alone: true, own, oth };
    const a = own.reduce((t, q) => t + dist(pts[i], q), 0) / own.length;
    const b = oth.reduce((t, q) => t + dist(pts[i], q), 0) / oth.length;
    return { a, b, s: (b - a) / Math.max(a, b), alone: false, own, oth };
  }
  function lessonState() { lesson = pts.every((p, i) => p[0] === P0[i][0] && p[1] === P0[i][1]); }
  function switchGroup() {
    const g = 1 - grp[sel];
    if (grp.filter(x => x === grp[sel]).length === 1) { note.textContent = 'Each group must keep at least one station.'; return; }
    grp[sel] = g; draw();
  }
  function move(dx, dy) {
    const p = [Math.max(0, Math.min(10, pts[sel][0] + dx)), Math.max(0, Math.min(7, pts[sel][1] + dy))];
    if (pts.some(q => q[0] === p[0] && q[1] === p[1])) return;
    pts[sel] = p; lessonState(); draw();
  }
  function newData() {
    const c = [[rnd(1, 3), rnd(1, 5)], [rnd(7, 9), rnd(1, 5)]], out = [];
    for (let k = 0; k < 6; k++) {
      let p;
      do { const m = c[k < 3 ? 0 : 1]; p = [m[0] + rnd(-1, 1), Math.max(0, Math.min(7, m[1] + rnd(-1, 2)))]; }
      while (out.some(q => q[0] === p[0] && q[1] === p[1]));
      out.push(p);
    }
    pts = out; grp = [0, 1, 0, 1, 1, 0]; sel = 0; lesson = false; fresh = true; draw();
  }

  const px = p => [X0 + p[0] * U, Y0 - p[1] * U];
  const T = (x, y, t, fill = C.ink, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size * F, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);
  grid.addEventListener('pointerdown', e => {
    const m = grid.createSVGPoint(); m.x = e.clientX; m.y = e.clientY;
    const q = m.matrixTransform(grid.getScreenCTM().inverse());
    let best = -1, bd = 22 * F;
    pts.forEach((p, i) => { const [x, y] = px(p), d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { sel = best; draw(); }
  });

  const chal = challenges(ch, [
    { text: 'With the lesson data, tap station B. Is its score close to +1, 0 or −1?',
      check: st => st.lesson && st.sel === 1 && st.lessonGroups, why: 'About 0.78, close to +1: B is much nearer its own group (1.41) than the orange group (6.39).' },
    { text: 'Give station C the wrong group (orange) and tap it. Make its score negative.',
      check: st => st.lesson && st.sel === 2 && st.grp[2] === 1 && st.s < 0, why: 'About −0.61: C is closer, on average, to the blue group, so a is larger than b.' },
    { text: 'Switch groups until one station is alone in its group. What score does it get?',
      check: st => st.anyAlone, why: 'A station alone in its group gets a score of 0 by convention: there is no a to measure.' },
    { text: 'Press New data, then switch groups until the mean score of all six stations is above 0.6.',
      check: st => st.fresh && st.mean > 0.6, why: 'When each group holds stations that sit together, every a is small and every b is large.' },
  ]);

  function draw() {
    const sc = pts.map((_, i) => score(i)), me = sc[sel], mean = sc.reduce((t, x) => t + x.s, 0) / 6;
    const k = [];
    for (let x = 0; x <= 10; x++) {
      const [gx] = px([x, 0]);
      k.push(s('line', { x1: gx, x2: gx, y1: Y0, y2: Y0 - 7 * U, stroke: C.line }));
      if (x % 2 === 0) k.push(T(gx, Y0 + 20 * F, x, C.muted, 13));
    }
    for (let y = 0; y <= 7; y++) {
      const gy = Y0 - y * U;
      k.push(s('line', { x1: X0, x2: X0 + 10 * U, y1: gy, y2: gy, stroke: C.line }));
      if (y) k.push(T(X0 - 8, gy + 5, y, C.muted, 13, 'end'));
    }
    k.push(T(X0 + 10 * U, Y0 + 40 * F, 'Departures →', C.ink, 14, 'end'), T(X0, 20, 'Returns ↑', C.ink, 14, 'start'));
    const [sx, sy] = px(pts[sel]);
    pts.forEach((p, j) => {
      if (j === sel) return;
      const [x, y] = px(p), own = grp[j] === grp[sel];
      k.push(s('line', { x1: sx, y1: sy, x2: x, y2: y, stroke: own ? C.green : C.pink, 'stroke-width': 2, 'stroke-dasharray': own ? '' : '6 5', 'stroke-opacity': .8 }));
    });
    pts.forEach((p, i) => {
      const [x, y] = px(p);
      if (i === sel) k.push(s('circle', { cx: x, cy: y, r: 16 * F, fill: 'none', stroke: C.ink, 'stroke-width': 2 }));
      k.push(s('circle', { cx: x, cy: y, r: 10 * F, fill: COL[grp[i]] }), T(p[0] >= 9 ? x - 18 * F : x + 18 * F, p[1] >= 6 ? y + 26 * F : y - 14 * F, L[i], C.ink, 15, p[0] >= 9 ? 'end' : 'start', 700));
    });
    grid.replaceChildren(...k);

    const la = 30 * F, ra = W - 30 * F, mid = 52 * F, xs = v => la + (v + 1) / 2 * (ra - la), q = [];
    q.push(s('line', { x1: la, x2: ra, y1: mid, y2: mid, stroke: C.muted, 'stroke-width': 2 }));
    [-1, 0, 1].forEach(v => q.push(s('line', { x1: xs(v), x2: xs(v), y1: mid - 8, y2: mid + 8, stroke: C.muted }), T(xs(v), mid + 30 * F, v > 0 ? '+1' : v, C.muted, 14)));
    q.push(T(la, 18 * F, 'Silhouette scores', C.ink, 14, 'start'));
    sc.forEach((o, i) => q.push(s('circle', { cx: xs(o.s), cy: mid, r: (i === sel ? 9 : 6) * F, fill: COL[grp[i]], stroke: i === sel ? C.ink : 'none', 'stroke-width': 2, 'fill-opacity': .85 })));
    q.push(s('polygon', { points: `${xs(mean)},${mid + 12 * F} ${xs(mean) - 7 * F},${mid + 24 * F} ${xs(mean) + 7 * F},${mid + 24 * F}`, fill: C.green }));
    q.push(T(ra, 18 * F, `mean ${fmt(r2(mean))}`, C.green, 14, 'end', 700));
    line.replaceChildren(...q);

    const nm = L[sel], gname = GN[grp[sel]];
    if (me.alone) fbox(box, [[`Station ${nm} (${gname})`, COL[grp[sel]]], 'alone in its group', ['score = 0 (by convention)', C.amber], `mean of all six = ${fmt(r2(mean))}`]);
    else fbox(box, [[`Station ${nm} (${gname})`, COL[grp[sel]]],
      [`a = own group mean   = ${fmt(r2(me.a))}`, C.green], [`b = other group mean = ${fmt(r2(me.b))}`, C.pink],
      `score = (b − a) ÷ larger`, `      = (${fmt(r2(me.b))} − ${fmt(r2(me.a))}) ÷ ${fmt(r2(Math.max(me.a, me.b)))}`,
      [`      = ${fmt(r2(me.s))}`, C.amber], `mean of all six = ${fmt(r2(mean))}`]);
    note.textContent = me.alone ? 'This station has no other member in its group.'
      : me.s > 0.5 ? `${nm} fits its group well: it is much nearer its own group.` : me.s < 0 ? `${nm} is closer, on average, to the other group: a better group may be elsewhere.` : `${nm} sits between the groups: a and b are similar.`;
    chal.update({ lesson, sel, grp, s: me.s, alone: me.alone, anyAlone: sc.some(o => o.alone), fresh, mean, lessonGroups: grp.join() === G0.join() });
  }
  draw();
}
