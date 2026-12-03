// AV Label Triage page: one clock runs the three panels in turn (find 0-5 s, certify 5-9.5 s, decide 9.5-14.5 s).
(() => {
  const root = document.querySelector('#avtriage .av3');
  if (!root || !window.NB) return;
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const panels = $$('.av3-p');
  const on = (el, v) => el && el.classList.toggle('on', v);

  // panel 2: build the image squares in each risk band; dark ones are the audit sample (dense where risk is high)
  const NS = 'http://www.w3.org/2000/svg', sqg = $('.av3-sq');
  const BANDS = [{ y: 36, n: 9, pick: [0, 1, 3, 4, 6, 7] }, { y: 90, n: 13, pick: [1, 5, 9] }, { y: 144, n: 13, pick: [3, 10] }];
  const sq = [];
  BANDS.forEach((b, bi) => { for (let i = 0; i < b.n; i++) {
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('x', 116 + i * 20); r.setAttribute('y', b.y); r.setAttribute('width', 14); r.setAttribute('height', 14); r.setAttribute('rx', 2);
    sqg.append(r); sq.push({ r, bi, i, pick: b.pick.includes(i) });
  } });

  const tiles = $$('.av3-tiles rect'), clip = $('.av3-cliprect'), count = $('.av3-count');
  const N = { detA: $('.av3-detA'), detB: $('.av3-detB'), drop: $('.av3-drop'), miss: $('.av3-miss'), q: $('.av3-q'),
    ci1: $('.av3-ci1'), ci2: $('.av3-ci2'), same: $('.av3-same'), end: $('.av3-end'), stamp: $('.av3-stamp'), never: $('.av3-never') };
  const T = 15, X0 = 50, X1 = 312; // chart: x = 50 + 2n, the run stops at n = 131

  function frame(t) {
    const u = t % T;
    panels.forEach((p, k) => on(p, k === (u < 5 ? 0 : u < 9.5 ? 1 : u < 14.5 ? 2 : -1)));
    // 1. find
    tiles.forEach((r, i) => on(r, u > 0.3 + i * 0.5 && u < 1.9 + i * 0.5 && u < 3));
    on(N.detA, u > 1.9 && u < 3.1); on(N.detB, u > 1.9 && u < 3.4);
    on(N.drop, u > 2.6 && u < 4.2); on(N.miss, u > 3.3); on(N.q, u > 4);
    // 2. certify
    const v = u - 5;
    sq.forEach((s) => { s.r.classList.toggle('in', v > s.bi * 0.35 + s.i * 0.03); s.r.classList.toggle('pick', s.pick && v > 1.6 + s.bi * 0.4); });
    on(N.ci1, v > 2.6); on(N.ci2, v > 3.3); on(N.same, v > 3.7);
    // 3. decide
    const w = Math.max(0, Math.min(1, (u - 9.8) / 3.4));
    const x = X0 + (X1 - X0) * (1 - (1 - w) * (1 - w));
    clip.setAttribute('width', (x + 3).toFixed(1));
    const n = Math.round((x - X0) / 2), txt = `n = ${n} / 577`;
    if (count.textContent !== txt) count.textContent = txt;
    on(N.end, w >= 1); on(N.stamp, u > 13.3); on(N.never, u > 13.7);
  }

  root.classList.add('js');
  if (NB.reduced) { frame(14.4); panels.forEach((p) => on(p, false)); return; }
  frame(0);
  let clock = 0;
  NB.loop(root, (dt) => { clock += dt; frame(clock); });
})();
