// 11.3.6 Try it: residual autocorrelation and the one-week Ljung-Box score.
// The learner sets how strongly each miss carries into the next, makes records, reads the lag-one
// correlation and the score n(n+2)r²/(n−1) against the 3.84 cutoff, and runs many records.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const LESSON = [3, 2, 2, 1, -1, -2, -3, -2], CUT = 3.84;
  let phi10 = 4, N = 52, e = [], lesson = false, runs = 0, over = 0, doneShort = false, doneLong = false;

  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  const make = () => { const a = [gauss() * 2]; while (a.length < N) a.push(phi10 / 10 * a[a.length - 1] + gauss() * 2); return a.map(v => Math.round(v * 10) / 10); };
  const lag1 = a => { const m = a.reduce((p, q) => p + q, 0) / a.length; let num = 0, den = 0;
    a.forEach((v, i) => { den += (v - m) ** 2; if (i) num += (v - m) * (a[i - 1] - m); }); return den ? num / den : 0; };
  const score = (r, n) => n * (n + 2) * r * r / (n - 1);
  const r2 = x => Math.round(x * 100) / 100;

  const svg = s('svg', { viewBox: '0 0 700 450' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = () => h('span', { class: 'sim-note', style: { margin: 0, minWidth: '12rem' } });
  const pL = lab(), nL = lab();
  const pIn = h('input', { type: 'range', min: -8, max: 8, value: phi10, oninput: ev => { phi10 = +ev.target.value; fresh(); } });
  const nIn = h('input', { type: 'range', min: 12, max: 104, step: 4, value: N, oninput: ev => { N = +ev.target.value; fresh(); } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: do the misses keep the same direction?'),
    h('p', { class: 'sub' }, 'Each bar is one week’s residual: actual minus forecast. Set how strongly a miss carries into the next week, make records, and check the score against the cutoff.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, pL, pIn), h('div', { class: 'sim-row' }, nL, nIn),
        h('div', { class: 'sim-row' },
          btn('New record (random)', () => fresh(), 'go'), btn('Run 200 records', () => runMany(200)),
          btn('Lesson’s 8 weeks', () => { e = LESSON.slice(); lesson = true; draw(); })),
        h('div', { class: 'sim-row' }, btn('Start again', () => { phi10 = 4; N = 52; pIn.value = 4; nIn.value = 52; fresh(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Press “Lesson’s 8 weeks”. What is the lag-one correlation?',
      check: q => q.lesson,
      why: 'About 0.69: pluses sit next to pluses and minuses next to minuses, so neighbouring misses move together.' },
    { text: 'Set the carry to 0 and run 200 records. About how often does the score clear 3.84?',
      check: q => q.phi10 === 0 && q.runs >= 200,
      why: 'About 5 times in 100. With no link a score that high is uncommon, but chance still makes it happen.' },
    { text: 'Set the carry to −0.6 and make a record whose score clears the cutoff.',
      check: q => q.phi10 <= -5 && !q.lesson && q.Q > CUT,
      why: 'Squaring the correlation makes a strong link count even when the signs keep flipping.' },
    { text: 'With carry 0.3, run 200 records at 12 weeks, then 200 at 104 weeks.',
      check: q => q.doneShort && q.doneLong,
      why: 'The long record catches the link far more often. A low score on a short record is not proof of good forecasts.' },
  ]);

  function fresh() { e = make(); lesson = false; runs = 0; over = 0; draw(); }
  function runMany(m) {
    for (let i = 0; i < m; i++) { const a = make(); if (score(lag1(a), N) > CUT) over++; runs++; e = a; }
    lesson = false;
    if (phi10 === 3 && runs >= 200) { if (N <= 12) doneShort = true; if (N >= 104) doneLong = true; }
    draw();
  }

  // geometry: bars on top; scatter (this week vs last week) and score gauge below
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 420 : 700, F = NARROW ? 1.15 : 1, X0 = 40, X1 = VW - 12;
  svg.setAttribute('viewBox', `0 0 ${VW} 450`);

  function draw() {
    const n = e.length, r = Math.round(lag1(e) * 100) / 100, Q = score(r, n), k = [];   // r rounded first, so the box adds up
    const T = (x, y, txt, col, size = 14, anchor = 'middle', w = 400) =>
      k.push(s('text', { x, y, fill: col, 'font-size': size * F, 'font-weight': w, 'text-anchor': anchor, 'font-family': 'Consolas, monospace' }, txt));
    const M = Math.max(3, ...e.map(Math.abs)), B0 = 34, B1 = 190, mid = (B0 + B1) / 2, yb = v => mid - v / M * (B1 - B0) / 2;
    T(X0 - 30, 18, 'residual each week (actual − forecast)', C.muted, 13, 'start', 700);
    k.push(s('line', { x1: X0, x2: X1, y1: mid, y2: mid, stroke: C.muted }));
    T(X0 - 6, mid + 5, 0, C.muted, 13, 'end');
    const bw = (X1 - X0) / n;
    e.forEach((v, i) => k.push(s('rect', { x: X0 + bw * i + bw * .12, y: Math.min(mid, yb(v)), width: Math.max(1, bw * .76), height: Math.max(1, Math.abs(yb(v) - mid)), fill: v >= 0 ? C.green : C.pink, 'fill-opacity': .8 })));
    // scatter
    const S0 = X0, SS = NARROW ? 170 : 200, SY = 220, sc = v => v / M * SS / 2;
    const cx = S0 + SS / 2, cy = SY + SS / 2;
    k.push(s('rect', { x: S0, y: SY, width: SS, height: SS, fill: C.bg, stroke: C.line }),
      s('line', { x1: S0, x2: S0 + SS, y1: cy, y2: cy, stroke: C.line }), s('line', { x1: cx, x2: cx, y1: SY, y2: SY + SS, stroke: C.line }));
    for (let i = 1; i < n; i++) k.push(s('circle', { cx: cx + sc(e[i - 1]), cy: cy - sc(e[i]), r: n > 60 ? 3 : 4.5, fill: C.cyan, 'fill-opacity': .75 }));
    T(S0 + SS / 2, SY + SS + 20, 'last week →', C.muted, 13);
    T(S0 + 4, SY + 16, '↑ this week', C.muted, 13, 'start');
    // gauge
    const G0 = S0 + SS + 30 * F, G1 = X1 - 6, GY = 300, QMAX = Math.max(12, Math.ceil(Q / 4) * 4), xg = v => G0 + Math.min(v, QMAX) / QMAX * (G1 - G0);
    T(G0, GY - 56, 'test score', C.muted, 13, 'start', 700);
    k.push(s('rect', { x: G0, y: GY - 14, width: G1 - G0, height: 28, rx: 6, fill: C.bg, stroke: C.line }),
      s('rect', { x: G0, y: GY - 14, width: Math.max(2, xg(Q) - G0), height: 28, rx: 6, fill: Q > CUT ? C.amber : C.violet, 'fill-opacity': .85 }),
      s('line', { x1: xg(CUT), x2: xg(CUT), y1: GY - 24, y2: GY + 24, stroke: C.pink, 'stroke-width': 3 }));
    T(xg(CUT), GY + 42, 'cutoff 3.84', C.pink, 13, 'middle', 700);
    T(G0, GY - 26, `score ${r2(Q)}`, Q > CUT ? C.amber : C.violet, 15, 'start', 700);
    if (runs) T(G0, GY + 84, `over: ${over} of ${runs}`, C.ink, 14, 'start', 700);
    if (runs) T(G0, GY + 106, `= ${Math.round(1000 * over / runs) / 10}%`, C.ink, 14, 'start', 700);
    svg.replaceChildren(...k);

    fbox(box, [`weeks n = ${n}${lesson ? ' (lesson example)' : ''}`, `lag-one correlation r = ${r2(r)}`,
      `r × r = ${Math.round(r * r * 10000) / 10000}`,
      `score = ${n} × ${n + 2} × ${Math.round(r * r * 10000) / 10000} ÷ ${n - 1}`,
      [`      = ${r2(Q)}  ${Q > CUT ? '> 3.84: evidence of a one-week link' : '≤ 3.84: little evidence of a link'}`, Q > CUT ? C.amber : C.green]]);
    note.textContent = 'Each dot pairs a week’s miss with the week before. Dots along a rising line mean the misses keep the same direction.';
    pL.textContent = `Carry into next week: ${phi10 / 10}`; nL.textContent = `Weeks in the record: ${N}`;
    chal.update({ lesson, phi10, runs, Q, doneShort, doneLong });
  }
  fresh();
  return () => {};
}
