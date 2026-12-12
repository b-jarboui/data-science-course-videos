// 5.3.1 Try it: pseudorandom sampling.
// Recipe = PCG64 step (the generator behind NumPy's default_rng); seed 101 gives the video's 0.94, 0.36, 0.78, 0.59, 0.29.
// Other seeds start a different PCG stream (not NumPy's seeding). The seed is the first number. Same seed, same batch; new seed, new batch. Many draws spread evenly.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 430, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const M64 = (1n << 64n) - 1n, M128 = (1n << 128n) - 1n;
  const next = x => (47026247687942121848144207491837523525n * x + 287896369054363243330570147588121237329n) & M128;
  const batch = (seed, n) => {
    let x = 203581970233268073252220818571676019237n + BigInt(seed - 101);
    return Array.from({ length: n }, () => {
      x = next(x);
      const z = ((x >> 64n) ^ x) & M64, r = x >> 122n;
      return Number((((z >> r) | (z << (64n - r))) & M64) >> 11n) / 2 ** 53;
    });
  };

  let seed = 101, days = [], many = null;
  const seedOut = h('b', { style: { color: C.amber, minWidth: '3em' } });
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const runDay = () => { days.push({ seed, u: batch(seed, 5) }); if (days.length > 6) days.shift(); runs.push(seed); draw(); };
  const runs = [];
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the seed replays the batch'),
    h('p', { class: 'sub' }, 'Pick a seed, then run a pretend day: the recipe gives 5 numbers between 0 and 1. Run again with the same seed, or a new one.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Seed −1', () => { seed = Math.max(1, seed - 1); many = null; draw(); }), btn('Seed +1', () => { seed = Math.min(65535, seed + 1); many = null; draw(); }),
          btn('Seed 101', () => { seed = 101; many = null; draw(); }),
          btn('New random seed', () => { const n = 1 + Math.floor(Math.random() * 9998); seed = n >= seed ? n + 1 : n; many = null; draw(); }), h('span', {}, 'seed: '), seedOut),
        h('div', { class: 'sim-row' },
          btn('Run a day (5 numbers)', runDay, 'go'),
          btn('Draw 1000 numbers', () => { many = batch(seed, 1000); draw(); }),
          btn('Clear days', () => { days = []; runs.length = 0; many = null; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Run a day with seed 101, then run another day with seed 101 again.',
      check: st => st.runs.filter(x => x === 101).length >= 2, why: 'Exactly the same 5 numbers, in the same order: the seed replays the batch, so anyone can check it.' },
    { text: 'Run 3 days with 3 different seeds.',
      check: st => new Set(st.runs).size >= 3, why: 'A new seed gives a fresh batch: use new seeds for new pretend days.' },
    { text: 'Draw 1000 numbers. Does each tenth of the line get about 100?',
      check: st => st.many, why: 'Yes, roughly 100 each: the numbers spread evenly, like the uniform law.' },
    { text: 'The trap: run 3 days in a row with the same seed. How many different days do you have?',
      check: st => st.runs.length >= 3 && st.runs.slice(-3).every(x => x === st.runs[st.runs.length - 1]), why: 'Only one, copied three times. Keep the seed to replay a run; use new seeds for new runs.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - X0;
  const px = u => X0 + u * (X1 - X0);
  function draw() {
    seedOut.textContent = seed;
    const k = [];
    // ruler with the latest day
    const lastDay = days[days.length - 1];
    k.push(s('line', { x1: X0, x2: X1, y1: 70, y2: 70, stroke: C.line, 'stroke-width': 3 }));
    [0, 0.5, 1].forEach(g => k.push(s('line', { x1: px(g), x2: px(g), y1: 64, y2: 76, stroke: C.muted }), T(px(g), 96, g, C.muted, 13)));
    k.push(T(X0, 26, lastDay ? `latest day, seed ${lastDay.seed}` : 'press “Run a day”', C.muted, 13, 'start', 700));
    if (lastDay) lastDay.u.forEach(u => k.push(s('circle', { cx: px(u), cy: 70, r: 8, fill: C.cyan, 'fill-opacity': .85 })));
    // list of days
    k.push(T(X0, 132, 'DAYS RUN', C.muted, 13, 'start', 700));
    days.forEach((d, i) => {
      const y = 158 + i * 24, j = days.findIndex(e => e.seed === d.seed);
      const copy = j < i;
      k.push(T(X0, y, `day ${runs.length - days.length + i + 1}, seed ${d.seed}: ${d.u.map(u => u.toFixed(2)).join(' ')}`, copy ? C.pink : C.ink, 13, 'start'));
      if (copy && !NARROW) k.push(T(X1, y, 'COPY', C.pink, 13, 'end', 700));
    });
    // histogram of 1000
    const HB = 410, HT = 320;
    if (many) {
      const cnt = new Array(10).fill(0); many.forEach(u => cnt[Math.min(9, Math.floor(u * 10))]++);
      const w = (X1 - X0) / 10;
      cnt.forEach((c, i) => { const ht = c / 160 * (HB - HT); k.push(s('rect', { x: X0 + i * w + 2, y: HB - ht, width: w - 4, height: ht, fill: C.violet, 'fill-opacity': .6 }), T(X0 + (i + .5) * w, HB - ht - 5, c, C.ink, 13)); });
      k.push(s('line', { x1: X0, x2: X1, y1: HB - 100 / 160 * (HB - HT), y2: HB - 100 / 160 * (HB - HT), stroke: C.amber, 'stroke-dasharray': '6 4' }));
      k.push(T(X0, HT - 26, '1000 draws, counted per tenth (dashed = 100)', C.muted, 13, 'start', 700));
    }
    k.push(s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.line }));
    svg.replaceChildren(...k);
    fbox(box, [
      `seed = ${seed}`,
      'draw 5 uniform numbers',
      `→ ${batch(seed, 5).map(u => u.toFixed(2)).join(', ')}`,
      ['same seed → same numbers', C.amber]]);
    note.textContent = seed === 101 ? 'Seed 101 gives the video’s numbers: 0.94, 0.36, 0.78, 0.59, 0.29. Preview: they become 30, 0, 20, 10, 0 minutes late, average 12.' : 'A different seed gives a fresh batch. Press “Seed 101” to get the video’s numbers back.';
    chal.update({ runs: runs.slice(), many: !!many });
  }
  draw();
}
