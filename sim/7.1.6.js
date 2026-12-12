// 7.1.6 Try it: type II error and power.
// The learner sets the machine's true long-run mean (16 bottles, spread 4 g, so one standard error = 1 g)
// and the alarm rule (alpha). The moved hill of z values shows the power (green, caught) and the
// type II error (pink, missed). 1,000 inspections can be run to watch the count settle on the exact power.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const CUT = { '0.1': 1.644854, '0.05': 1.959964, '0.01': 2.575829 };
  const CUTLAB = { '0.1': '1.64', '0.05': '1.96', '0.01': '2.58' };
  let D = 2, alpha = '0.05', hist = null, anim = 0;
  const runs = {};   // key "D|alpha" -> inspections run

  const svg = s('svg', { viewBox: '0 0 700 450' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const slider = h('input', { type: 'range', min: 500, max: 504, step: 0.1, value: 502, 'aria-label': 'True long-run mean in grams',
    style: { flex: '1 1 12rem' }, oninput: () => setD(+slider.value - 500) });
  const sLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  const aBtns = Object.keys(CUT).map(a => { const b = btn(`alpha ${Math.round(+a * 100)}%`, () => { alpha = a; hist = null; cancelAnimationFrame(anim); draw(); }); b.dataset.a = a; return b; });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: will the inspection catch the drift?'),
    h('p', { class: 'sub' }, 'Each inspection weighs 16 bottles, so one standard error is 1 gram. Move the machine’s true mean, then run 1,000 inspections and count how many raise an alarm.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'True mean'), slider, sLab),
        h('div', { class: 'sim-row' }, ...aBtns),
        h('div', { class: 'sim-row' },
          btn('Run 1,000 inspections', run, 'go'),
          btn('New drift (random)', () => setD(Math.round(Math.random() * 40) / 10)),
          btn('Start again', () => { alpha = '0.05'; setD(2); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // the normal curve: chance that z lands below x (accurate to about 1 in 10 million)
  function Phi(x) {
    const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2);
    const q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - q : q;
  }
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const power = (d, a) => Phi(d - CUT[a]) + Phi(-d - CUT[a]);
  // two decimals right at 80% so 502.8 g (79.96%) does not read as "80.0%"
  const pc = x => { const v = 100 * x; return (Math.abs(v - 80) < 0.1 ? v.toFixed(2) : v.toFixed(1)) + '%'; };

  const chal = challenges(ch, [
    { text: 'Set the true mean to 502 g (a 2-gram drift) and run 1,000 inspections. About how many raise an alarm?',
      check: st => st.D === 2 && st.alpha === '0.05' && (st.runs['2|0.05'] || 0) >= 1000,
      why: 'About 516: power is 51.6%, so 48.4% of inspections miss a real drift. That is a type II error.' },
    { text: 'With alpha 5%, find the smallest true mean that gives power of at least 80%.',
      check: st => st.alpha === '0.05' && power(st.D, '0.05') >= 0.8 && power(Math.round(st.D * 10 - 1) / 10, '0.05') < 0.8,
      why: '502.9 g: power 82.6%. At 502.8 g it is 79.96%, just short. The hill must sit about 1.96 + 0.84 = 2.8 steps out.' },
    { text: 'Keep the true mean at 502 g and make alpha 1% to cut false alarms. What happens to power?',
      check: st => st.D === 2 && st.alpha === '0.01',
      why: 'The cut-off moves out to 2.58, and power falls from 51.6% to 28.2%. Fewer false alarms, more missed drifts.' },
    { text: 'Set the true mean to exactly 500 g: no drift at all. What is the alarm chance now?',
      check: st => st.D === 0,
      why: 'It equals alpha. With no drift, every alarm is a false alarm, so this is the type I error, not power.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 20, X1 = VW - 20, ZL = -4, ZR = 8, CB = 215, CH = 150, HB = 430, HH = 120, NB = 120;
  svg.setAttribute('viewBox', `0 0 ${VW} 450`);
  const zx = v => X0 + (v - ZL) / (ZR - ZL) * (X1 - X0);
  const cy = (v, c) => CB - CH * Math.exp(-(v - c) * (v - c) / 2);
  function area(lo, hi, c) {
    lo = Math.max(lo, ZL); hi = Math.min(hi, ZR);
    if (hi <= lo) return '';
    let d = `M${zx(lo)},${CB}`;
    for (let i = 0; i <= 60; i++) { const v = lo + (hi - lo) * i / 60; d += ` L${zx(v)},${cy(v, c)}`; }
    return d + ` L${zx(hi)},${CB} Z`;
  }
  const curve = c => { let d = ''; for (let i = 0; i <= 200; i++) { const v = ZL + (ZR - ZL) * i / 200; d += (i ? ' L' : 'M') + `${zx(v)},${cy(v, c)}`; } return d; };

  function setD(v) { D = Math.round(Math.max(0, Math.min(4, v)) * 10) / 10; slider.value = 500 + D; hist = null; cancelAnimationFrame(anim); draw(); }

  function run() {
    cancelAnimationFrame(anim);
    const d0 = D, a0 = alpha, c = CUT[a0];
    hist = { n: 0, alarms: 0, bA: new Array(NB).fill(0), bM: new Array(NB).fill(0) };
    const step = () => {
      for (let i = 0; i < 25 && hist.n < 1000; i++) {
        const z = d0 + randn(), b = Math.max(0, Math.min(NB - 1, Math.floor((z - ZL) * 10)));
        hist.n++;
        if (Math.abs(z) > c) { hist.alarms++; hist.bA[b]++; } else hist.bM[b]++;
      }
      if (hist.n >= 1000) { const k = `${d0}|${a0}`; runs[k] = (runs[k] || 0) + 1000; }
      draw();
      if (hist.n < 1000) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  function draw() {
    aBtns.forEach(b => { b.className = 'sim-btn ' + (b.dataset.a === alpha ? 'go' : ''); });
    const c = CUT[alpha], pw = power(D, alpha), k = [];
    const mono = { 'font-family': 'Consolas', 'text-anchor': 'middle' };
    // perfect machine (dashed grey) and the drifted machine's hill
    k.push(s('path', { d: curve(0), fill: 'none', stroke: C.muted, 'stroke-width': 2, 'stroke-dasharray': '5 5' }));
    k.push(s('path', { d: area(-c, c, D), fill: C.pink, 'fill-opacity': .45 }),
      s('path', { d: area(c, ZR, D), fill: C.green, 'fill-opacity': .6 }),
      s('path', { d: area(ZL, -c, D), fill: C.green, 'fill-opacity': .6 }),
      s('path', { d: curve(D), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }),
      s('line', { x1: X0, x2: X1, y1: CB, y2: CB, stroke: C.muted, 'stroke-width': 2 }));
    for (let v = ZL; v <= ZR; v += 2) k.push(s('text', { x: zx(v), y: CB + 18 * F, fill: C.muted, 'font-size': 13 * F, ...mono }, v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0'));
    [-c, c].forEach(v => {
      const y = CB - CH - 4;
      k.push(s('line', { x1: zx(v), x2: zx(v), y1: CB, y2: y, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
        s('text', { x: zx(v), y: y - 6, fill: C.amber, 'font-size': 13 * F, 'font-weight': 700, ...mono }, (v > 0 ? '+' : '−') + CUTLAB[alpha]));
    });
    k.push(s('line', { x1: zx(D), x2: zx(D), y1: CB, y2: CB - CH, stroke: C.cyan, 'stroke-width': 1.5, 'stroke-opacity': .6 }),
      s('text', { x: X0, y: 22 * F, fill: C.green, 'font-size': 15 * F, 'font-weight': 700, 'font-family': 'Consolas' }, D === 0 ? `alarm = ${pc(pw)}` : `power = ${pc(pw)}`),
      s('text', { x: X1, y: 22 * F, fill: C.pink, 'font-size': 15 * F, 'font-weight': 700, 'font-family': 'Consolas', 'text-anchor': 'end' }, D === 0 ? `silent = ${pc(1 - pw)}` : `missed = ${pc(1 - pw)}`),
      s('text', { x: (X0 + X1) / 2, y: CB + 40 * F, fill: C.muted, 'font-size': NARROW ? 15 : 13, 'text-anchor': 'middle' }, 'dashed: perfect machine · blue: drifted machine (z)'),
      s('text', { x: (X0 + X1) / 2, y: CB + 56 * F, fill: C.muted, 'font-size': NARROW ? 15 : 13, 'text-anchor': 'middle' }, 'green: alarm, drift caught · pink: silent, drift missed'));

    // 1,000 inspections
    k.push(s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.muted }));
    if (!hist) {
      k.push(s('text', { x: (X0 + X1) / 2, y: HB - 30, fill: C.muted, 'font-size': 14 * F, 'text-anchor': 'middle' }, 'Run 1,000 inspections to see them land.'));
    } else {
      const bw = (X1 - X0) / NB, top = Math.max(45, ...hist.bA.map((n, i) => n + hist.bM[i])), u = (HH - 30) / top;
      for (let i = 0; i < NB; i++) {
        const x = X0 + i * bw, a = hist.bA[i], m = hist.bM[i];
        if (m) k.push(s('rect', { x, y: HB - m * u, width: bw, height: m * u, fill: C.pink, 'fill-opacity': .8 }));
        if (a) k.push(s('rect', { x, y: HB - (m + a) * u, width: bw, height: a * u, fill: C.green, 'fill-opacity': .9 }));
      }
      k.push(s('text', { x: X0, y: HB - HH + 4, fill: C.green, 'font-size': 14 * F, 'font-weight': 700, 'font-family': 'Consolas' }, `alarms: ${hist.alarms} of ${hist.n}`));
    }
    svg.replaceChildren(...k);

    const lines = [`true mean = ${(500 + D).toFixed(1)} g → drift = ${D.toFixed(1)} g`, `centre of hill: z = ${D.toFixed(1)} ÷ 1 = ${D.toFixed(1)}`,
      `alarm rule: |z| > ${CUTLAB[alpha]} (alpha ${Math.round(+alpha * 100)}%)`,
      [D === 0 ? `alarm chance = ${pc(pw)} = alpha` : `power = ${pc(pw)}`, C.green],
      [D === 0 ? 'no drift: every alarm is false' : `type II error = 1 − power = ${pc(1 - pw)}`, C.pink]];
    if (hist) lines.push([`simulated: ${hist.alarms} of ${hist.n} = ${pc(hist.alarms / Math.max(1, hist.n))}`, C.amber]);
    fbox(box, lines);
    note.textContent = D === 0 ? 'With no drift there is nothing to catch: the hill sits at 0 and only false alarms happen.'
      : pw < 0.6 ? 'The cut-off falls near the middle of the moved hill, so many real drifts stay silent. A silent test does not mean a healthy machine.'
      : 'The moved hill sits well past the cut-off, so most inspections catch the drift. Bigger drifts are easier to catch.';
    sLab.textContent = `${(500 + D).toFixed(1)} g`;
    chal.update({ D, alpha, runs });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
