// 15.1.7 Try it: cumulative regret. Make choices (by hand or by a method) and watch the regret line rise or stay flat.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const f2 = x => String(+x.toFixed(2));
  let rA = 0.5, rB = 0.7, picks = [], backs = [], method = null, timer = null, lessonRun = false;

  const svg = s('svg', { viewBox: '0 0 380 250', role: 'img', 'aria-label': 'Cumulative regret after each choice' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), ch = h('div');
  const mk = (val, label) => h('input', { type: 'range', min: 0, max: 100, step: 5, value: val, 'aria-label': label });
  const slA = mk(50, 'True return rate of A'), slB = mk(70, 'True return rate of B'), lbA = h('span'), lbB = h('span');
  const playB = btn('Play method', toggle);
  const msel = h('select', { 'aria-label': 'Learning method' },
    h('option', { value: 'ucb' }, 'Upper confidence bound'), h('option', { value: 'random' }, 'Random choice'),
    h('option', { value: 'A' }, 'Always A'), h('option', { value: 'B' }, 'Always B'));

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: add up what we lose while learning'),
    h('p', { class: 'sub' }, 'Choose prompts by hand, or let a method choose. Each choice adds its regret: best prompt’s return rate minus the chosen prompt’s return rate.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Choose A (quiz)', () => hand('A')), btn('Choose B (reminder)', () => hand('B')), btn('Lesson’s five choices', lesson)),
        h('div', { class: 'sim-row' }, h('label', {}, 'Method ', msel), playB, btn('Run 100 choices', () => runN(100))),
        h('div', { class: 'sim-row' }, btn('Start again', clear), btn('New data (new true rates)', newRates)),
        h('div', { class: 'sim-row' }, h('label', {}, 'True return rate of A ', slA, ' ', lbA)),
        h('div', { class: 'sim-row' }, h('label', {}, 'True return rate of B ', slB, ' ', lbB)), note),
      h('div', {}, h('div', { class: 'sim-card' }, box), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Press “Lesson’s five choices”. What is the cumulative regret after A, B, A, A, B?',
      check: st => st.lessonRun && st.n === 5, why: 'Three choices of A cost 0.2 each, and B costs nothing: 0.6.' },
    { text: 'With rates 50% and 70%, start again and choose by hand until the cumulative regret is exactly 4.',
      check: st => st.def && st.method === null && Math.abs(st.reg - 4) < 1e-9, why: 'Each A adds 0.2, so twenty choices of A make 4. Choices of B add nothing.' },
    { text: 'With rates 50% and 70%, run 100 choices with “Random choice”, then run 100 with “Upper confidence bound”. Which regret total is smaller?',
      check: st => st.def && st.done.random !== undefined && st.done.ucb !== undefined, why: 'Usually the upper confidence bound: it discovers B and its line becomes flatter. Results vary from run to run.' },
    { text: 'Set both true rates to the same value, then make at least ten choices. What happens to the regret?',
      check: st => st.rA === st.rB && st.n >= 10, why: 'It stays at 0. When both prompts are equally good, no choice loses anything.' },
  ]);
  const done = {};

  const best = () => Math.max(rA, rB), rate = c => c === 'A' ? rA : rB;
  const regrets = () => picks.map(c => best() - rate(c));
  const cum = () => { let t = 0; return regrets().map(r => (t += r)); };
  function choose(c) { picks.push(c); backs.push(Math.random() < rate(c)); }
  function hand(c) { pause(); if (method) { picks = []; backs = []; } method = null; lessonRun = false; if (picks.length < 400) choose(c); draw(); }
  function lesson() { if (rA !== 0.5 || rB !== 0.7) for (const k in done) delete done[k]; pause(); clear(); setRates(0.5, 0.7); picks = ['A', 'B', 'A', 'A', 'B']; backs = [true, false, false, false, true]; lessonRun = true; draw(); }
  function pickByMethod() {
    const m = msel.value, t = picks.length;
    if (m === 'A' || m === 'B') return m;
    if (m === 'random') return Math.random() < 0.5 ? 'A' : 'B';
    const n = { A: 0, B: 0 }, w = { A: 0, B: 0 };
    picks.forEach((c, i) => { n[c]++; if (backs[i]) w[c]++; });
    if (!n.A) return 'A'; if (!n.B) return 'B';
    const u = c => w[c] / n[c] + Math.sqrt(2 * Math.log(t) / n[c]);
    return u('A') >= u('B') ? 'A' : 'B';
  }
  function methodStep() {
    if (method !== msel.value) { picks = []; backs = []; method = msel.value; lessonRun = false; }
    if (picks.length >= 100) { pause(); return; }
    choose(pickByMethod());
    if (picks.length === 100) { done[method] = cum().at(-1); pause(); }
  }
  function runN(k) { pause(); method = null; for (let i = 0; i < k; i++) methodStep(); draw(); }
  function pause() { clearInterval(timer); timer = null; playB.textContent = 'Play method'; }
  function toggle() {
    if (timer) return pause();
    if (method === msel.value && picks.length >= 100) { picks = []; backs = []; }
    playB.textContent = 'Pause'; timer = setInterval(() => { methodStep(); draw(); }, 120);
  }
  function clear() { pause(); picks = []; backs = []; method = null; lessonRun = false; draw(); }
  function setRates(a, b) { rA = a; rB = b; slA.value = a * 100; slB.value = b * 100; }
  function newRates() { const a = 5 * Math.floor(Math.random() * 21), b = 5 * Math.floor(Math.random() * 21); clear(); setRates(a / 100, b / 100); for (const k in done) delete done[k]; draw(); }
  const onSlide = () => { rA = +slA.value / 100; rB = +slB.value / 100; for (const k in done) delete done[k]; clear(); };   // new rates = new experiment
  slA.addEventListener('input', onSlide); slB.addEventListener('input', onSlide);
  msel.addEventListener('change', () => pause());

  const T = (x, y, t, fill = C.ink, size = 15, anchor = 'middle', w = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': w, 'font-family': 'Consolas, monospace' }, t);
  function drawPlot() {
    const c = cum(), n = picks.length, L = 50, R = 368, TOP = 34, B = 196;
    const nx = Math.max(5, n), top = Math.max(1, Math.ceil((c.at(-1) || 0) + 0.001));
    const x = i => L + (R - L) * i / nx, y = v => B - (B - TOP) * v / top;
    const k = [T(L, 18, 'Cumulative regret', C.ink, 14, 'start'), T(R, 244, 'Choices', C.muted, 13, 'end')];
    const tick = top <= 2 ? 0.5 : Math.ceil(top / 4);
    for (let v = 0; v <= top + 1e-9; v += tick) k.push(s('line', { x1: L, x2: R, y1: y(v), y2: y(v), stroke: C.line }), T(L - 6, y(v) + 4, f2(v), C.muted, 13, 'end'));
    k.push(T(L, B + 18, '0', C.muted, 13), T(R, B + 18, String(nx), C.muted, 13, 'end'));
    const pts = [`${x(0)},${y(0)}`]; c.forEach((v, i) => pts.push(`${x(i + 1)},${y(v)}`));
    k.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 2.5 }));
    if (n <= 30) picks.forEach((p, i) => k.push(s('circle', { cx: x(i + 1), cy: y(c[i]), r: 5, fill: p === 'A' ? C.pink : C.cyan }),
      n <= 12 ? T(x(i + 1), y(c[i]) - 10, p, p === 'A' ? C.pink : C.cyan, 13, 'middle', 700) : null));
    svg.replaceChildren(...k.filter(Boolean));
  }
  function draw() {
    lbA.textContent = Math.round(rA * 100) + '%'; lbB.textContent = Math.round(rB * 100) + '%';
    drawPlot();
    const n = picks.length, nA = picks.filter(c => c === 'A').length, nB = n - nA, reg = cum().at(-1) || 0;
    const bestName = rA > rB ? 'A' : rB > rA ? 'B' : 'A and B';
    const lines = [`Best fixed prompt: ${bestName} (${f2(best())} per choice)`,
      `Regret of one A = ${f2(best())} − ${f2(rA)} = ${f2(best() - rA)}`,
      `Regret of one B = ${f2(best())} − ${f2(rB)} = ${f2(best() - rB)}`,
      `Choices: ${n} (A ${nA}, B ${nB}) · learners returned: ${backs.filter(Boolean).length}`,
      `Expected reward = ${nA} × ${f2(rA)} + ${nB} × ${f2(rB)} = ${f2(nA * rA + nB * rB)}`,
      `Best possible  = ${n} × ${f2(best())} = ${f2(n * best())}`,
      [`Cumulative regret = ${f2(reg)}`, C.amber]];
    Object.entries(done).forEach(([m, v]) => lines.push([`100 choices, ${m === 'ucb' ? 'upper confidence bound' : m === 'random' ? 'random' : 'always ' + m}: ${f2(v)}`, C.green]));
    fbox(box, lines);
    note.textContent = 'The line rises with each choice of the worse prompt and stays flat with each choice of the best one. Returns are random; regret uses the true rates.';
    chal.update({ lessonRun, n, def: rA === 0.5 && rB === 0.7, method, reg, done, rA, rB });
  }
  draw();
  return pause;
}
