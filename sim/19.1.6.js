// 19.1.6 Try it: a topic mixture. Split each token between the story and pace baskets, update the mix, repeat.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const STORY = { plot: 0.4, ending: 0.4, great: 0.2 }, PACE = { slow: 0.6, boring: 0.2, great: 0.2 };
  const WORDS = ['plot', 'ending', 'great', 'slow', 'boring'], START = { plot: 1, ending: 1, great: 1, slow: 1, boring: 0 };
  let cnt = { ...START }, p0 = 0.5, pi = 0.5, iter = 0, hist = [], last = null, timer = 0, playing = false, speed = 3;

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const W = NARROW ? 400 : 700, H = NARROW ? 250 : 230;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}` });
  const mixBar = h('div', { style: { display: 'flex', height: '2.4rem', borderRadius: '.5rem', overflow: 'hidden', font: '700 1rem/2.4rem Consolas, monospace', color: '#06202a' } });
  const chips = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(9.5rem, 1fr))', gap: '.45rem', marginTop: '.7rem' } });
  const tokRow = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(9.5rem, 1fr))', gap: '.45rem', marginTop: '.7rem' } });
  const playBtn = btn('▶ Play', togglePlay, 'go');
  const spd = h('input', { type: 'range', min: 1, max: 10, value: speed, 'aria-label': 'speed', oninput: e => { speed = +e.target.value; if (playing) { stop(); togglePlay(); } } });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: find the mix of topics'),
    h('p', { class: 'sub' }, 'Each token is shared between the story basket and the pace basket. Press Step to update the mix, and watch the loss fall.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, mixBar, chips, svg,
        h('div', { class: 'sim-row' }, btn('Step', () => { stop(); step(); }, 'go'), playBtn,
          h('label', { class: 'sim-note', style: { margin: 0, display: 'flex', alignItems: 'center', gap: '.4rem' } }, 'speed', spd)),
        h('div', { class: 'sim-row' }, btn('Reset', reset), btn('New start (random mix)', newStart)),
        h('div', { class: 'sim-note' }, 'Change the tokens of the review:'), tokRow),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const N = () => WORDS.reduce((a, w) => a + cnt[w], 0);
  const mix = (w, p) => p * (STORY[w] || 0) + (1 - p) * (PACE[w] || 0);
  const loss = p => -WORDS.reduce((a, w) => a + (cnt[w] ? cnt[w] * Math.log(mix(w, p)) : 0), 0);
  const share = (w, p) => (p * (STORY[w] || 0)) / mix(w, p);     // part of one token that goes to story
  function restart(p) { stop(); p0 = pi = p; iter = 0; hist = [loss(pi)]; last = null; draw(); }
  function reset() { cnt = { ...START }; restart(0.5); }
  function newStart() { let p; do { p = rnd(1, 19) / 20; } while (p === pi); restart(p); }
  function step() {
    const sc = WORDS.reduce((a, w) => a + cnt[w] * share(w, pi), 0), np = sc / N();
    last = { old: pi, g: share('great', pi), sc, np };
    pi = np; iter++; hist.push(loss(pi)); draw();
    if (playing && (Math.abs(last.np - last.old) < 1e-7 || iter >= 60)) stop();
  }
  function togglePlay() {
    if (playing) { stop(); return; }
    playing = true; playBtn.textContent = '❚❚ Pause';
    timer = setInterval(step, 1100 - speed * 100);
  }
  function stop() { clearInterval(timer); playing = false; playBtn.textContent = '▶ Play'; }

  const settled = () => last && Math.abs(last.np - last.old) < 1e-4;
  const isStart = () => WORDS.every(w => cnt[w] === START[w]);
  const chal = challenges(ch, [
    { text: 'From the half-and-half start, press Step once. What is the new story share?',
      check: st => st.start && st.p0 === 0.5 && st.iter === 1, why: 'Story gets plot, ending and half of great: 2.5 ÷ 4 = 0.625.' },
    { text: 'Predict where the story share settles, then press Play.',
      check: st => st.start && Math.abs(st.pi - 2 / 3) < 0.002, why: 'About 2/3: great follows the mix, so the share stops at (2 + 2/3) ÷ 4 = 2/3.' },
    { text: 'Add two more slow tokens and run until the mix settles.',
      check: st => st.cnt.slow >= 3 && st.settled, why: 'More pace words pull the mix towards pace: the review is now mostly about pace.' },
    { text: 'With the lesson tokens, press New start and run again. Does it end at the same mix?',
      check: st => st.start && st.p0 !== 0.5 && st.settled && Math.abs(st.pi - 2 / 3) < 0.002, why: 'Yes: from any start the steps lead to the same mix, about two thirds story.' },
  ]);
  ch.addEventListener('click', () => draw());

  function curve() {
    const L = 46, R = W - 14, T = 30, B = H - 34, n = Math.max(10, hist.length - 1);
    const lo = Math.min(...hist), hi = Math.max(...hist), pad = Math.max(0.05, (hi - lo) * 0.15);
    const y0 = lo - pad, y1 = hi + pad, X = i => L + (R - L) * i / n, Y = v => B - (B - T) * (v - y0) / (y1 - y0);
    const k = [s('text', { x: L, y: 20, fill: C.ink, 'font-size': 15, 'font-weight': 700 }, 'loss after each step'),
      s('line', { x1: L, x2: R, y1: B, y2: B, stroke: C.line }), s('line', { x1: L, x2: L, y1: T, y2: B, stroke: C.line }),
      s('text', { x: L - 6, y: Y(hi) + 5, fill: C.muted, 'font-size': 14, 'text-anchor': 'end' }, hi.toFixed(2)),
      s('text', { x: R, y: B + 22, fill: C.muted, 'font-size': 14, 'text-anchor': 'end' }, `step ${n}`),
      s('text', { x: L, y: B + 22, fill: C.muted, 'font-size': 14 }, '0')];
    if (hi - lo > 0.02) k.push(s('text', { x: L - 6, y: Y(lo) + 5, fill: C.muted, 'font-size': 14, 'text-anchor': 'end' }, lo.toFixed(2)));
    k.push(s('polyline', { points: hist.map((v, i) => `${X(i)},${Y(v)}`).join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 3 }));
    hist.forEach((v, i) => k.push(s('circle', { cx: X(i), cy: Y(v), r: 4, fill: C.amber })));
    svg.replaceChildren(...k);
  }

  function draw() {
    const pct = x => fmt(Math.round(x * 1000) / 10) + '%';
    mixBar.replaceChildren(h('div', { style: { width: pi * 100 + '%', background: C.cyan, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden' } }, 'story ' + pct(pi)),
      h('div', { style: { width: (1 - pi) * 100 + '%', background: C.pink, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden' } }, 'pace ' + pct(1 - pi)));
    chips.replaceChildren(...WORDS.filter(w => cnt[w]).map(w => {
      const sh = share(w, pi);
      return h('div', { style: { border: '1px solid #344264', borderRadius: '.5rem', padding: '.35rem .5rem', background: '#0b1020' } },
        h('div', { style: { font: '700 1rem Consolas, monospace' } }, `${w} ×${cnt[w]}`),
        h('div', { style: { display: 'flex', height: '10px', borderRadius: '4px', overflow: 'hidden', margin: '.3rem 0' } },
          h('div', { style: { width: sh * 100 + '%', background: C.cyan } }), h('div', { style: { width: (1 - sh) * 100 + '%', background: C.pink } })),
        h('div', { style: { fontSize: '.875rem', color: '#b2bdd9' } }, `story ${fmt(Math.round(sh * 1000) / 1000)} each`));
    }));
    tokRow.replaceChildren(...WORDS.map(w => h('div', { style: { display: 'flex', alignItems: 'center', gap: '.35rem' } },
      btn('−', () => { if (cnt[w] > 0 && N() > 1) { cnt[w]--; restart(p0); } }),
      h('span', { style: { font: '700 1rem Consolas, monospace', flex: '1', textAlign: 'center' } }, `${w} ${cnt[w]}`),
      btn('+', () => { if (cnt[w] < 5) { cnt[w]++; restart(p0); } }))));
    curve();
    const r3 = x => fmt(Math.round(x * 1000) / 1000);
    const lines = [`step ${iter}   tokens = ${N()}`];
    if (last) lines.push(`old story share = ${r3(last.old)}`, `great gives story ${r3(last.g)} of a token`,
      `story count = ${r3(last.sc)}`, [`new share = ${r3(last.sc)} ÷ ${N()} = ${r3(last.np)}`, C.cyan]);
    else lines.push(`start: story share = ${r3(pi)}`, 'press Step to share the tokens');
    lines.push([`loss = ${hist[hist.length - 1].toFixed(2)}`, C.amber]);
    fbox(box, lines);
    note.textContent = settled() ? 'The mix has settled: another step hardly changes it.' : 'New topic share = topic token count ÷ total tokens.';
    chal.update({ start: isStart(), p0, pi, iter, cnt, settled: settled() });
  }
  hist = [loss(pi)];
  draw();
  return () => clearInterval(timer);
}
