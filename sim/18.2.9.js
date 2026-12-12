// 18.2.9 Try it: diffusion noising. The rim starts at 4; each step adds fresh standard-normal noise.
// Many runs show the spread growing: the mean stays 4 and the variance equals the number of steps.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const fmt = x => { const v = Math.round(x * 1e4) / 1e4; return (v < 0 ? '−' : '') + String(Math.abs(v)); };
  const r = x => Math.round(x * 100) / 100;
  const MAXS = 6;
  const gauss = () => { const u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  let path = [4], noise = [], lesson = false, closer = false, runs = [], showT = 3;

  const svg = s('svg', { viewBox: '0 0 500 460' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const tLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: add noise step by step'),
    h('p', { class: 'sub' }, 'Each step adds a fresh noise number from the standard normal distribution to the rim. Then run many noisy paths and watch the spread grow.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Add fresh noise (one step)', addNoise, 'go'),
          btn('Clean shape again', () => { path = [4]; noise = []; lesson = false; draw(); }),
          btn('Lesson noise +1, −2, −1', () => { path = [4, 5, 3, 2]; noise = [1, -2, -1]; lesson = true; draw(); })),
        h('div', { class: 'sim-row' },
          btn('Run 1000 noisy paths', () => { for (let i = 0; i < 1000; i++) { const p = [4]; for (let t = 0; t < MAXS; t++) p.push(p[t] + gauss()); runs.push(p); } if (runs.length > 5000) runs = runs.slice(-5000); draw(); }),
          btn('Fewer steps', () => { showT = Math.max(0, showT - 1); draw(); }), btn('More steps', () => { showT = Math.min(MAXS, showT + 1); draw(); }), tLab)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function addNoise() {
    if (path.length > MAXS) { path = [4]; noise = []; }
    if (lesson) { path = [4]; noise = []; lesson = false; }
    const e = r(gauss()), old = path[path.length - 1], nw = r(old + e);
    if (Math.abs(nw - 4) < Math.abs(old - 4) - 1e-9) closer = true;
    noise.push(e); path.push(nw); draw();
  }

  const chal = challenges(ch, [
    { text: 'Use the lesson’s noise: +1, −2 and −1. Where does the rim end?', check: st => st.lesson,
      why: '4 + 1 − 2 − 1 = 2. Three small random changes turned the bowl into a vase shape.' },
    { text: 'Start from the clean shape and add fresh noise 3 times.', check: st => !st.lesson && st.steps >= 3,
      why: 'Your path is different from the lesson’s, because each run draws new noise numbers.' },
    { text: 'Run 1000 noisy paths and look after 3 steps. Is the variance close to 3?', check: st => st.runs >= 1000 && st.showT === 3,
      why: 'Yes. Each step adds independent noise with variance 1, and the variances add: 1 + 1 + 1 = 3.' },
    { text: 'Add fresh noise until one step moves the rim closer to 4.', check: st => st.closer,
      why: 'A single step can bring the rim back towards 4, even though the overall spread keeps growing.' },
  ]);

  const T = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);

  function draw() {
    const k = [], rim = path[path.length - 1], steps = path.length - 1;
    // pottery
    const cx = 100, u = 10, by = 180, rr = Math.max(0, Math.min(9, rim)), m = [1, 3, rr];
    const R = m.map((v, i) => `${cx + v * u},${by - i * 45}`), Lf = m.map((v, i) => `${cx - v * u},${by - i * 45}`).reverse();
    k.push(s('polygon', { points: [...R, ...Lf].join(' '), fill: C.cyan, 'fill-opacity': 0.12, stroke: steps ? C.amber : C.cyan, 'stroke-width': 3, 'stroke-linejoin': 'round' }),
      s('polygon', { points: [[1, 0], [3, 1], [4, 2]].map(([v, i]) => `${cx + v * u},${by - i * 45}`).concat([[4, 2], [3, 1], [1, 0]].map(([v, i]) => `${cx - v * u},${by - i * 45}`)).join(' '), fill: 'none', stroke: C.muted, 'stroke-dasharray': '4 4' }),
      T(cx, 40, `rim ${fmt(rim)}`, steps ? C.amber : C.cyan, 16, 'middle', true), T(cx, 205, steps ? `after ${steps} step${steps > 1 ? 's' : ''}` : 'clean shape', C.muted, 14));
    // path chart
    const PX0 = 250, PX1 = 485, PY0 = 30, PY1 = 180, px = t => PX0 + (PX1 - PX0) * t / MAXS, py = v => PY1 - (Math.max(-1, Math.min(9, v)) + 1) / 10 * (PY1 - PY0);
    k.push(s('line', { x1: PX0, x2: PX0, y1: PY0, y2: PY1, stroke: C.muted }), s('line', { x1: PX0, x2: PX1, y1: PY1, y2: PY1, stroke: C.muted }),
      s('line', { x1: PX0, x2: PX1, y1: py(4), y2: py(4), stroke: C.cyan, 'stroke-dasharray': '4 5', 'stroke-opacity': 0.6 }),
      T(PX0 - 6, py(4) + 5, '4', C.cyan, 14, 'end'), T(PX0 - 6, py(9) + 5, '9', C.muted, 14, 'end'), T(PX0 - 6, py(-1) + 5, '−1', C.muted, 14, 'end'),
      T(PX1, PY1 + 20, 'step', C.muted, 14, 'end'), T(PX0, PY1 + 20, '0', C.muted, 14, 'start'));
    k.push(s('polyline', { points: path.map((v, t) => `${px(t)},${py(v)}`).join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 2.5 }));
    path.forEach((v, t) => k.push(s('circle', { cx: px(t), cy: py(v), r: 5, fill: t ? C.amber : C.cyan })));
    // histogram of many runs after showT steps, with the normal curve mean 4, variance showT
    const HX0 = 30, HX1 = 470, HY = 420, xs = v => HX0 + (v + 4) / 16 * (HX1 - HX0);
    k.push(s('line', { x1: HX0, x2: HX1, y1: HY, y2: HY, stroke: C.muted }));
    for (let v = -4; v <= 12; v += 2) k.push(s('line', { x1: xs(v), x2: xs(v), y1: HY - 4, y2: HY + 4, stroke: C.muted }), T(xs(v), HY + 20, v < 0 ? '−' + -v : String(v), C.muted, 14));
    const vals = runs.map(p => p[showT]), n = vals.length, BW = 0.5;
    let mean = 0, vr = 0;
    if (n) {
      mean = vals.reduce((a, b) => a + b, 0) / n; vr = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
      const bins = {}; vals.forEach(v => { const b = Math.floor(v / BW); bins[b] = (bins[b] || 0) + 1; });
      const scale = 140 / Math.max(...Object.values(bins));
      Object.entries(bins).forEach(([b, c]) => { const x = xs(+b * BW); if (x >= HX0 && x + 1 < HX1) k.push(s('rect', { x, y: HY - c * scale, width: Math.max(1, xs(BW) - xs(0) - 1), height: c * scale, fill: C.violet, 'fill-opacity': 0.6 })); });
      if (showT > 0) { const pts = []; for (let v = -4; v <= 12; v += 0.1) pts.push(`${xs(v)},${HY - n * BW * scale * Math.exp(-((v - 4) ** 2) / (2 * showT)) / Math.sqrt(2 * Math.PI * showT)}`);
        k.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 2 })); }
      else k.push(s('line', { x1: xs(4), x2: xs(4), y1: HY, y2: HY - 140, stroke: C.amber, 'stroke-width': 3 }));
    } else k.push(T(250, 340, 'press “Run 1000 noisy paths”', C.muted, 14));
    k.push(T(HX0, 245, `rim after ${showT} step${showT === 1 ? '' : 's'}${n ? `, ${n} runs` : ''}`, C.violet, 14, 'start'));
    svg.replaceChildren(...k);

    const par = v => v < 0 ? `(${fmt(v)})` : fmt(v);
    const lines = noise.length ? noise.map((e, i) => `step ${i + 1}: ${fmt(path[i])} + ${par(e)} = ${fmt(path[i + 1])}`) : ['clean rim = 4'];
    lines.push(['new = previous + fresh noise', C.muted]);
    if (n) lines.push([`after ${showT} steps: mean ${fmt(r(mean))}`, C.violet], [`variance ${fmt(r(vr))} (theory ${showT})`, C.amber]);
    fbox(box, lines);
    tLab.textContent = `Showing: after ${showT} step${showT === 1 ? '' : 's'}`;
    note.textContent = path.length > MAXS ? 'Six steps done. The next press starts a new path from the clean shape.'
      : showT === 0 && n ? 'Before any noise every rim is exactly 4, so the variance is 0.'
      : 'Noise has mean 0, so the centre stays at 4, but each step adds variance 1.';
    chal.update({ lesson, steps, runs: n, showT, closer });
  }
  draw();
}
