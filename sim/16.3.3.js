// 16.3.3 Try it: shadow deployment. Both models score every parcel; only the current model decides.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const START = [{ n: 'Nell', route: 'North', cur: 40, cand: 60 }, { n: 'Sage', route: 'South', cur: 60, cand: 60 }];
  const NAMES = ['Nell', 'Sage', 'Ivy', 'Otto', 'Ruby', 'Finn'];
  let ps = START.map(p => ({ ...p })), sel = 0, lesson = true, newCount = 0, tapped = false;

  const T = (x, y, t, o = {}) => s('text', { x, y, fill: o.c || C.ink, 'font-size': o.f || 15, 'text-anchor': o.a || 'middle',
    'font-weight': o.w || 400, 'font-family': 'Consolas, monospace' }, t);
  const svg = s('svg', { viewBox: '0 0 480 380' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selL = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: a model in the shadow'),
    h('p', { class: 'sub' }, 'Both models score the same parcels. A score of 50% or more gets a flag. Only the current model controls the real decision. Tap a parcel to select it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Candidate −10', () => bump(-10)), btn('Candidate +10', () => bump(10)), selL),
        h('div', { class: 'sim-row' },
          btn('New data', () => {
            const n = rnd(4, 6);
            ps = NAMES.slice(0, n).map(name => { const cur = rnd(1, 9) * 10; return { n: name, route: rnd(0, 1) ? 'North' : 'South', cur, cand: Math.max(10, Math.min(90, cur + rnd(-3, 3) * 10)) }; });
            sel = 0; lesson = false; newCount++; tapped = false; draw();
          }, 'go'),
          btn('Lesson parcels', () => { ps = START.map(p => ({ ...p })); sel = 0; lesson = true; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function bump(d) { ps[sel].cand = Math.max(0, Math.min(100, ps[sel].cand + d)); draw(); }
  const flags = key => ps.filter(p => p[key] >= 50).length;

  const chal = challenges(ch, [
    { text: 'Change the candidate’s score for Nell so both models flag the same parcels.',
      check: st => st.lesson && st.agree, why: 'Below 50% the candidate no longer flags Nell, so the flag counts match: 1 and 1.' },
    { text: 'Make the candidate flag fewer parcels than the current model.',
      check: st => st.lesson && st.diff < 0, why: 'A negative difference: the candidate would send fewer parcels to review.' },
    { text: 'Press “New data” and tap a parcel where the two models disagree. Which model decides?',
      check: st => !st.lesson && st.tapped && st.selDisagree, why: 'The current model. The candidate’s flag is only saved for comparison.' },
  ]);

  const hit = [];
  svg.addEventListener('click', e => {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse());
    const o = hit.find(o => q.y >= o.y0 && q.y <= o.y1);
    if (o) { sel = o.i; tapped = true; draw(); }
  });

  function draw() {
    const k = []; hit.length = 0;
    const X0 = 150, X1 = 410, gx = v => X0 + (X1 - X0) * v / 100;
    k.push(T(80, 24, 'parcel', { c: C.muted, f: 14 }), T(gx(50), 24, '50% review line', { c: C.pink, f: 14 }));
    const rowH = Math.min(70, 300 / ps.length);
    ps.forEach((p, i) => {
      const y = 46 + i * rowH, on = i === sel;
      hit.push({ y0: y, y1: y + rowH, i });
      if (on) k.push(s('rect', { x: 6, y, width: 468, height: rowH - 4, rx: 8, fill: '#ffffff', 'fill-opacity': .05, stroke: C.line }));
      k.push(T(80, y + rowH / 2 + 5, p.n, { w: 700 }));
      [['cur', C.cyan, 0.3], ['cand', C.violet, 0.62]].forEach(([key, col, f]) => {
        const cy = y + rowH * f, v = p[key];
        k.push(s('line', { x1: X0, x2: gx(v), y1: cy, y2: cy, stroke: col, 'stroke-width': 8, 'stroke-linecap': 'round' }));
        if (v >= 50) k.push(s('path', { d: `M${X0 - 30},${cy - 7} l0,14 M${X0 - 30},${cy - 7} l12,4 l-12,4`, stroke: col, 'stroke-width': 2, fill: col }));
        k.push(T(gx(v) + 10, cy + 5, v + '%', { a: 'start', c: col, f: 14, w: 700 }));
      });
    });
    k.push(s('line', { x1: gx(50), x2: gx(50), y1: 32, y2: 46 + ps.length * rowH, stroke: C.pink, 'stroke-dasharray': '6 5', 'stroke-width': 2 }));
    const yl = 46 + ps.length * rowH + 22;
    k.push(s('rect', { x: 24, y: yl - 11, width: 22, height: 8, rx: 3, fill: C.cyan }), T(52, yl, 'current model (decides)', { a: 'start', c: C.cyan, f: 14 }),
      s('rect', { x: 24, y: yl + 11, width: 22, height: 8, rx: 3, fill: C.violet }), T(52, yl + 22, 'candidate (shadow, saved only)', { a: 'start', c: C.violet, f: 14 }));
    svg.setAttribute('viewBox', `0 0 480 ${yl + 40}`);
    svg.replaceChildren(...k);
    const p = ps[sel], fc = flags('cur'), fd = flags('cand');
    selL.textContent = `Selected: ${p.n}`;
    fbox(box, [[`${p.n}: current ${p.cur}%, candidate ${p.cand}%`, C.ink],
      [`real decision (current): ${p.cur >= 50 ? 'review' : 'no review'}`, C.cyan],
      [`candidate would say: ${p.cand >= 50 ? 'review' : 'no review'}`, C.violet],
      `flags: current ${fc}, candidate ${fd}`,
      [`difference = ${fd} − ${fc} = ${fd - fc}`, C.amber]]);
    note.textContent = 'More flags do not mean better predictions. Compare the scores with real delivery results to judge the candidate.';
    chal.update({ lesson, agree: ps.every(q => (q.cur >= 50) === (q.cand >= 50)), diff: fd - fc, selDisagree: (p.cur >= 50) !== (p.cand >= 50), tapped });
  }
  draw();
}
