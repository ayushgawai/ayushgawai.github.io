// SmokeSentry page: a 40-frame replay. A cloud fools one frame (the single-frame score spikes, the 8-frame GRU does not),
// then a plume rises and persists, so the GRU score stays over θ for k = 3 frames and the alarm fires.
(() => {
  const fig = document.querySelector('#smokesentry .ss-fig');
  if (!fig || !window.NB) return;
  const $ = (s) => fig.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const X0 = 40, Y0 = 20, TW = 920 / 9, TH = 64;

  // 5 x 9 tile grid: grid lines plus one heat rect per tile
  const tg = $('.ss-tiles'), heat = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
    const h = document.createElementNS(NS, 'rect');
    h.setAttribute('class', 'h'); h.setAttribute('x', X0 + c * TW); h.setAttribute('y', Y0 + r * TH);
    h.setAttribute('width', TW); h.setAttribute('height', TH); tg.append(h); heat.push(h);
  }
  const g = document.createElementNS(NS, 'path'); g.setAttribute('class', 'g');
  let d = ''; for (let c = 1; c < 9; c++) d += `M${X0 + c * TW} ${Y0} V${Y0 + 5 * TH}`; for (let r = 1; r < 5; r++) d += `M${X0} ${Y0 + r * TH} H${X0 + 920}`;
  g.setAttribute('d', d); tg.append(g);

  // scores per frame (θ = 0.5); the cloud passes at frames 9-14, ignition at 18
  const RAW = [.14,.18,.12,.2,.15,.13,.19,.16,.14,.2,.24,.63,.58,.22,.17,.15,.18,.14,.2,.26,.24,.33,.3,.41,.38,.52,.47,.6,.56,.68,.72,.7,.75,.78,.74,.8,.82,.79,.84,.85];
  const GRU = [.12,.13,.12,.14,.13,.12,.13,.13,.12,.14,.16,.22,.27,.24,.19,.16,.15,.15,.17,.2,.23,.27,.31,.35,.4,.45,.51,.56,.62,.67,.72,.75,.77,.79,.8,.82,.83,.84,.85,.86];
  const F = 40, STEP = .4, T = F * STEP + 2.2, TH_ = .5, K = 3;
  const xf = (f) => 80 + f * (880 / (F - 1)), yf = (s) => 530 - s * 160;
  let alarmAt = -1; for (let f = 0, run = 0; f < F; f++) { run = GRU[f] >= TH_ ? run + 1 : 0; if (run >= K && alarmAt < 0) alarmAt = f; }

  const raw = $('polyline.ss-raw'), gru = $('polyline.ss-gru'), win = $('.ss-win'), wint = $('.ss-wint');
  const cloud = $('.ss-cloud'), plume = $('.ss-plume'), fno = $('.ss-fno'), status = $('.ss-status');
  const cloudNote = $('.ss-cloudnote'), alert = $('.ss-alert');
  const on = (el, v) => el.classList.toggle('on', v);
  const pts = (arr, f) => arr.slice(0, f + 1).map((s, i) => `${xf(i).toFixed(1)},${yf(s).toFixed(1)}`).join(' ');
  const PLUME = [[2, 5, 1], [2, 6, .7], [1, 5, .85], [1, 6, .6], [0, 5, .5], [0, 6, .45]]; // row, col, weight
  let last = -2;

  function draw(f) {
    if (f === last) return; last = f;
    raw.setAttribute('points', pts(RAW, f)); gru.setAttribute('points', pts(GRU, f));
    const a = Math.max(0, f - 7);
    win.setAttribute('x', xf(a) - 6); win.setAttribute('width', xf(f) - xf(a) + 12);
    wint.setAttribute('x', (xf(a) + xf(f)) / 2); wint.setAttribute('y', 380);
    fno.textContent = `frame ${f}`;
    // cloud drifts across frames 8-15; the encoder is fooled only while it sits over the bright ridge tiles (11, 12)
    const cx = f < 8 ? -300 : 40 + (f - 8) * 110;
    cloud.setAttribute('transform', `translate(${cx} 96) scale(1.25)`);
    // plume grows from ignition at frame 18
    const p = f < 18 ? 0 : Math.min(1, .16 + (f - 18) * .045);
    plume.setAttribute('transform', `translate(655 202) scale(${p.toFixed(3)})`);
    plume.style.opacity = p ? Math.min(1, .35 + p).toFixed(2) : 0;
    heat.forEach((h) => (h.style.opacity = 0));
    if (f === 11 || f === 12) { const c = Math.floor((cx + 105 - X0) / TW); [[1, c - 1], [1, c], [0, c]].forEach(([r, k]) => (heat[r * 9 + k].style.opacity = .3)); }
    if (p) PLUME.forEach(([r, c, w]) => { const need = 2 - r; if (p > need * .33) heat[r * 9 + c].style.opacity = Math.min(.4, w * (p - need * .25) * .6).toFixed(2); });
    on(cloudNote, f >= 10 && f <= 15);
    on(alert, alarmAt >= 0 && f >= alarmAt);
    const msg = f < 9 ? 'quiet ridge: low scores' : f <= 15 ? (f === 11 || f === 12 ? 'a cloud: one frame jumps over θ, the 8-frame GRU stays below' : 'a cloud drifts past')
      : f < 18 ? 'quiet again' : alarmAt < 0 || f < alarmAt ? 'a faint plume behind the ridge: tiles warm up frame after frame' : 'GRU over θ for 3 frames: alarm';
    if (status.textContent !== msg) status.textContent = msg;
  }

  fig.classList.add('js');
  if (NB.reduced) { draw(F - 1); } else {
    draw(0); let clock = 0;
    NB.loop(fig, (dt) => { clock += dt; draw(Math.min(F - 1, Math.floor((clock % T) / STEP))); });
  }

  // pipeline: the highlight walks the five stages
  const st = [...document.querySelectorAll('#smokesentry .ss-loop .ll-st')], wrap = document.querySelector('#smokesentry .ss-loopwrap');
  if (st.length && !NB.reduced) { let c = 0; NB.loop(wrap, (dt) => { c += dt; const k = Math.floor(c / 1.3) % 6; st.forEach((el, i) => el.classList.toggle('on', i === k)); }); }
})();
