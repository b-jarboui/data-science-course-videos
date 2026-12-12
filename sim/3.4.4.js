// 3.4.4 Try it: vectorized operations. One line changes every value; two arrays pair up box by box.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const START = [20, 22, 25, 30, 24, 21, 26];
  let a = START.slice(), off = 1, mode = 'one', corr = [1, 1, 1, 1, 1, 1, 1], slow = 0, done = false;

  const svg = s('svg', { viewBox: '0 0 480 300' });
  const code = h('div', { class: 'sim-fbox', style: { fontSize: '1.05rem' } });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mBtn = btn('', () => { mode = mode === 'one' ? 'two' : 'one'; done = false; slow = 0; draw(); });
  const lBtn = btn('', () => { corr = corr.length === 7 ? corr.slice(0, 6) : corr.concat([off]); done = false; slow = 0; draw(); });
  const offLab = h('span', { class: 'sim-note', style: { margin: 0, fontFamily: 'Consolas, monospace', fontSize: '1.1rem' } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: fix the whole week in one line'),
    h('p', { class: 'sub' }, 'The sensor reads too high. Subtract a correction from every reading at once, or do it the slow way, one day at a time. Then try two arrays paired box by box.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, code, svg,
        h('div', { class: 'sim-row' }, btn('correction −1', () => setOff(off - 1)), btn('correction +1', () => setOff(off + 1)), offLab),
        h('div', { class: 'sim-row' }, btn('Run the line', () => { done = true; viaLine = true; draw(); }, 'go'),
          btn('Slow way: next day', () => { if (done) { done = false; slow = 0; } viaLine = false; slow++; if (slow === 7) { done = true; if (!(mode === 'two' && corr.length !== a.length)) slowAll = true; } draw(); }), mBtn, lBtn),
        h('div', { class: 'sim-row' }, btn('New week (random)', () => { a = a.map(() => rnd(15, 35)); done = false; slow = 0; draw(); }),
          btn('Start again', () => { a = START.slice(); off = 1; mode = 'one'; corr = [1, 1, 1, 1, 1, 1, 1]; done = false; slow = 0; slowAll = false; viaLine = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With the lesson’s week, run the line calibrated = readings − 1. What is the new mean?',
      check: st => st.done && st.viaLine && st.original && st.mode === 'one' && st.off === 1, why: 'Every day lost 1, so the total lost 7 (168 → 161) and the mean went from 24 to 23.' },
    { text: 'Switch to two arrays and remove one correction (6 values). Run it.',
      check: st => st.done && st.mode === 'two' && st.n === 6, why: 'Sunday has no partner, so the computer stops with an error. Check that lengths match.' },
    { text: 'Do the slow way for the whole week. How many steps did it take?',
      check: st => st.slowAll, why: 'Seven steps for seven days. The vectorized line does them all at once, for 7 or 7 million values.' },
  ]);
  ch.addEventListener('click', () => draw());
  let slowAll = false, viaLine = false;
  function setOff(x) { off = Math.max(0, Math.min(3, x)); /* sensor reads too high: corrections 0 to 3 */ corr = corr.map(() => off); done = false; slow = 0; draw(); }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const X0 = 14, BW = 56, GAP = 8;
  const cell = (x, y, v, col, fill = C.bg, txt = C.ink) => [s('rect', { x, y, width: BW, height: 46, rx: 8, fill, stroke: col, 'stroke-width': 2 }), T(x + BW / 2, y + 31, v, txt, 20, 'middle', true)];

  function draw() {
    const two = mode === 'two', err = two && corr.length !== a.length;
    const k = [T(X0, 20, 'readings', C.cyan, 16, 'start', true)];
    a.forEach((v, i) => { const x = X0 + i * (BW + GAP); k.push(T(x + BW / 2, 44, DAYS[i], C.muted, 14), ...cell(x, 52, v, C.cyan)); });
    if (two) {
      k.push(T(X0, 128, `corrections (${corr.length} values)`, C.violet, 16, 'start', true));
      corr.forEach((v, i) => k.push(...cell(X0 + i * (BW + GAP), 138, v, C.violet)));
      if (err) k.push(T(X0 + 6 * (BW + GAP) + BW / 2, 168, '?', C.pink, 22, 'middle', true));
    } else k.push(T(240, 160, `every box: − ${off}`, C.violet, 20, 'middle', true));
    const shown = done ? 7 : slow;
    k.push(T(X0, 214, 'calibrated', C.amber, 16, 'start', true));
    if (err && done) k.push(T(240, 260, 'ValueError: lengths 7 and 6 do not match', C.pink, 16, 'middle', true));
    else a.forEach((v, i) => { const x = X0 + i * (BW + GAP), sub = two ? (corr[i] ?? 0) : off;
      k.push(...(i < shown ? cell(x, 224, v - sub, C.amber, C.amber, '#1a1300') : cell(x, 224, '', C.line))); });
    svg.replaceChildren(...k);
    code.replaceChildren(h('div', {}, h('span', { style: { color: C.amber } }, 'calibrated'), ' = ', h('span', { style: { color: C.cyan } }, 'readings'),
      two ? [' - ', h('span', { style: { color: C.violet } }, 'corrections')] : ` - ${off}`));
    const sum = a.reduce((p, q) => p + q, 0), cal = a.map((v, i) => v - (two ? (corr[i] ?? 0) : off)), cs = cal.reduce((p, q) => p + q, 0);
    fbox(box, [`readings: total ${sum}, mean ${sum} ÷ 7 ${sum % 7 ? '≈' : '='} ${fmt(Math.round(sum / 7 * 100) / 100)}`,
      done && !err ? [`calibrated: total ${cs}, mean ${cs} ÷ 7 ${cs % 7 ? '≈' : '='} ${fmt(Math.round(cs / 7 * 100) / 100)}`, C.amber] : ['calibrated: not run yet', C.muted],
      `steps used: ${done ? (viaLine ? '1 line' : '7 (one per day)') : slow}`]);
    note.textContent = err ? 'Two arrays combine pair by pair, so they must have the same length.'
      : 'The old readings are still there, unchanged. The result is saved in a new array.';
    mBtn.textContent = two ? 'Use one number' : 'Use a corrections array';
    lBtn.textContent = corr.length === 7 ? 'Remove one correction' : 'Add the 7th correction';
    lBtn.style.display = two ? '' : 'none';
    offLab.textContent = `correction = ${off}`;
    chal.update({ done, mode, off, n: corr.length, slowAll, viaLine, original: a.every((v, i) => v === START[i]) });
  }
  draw();
}
