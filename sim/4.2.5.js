// 4.2.5 Try it: Bayes' rule. Prior -> keep only the beeping paths -> posterior.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const OR = '#fb923c', TEAL = '#2dd4bf';
  let pf = 10, bf = 90, bs = 10, beeped = false, flip = false;

  const svg = s('svg', { viewBox: '0 0 480 330' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const stepper = (label, get, set) => { const sp = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '12rem' } });
    const c = d => () => { set(Math.max(0, Math.min(100, get() + d))); draw(); };
    const el = h('div', { class: 'sim-row' }, sp, btn('−5', c(-5)), btn('−1', c(-1)), btn('+1', c(1)), btn('+5', c(5)));
    el.lab = () => { sp.textContent = `${label}: ${get()}%`; }; return el; };
  const st = [stepper('prior: faulty', () => pf, v => { pf = v; }), stepper('beep, given faulty', () => bf, v => { bf = v; }), stepper('beep, given sound', () => bs, v => { bs = v; })];
  const bBtn = btn('', () => { beeped = !beeped; draw(); }, 'go'), fBtn = btn('', () => { flip = !flip; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: update the chance after a beep'),
    h('p', { class: 'sub' }, 'Each square is 1 part out of 100 (on average). Press “The scanner beeps” to keep only the beeping parts, then count the faulty ones among them.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, ...st,
        h('div', { class: 'sim-row' }, bBtn, fBtn, btn('Start again', () => { pf = 10; bf = 90; bs = 10; beeped = false; flip = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'The scanner beeps. How sure can the worker be that the part is faulty?',
      check: st => st.beeped && st.pf === 10 && st.bf === 90 && st.bs === 10, why: '9 true alarms and 9 false alarms: 9 ÷ 18 = 50%, not 90%.' },
    { text: 'Improve the scanner so a beep means at least 90% faulty. (Keep the prior at 10%.)',
      check: st => st.beeped && st.pf === 10 && st.post >= 90, why: 'Fewer false alarms on sound parts is what makes a beep convincing.' },
    { text: 'Turn the question around: compare P(beep | faulty) with P(faulty | beep).',
      check: st => st.flip, why: 'They are different questions with different answers: 90% versus 50% here.' },
  ]);
  ch.addEventListener('click', () => draw());

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const pc = x => fmt(Math.round(x * 10) / 10) + '%';

  function draw() {
    const ps = 100 - pf, tb = pf * bf / 100, fa = ps * bs / 100, beeps = tb + fa, post = beeps ? tb / beeps * 100 : 0;
    // 100 squares: rounded counts for the picture
    const nF = Math.round(pf), nTB = Math.round(tb), nFA = Math.round(fa), k = [], CELL = 28, X0 = 100;
    for (let i = 0; i < 100; i++) {
      const f = i < nF, beep = f ? i < nTB : i - nF < nFA, x = X0 + (i % 10) * CELL, y = 10 + Math.floor(i / 10) * CELL, keep = !beeped || beep;
      k.push(s('rect', { x: x + 3, y: y + 3, width: CELL - 6, height: CELL - 6, rx: 4, fill: f ? OR : TEAL, 'fill-opacity': keep ? 1 : 0.1 }));
      if (beep) k.push(s('rect', { x: x + 1, y: y + 1, width: CELL - 2, height: CELL - 2, rx: 5, fill: 'none', stroke: '#fff', 'stroke-width': 2, 'stroke-opacity': keep ? 1 : 0.2 }));
    }
    // prior and posterior bars
    const bar = (y, p, label, col) => [T(14, y - 6, label, col, 15, 'start', true), s('rect', { x: 14, y, width: 452, height: 18, rx: 9, fill: C.line }),
      s('rect', { x: 14, y, width: Math.max(0, 452 * p / 100), height: 18, rx: 9, fill: OR }), T(466, y - 6, pc(p), col, 15, 'end', true)];
    k.push(...bar(318, pf, 'before the beep (prior)', C.ink));
    if (beeped) k.push(...bar(362, post, 'after the beep (posterior)', C.amber));
    svg.setAttribute('viewBox', `0 0 480 ${beeped ? 388 : 344}`);
    svg.replaceChildren(...k);
    const lines = [`prior: P(faulty) = ${pc(pf)}`, [`true alarms:  ${pc(pf)} × ${pc(bf)} = ${pc(tb)}`, OR], [`false alarms: ${pc(ps)} × ${pc(bs)} = ${pc(fa)}`, TEAL]];
    if (beeped) lines.push(`all beeps = ${pc(tb)} + ${pc(fa)} = ${pc(beeps)}`, [`P(faulty | beep) = ${pc(tb)} ÷ ${pc(beeps)} = ${pc(post)}`, C.amber]);
    if (flip) lines.push([`P(beep | faulty) = ${pc(bf)}  ≠  P(faulty | beep) = ${pc(post)}`, C.pink]);
    fbox(box, lines);
    note.textContent = !beeped ? 'Many people guess 90%. Press the beep and count.'
      : fa >= tb ? 'False alarms are as many as (or more than) true alarms, because sound parts are so common.' : 'True alarms now outnumber false alarms, so a beep is strong evidence.';
    st.forEach(x => x.lab());
    bBtn.textContent = beeped ? 'Before the beep' : 'The scanner beeps';
    fBtn.textContent = flip ? 'Hide the swap' : 'Turn the question around';
    chal.update({ beeped, pf, bf, bs, post: Math.round(post * 1000) / 1000, flip });
  }
  draw();
}
