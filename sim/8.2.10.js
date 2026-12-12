// 8.2.10 Try it: instrumental variables.
// Ten winners and ten nonwinners of a fair pass draw. 3 in each row get a pass anyway, some get one only if they win (nudged).
// Saving per nudged person = time gap between rows ÷ gap in pass shares. Run fresh draws to watch the estimate settle.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 380;
  const ALWAYS = 3, BASE = 37;
  let nud = 5, save = 6, trials = 0, sumDT = 0, sumDS = 0;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: use the draw as a nudge'),
    h('p', { class: 'sub' }, 'A circle means the person ended up with a pass. Amber circles in the winner row are the people nudged: they get a pass only because they won.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Nudged −1', () => set(-1, 0)), btn('Nudged +1', () => set(1, 0)),
          btn('Saving −1 min', () => set(0, -1)), btn('Saving +1 min', () => set(0, 1))),
        h('div', { class: 'sim-row' }, btn('New data: 10 fresh draws', () => run(10), 'go'), btn('Run 100 draws', () => run(100)),
          btn('Clear draws', () => { trials = 0; sumDT = 0; sumDS = 0; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Make the gap in pass shares exactly 7 out of 10.',
      check: x => x.nud === 7, why: 'Winners: 3 + 7 = 10 passes; nonwinners: 3. The draw changes what 7 people in 10 do.' },
    { text: 'With 3 people nudged, make the time gap between the rows −3 minutes.',
      check: x => x.nud === 3 && x.save === 10, why: '3 people saving 10 minutes is 30 minutes, spread over 10 people: −3 each. Undo the spreading: −3 ÷ 0.3 = −10.' },
    { text: 'Set the nudge to 0. Can the draw still tell you anything?',
      check: x => x.nud === 0, why: 'No: if winning changes nobody’s pass, the share gap is 0 and you cannot divide by it.' },
    { text: 'Run 100 fresh draws. Does the estimate settle near the saving for nudged people?',
      check: x => x.trials >= 100 && x.nud > 0, why: 'Yes: chance evens out over many draws, and the ratio lands near the saving for people nudged by winning.' },
  ]);

  function set(dn, ds) { nud = Math.max(0, Math.min(7, nud + dn)); save = Math.max(1, Math.min(12, save + ds)); trials = 0; sumDT = 0; sumDS = 0; draw(); }
  // one fresh draw: 200 people, each a type (always / nudged / never), half win; times vary person to person
  function run(n) {
    for (let t = 0; t < n; t++) {
      let wP = 0, wT = 0, wN = 0, lP = 0, lT = 0, lN = 0;
      for (let i = 0; i < 200; i++) {
        const u = Math.random(), type = u < ALWAYS / 10 ? 'A' : u < (ALWAYS + nud) / 10 ? 'C' : 'N', win = Math.random() < 0.5;
        const pass = type === 'A' || (type === 'C' && win);
        const time = BASE + (Math.random() - 0.5) * 16 - (pass ? (type === 'C' ? save : 2) : 0) + (type === 'A' ? 2 : 0);
        if (win) { wN++; wP += pass; wT += time; } else { lN++; lP += pass; lT += time; }
      }
      sumDT += wT / wN - lT / lN; sumDS += wP / wN - lP / lN; trials++;
    }
    draw();
  }

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, x0 = NARROW ? 112 : 150, gap = (VW - x0 - 10) / 10;
    [['Winners', 3 + nud, true], ['Nonwinners', 3, false]].forEach(([lab, np, win], r) => {
      const y = 40 + r * 70;
      k.push(s('text', { x: 10, y: y + 6, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700 }, lab));
      for (let i = 0; i < 10; i++) {
        const cx = x0 + gap * (i + 0.5), pass = i < np, nudged = win && i >= 3 && i < 3 + nud;
        k.push(s('circle', { cx, cy: y, r: NARROW ? 10 : 11, fill: C.cyan, 'fill-opacity': .85 }));
        if (pass) k.push(s('circle', { cx, cy: y, r: NARROW ? 15 : 17, fill: 'none', stroke: nudged ? C.amber : C.ink, 'stroke-width': 3 }));
      }
    });
    // time bars
    const tw = BASE - nud * save / 10, X = NARROW ? 150 : 190, sc = (VW - X - 70) / 40;
    k.push(s('text', { x: 10, y: 194, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700 }, 'Average minutes, whole row'));
    [['Winners', tw, C.amber], ['Nonwinners', BASE, C.cyan]].forEach(([lab, m, col], r) => {
      const y = 230 + r * 46;
      k.push(s('text', { x: 10, y: y + 6, fill: col, 'font-size': 14 * F }, lab),
        s('rect', { x: X, y: y - 14, width: m * sc, height: 28, rx: 4, fill: col, 'fill-opacity': .8 }),
        s('text', { x: X + m * sc + 8, y: y + 6, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700, ...mono }, fmt(Math.round(m * 10) / 10)));
    });
    const est = trials && Math.abs(sumDS) > 1e-9 ? (sumDT / trials) / (sumDS / trials) : null;
    k.push(s('text', { x: 10, y: 340, fill: C.green, 'font-size': 15 * F, ...mono }, trials ? `${trials} draws: estimate ${est === null ? '–' : fmt(Math.round(est * 10) / 10)} min` : 'Run fresh draws to test the recipe'));
    svg.replaceChildren(...k);
    const dt = Math.round((tw - BASE) * 100) / 100, dsh = nud / 10;
    fbox(box, [`share gap = ${3 + nud}/10 − 3/10 = ${fmt(dsh)}`, `time gap  = ${fmt(Math.round(tw * 10) / 10)} − ${BASE} = ${fmt(dt)}`,
      nud ? [`per nudged person = ${fmt(dt)} ÷ ${fmt(dsh)} = ${fmt(Math.round(dt / dsh * 100) / 100)}`, C.amber] : ['per nudged person: cannot divide by 0', C.pink]]);
    note.textContent = 'This is the effect for people who get a pass only if they win, not for every commuter.';
    chal.update({ nud, save, trials });
  }
  draw();
}
