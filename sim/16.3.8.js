// 16.3.8 Try it: rollback. Four response times for Birch (current) and Ash (earlier version).
// Tap a bar and use −1 s / +1 s. The agreed rule: at least 3 of 4 requests within the limit, or roll back.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const BIRCH = [1, 3, 4, 1], ASH = [1, 1, 2, 1];
  let t = [BIRCH.slice(), ASH.slice()], sel = [0, 1], limit = 2, need = 3;

  const svg = s('svg', { viewBox: '0 0 480 360', role: 'img', 'aria-label': 'Response times' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  const lim = h('input', { type: 'range', min: 1, max: 5, step: 1, value: limit, 'aria-label': 'Time limit in seconds', oninput: () => { limit = +lim.value; draw(); } });
  const limOut = h('span');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: rollback'),
    h('p', { class: 'sub' }, 'Each bar is one request and its response time. Tap a bar, then use −1 s or +1 s. The dashed line is the agreed time limit.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1 s', () => bump(-1)), btn('+1 s', () => bump(1)), selLabel),
        h('div', { class: 'sim-row' }, h('label', {}, 'Time limit ', lim, ' ', limOut)),
        h('div', { class: 'sim-row' },
          btn('New requests (random)', () => { t = t.map(r => r.map(() => rnd(1, 5))); draw(); }, 'go'),
          btn('Start again', () => { t = [BIRCH.slice(), ASH.slice()]; limit = 2; lim.value = 2; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function bump(d) { const [m, i] = sel; t[m][i] = Math.max(0, Math.min(6, t[m][i] + d)); draw(); }
  const meets = r => r.filter(v => v <= limit).length;
  const chal = challenges(ch, [
    { text: 'Change one of Birch’s requests so that Birch passes the rule.', check: st => st.bPass && st.limit === 2,
      why: 'Three of four within 2 seconds meets the agreed rule, so there is no need to roll back.' },
    { text: 'Make one Birch request take exactly 2 seconds. Does it still meet the limit?', check: st => st.birch.includes(2) && st.limit === 2,
      why: 'Yes: “within two seconds” includes exactly two seconds.' },
    { text: 'Make both Birch and Ash fail the rule. Does a rollback still help?', check: st => !st.bPass && !st.aPass,
      why: 'No: rollback only helps when the earlier version passes. Here the team needs another fix.' },
  ]);

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, txt);
  const X0 = 90, U = 50; // 50 units per second, 0..6 s
  svg.addEventListener('click', e => { const g = e.target.closest('[data-k]'); if (!g) return; sel = g.dataset.k.split(',').map(Number); draw(); });

  function draw() {
    const k = [], names = ['Birch (current)', 'Ash (earlier)'];
    for (let sec = 0; sec <= 6; sec++) k.push(s('line', { x1: X0 + sec * U, x2: X0 + sec * U, y1: 20, y2: 320, stroke: C.line }),
      T(X0 + sec * U, 344, `${sec}s`, C.muted, 14));
    t.forEach((row, m) => {
      const y0 = 30 + m * 150, pass = meets(row) >= need;
      k.push(T(14, y0 + 6, names[m], m ? C.violet : C.cyan, 16, 'start', 700),
        T(466, y0 + 6, pass ? 'passes' : 'fails', pass ? C.green : C.pink, 15, 'end', 700));
      row.forEach((v, i) => {
        const y = y0 + 18 + i * 30, ok = v <= limit, isSel = sel[0] === m && sel[1] === i;
        k.push(s('g', { 'data-k': `${m},${i}`, style: 'cursor:pointer' },
          s('rect', { x: 10, y: y - 2, width: 460, height: 28, rx: 6, fill: isSel ? '#ffffff' : 'transparent', 'fill-opacity': isSel ? .07 : 0 }),
          T(14, y + 18, `Req ${i + 1}`, C.muted, 14, 'start'),
          s('rect', { x: X0, y: y + 3, width: Math.max(3, v * U), height: 20, rx: 4, fill: ok ? '#22c55e' : '#ef4444', 'fill-opacity': .85 }),
          T(X0 + v * U + 8, y + 19, `${v}s ${ok ? '✓' : '✗'}`, ok ? C.green : C.pink, 15, 'start', 700)));
      });
    });
    k.push(s('line', { x1: X0 + limit * U, x2: X0 + limit * U, y1: 14, y2: 326, stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '8 6' }));
    svg.replaceChildren(...k);

    const b = meets(t[0]), a = meets(t[1]), bPass = b >= need, aPass = a >= need;
    limOut.textContent = `${limit} s`;
    selLabel.textContent = `Selected: ${sel[0] ? 'Ash' : 'Birch'} request ${sel[1] + 1} (${t[sel[0]][sel[1]]} s)`;
    fbox(box, ['Meeting = total − exceeding',
      `Birch: 4 − ${4 - b} = ${b}  (need ${need})`, `Ash:   4 − ${4 - a} = ${a}  (need ${need})`,
      [bPass ? 'Birch passes: keep Birch.' : aPass ? 'Birch fails: roll back to Ash.' : 'Both fail: rollback is not enough.', bPass ? C.green : aPass ? C.amber : C.pink]]);
    note.textContent = 'A rollback restores Ash together with its saved input settings. Faster does not mean more accurate, so keep checking delivery results too.';
    chal.update({ bPass, aPass, birch: t[0], limit });
  }
  draw();
}
