// 8.1.7 Try it: interference.
// Maya keeps the review sheet. Her neighbor gets the sheet or the cards; with cards, practice spills over to Maya.
// Then a whole class of desk pairs: spillover into the sheet group shrinks the measured gap below the true cards effect.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 410;
  let base = 4, spill = 2, eff = 2, runs = 0, sumGap = 0, last = null;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: what reaches Maya'),
    h('p', { class: 'sub' }, 'Maya always gets the sheet. Left: her neighbor has a sheet too. Right: her neighbor has cards and quizzes Maya across the desks. “Own cards points” are the extra points a student gets from using cards themselves.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Spillover −1', () => set('spill', -1)), btn('Spillover +1', () => set('spill', 1)),
          btn('Own cards points −1', () => set('eff', -1)), btn('Own cards points +1', () => set('eff', 1))),
        h('div', { class: 'sim-row' }, btn('Run 1 class', () => run(1), 'go'), btn('Run 200 classes', () => run(200)),
          btn('New Maya', () => { base = rnd(2, 6); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Make the spillover 3 points. What does Maya score with a cards neighbor?',
      check: x => x.spill === 3, why: 'Her score rises by 3, yet her own assigned activity, the sheet, never changed.' },
    { text: 'Set the spillover to 0. Is there interference now?',
      check: x => x.spill === 0, why: 'No: her neighbor’s activity no longer changes Maya’s score, so both pictures match.' },
    { text: 'With spillover above 0, run 200 classes. Is the measured gap smaller than the own cards points?',
      check: x => x.spill > 0 && x.runs >= 200 && x.avg < x.eff, why: 'Yes: some sheet students got extra practice from card neighbors, so the sheet group scores higher and the gap shrinks.' },
    { text: 'Keep the own cards points at 2 and find a spillover that makes the measured gap almost 0 (run 200 classes).',
      check: x => x.eff === 2 && x.runs >= 200 && Math.abs(x.avg) < 0.5, why: 'With a big spillover, cards seem useless even though they add 2 points: the sheet label is not the whole story.' },
  ]);

  function set(k, d) {
    if (k === 'spill') spill = Math.max(0, Math.min(4, spill + d)); else eff = Math.max(0, Math.min(4, eff + d));
    runs = 0; sumGap = 0; last = null; draw();
  }
  // one class: 4 desk pairs, a fair coin for each student
  function oneClass() {
    for (;;) {
      const act = Array.from({ length: 8 }, () => Math.random() < 0.5), b = Array.from({ length: 8 }, () => rnd(3, 7));
      if (act.every(x => x) || act.every(x => !x)) continue;
      const sc = act.map((c, i) => b[i] + (c ? eff : 0) + (!c && act[i ^ 1] ? spill : 0));
      const cs = sc.filter((x, i) => act[i]), ss = sc.filter((x, i) => !act[i]);
      return { act, sc, gap: cs.reduce((x, y) => x + y, 0) / cs.length - ss.reduce((x, y) => x + y, 0) / ss.length };
    }
  }
  function run(n) { for (let t = 0; t < n; t++) { last = oneClass(); runs++; sumGap += last.gap; } draw(); }

  function picture(k, x0, w, nb) {
    const mono = { 'font-family': 'Consolas' }, dw = NARROW ? 66 : 84, score = base + (nb ? spill : 0);
    const mx = x0 + 14, nx = mx + dw + 16, y = 46;
    [[mx, 'Maya', 'S', C.cyan], [nx, NARROW ? 'Neighbor' : 'Neighbor', nb ? 'C' : 'S', nb ? C.amber : C.cyan]].forEach(([x, lab, it, col]) => {
      k.push(s('rect', { x, y, width: dw, height: 54, rx: 6, fill: C.bg, stroke: C.line }),
        s('rect', { x: x + dw / 2 - 16, y: y + 10, width: 32, height: 34, rx: 4, fill: col, 'fill-opacity': .85 }),
        s('text', { x: x + dw / 2, y: y + 33, fill: C.bg, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle' }, it),
        s('text', { x: x + dw / 2, y: y + 76, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'middle' }, lab));
    });
    if (nb && spill > 0) k.push(s('path', { d: `M${nx + 4} ${y - 6} Q${(mx + nx + dw) / 2} ${y - 34} ${mx + dw - 4} ${y - 6}`, fill: 'none', stroke: C.amber, 'stroke-width': 3 }),
      s('path', { d: `M${mx + dw - 4} ${y - 6} l2 -12 l9 7 z`, fill: C.amber }));
    // Maya's score blocks
    const bx = x0 + 18, U = 11, bw = Math.min(w - 36, 2 * dw + 16);
    for (let b = 0; b < score; b++) k.push(s('rect', { x: bx + b * (bw / 10), y: 152, width: bw / 10 - 3, height: 24, rx: 3, fill: b >= base ? C.amber : C.cyan, 'fill-opacity': .85 }));
    k.push(s('text', { x: bx, y: 145, fill: C.ink, 'font-size': 14 * F, ...mono }, `Maya: ${score} points`));
  }

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, half = VW / 2;
    k.push(s('text', { x: 14, y: 22, fill: C.muted, 'font-size': 14 * F }, 'Neighbor: sheet'),
      s('text', { x: half + 8, y: 22, fill: C.amber, 'font-size': 14 * F }, 'Neighbor: cards'),
      s('line', { x1: half, x2: half, y1: 8, y2: 186, stroke: C.line }));
    picture(k, 0, half, false);
    picture(k, half, half, true);
    // class simulation
    const y0 = 214;
    k.push(s('line', { x1: 10, x2: VW - 10, y1: y0 - 12, y2: y0 - 12, stroke: C.line }),
      s('text', { x: 14, y: y0 + 12, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700 }, 'One class: 4 desk pairs'));
    if (last) last.act.forEach((c, i) => {
      const pair = i >> 1, cx = 30 + pair * (VW - 60) / 4 + (i & 1 ? 58 : 18) * (NARROW ? 0.9 : 1.3), cy = y0 + 52;
      k.push(s('circle', { cx, cy, r: 16, fill: c ? C.amber : C.cyan }),
        s('text', { x: cx, y: cy + 5, fill: C.bg, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, last.sc[i]));
      if (!c && last.act[i ^ 1] && spill > 0) k.push(s('circle', { cx, cy, r: 20, fill: 'none', stroke: C.pink, 'stroke-width': 2.5 }));
    });
    else k.push(s('text', { x: 14, y: y0 + 56, fill: C.muted, 'font-size': 14 * F }, 'Press “Run 1 class”.'));
    const avg = runs ? sumGap / runs : 0, sc = (VW - 220 * F) / 7, X = 180 * F + 2 * sc;   // bar origin leaves room for gaps down to −2
    k.push(s('line', { x1: X, x2: X, y1: y0 + 86, y2: y0 + 184, stroke: C.muted }));
    [['own cards points', eff, C.green, y0 + 110], [runs ? `measured (${runs})` : 'measured', avg, C.amber, y0 + 160]].forEach(([lab, val, col, y]) => {
      k.push(s('text', { x: 14, y: y + 6, fill: col, 'font-size': 14 * F }, lab),
        s('rect', { x: X + Math.max(-2, Math.min(0, val)) * sc, y: y - 14, width: Math.min(Math.abs(val), val < 0 ? 2 : 9) * sc, height: 28, rx: 4, fill: col, 'fill-opacity': .8 }),
        s('text', { x: X + Math.max(0, val) * sc + 8, y: y + 6, fill: col, 'font-size': 15 * F, 'font-weight': 700, ...mono }, runs || lab === 'own cards points' ? fmt(Math.round(val * 100) / 100) : '–'));
    });
    svg.replaceChildren(...k);
    fbox(box, [`gap for Maya = with cards neighbor − with sheet neighbor`, [`= ${base + spill} − ${base} = ${spill}`, C.amber],
      last ? `last class gap = ${fmt(Math.round(last.gap * 100) / 100)}` : 'no class run yet',
      runs ? [`average over ${runs} classes = ${fmt(Math.round(avg * 100) / 100)}`, C.cyan] : ['', C.muted]]);
    note.textContent = 'S / blue = sheet, C / orange = cards. Pink ring = a sheet student who got extra practice from a cards neighbor: those points count toward the sheet group. A negative gap means the sheet group scored higher.';
    chal.update({ spill, eff, runs, avg });
  }
  draw();
}
