// 4.2.1 Try it: conditioning. Keep only the group you know you are in, then count inside it.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const OR = '#fb923c', TEAL = '#2dd4bf';
  let fb = 9, fq = 1, sb = 9, given = 'none', order = shuffle();   // faulty+beep, faulty quiet, sound+beep (sound quiet = rest)

  const svg = s('svg', { viewBox: '0 0 480 400' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const gBtns = [['none', 'Know nothing'], ['beep', 'Given: it beeped'], ['quiet', 'Given: no beep']].map(([g, l]) => btn(l, () => { given = g; draw(); }));
  const row = (label, get, set) => { const sp = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '11rem' } });
    const el = h('div', { class: 'sim-row' }, btn('−1', () => { set(-1); draw(); }), btn('+1', () => { set(1); draw(); }), sp); el.lab = () => { sp.textContent = label + ': ' + get(); }; return el; };
  const r1 = row('faulty that beep', () => fb, d => { fb = Math.max(0, Math.min(30, fb + d)); });
  const r2 = row('faulty, no beep', () => fq, d => { fq = Math.max(0, Math.min(30, fq + d)); });
  const r3 = row('sound that beep', () => sb, d => { sb = Math.max(0, Math.min(40, sb + d)); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: probability given a beep'),
    h('p', { class: 'sub' }, '100 parts: orange = faulty, teal = sound, white ring = the scanner beeped. Learn a fact, and the group you count in shrinks.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, h('div', { class: 'sim-row' }, ...gBtns), r1, r2, r3,
        h('div', { class: 'sim-row' }, btn('New data', () => { fb = rnd(3, 15); fq = rnd(0, 5); sb = rnd(3, 20); order = shuffle(); draw(); }),
          btn('Start again', () => { fb = 9; fq = 1; sb = 9; given = 'none'; order = shuffle(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Your part beeped. Use that fact: what is the chance it is faulty now?',
      check: st => st.given === 'beep' && st.fb === 9 && st.sb === 9, why: 'Only the 18 beeping parts are left, and 9 are faulty: 9 ÷ 18 = 50%, up from 10%.' },
    { text: 'Change the counts so that, given a beep, the chance of faulty is exactly 75%.',
      check: st => st.given === 'beep' && st.fb > 0 && st.fb * 4 === (st.fb + st.sb) * 3, why: 'Faulty beeps are 3 out of every 4 beeps, for example 9 out of 12.' },
    { text: 'Now condition on “no beep”. How likely is a quiet part to be faulty?',
      check: st => st.given === 'quiet', why: 'Count only inside the quiet group: faulty quiet parts ÷ all quiet parts. With the lesson’s counts, 1 ÷ 82 ≈ 1.2%.' },
  ]);
  ch.addEventListener('click', () => draw());

  function shuffle() { const a = [...Array(100).keys()]; for (let i = 99; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const pc = x => fmt(Math.round(x * 1000) / 10) + '%';

  function draw() {
    const nf = fb + fq;
    if (nf + sb > 100) sb = 100 - nf;
    const kind = i => i < fb ? 'fb' : i < nf ? 'fq' : i < nf + sb ? 'sb' : 'sq';  // part id -> type
    const k = [], CELL = 36, X0 = 60, Y0 = 16;
    order.forEach((id, pos) => {
      const t = kind(id), x = X0 + (pos % 10) * CELL, y = Y0 + Math.floor(pos / 10) * CELL, beep = t === 'fb' || t === 'sb';
      const keep = given === 'none' || (given === 'beep') === beep;
      k.push(s('rect', { x: x + 4, y: y + 4, width: CELL - 8, height: CELL - 8, rx: 5, fill: t[0] === 'f' ? OR : TEAL, 'fill-opacity': keep ? 1 : 0.1 }));
      if (beep) k.push(s('rect', { x: x + 1, y: y + 1, width: CELL - 2, height: CELL - 2, rx: 7, fill: 'none', stroke: '#ffffff', 'stroke-width': 2.5, 'stroke-opacity': keep ? 1 : 0.15 }));
    });
    k.push(T(240, 394, given === 'none' ? 'all 100 parts' : given === 'beep' ? `only the ${fb + sb} beeping parts are left` : `only the ${100 - fb - sb} quiet parts are left`, C.amber, 16, 'middle', true));
    svg.replaceChildren(...k);
    const beeps = fb + sb, quiet = 100 - beeps;
    const lines = [[`P(faulty) = ${nf} ÷ 100 = ${pc(nf / 100)}`, C.ink]];
    if (given === 'beep') lines.push(`group: ${beeps} beeping parts`, [beeps ? `P(faulty | beep) = ${fb} ÷ ${beeps} = ${pc(fb / beeps)}` : 'no part beeped', C.amber], [`(not ${fb} ÷ 100: wrong group)`, C.muted]);
    else if (given === 'quiet') lines.push(`group: ${quiet} quiet parts`, [quiet ? `P(faulty | no beep) = ${fq} ÷ ${quiet} = ${pc(fq / quiet)}` : 'no quiet part', C.amber]);
    else lines.push('“|” means “given”: we already know this', ['choose a fact to condition on', C.muted]);
    fbox(box, lines);
    note.textContent = given === 'none' ? 'Pick one part at random. Without any new fact, count in all 100.'
      : 'Conditioning changes the denominator: you divide by the smaller group you know you are in.';
    gBtns.forEach((b, i) => { b.className = 'sim-btn' + (['none', 'beep', 'quiet'][i] === given ? ' go' : ''); });
    [r1, r2, r3].forEach(r => r.lab());
    chal.update({ given, fb, sb, fq });
  }
  draw();
}
