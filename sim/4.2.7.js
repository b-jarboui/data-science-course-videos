// 4.2.7 Try it: conditional independence. Two scanners ignore each other inside each group, yet agree over all parts.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const OR = '#fb923c', TEAL = '#2dd4bf';
  let r = 10, bf = 90, bs = 10, grp = 'all', given = false;

  const svg = s('svg', { viewBox: '0 0 480 330' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const stepper = (label, get, set) => { const sp = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '12rem' } });
    const c = d => () => { set(Math.max(0, Math.min(100, get() + d))); draw(); };
    const el = h('div', { class: 'sim-row' }, sp, btn('−5', c(-5)), btn('−1', c(-1)), btn('+1', c(1)), btn('+5', c(5)));
    el.lab = () => { sp.textContent = `${label}: ${get()}%`; }; return el; };
  const st = [stepper('faulty parts', () => r, v => { r = v; }), stepper('each scanner beeps, faulty', () => bf, v => { bf = v; }), stepper('each scanner beeps, sound', () => bs, v => { bs = v; })];
  const gBtns = [['all', 'All 1000 parts'], ['f', 'Only faulty'], ['s', 'Only sound']].map(([g, l]) => btn(l, () => { grp = g; draw(); }));
  const givBtn = btn('', () => { given = !given; draw(); }, 'go');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: two clues, one hidden cause'),
    h('p', { class: 'sub' }, 'Each part passes scanner 1, then scanner 2. Rows: scanner 1. Columns: scanner 2. Choose a group, then learn that scanner 1 beeped and see whether scanner 2’s chance moves.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, h('div', { class: 'sim-row' }, ...gBtns), h('div', { class: 'sim-row' }, givBtn), ...st,
        h('div', { class: 'sim-row' }, btn('Start again', () => { r = 10; bf = 90; bs = 10; grp = 'all'; given = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Look only at faulty parts. Does a beep on scanner 1 change scanner 2’s chance?',
      check: st => st.grp === 'f' && st.given, why: 'No: 81 of 90 and 9 of 10 are both 90%. Inside the group, the scanners are independent.' },
    { text: 'Now look at all 1000 parts. Does scanner 1’s beep change scanner 2’s chance?',
      check: st => st.grp === 'all' && st.given && st.std, why: 'Yes: from 18% to 50%. Over all parts they are dependent, because both follow the fault.' },
    { text: 'Make both scanners beep equally often on faulty and sound parts. Are they still linked over all parts?',
      check: st => st.grp === 'all' && st.given && st.bf === st.bs, why: 'No link left: once the scanners ignore the hidden cause, nothing ties them together.' },
  ]);
  ch.addEventListener('click', () => draw());

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const c1 = x => fmt(Math.round(x * 10) / 10), pc = x => fmt(Math.round(x * 1000) / 10) + '%';

  function cells(n, b) { const p = b / 100; return [[n * p * p, n * p * (1 - p)], [n * (1 - p) * p, n * (1 - p) * (1 - p)]]; }

  function draw() {
    const nf = 10 * r, ns = 1000 - nf, F = cells(nf, bf), S = cells(ns, bs);
    const M = grp === 'f' ? F : grp === 's' ? S : F.map((row, i) => row.map((v, j) => v + S[i][j]));
    const n = grp === 'f' ? nf : grp === 's' ? ns : 1000;
    const k = [], X0 = 150, Y0 = 60, CW = 150, CH = 90;
    k.push(T(X0 + CW, 22, 'scanner 2', C.ink, 16, 'middle', true), T(X0 + CW / 2, 46, 'beep', C.muted, 15), T(X0 + CW * 1.5, 46, 'quiet', C.muted, 15),
      T(14, Y0 + CH / 2 + 6, 'S1 beep', C.muted, 15, 'start'), T(14, Y0 + CH * 1.5 + 6, 'S1 quiet', C.muted, 15, 'start'));
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const fade = given && i === 1, x = X0 + j * CW, y = Y0 + i * CH, v = M[i][j];
      const fShare = grp === 'all' && v > 0 ? F[i][j] / v : grp === 'f' ? 1 : 0;
      k.push(s('rect', { x: x + 3, y: y + 3, width: CW - 6, height: CH - 6, rx: 10, fill: C.bg, stroke: C.line, 'stroke-width': 2, opacity: fade ? 0.25 : 1 }));
      k.push(s('rect', { x: x + 3, y: y + CH - 13, width: (CW - 6) * fShare, height: 10, fill: OR, opacity: fade ? 0.25 : 1 }),
        s('rect', { x: x + 3 + (CW - 6) * fShare, y: y + CH - 13, width: (CW - 6) * (1 - fShare), height: 10, fill: TEAL, opacity: fade ? 0.25 : 1 }));
      k.push(T(x + CW / 2, y + CH / 2 + 4, c1(v), j === 0 ? C.amber : C.ink, 24, 'middle', true));
    }
    k.push(T(240, 280, grp === 'all' ? `all parts: ${nf} faulty + ${ns} sound` : grp === 'f' ? `faulty parts only: ${nf}` : `sound parts only: ${ns}`, C.ink, 15),
      T(240, 306, 'bar under each cell: orange = faulty share, teal = sound share', C.muted, 13));
    svg.replaceChildren(...k);
    const s2 = n ? (M[0][0] + M[1][0]) / n : 0,s2g = M[0][0] / (M[0][0] + M[0][1] || 1);
    const lines = [`P(scanner 2 beeps) = ${c1(M[0][0] + M[1][0])} ÷ ${n} = ${pc(s2)}`];
    if (given) lines.push([`P(S2 beeps | S1 beeped) = ${c1(M[0][0])} ÷ ${c1(M[0][0] + M[0][1])} = ${pc(s2g)}`, C.amber],
      [Math.abs(s2 - s2g) < 0.0005 ? 'unchanged: independent here' : 'changed: dependent here', Math.abs(s2 - s2g) < 0.0005 ? C.green : C.pink]);
    else lines.push(['press “Given: scanner 1 beeped”', C.muted]);
    if (grp === 'f') lines.push(`both beep, given faulty: ${bf}% × ${bf}% = ${pc(bf * bf / 10000)}`);
    fbox(box, lines);
    note.textContent = grp === 'all' ? 'Over all parts, a beep on scanner 1 hints the part is faulty, and faulty parts make scanner 2 beep more.'
      : 'Once you know the group, multiply the two chances, as if the scanners had never met.';
    st.forEach(x => x.lab());
    gBtns.forEach((b, i) => { b.className = 'sim-btn' + (['all', 'f', 's'][i] === grp ? ' go' : ''); });
    givBtn.textContent = given ? 'Forget scanner 1' : 'Given: scanner 1 beeped';
    chal.update({ grp, given, bf, bs, std: r === 10 && bf === 90 && bs === 10 });
  }
  draw();
}
