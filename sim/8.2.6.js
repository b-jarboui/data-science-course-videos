// 8.2.6 Try it: propensity scores and matching.
// Each commuter's envelope holds the chance of a pass at their workplace (passes there ÷ 8).
// Tap a pass holder, then someone without a pass: they pair only if their scores match. Compare times inside pairs.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 330;
  const T = [[25, 30], [45, 50]];   // [pass, no pass] minutes at Central, Hill
  let p = [6, 2], pairs = [], pick = null, msg = '', crossTried = false, newData = 0;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: pair people with the same chance'),
    h('p', { class: 'sub' }, 'Ring = got a pass. The number is the trip in minutes. Drag a commuter onto a partner from the other pass group (or tap one, then the other).'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Pair at Central', () => auto(0), 'go'), btn('Pair at Hill', () => auto(1)),
          btn('Clear pairs', () => { pairs = []; pick = null; msg = ''; draw(); }),
          btn('New data', () => { do { p = [rnd(1, 7), rnd(1, 7)]; } while (p[0] === p[1]); pairs = []; pick = null; msg = ''; newData++; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const id = (r, i) => r * 8 + i, row = d => d >> 3, isPass = d => (d & 7) < p[row(d)];
  const paired = d => pairs.some(q => q.includes(d));
  const nPairs = r => pairs.filter(q => row(q[0]) === r).length;
  const maxPairs = r => Math.min(p[r], 8 - p[r]);
  const chal = challenges(ch, [
    { text: 'Pair someone with a pass at Central with someone without one.',
      check: x => x.n0 >= 1, why: 'Their envelopes show the same chance, so they make a fair pair.' },
    { text: 'Try to pair a Central pass holder with a Hill commuter who has no pass.',
      check: x => x.crossTried, why: 'Their scores differ, so they are not a match: the Hill person had a much smaller chance of a pass.' },
    { text: 'Make all the Hill pairs. Who is left without a match?',
      check: x => x.n1 === x.m1 && x.m1 > 0, why: 'Whoever is on the bigger side at Hill (in the lesson, four people without a pass) has no partner. The answer describes only the matched people.' },
    { text: 'Tap New data and make every possible pair at both workplaces.',
      check: x => x.newData > 0 && x.n0 === x.m0 && x.n1 === x.m1, why: 'Matched people = 2 × (pairs). Everyone else is left out of the comparison.' },
  ]);

  function tryPair(a, b) {
    if (isPass(a) === isPass(b)) { msg = 'Pick one person with a pass and one without.'; return; }
    if (row(a) !== row(b)) { msg = `Scores differ (${score(row(a))} vs ${score(row(b))}): not a match.`; crossTried = true; return; }
    if (paired(a) || paired(b)) { msg = 'One of them already has a partner.'; return; }
    pairs.push([a, b]); msg = 'Matched: same score.';
  }
  function auto(r) {
    const ps = [...Array(8).keys()].map(i => id(r, i)).filter(d => isPass(d) && !paired(d));
    const ns = [...Array(8).keys()].map(i => id(r, i)).filter(d => !isPass(d) && !paired(d));
    if (ps.length && ns.length) { pairs.push([ps[0], ns[0]]); msg = 'Matched: same score.'; } else msg = 'No partner left on one side.';
    draw();
  }
  const score = r => { const g = (a, b) => b ? g(b, a % b) : a, d = g(p[r], 8); return `${p[r] / d}/${8 / d}`; };

  const x0 = NARROW ? 112 : 140, gap = (VW - x0 - 12) / 8;
  const pos = d => ({ x: x0 + gap * ((d & 7) + 0.5), y: 70 + row(d) * 120 });
  const toSvg = e => { const q = svg.createSVGPoint(); q.x = e.clientX; q.y = e.clientY; return q.matrixTransform(svg.getScreenCTM().inverse()); };
  const hit = e => { const q = toSvg(e); let best = -1, bd = 30;
    for (let d = 0; d < 16; d++) { const c = pos(d), dd = Math.hypot(q.x - c.x, q.y - c.y); if (dd < bd) { bd = dd; best = d; } }
    return best; };
  let start = -1;   // dot under the finger at pointerdown: drag onto a partner, or tap two dots in turn
  svg.addEventListener('pointerdown', e => { start = hit(e); if (start >= 0) svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointercancel', () => { start = -1; });
  svg.addEventListener('pointerup', e => {
    if (start < 0) return;
    const best = hit(e), a = start; start = -1;
    if (best >= 0 && best !== a) { tryPair(a, best); pick = null; }
    else if (best === a) {
      if (pick === null || pick === a) pick = pick === a ? null : a;
      else { tryPair(pick, a); pick = null; }
    }
    draw();
  });

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' };
    ['Central', 'Hill'].forEach((nm, r) => {
      const y = 70 + r * 120;
      k.push(s('text', { x: 12, y: y - 4, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700 }, nm),
        s('text', { x: 12, y: y + 18 * F, fill: C.amber, 'font-size': 14 * F, ...mono }, `score ${score(r)}`));
    });
    pairs.forEach(([a, b]) => { const A = pos(a), B = pos(b);
      k.push(s('path', { d: `M${A.x} ${A.y + 22} Q${(A.x + B.x) / 2} ${A.y + 56} ${B.x} ${B.y + 22}`, fill: 'none', stroke: C.green, 'stroke-width': 3 })); });
    for (let d = 0; d < 16; d++) {
      const c = pos(d), r = row(d), pass = isPass(d), on = paired(d);
      k.push(s('circle', { cx: c.x, cy: c.y, r: NARROW ? 16 : 17, fill: on ? C.green : (r ? C.violet : C.cyan), 'fill-opacity': .88 }),
        s('text', { x: c.x, y: c.y + 5, fill: C.bg, 'font-size': 13 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, T[r][pass ? 0 : 1]));
      if (pass) k.push(s('circle', { cx: c.x, cy: c.y, r: NARROW ? 19 : 22, fill: 'none', stroke: C.amber, 'stroke-width': 3 }));
      if (d === pick) k.push(s('circle', { cx: c.x, cy: c.y, r: 27, fill: 'none', stroke: C.ink, 'stroke-width': 2, 'stroke-dasharray': '4 3' }));
    }
    if (msg) k.push(s('text', { x: VW / 2, y: VH - 12, fill: msg.startsWith('Matched') ? C.green : C.pink, 'font-size': 14 * F, 'text-anchor': 'middle' }, msg));
    svg.replaceChildren(...k);
    const gaps = pairs.map(([a, b]) => { const pa = isPass(a) ? a : b, na = pa === a ? b : a; return T[row(pa)][0] - T[row(na)][1]; });
    const avg = gaps.length ? gaps.reduce((x, y) => x + y, 0) / gaps.length : null;
    fbox(box, [`Central: ${p[0]} ÷ 8 = ${score(0)}`, `Hill:    ${p[1]} ÷ 8 = ${score(1)}`,
      [`pairs: ${pairs.length} (${2 * pairs.length} of 16 people matched)`, C.green],
      gaps.length ? [`average gap inside pairs = ${fmt(avg)} min`, C.amber] : ['no pairs yet', C.muted]]);
    note.textContent = 'A propensity score is the chance of a pass for someone like this person, not what happened. Equal scores still need a check for missing shared causes.';
    chal.update({ n0: nPairs(0), n1: nPairs(1), m0: maxPairs(0), m1: maxPairs(1), crossTried, newData });
  }
  draw();
}
