// 17.3.2 Try it: a two-weight filter slides across the tile and builds a feature map.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const START = () => [[4, 4, 4, 4], [4, 4, 1, 1], [4, 4, 1, 1], [4, 4, 4, 4]];
  let img = START(), w = [1, -1], pos = { r: 1, c: 0 }, timer = null;

  const svg = s('svg', { viewBox: '0 0 480 380', role: 'img', 'aria-label': 'Tile, filter and feature map' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const play = btn('Slide across (play)', () => toggle(), 'go');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: slide the edge filter'),
    h('p', { class: 'sub' }, 'The window covers two neighbouring pixels. Tap a pixel to toggle bright (4) and dark (1). Tap a square of the feature map to move the window there.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('◀ Left', () => move(0, -1)), btn('Right ▶', () => move(0, 1)), btn('▲ Up', () => move(-1, 0)), btn('Down ▼', () => move(1, 0)), play),
        h('div', { class: 'sim-row' },
          btn('Left weight −1', () => setW(0, -1)), btn('Left weight +1', () => setW(0, 1)),
          btn('Right weight −1', () => setW(1, -1)), btn('Right weight +1', () => setW(1, 1))),
        h('div', { class: 'sim-row' },
          btn('New tile', () => { img = img.map(r => r.map(() => (Math.random() < 0.4 ? 1 : 4))); draw(); }),
          btn('Start again', () => { stop(); img = START(); w = [1, -1]; pos = { r: 1, c: 0 }; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const score = (r, c) => img[r][c] * w[0] + img[r][c + 1] * w[1];
  const chal = challenges(ch, [
    { text: 'Move the window to the place in row 2 where the score is 3.', check: st => st.r === 2 && st.score === 3,
      why: 'Four times one plus one times minus one gives three: bright on the left, dark on the right.' },
    { text: 'Get a filter score of −3 in the window.', check: st => st.score === -3,
      why: 'A dark pixel before a bright one (1 then 4) gives 1 − 4 = −3: an edge in the other direction.' },
    { text: 'Change the weights so a bright-to-dark window (4 then 1) scores 6.', check: st => st.a === 4 && st.b === 1 && st.score === 6,
      why: 'For example, weights 2 and −2 give 4 × 2 + 1 × (−2) = 6: bigger weights make the edge score bigger.' },
  ]);

  function setW(i, d) { w[i] = Math.max(-3, Math.min(3, w[i] + d)); draw(); }
  function move(dr, dc) { pos = { r: (pos.r + dr + 4) % 4, c: (pos.c + dc + 3) % 3 }; draw(); }
  function stop() { clearInterval(timer); timer = null; play.textContent = 'Slide across (play)'; }
  function toggle() {
    if (timer) return stop();
    play.textContent = 'Pause';
    timer = setInterval(() => { if (pos.c < 2) pos.c++; else { pos.c = 0; pos.r = (pos.r + 1) % 4; } draw(); }, 700);
  }

  const CELL = 40, IX = 30, IY = 40, FX = 330;
  const T = (x, y, txt, fill, size = 15, anchor = 'middle', bold = 400) => s('text', { x, y, fill, 'font-size': size, 'font-weight': bold, 'text-anchor': anchor, 'font-family': 'Consolas', 'pointer-events': 'none' }, txt);
  function draw() {
    const k = [T(IX + 80, 24, 'Tile (one channel)', C.muted, 14), T(FX + 60, 24, 'Feature map', C.muted, 14)];
    img.forEach((row, i) => row.forEach((v, j) => {
      const r = s('rect', { x: IX + j * CELL + 1, y: IY + i * CELL + 1, width: CELL - 2, height: CELL - 2, rx: 3, fill: v === 4 ? '#c9d6f0' : '#3a4566', cursor: 'pointer' });
      r.addEventListener('click', () => { img[i][j] = img[i][j] === 4 ? 1 : 4; draw(); });
      k.push(r, T(IX + (j + 0.5) * CELL, IY + (i + 0.5) * CELL + 6, v, v === 4 ? '#0b1020' : C.ink, 17, 'middle', 700));
    }));
    k.push(s('rect', { x: IX + pos.c * CELL - 2, y: IY + pos.r * CELL - 2, width: 2 * CELL + 4, height: CELL + 4, rx: 5, fill: 'none', stroke: C.amber, 'stroke-width': 3.5, 'pointer-events': 'none' }));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const v = score(i, j), on = i === pos.r && j === pos.c;
      const r = s('rect', { x: FX + j * CELL + 1, y: IY + i * CELL + 1, width: CELL - 2, height: CELL - 2, rx: 3, fill: v > 0 ? C.cyan : v < 0 ? C.pink : C.card, 'fill-opacity': v ? Math.min(0.85, 0.2 + Math.abs(v) / 10) : 1, stroke: on ? C.amber : C.line, 'stroke-width': on ? 3.5 : 1, cursor: 'pointer' });
      r.addEventListener('click', () => { pos = { r: i, c: j }; draw(); });
      k.push(r, T(FX + (j + 0.5) * CELL, IY + (i + 0.5) * CELL + 6, String(v).replace('-', '−'), C.ink, 16, 'middle', 700));
    }
    // the small network for the window
    const a = img[pos.r][pos.c], b = img[pos.r][pos.c + 1], sc = score(pos.r, pos.c), ny1 = 245, ny2 = 335, ox = 330;
    const wcol = x => x > 0 ? C.cyan : x < 0 ? C.pink : C.muted;
    k.push(s('line', { x1: 110, y1: ny1, x2: ox, y2: 290, stroke: wcol(w[0]), 'stroke-width': 1.5 + 1.5 * Math.abs(w[0]) }),
      s('line', { x1: 110, y1: ny2, x2: ox, y2: 290, stroke: wcol(w[1]), 'stroke-width': 1.5 + 1.5 * Math.abs(w[1]) }),
      T(220, 256, `× ${w[0]}`.replace('-', '−'), wcol(w[0]), 15, 'middle', 700), T(220, 340, `× ${w[1]}`.replace('-', '−'), wcol(w[1]), 15, 'middle', 700));
    for (const [y, v] of [[ny1, a], [ny2, b]]) k.push(s('circle', { cx: 90, cy: y, r: 20, fill: C.card, stroke: C.cyan, 'stroke-width': 2 }), T(90, y + 6, v, C.ink, 17, 'middle', 700));
    k.push(T(40, ny1 + 5, 'left', C.muted, 14, 'middle'), T(40, ny2 + 5, 'right', C.muted, 14, 'middle'),
      s('circle', { cx: ox + 24, cy: 290, r: 24, fill: C.card, stroke: C.amber, 'stroke-width': 2.5 }), T(ox + 24, 296, String(sc).replace('-', '−'), C.amber, 18, 'middle', 700),
      T(ox + 24, 338, 'score', C.muted, 14));
    svg.replaceChildren(...k);
    const m = x => (x < 0 ? `(${x})` : String(x)).replace('-', '−');
    fbox(box, [`window: row ${pos.r + 1}, columns ${pos.c + 1}–${pos.c + 2}`, `score = left × weight + right × weight`,
      `      = ${a} × ${m(w[0])} + ${b} × ${m(w[1])}`, [`      = ${a * w[0]} + ${m(b * w[1])} = ${String(sc).replace('-', '−')}`, C.amber]]);
    note.textContent = w[0] !== -w[1] ? 'These weights do not cancel, so even two equal pixels can give a score that is not 0.' : sc > 0 ? 'Positive score: the brightness changes in the window.' : sc < 0 ? 'Negative score: an edge in the other direction.' : 'Score 0: no change that this filter can see.';
    chal.update({ r: pos.r + 1, score: sc, a, b });
  }
  draw();
  return stop;
}
