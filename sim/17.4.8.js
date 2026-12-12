// 17.4.8 Try it: message passing on a small railway graph, round by round.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, fmt, challenges } = kit;
  const NAMES = ['Central', 'Oak', 'Hill', 'Lake'], COL = [C.amber, C.cyan, C.green, C.pink];
  const P = [[300, 196], [170, 196], [410, 100], [70, 100]];
  const EX_V = [3, 1, 3, 6], EX_E = ['0-1', '0-2', '1-3'];
  let start = EX_V.slice(), edges = new Set(EX_E), hist, own = 0.5, sel = 0, editing = false, pick = -1, timer = null;
  const resetHist = () => { hist = [start.slice()]; };
  resetHist();

  const svg = s('svg', { viewBox: '0 0 480 420', role: 'img', 'aria-label': 'Station graph and numbers by round' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const counter = pill('Round 0', C.green), play = btn('Play', () => toggle());
  const editBtn = btn('', () => { editing = !editing; pick = -1; draw(); });
  const ownIn = h('input', { type: 'range', min: 0, max: 1, step: 0.25, value: 0.5, 'aria-label': 'Own share', oninput: () => { own = Number(ownIn.value); stop(); resetHist(); draw(); } });
  const ownLab = h('span');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: stations share messages'),
    h('p', { class: 'sub' }, 'Each round, every station takes the mean of its neighbours’ numbers and mixes it with its own. Tap a station to see its update.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, counter, btn('Step (one round)', () => advance(), 'go'), play, btn('Reset', () => { stop(); resetHist(); draw(); })),
        h('div', { class: 'sim-row' }, h('label', { class: 'sim-note', style: { margin: 0 } }, ownLab, ' ', ownIn), editBtn),
        h('div', { class: 'sim-row' },
          btn('New data', () => { stop(); start = start.map(() => rnd(0, 8)); resetHist(); draw(); }),
          btn('Lesson example', () => { stop(); start = EX_V.slice(); edges = new Set(EX_E); own = 0.5; ownIn.value = 0.5; resetHist(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const key = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`;
  const nbrs = i => [0, 1, 2, 3].filter(j => j !== i && edges.has(key(i, j)));
  const dist = (a, b) => { let seen = new Set([a]), front = [a], d = 0; while (front.length) { if (seen.has(b)) return d; d++; front = front.flatMap(nbrs).filter(j => !seen.has(j) && seen.add(j)); } return seen.has(b) ? d : Infinity; };
  const mean = a => a.reduce((p, q) => p + q, 0) / a.length;
  const r2 = v => String(Math.round(v * 1000) / 1000);
  const isEx = () => start.join() === EX_V.join() && own === 0.5;
  const chal = challenges(ch, [
    { text: 'Press Step once. What is Central’s new number?', check: st => st.ex && st.edgesEx && st.round >= 1,
      why: 'Neighbours Oak 1 and Hill 3 have mean 2; half of 3 plus half of 2 gives 1.5 + 1 = 2.5.' },
    { text: 'With the lesson tracks, step until Lake’s information reaches Central.', check: st => st.std && st.round >= 2,
      why: 'Round 1 carries Lake’s 6 to Oak; round 2 carries some of it from Oak to Central.' },
    { text: 'Edit the tracks so Lake’s information reaches Central in one round, then press Step.', check: st => st.lc && st.round >= 1,
      why: 'Now Lake is Central’s direct neighbour, so its message arrives in the first round.' },
    { text: 'Press Play and let it run 12 rounds. What happens to the station numbers?', check: st => st.round >= 12,
      why: 'The numbers become almost equal: too many rounds make the stations lose their own differences.' },
  ]);

  function round(v) { return v.map((x, i) => { const nb = nbrs(i); return nb.length ? own * x + (1 - own) * mean(nb.map(j => v[j])) : x; }); }
  function advance() { if (hist.length > 30) return stop(); hist.push(round(hist[hist.length - 1])); draw(); }
  function stop() { clearInterval(timer); timer = null; play.textContent = 'Play'; }
  function toggle() { if (timer) return stop(); play.textContent = 'Pause'; timer = setInterval(advance, 700); }
  function tapNode(i) {
    if (!editing) { sel = i; draw(); return; }
    if (pick < 0) { pick = i; draw(); return; }
    if (pick !== i) { const k = key(pick, i); edges.has(k) ? edges.delete(k) : edges.add(k); stop(); resetHist(); }
    pick = -1; draw();
  }

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', bold = 400) => s('text', { x, y, fill, 'font-size': size, 'font-weight': bold, 'text-anchor': anchor, 'font-family': 'Consolas', 'pointer-events': 'none' }, txt);
  function draw() {
    const rd = hist.length - 1, v = hist[rd], k = [];
    for (const e of edges) { const [a, b] = e.split('-').map(Number); const lit = rd > 0 && (a === sel || b === sel); k.push(s('line', { x1: P[a][0], y1: P[a][1], x2: P[b][0], y2: P[b][1], stroke: lit ? C.cyan : '#536485', 'stroke-width': lit ? 5 : 3.5 })); }
    v.forEach((x, i) => {
      const c = s('circle', { cx: P[i][0], cy: P[i][1], r: 28, fill: C.card, stroke: COL[i], 'stroke-width': i === sel || i === pick ? 5 : 2.5, 'stroke-dasharray': i === pick ? '6 4' : null, cursor: 'pointer' });
      c.addEventListener('click', () => tapNode(i));
      k.push(c, T(P[i][0], P[i][1] + 6, r2(x), C.ink, 16, 'middle', 700), T(P[i][0], P[i][1] + (i === 2 || i === 3 ? -38 : 50), NAMES[i], COL[i], 15, 'middle', 700));
    });
    const reach = dist(3, 0);
    k.push(T(240, 22, rd >= reach ? 'Lake’s information has reached Central' : 'Lake’s information has not reached Central yet', rd >= reach ? C.green : C.muted, 14));
    // numbers by round
    const L = 50, R = 450, TOP = 290, BOT = 384, all = hist.flat(), lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || 1, last = Math.max(5, rd);
    const X = r => L + (R - L) * r / last, Y = q => BOT - (BOT - TOP) * (q - lo) / span;
    k.push(s('line', { x1: L, x2: R, y1: BOT, y2: BOT, stroke: C.line }), s('line', { x1: L, x2: L, y1: TOP, y2: BOT, stroke: C.line }),
      T(L - 8, TOP + 5, r2(hi), C.muted, 14, 'end'), T(L - 8, BOT + 5, r2(lo), C.muted, 14, 'end'),
      T(L, 406, '0', C.muted, 14), T(R, 406, String(last), C.muted, 14), T(250, 406, 'round', C.muted, 14), T(L, 276, 'Each station’s number by round', C.muted, 14, 'start'));
    for (let i = 0; i < 4; i++) k.push(s('polyline', { points: hist.map((hh, r) => `${X(r)},${Y(hh[i])}`).join(' '), fill: 'none', stroke: COL[i], 'stroke-width': i === sel ? 3.5 : 2 }));
    svg.replaceChildren(...k);
    counter.textContent = `Round ${rd}`;
    ownLab.textContent = `Own share ${fmt(own)}`;
    editBtn.textContent = editing ? (pick < 0 ? 'Editing: tap two stations (tap here to stop)' : `Now tap a station to join or split from ${NAMES[pick]}`) : 'Edit tracks';
    const nb = nbrs(sel), prev = hist[Math.max(0, rd - 1)];
    const lines = [`new = ${fmt(own)} × own + ${fmt(1 - own)} × mean of neighbours`, ''];
    if (rd === 0) lines.push(`${NAMES[sel]}: neighbours ${nb.map(j => NAMES[j]).join(', ') || 'none'}`, 'press Step for round 1');
    else if (!nb.length) lines.push(`${NAMES[sel]} has no neighbours: it keeps ${r2(prev[sel])}`);
    else {
      const m = mean(nb.map(j => prev[j]));
      lines.push(`round ${rd}, ${NAMES[sel]}:`, `messages ${nb.map(j => `${NAMES[j]} ${r2(prev[j])}`).join(', ')}`,
        `mean = ${r2(nb.reduce((p, j) => p + prev[j], 0))} ÷ ${nb.length} = ${r2(m)}`,
        [`new = ${fmt(own)} × ${r2(prev[sel])} + ${fmt(1 - own)} × ${r2(m)} = ${r2(v[sel])}`, COL[sel]]);
    }
    fbox(box, lines);
    note.textContent = 'The real temperatures do not change: these numbers are the stations’ representations inside the network.';
    chal.update({ ex: isEx(), edgesEx: [...edges].sort().join() === EX_E.join(), round: rd, std: isEx() && [...edges].sort().join() === EX_E.join() && rd >= reach, lc: edges.has('0-3') && isEx() });
  }
  draw();
  return stop;
}
