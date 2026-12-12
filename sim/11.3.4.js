// 11.3.4 Try it: prediction bands from coin-flip paths.
// From 52 cases, each week a fair coin adds or takes away a fixed move. The learner runs many paths,
// watches where they end, and sets a band around 52 to see what share of endings it holds.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const MID = 52;
  let hz = 4, step = 2, w = 2, paths = [], ends = [], outsideSeen = false;

  const choose = (n, r) => { let c = 1; for (let i = 1; i <= r; i++) c = c * (n - r + i) / i; return Math.round(c); };
  const values = () => Array.from({ length: hz + 1 }, (_, k) => MID + step * (2 * k - hz));
  const exactIn = () => values().reduce((p, v, k) => p + (Math.abs(v - MID) <= w ? choose(hz, k) : 0), 0);
  const minW = () => { const all = 2 ** hz; for (let q = 0; q <= step * hz; q++) { const keep = w; w = q; const e = exactIn(); w = keep; if (e / all >= 0.9) return q; } return step * hz; };

  const svg = s('svg', { viewBox: '0 0 700 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = () => h('span', { class: 'sim-note', style: { margin: 0, minWidth: '10rem' } });
  const hL = lab(), sL = lab(), wL = lab();
  const hIn = h('input', { type: 'range', min: 1, max: 8, value: hz, oninput: e => { hz = +e.target.value; clear(); } });
  const sIn = h('input', { type: 'range', min: 1, max: 4, value: step, oninput: e => { step = +e.target.value; clear(); } });
  const wIn = h('input', { type: 'range', min: 0, max: 16, value: w, oninput: e => { w = +e.target.value; draw(); } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: a band from many possible paths'),
    h('p', { class: 'sub' }, 'Each week a fair coin moves demand up or down. Run many paths from 52 cases and see where they end. The shaded band is your prediction band.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Flip one path', () => run(1)), btn('Run 100 paths', () => run(100), 'go'), btn('Clear paths', () => clear())),
        h('div', { class: 'sim-row' }, hL, hIn), h('div', { class: 'sim-row' }, sL, sIn), h('div', { class: 'sim-row' }, wL, wIn),
        h('div', { class: 'sim-row' }, btn('Start again', () => { hz = 4; step = 2; w = 2; hIn.value = 4; sIn.value = 2; clear(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With 4 weeks ahead and moves of 2, set the band to 48 – 56. How many of the 16 endings are inside?',
      check: q => q.hz === 4 && q.step === 2 && q.w === 4,
      why: '4 + 6 + 4 = 14 of the 16 equally likely endings. The two most extreme paths land outside.' },
    { text: 'Keep that band and run at least 300 paths. Is the share inside close to 14 of 16 (87.5%)?',
      check: q => q.hz === 4 && q.step === 2 && q.w === 4 && q.n >= 300,
      why: 'Close, but not exact: chance wobbles. The more paths you run, the closer it gets to 87.5%.' },
    { text: 'Set 8 weeks ahead. Find the narrowest band that still holds at least 9 in 10 endings.',
      check: q => q.hz === 8 && q.w === q.minW,
      why: 'Further ahead, more moves add up, so the fan opens and the band must be wider to hold the same share.' },
    { text: 'Run paths until at least one ends outside your band.',
      check: q => q.outsideSeen,
      why: 'The band edges are not limits on what can happen. Some paths still land outside.' },
  ]);

  function clear() { paths = []; ends = []; draw(); }
  function run(n) {
    for (let i = 0; i < n; i++) {
      const p = [MID]; for (let t = 0; t < hz; t++) p.push(p[t] + (Math.random() < 0.5 ? step : -step));
      paths.push(p); ends.push(p[hz]);
      if (Math.abs(p[hz] - MID) > w && chal.index === 3) outsideSeen = true;
    }
    if (paths.length > 120) paths = paths.slice(-120);
    draw();
  }

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 420 : 700, F = NARROW ? 1.15 : 1, X0 = NARROW ? 40 : 56, TOP = 30, BASE = 370;
  const XF = VW * 0.58, XH = XF + 14, XH1 = VW - 12;   // fan ends at XF, histogram to the right
  svg.setAttribute('viewBox', `0 0 ${VW} 420`);

  function draw() {
    wIn.max = step * hz; if (w > step * hz) { w = step * hz; } wIn.value = w;
    const k = [], T = (x, y, txt, col, size = 14, anchor = 'middle', wt = 400) =>
      k.push(s('text', { x, y, fill: col, 'font-size': size * F, 'font-weight': wt, 'text-anchor': anchor, 'font-family': 'Consolas, monospace' }, txt));
    const R = step * hz + step, yv = c => (TOP + BASE) / 2 - (c - MID) / R * (BASE - TOP) / 2, xt = t => X0 + (XF - X0) * t / hz;
    // band
    k.push(s('rect', { x: X0, y: yv(MID + w), width: XH1 - X0, height: Math.max(2, yv(MID - w) - yv(MID + w)), fill: C.amber, 'fill-opacity': .13 }),
      s('line', { x1: X0, x2: XH1, y1: yv(MID + w), y2: yv(MID + w), stroke: C.amber, 'stroke-dasharray': '6 5' }),
      s('line', { x1: X0, x2: XH1, y1: yv(MID - w), y2: yv(MID - w), stroke: C.amber, 'stroke-dasharray': '6 5' }));
    k.push(s('line', { x1: X0, x2: XF, y1: yv(MID), y2: yv(MID), stroke: C.cyan, 'stroke-width': 2, 'stroke-dasharray': '3 4' }));
    paths.forEach(p => k.push(s('polyline', { points: p.map((c, t) => `${xt(t)},${yv(c)}`).join(' '), fill: 'none', stroke: C.violet, 'stroke-width': 2, 'stroke-opacity': .25 })));
    k.push(s('circle', { cx: X0, cy: yv(MID), r: 7, fill: C.cyan }));
    const lab0 = NARROW ? 'w12' : 'wk 12', labE = NARROW ? `w${12 + hz}` : `wk ${12 + hz}`;
    T(X0, BASE + 32, lab0, C.muted, 13, 'start'); T(XF, BASE + 32, labE, C.muted, 13, 'middle');
    // ending values with exact counts and simulated bars
    const vals = values(), all = 2 ** hz, cnt = vals.map(v => ends.filter(e => e === v).length), cmax = Math.max(1, ...cnt);
    const showAll = hz <= 6 || !NARROW;
    vals.forEach((v, kk) => {
      const yy = yv(v), inside = Math.abs(v - MID) <= w, len = cnt[kk] / cmax * (XH1 - XH - 96 * F);
      k.push(s('rect', { x: XH + 34 * F, y: yy - 6, width: Math.max(0, len), height: 12, rx: 3, fill: inside ? C.amber : C.pink, 'fill-opacity': .8 }));
      if (showAll || kk % 2 === 0) T(XH + 30 * F, yy + 5, v, inside ? C.amber : C.muted, 13, 'end', 700);
      if (showAll || kk % 2 === 0) T(XH1, yy + 5, `${choose(hz, kk)}/${all}`, C.muted, 13, 'end');
    });
    T(XH1, TOP - 10, 'ways', C.muted, 13, 'end');
    svg.replaceChildren(...k);

    const ex = exactIn(), n = ends.length, inS = ends.filter(e => Math.abs(e - MID) <= w).length;
    fbox(box, [`moves: ±${step} for ${hz} week${hz > 1 ? 's' : ''} → ${all} equally likely paths`,
      [`band: ${MID - w} to ${MID + w}`, C.amber],
      [`exact: ${ex} of ${all} endings inside = ${Math.round(1000 * ex / all) / 10}%`, C.green],
      n ? `paths run: ${inS} of ${n} inside = ${Math.round(1000 * inS / n) / 10}%` : 'paths run: none yet']);
    note.textContent = 'The middle stays at 52 because every move up has a move down partner. The fan opens wider the further ahead you look.';
    hL.textContent = `Weeks ahead: ${hz}`; sL.textContent = `Move per week: ±${step}`; wL.textContent = `Band: 52 ± ${w}`;
    chal.update({ hz, step, w, n, minW: minW(), outsideSeen });
  }
  draw();
  return () => {};
}
