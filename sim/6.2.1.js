// 6.2.1 Try it: confidence interval coverage.
// The truth is set to 30 minutes (gold line). Each sample: 16 deliveries (SD 4), mean ± half-width = one net.
// Coverage = nets that catch the truth ÷ all nets. Changing the half-width re-scores all the samples.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 420, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const TRUE = 30;
  let hw = 1.5, means = [];
  const sample = () => { let t = 0; for (let i = 0; i < 16; i++) t += TRUE + 4 * gauss(); means.push(t / 16); };
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const hOut = h('b', { style: { color: C.amber, minWidth: '4em' } });
  const hIn = h('input', { type: 'range', min: 0.5, max: 3, step: 0.1, value: hw, style: { flex: '1 1 8rem' } });
  hIn.addEventListener('input', () => { hw = +hIn.value; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how often does the net catch the truth?'),
    h('p', { class: 'sub' }, 'Each sample of 16 deliveries gives a mean. Throw a net of mean ± half-width around it. Green nets caught the gold line; pink nets missed.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Throw 1 net', () => { sample(); draw(); }, 'go'), btn('Throw 20 nets', () => { for (let i = 0; i < 20; i++) sample(); draw(); }, 'go'),
          btn('Throw 1000 nets', () => { for (let i = 0; i < 1000; i++) sample(); draw(); }, 'go'),
          btn('New data (clear)', () => { means = []; draw(); })),
        h('label', { class: 'sim-row' }, h('span', {}, 'Net: mean ±'), hIn, hOut)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Throw 20 nets. How many caught the truth?',
      check: st => st.n >= 20, why: 'Most do, a few miss. Each net either caught the truth or missed it.' },
    { text: 'Set the net to ± 1 minute and throw at least 1000 nets. What is the coverage?',
      check: st => st.hw === 1 && st.n >= 1000, why: 'About 68%: a smaller net catches less often.' },
    { text: 'With at least 1000 nets, find the half-width that gives about 95% coverage.',
      check: st => st.n >= 1000 && st.hw >= 1.9 && st.hw <= 2.0, why: 'About ± 2 minutes (1.96 standard errors). 95% describes the method, not one net.' },
    { text: 'Try ± 3 minutes. What do you gain, and what do you lose?',
      check: st => st.hw === 3 && st.n >= 100, why: 'Almost every net catches the truth, but a wide net tells you less precisely where it is.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - 18, LO = 24, HI = 36;
  const px = v => X0 + (Math.max(LO, Math.min(HI, v)) - LO) / (HI - LO) * (X1 - X0);
  function draw() {
    hOut.textContent = '± ' + hw.toFixed(1);
    const k = [], n = means.length, hit = means.filter(m => Math.abs(m - TRUE) <= hw).length;
    k.push(s('line', { x1: px(TRUE), x2: px(TRUE), y1: 30, y2: 350, stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '8 6' }));
    k.push(T(px(TRUE) + 6, 22, 'truth 30', C.amber, 13, 'start', 700));
    const last = means.slice(-20);
    last.forEach((m, i) => {
      const y = 44 + i * 15, ok = Math.abs(m - TRUE) <= hw, col = ok ? C.green : C.pink;
      k.push(s('line', { x1: px(m - hw), x2: px(m + hw), y1: y, y2: y, stroke: col, 'stroke-width': 4, 'stroke-linecap': 'round' }), s('circle', { cx: px(m), cy: y, r: 4.5, fill: C.ink }));
    });
    k.push(s('line', { x1: X0, x2: X1, y1: 350, y2: 350, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 24; g <= 36; g += 2) k.push(T(px(g), 372, g, C.muted, 13));
    k.push(T(X1, 396, 'minutes', C.muted, 13, 'end'));
    if (n > 20) k.push(T(X0, 22, `last 20 of ${n} nets`, C.muted, 13, 'start'));
    svg.replaceChildren(...k);
    const lm = means[n - 1];
    fbox(box, [
      n ? `last net: ${lm.toFixed(1)} ± ${hw.toFixed(1)} = ${(lm - hw).toFixed(1)} to ${(lm + hw).toFixed(1)}` : 'press “Throw 1 net”',
      n ? [`${Math.abs(lm - TRUE) <= hw ? 'caught' : 'missed'} the truth`, Math.abs(lm - TRUE) <= hw ? C.green : C.pink] : ['…', C.muted],
      [n ? `coverage = ${hit} ÷ ${n} = ${(hit / n * 100).toFixed(1)}%` : 'coverage = caught ÷ thrown', C.amber],
      'SE of a mean of 16 here = 4 ÷ 4 = 1']);
    note.textContent = 'In real life you throw one net and never see the gold line. The coverage belongs to the method: how often its nets catch the truth.';
    chal.update({ n, hw: Math.round(hw * 10) / 10 });
  }
  draw();
}
