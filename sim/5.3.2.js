// 5.3.2 Try it: inverse transform sampling.
// A 0-to-1 ruler is cut at the cumulative chances 0.4, 0.7, 0.9 for delays 0, 10, 20, 30 minutes.
// Each uniform draw (a dart) lands in one piece and becomes that delay. Drag the cuts, throw many darts,
// and try the trap of equal pieces.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 400, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const D = [0, 10, 20, 30], COL = [C.green, C.cyan, C.amber, C.pink];
  let cuts = [8, 14, 18], equal = false, counts = [0, 0, 0, 0], lastU = null;   // cuts in twentieths
  const cum = () => (equal ? [5, 10, 15] : cuts).map(c => c / 20).concat(1);
  const chances = () => { const c = cum(); return c.map((v, i) => v - (i ? c[i - 1] : 0)); };
  const toDelay = u => cum().findIndex(c => u < c);
  const clear = () => { counts = [0, 0, 0, 0]; lastU = null; replayed = false; };
  const throwN = m => { replayed = false; for (let i = 0; i < m; i++) { const u = Math.random(); counts[toDelay(u)]++; lastU = u; } draw(); };

  const show = u => (Math.floor(u * 100) / 100).toFixed(2);   // rounded DOWN, so the shown draw agrees with the rule u < cut
  const replay = () => { cuts = [8, 14, 18]; equal = false; clear(); for (const u of [0.94, 0.36, 0.78, 0.59, 0.29]) { counts[toDelay(u)]++; lastU = u; } replayed = true; draw(); };
  let replayed = false;
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}`, style: 'touch-action:none' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const eqBtn = btn('', () => { equal = !equal; clear(); draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: cut the ruler by the chances'),
    h('p', { class: 'sub' }, 'Each dart is a uniform draw between 0 and 1. The piece it lands in gives the delay. Drag the white handles to change the pieces.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Throw 1 dart', () => throwN(1), 'go'), btn('Throw 1000 darts', () => throwN(1000), 'go'),
          btn('New data (clear darts)', () => { clear(); draw(); }),
          btn('Start again', () => { cuts = [8, 14, 18]; equal = false; clear(); draw(); })),
        h('div', { class: 'sim-row' }, btn('Replay the lesson’s 5 draws', replay), eqBtn)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Throw one dart. Use the cut points to say which delay it becomes.',
      check: st => st.n >= 1, why: 'The delay is the first piece whose right end (cumulative chance) is above the draw.' },
    { text: 'With the lesson’s pieces, throw at least 1000 darts. Compare the shares with 0.4, 0.3, 0.2, 0.1.',
      check: st => !st.equal && st.def && st.n >= 1000, why: 'A piece 4 tenths long catches about 4 darts in 10: each delay comes up with its own chance.' },
    { text: 'Switch to the trap “equal pieces” and throw 1000 darts. How often is a parcel 30 minutes late?',
      check: st => st.equal && st.n >= 1000, why: 'About 1 in 4 instead of 1 in 10: two and a half times too often. Pieces must follow the chances.' },
    { text: 'Drag the handles so a 30-minute delay has chance 0.2.',
      check: st => !st.equal && Math.abs(st.ch[3] - 0.2) < 1e-9, why: 'The last piece is now 2 tenths long, so it catches about 2 darts in 10.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - X0, RY = 70, RH = 40;
  const px = u => X0 + u * (X1 - X0);
  let drag = -1;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    if (equal) return;
    const q = toSvg(e); if (Math.abs(q.y - (RY + RH / 2)) > 40) return;
    let best = -1, bd = 30; cuts.forEach((c, i) => { const d = Math.abs(px(c / 20) - q.x); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { drag = best; svg.setPointerCapture(e.pointerId); }
  });
  svg.addEventListener('pointermove', e => {
    if (drag < 0) return;
    const v = Math.round((toSvg(e).x - X0) / (X1 - X0) * 20);
    const lo = drag ? cuts[drag - 1] + 1 : 1, hi = drag < 2 ? cuts[drag + 1] - 1 : 19;
    const nv = Math.max(lo, Math.min(hi, v)); if (nv !== cuts[drag]) { cuts[drag] = nv; clear(); draw(); }
  });
  svg.addEventListener('pointerup', () => { drag = -1; });
  svg.addEventListener('pointercancel', () => { drag = -1; });

  function draw() {
    eqBtn.textContent = equal ? 'Trap on: 4 equal pieces (switch back)' : 'Try the trap: 4 equal pieces';
    const c = cum(), p = chances(), n = counts.reduce((a, b) => a + b, 0), k = [];
    k.push(T(X0, 26, 'RULER FROM 0 TO 1', C.muted, 13, 'start', 700));
    c.forEach((v, i) => {
      const a = i ? c[i - 1] : 0;
      k.push(s('rect', { x: px(a), y: RY, width: px(v) - px(a), height: RH, fill: COL[i], 'fill-opacity': .35, stroke: COL[i] }));
      k.push(T((px(a) + px(v)) / 2, RY + RH / 2 + 6, D[i] + (p[i] >= (NARROW ? 0.3 : 0.15) ? ' min' : ''), C.ink, 14, 'middle', 700));
    });
    const lab = [0, ...c];
    lab.forEach((v, i) => k.push(T(px(v), RY + RH + 22 + (i % 2 && !NARROW ? 0 : 0) + (i % 2 ? 18 : 0), fmt(Math.round(v * 100) / 100), C.muted, 13)));
    if (!equal) cuts.forEach(cu => k.push(s('circle', { cx: px(cu / 20), cy: RY, r: 11, fill: C.ink, stroke: C.bg, 'stroke-width': 3, style: 'cursor:ew-resize' })));
    if (lastU != null) k.push(s('path', { d: `M${px(lastU)},${RY - 4} l-8,-16 h16 z`, fill: C.violet }), T(Math.max(X0 + 30, Math.min(X1 - 30, px(lastU))), RY - 26, show(lastU), C.violet, 14, 'middle', 700));
    // bars: chance (outline) and share (filled)
    const BB = 360, BT = 200, bw = (X1 - X0) / 4;
    k.push(T(X0, BT - 14, 'SHARE OF DARTS (outline = chance)', C.muted, 13, 'start', 700));
    const top = Math.max(0.6, ...p, ...counts.map(c => n ? c / n : 0)), H = BB - BT - 10;   // scale grows so no bar is ever cut
    p.forEach((v, i) => {
      const cx = X0 + bw * (i + 0.5), sh = n ? counts[i] / n : 0, w = bw * 0.5;
      k.push(s('rect', { x: cx - w / 2, y: BB - sh / top * H, width: w, height: sh / top * H, fill: COL[i], 'fill-opacity': .75 }));
      k.push(s('rect', { x: cx - w / 2 - 4, y: BB - v / top * H, width: w + 8, height: v / top * H, fill: 'none', stroke: C.ink, 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
      k.push(T(cx, BB + 20, D[i] + ' min', COL[i], 13, 'middle', 700));
      if (n) k.push(T(cx, BB + 38, sh.toFixed(2), C.ink, 13));
    });
    k.push(s('line', { x1: X0, x2: X1, y1: BB, y2: BB, stroke: C.line, 'stroke-width': 2 }));
    svg.replaceChildren(...k);
    const d = lastU != null ? toDelay(lastU) : -1;
    fbox(box, [
      `cut points: ${c.map(v => fmt(Math.round(v * 100) / 100)).join(', ')}`,
      `chances:    ${p.map(v => fmt(Math.round(v * 100) / 100)).join(', ')}`,
      d >= 0 ? [`draw ${show(lastU)} → first cut above it is ${fmt(Math.round(c[d] * 100) / 100)} → ${D[d]} min`, C.violet] : ['draw: throw a dart', C.muted],
      [`darts: ${n}`, C.cyan]]);
    note.textContent = replayed ? 'The lesson’s 5 draws give 30, 0, 20, 10, 0 minutes. Total 60, mean 60 ÷ 5 = 12 minutes.' : equal ?'Equal pieces give every delay the same 1 in 4, which is wrong for this depot.'
      : 'The cut points are the chances added up as we go: the cumulative distribution, read backwards.';
    chal.update({ n, equal, def: cuts.join() === '8,14,18', ch: p });
  }
  draw();
}
