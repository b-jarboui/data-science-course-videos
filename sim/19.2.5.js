// 19.2.5 Try it: causal masking. Block future tokens before softmax (and see why an ordinary 0 does not block).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const TOK = ['the', 'red', 'cup', 'fell'];
  const VAL = [[0, 0], [0, 2], [2, 0], [0, 0]];
  const S0 = [[0, 0, 0, 0], [0, 0, 1, 0], [0, 1, 0, 0], [0, 0, 1, 0]];   // scaled scores: row receives, column gives
  let S = S0.map(r => r.slice()), mask = false, zeroMode = false, sel = [1, 2], flippedOnFell = false;
  const N = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d || 0).replace('-', '−');

  const svg = s('svg', { viewBox: '0 0 480 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  const maskBtn = btn('', () => { mask = !mask; if (sel[0] === 3) flippedOnFell = true; draw(); }, 'go');
  const modeBtn = btn('', () => { zeroMode = !zeroMode; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: causal masking'),
    h('p', { class: 'sub' }, 'Each row is a token that receives attention; each column is a token it can look at. Tap a square to select its row and score, then switch the mask on.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1', () => bump(-1)), btn('+1', () => bump(1)), selLabel),
        h('div', { class: 'sim-row' }, maskBtn, modeBtn),
        h('div', { class: 'sim-row' },
          btn('New data', () => { S = S.map(r => r.map(() => rnd(-1, 2))); draw(); }),
          btn('Reset', () => { S = S0.map(r => r.slice()); mask = false; zeroMode = false; sel = [1, 2]; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const blocked = (r, c) => mask && c > r;
  const row = r => {   // returns used scores (null = blocked), e^, weights
    const used = S[r].map((v, c) => (blocked(r, c) ? (zeroMode ? 0 : null) : v));
    const e = used.map(v => (v === null ? 0 : Math.exp(v))), t = e.reduce((a, b) => a + b, 0);
    return { used, e, t, w: e.map(v => v / t) };
  };
  const chal = challenges(ch, [
    { text: 'Switch the mask on and select red’s row. How much attention goes to cup?', check: st => st.mask && !st.zeroMode && st.sel[0] === 1,
      why: '0%: cup comes after red, so it is blocked before softmax. The and red share 50% each.' },
    { text: 'With the mask on, raise red’s score for cup to 4. Does red’s row change?', check: st => st.mask && !st.zeroMode && st.S[1][2] >= 4,
      why: 'No: a blocked score never reaches softmax, however big it is.' },
    { text: 'Change blocked scores to an ordinary 0. Does red still look at cup?', check: st => st.mask && st.zeroMode && st.sel[0] === 1,
      why: 'Yes: e to the power 0 is 1, so an ordinary 0 still gets a share. Only −∞ gives exactly 0.' },
    { text: 'Select fell’s row and switch the mask off and on. Does fell’s row change?', check: st => st.flippedOnFell,
      why: 'No: fell is the last token, so nothing comes after it and nothing is blocked.' },
  ]);

  function bump(d) { const [r, c] = sel; S[r][c] = Math.max(-3, Math.min(5, S[r][c] + d)); draw(); }
  const X0 = 110, Y0 = 72, CS = 82;
  const T = (px, py, str, o = {}) => s('text', { x: px, y: py, fill: o.fill || C.ink, 'font-size': o.size || 15,
    'text-anchor': o.anchor || 'middle', 'font-weight': o.bold ? 700 : null, 'font-family': 'Consolas, monospace' }, str);

  function draw() {
    const k = [], rows = [0, 1, 2, 3].map(row);
    k.push(T(X0 + 2 * CS, 22, 'looks at →', { fill: C.muted, size: 14 }), T(10, Y0 - 14, 'receives ↓', { anchor: 'start', fill: C.muted, size: 14 }));
    TOK.forEach((t, i) => k.push(T(X0 + CS * i + CS / 2, Y0 - 14, t, { size: 16, bold: true }),
      T(X0 - 12, Y0 + CS * i + CS / 2 + 5, t, { anchor: 'end', size: 16, bold: true })));
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const x = X0 + c * CS, y = Y0 + r * CS, w = rows[r].w[c], b = blocked(r, c);
      k.push(s('rect', { x: x + 2, y: y + 2, width: CS - 4, height: CS - 4, rx: 8, fill: b ? '#151a2c' : C.cyan, 'fill-opacity': b ? 1 : 0.1 + w * 0.8,
        stroke: sel[0] === r && sel[1] === c ? C.ink : sel[0] === r ? C.amber : C.line, 'stroke-width': sel[0] === r && sel[1] === c ? 3 : 1.5,
        'stroke-dasharray': b ? '5 4' : null }));
      const used = rows[r].used[c];
      k.push(T(x + CS / 2, y + 36, N(w * 100, 1) + '%', { size: 16, bold: true, fill: b && !zeroMode ? C.muted : w > 0.55 ? '#06202a' : C.ink }),
        T(x + CS / 2, y + 60, used === null ? 's −∞' : 's ' + N(used), { size: 14, fill: b ? C.pink : w > 0.55 ? '#06202a' : C.muted }));
    }
    svg.replaceChildren(...k);
    const [r] = sel, R = rows[r], out = [0, 1].map(j => R.w.reduce((a, wi, i) => a + wi * VAL[i][j], 0));
    fbox(box, [
      `${TOK[r]} receives:`,
      `scores   = ${S[r].map(v => N(v)).join(', ')}`,
      [`masked   = ${R.used.map(v => (v === null ? '−∞' : N(v))).join(', ')}`, mask ? C.pink : C.ink],
      `e^score  = ${R.e.map(v => N(v)).join(' + ')} = ${N(R.t)}`,
      [`weights  = ${R.w.map(v => N(v * 100, 1) + '%').join(', ')}`, C.cyan],
      [`output   = ${N(out[0])}, ${N(out[1])}`, C.green]]);
    const allowed = mask && !zeroMode ? 10 : 16;
    note.textContent = mask ? (zeroMode ? 'Blocked scores were set to an ordinary 0: softmax still gives them a share, so this does NOT block.'
      : `Mask on: blocked scores become −∞ before softmax, so they get exactly 0%. ${allowed} of 16 connections are allowed: a staircase.`)
      : 'Mask off: every token can look at every token, even tokens that come later.';
    maskBtn.textContent = mask ? 'Mask: ON (switch off)' : 'Mask: OFF (switch on)';
    modeBtn.textContent = zeroMode ? 'Blocked score: ordinary 0' : 'Blocked score: −∞';
    selLabel.textContent = `Score of ${TOK[sel[0]]} for ${TOK[sel[1]]}: ${N(S[sel[0]][sel[1]])}`;
    chal.update({ mask, zeroMode, sel, S, flippedOnFell });
  }
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e), c = Math.floor((p.x - X0) / CS), r = Math.floor((p.y - Y0) / CS);
    if (r >= 0 && r < 4 && c >= 0 && c < 4) { sel = [r, c]; draw(); }
  });
  draw();
}
