// Picher's story as a short film, drawn on one canvas inside a player. Everything is a function of the film's time, so it can be paused and dragged.
// Every array in KEY has one value per scene; data-key on a step in index.html says which scene it shows, data-secs how long.
{
  const story = document.querySelector('.story'), stage = story.querySelector('.player'), cv = stage.querySelector('canvas');
  const steps = [...story.querySelectorAll('.step')], ctl = story.querySelector('.ctl'), $ = q => story.querySelector(q);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const g = cv.getContext('2d', {alpha: false});
  //            start 1913 mines 1926 1967 1983 2006 2008 2009 today name
  const KEY = {
    grow:      [0,    .10, .34,  1,   1,   1,   1,   1,   .97, .88, .88],
    town:      [0,    .17, .30,  1,   .52, .42, .34, .20, .08, .0,  0],
    seen:      [0,    .17, .30,  1,   1,   1,   1,   1,   1,   1,   1],     // lots that were ever built on
    lamps:     [0,    .15, .3,   1,   .5,  .35, .30, .02, .03, 0,   0],
    work:      [0,    .5,  1,    1,   0,   0,   0,   0,   0,   0,   0],     // mills and hoists running
    mills:     [0,    .4,  .6,   1,   1,   .45, .2,  .2,  0,   0,   0],
    water:     [0,    0,   0,    0,   .62, 1,   1,   1,   1,   1,   1],
    creek:     [0,    0,   0,    0,   0,   1,   .8,  .8,  .7,  .6,  .6],
    crack:     [0,    0,   0,    0,   0,   0,   1,   .6,  .6,  .6,  .6],
    rain:      [0,    0,   0,    0,   0,   0,   0,   1,   0,   0,   0],
    snow:      [0,    0,   0,    0,   0,   0,   0,   0,   0,   1,   .25],
    parade:    [0,    0,   0,    0,   0,   0,   0,   0,   0,   1,   0],
    stars:     [.8,   0,   0,    .25, 0,   0,   .1,  0,   .1,  .8,  1],
    cloud:     [.15,  .35, .35,  .5,  .9,  .6,  .5,  1,   .7,  .15, .05],
    shade:     [.62,  .06, .06,  .30, .20, .04, .50, .66, .42, .66, .84],   // how dark the land is
    gy:        [.76, .765, .19, .765, .50, .765, .50, .765, .765, .765, .93],   // where the ground line sits on screen
    gyTall:    [.80, .80, .44, .80, .50, .80, .50, .80, .80, .80, .92],
    zoom:      [1.15, 1.34, 1.06, 1.24, .80, 1.24, .80, 1.12, 1.34, 1.22, 1],
    folk:      [0,    .5,  .5,   1,   .3,  .15, .25, 0,   0,   0,   0],     // people on the street
    traffic:   [0,    .5,  .5,   1,   .7,  .7,  1,   .0,  .35, 0,   0],
    sleds:     [0,    0,   0,    1,   0,   0,   0,   0,   0,   0,   0],
    twister:   [0,    0,   0,    0,   0,   0,   0,   1,   0,   0,   0],
    caps:      [0,    0,   0,    0,   0,   0,   0,   0,   1,   0,   0],     // the last graduates
    birds:     [.3,   1,   1,    .7,  .8,  1,   .6,  0,   1,   0,   0]
  };
  const SKY = [ // top, middle, horizon, tint of the land
    ['#0d1826','#1d3347','#8a6a5c','#142234'], ['#2f5373','#5f86a0','#e3cfae','#33485a'], ['#2f5373','#5f86a0','#e3cfae','#33485a'],
    ['#1e2f4b','#79505a','#f3a65a','#3b2a3a'], ['#3a4a57','#64737b','#b9b8ae','#3a444c'], ['#46545c','#7d7f78','#d8c69f','#5a5344'],
    ['#1a283a','#3f4a60','#a98478','#1c2838'], ['#141d1f','#2b3735','#6d7760','#10191a'], ['#1f2d3c','#475769','#9aa5ad','#24323f'],
    ['#0a1322','#18273f','#46587a','#0e1a2c'], ['#080f1a','#101c2c','#2b4058','#070d16']];
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const SK = SKY.map(r => r.map(hex));
  const mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t),  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const img = src => { const i = new Image(); i.src = src; i.decode().then(() => { dirty = true; }).catch(() => {}); return i; };
  let dirty = true, W = 0, H = 0, D = 1, S = 1, tall = false, pos = 0, shown = -1, on = false;

  // ---------------------------------------------------------------- the town
  const r = rnd(1913), LOTS = [];
  const walls = ['#e9e2d2', '#d8cdb4', '#cfd4cf', '#dcc9a6', '#b9c4c6', '#e4dccb', '#a65b45', '#c9b79a'];
  for (const [row, n, y, s, haze] of [[0, 46, -15, .62, .34], [1, 40, -5, .84, .15], [2, 31, 9, 1.12, 0]])
    for (let i = 0; i < n; i++) {
      const x = (i + .5 + (r() - .5) * .45) / n * 2300 - 1150, mid = Math.abs(x - 40) < 250 && row > 0;
      LOTS.push({row, x, y, s, haze, shop: mid && r() < .8, rank: clamp(r() * .92 + .04 + (mid ? -.12 : 0), .10, 1), w: 30 + r() * 14, h: 17 + r() * 5, roof: 11 + r() * 7,
        side: r() < .5, wall: walls[r() * walls.length | 0], lit: r(), lit2: r(), top: ['#4c4a4d', '#5f4a40', '#3f4b50', '#6b5d50'][r() * 4 | 0], tree: r() < .3 ? 12 + r() * 16 : 0, tx: 20 + r() * 10});
    }
  // the last ones standing
  LOTS.filter(l => l.row === 2 && Math.abs(l.x) < 700).slice(4, 8).forEach((l, i) => l.rank = .01 + i * .007);
  const MILLS = [{x: 470, k: .1, p: 0}, {x: -640, k: .35, p: 1}, {x: 905, k: .55, p: 0}, {x: -250, k: .75, p: 2}];
  const house = (c, l, a, lamps, t) => {
    const {w, h, roof, side} = l, live = l.lit < lamps, live2 = l.lit2 < lamps * .8;
    c.save(); c.translate(l.x, l.y); c.scale(l.s, l.s * a);
    if (l.tree) { c.strokeStyle = '#3b3128'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(l.tx + 8, 0); c.lineTo(l.tx + 8, -l.tree * .7); c.stroke();
      c.fillStyle = '#56603f'; c.beginPath(); c.ellipse(l.tx + 8, -l.tree, l.tree * .42, l.tree * .55, 0, 0, 7); c.fill(); }
    const win = (x, y, ww, hh, on) => { c.fillStyle = on ? '#ffd58a' : '#3a424b'; c.fillRect(x, y, ww, hh); if (!on) { c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x, y, ww * .5, hh * .4); } };
    if (l.shop) { // brick fronts along the main street
      const hh = h * 1.9, brick = l.wall === '#a65b45' || l.lit > .5 ? '#9c5a45' : '#b89a78';
      c.fillStyle = brick; c.fillRect(-w / 2, -hh, w, hh); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(w * .32, -hh, w * .18, hh);
      c.fillStyle = '#d9cdb5'; c.fillRect(-w / 2 - 1, -hh - 2.5, w + 2, 3); for (let i = 0; i < 3; i++) win(-w / 2 + 4 + i * (w - 5) / 3, -hh + 6, 5.5, 8, (l.lit * 7 + i) % 1 < lamps * .7);
      c.fillStyle = ['#7d2f2a', '#2f5d57', '#c8a24a'][l.lit2 * 3 | 0]; c.beginPath(); c.moveTo(-w / 2, -15); c.lineTo(w / 2, -15); c.lineTo(w / 2 + 2, -11); c.lineTo(-w / 2 - 2, -11); c.fill();
      win(-w / 2 + 3, -10.5, w * .34, 8, live); win(w * .1, -10.5, w * .3, 8, live); c.fillStyle = '#2b2622'; c.fillRect(-2.5, -10.5, 5, 10.5);
    } else {
      c.fillStyle = l.wall; c.fillRect(-w / 2, -h, w, h); c.fillStyle = 'rgba(30,30,50,.16)'; c.fillRect(w * .2, -h, w * .3, h);
      if (side) { c.fillStyle = l.top; c.beginPath(); c.moveTo(-w / 2 - 3, -h); c.lineTo(-w / 2 + 4, -h - roof * .8); c.lineTo(w / 2 - 4, -h - roof * .8); c.lineTo(w / 2 + 3, -h); c.fill(); }
      else { c.fillStyle = l.wall; c.beginPath(); c.moveTo(-w / 2, -h); c.lineTo(0, -h - roof); c.lineTo(w / 2, -h); c.fill(); c.strokeStyle = l.top; c.lineWidth = 3; c.beginPath(); c.moveTo(-w / 2 - 3, -h + 1.5); c.lineTo(0, -h - roof); c.lineTo(w / 2 + 3, -h + 1.5); c.stroke(); }
      c.fillStyle = '#7a5548'; c.fillRect(w * .18, -h - roof * 1.05, 4, roof * .7);
      win(-w * .36, -h * .72, 6.5, 7, live); win(w * .2, -h * .72, 6.5, 7, live2); c.fillStyle = '#4b382d'; c.fillRect(-3, -h * .66, 6, h * .66);
      c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(-w / 2, -h, w, 1.6);
    }
    c.restore();
  };
  const slab = (c, l, a) => { c.save(); c.globalAlpha = a; c.translate(l.x, l.y); c.scale(l.s, l.s); c.fillStyle = '#8f887c'; c.fillRect(-l.w / 2, -1.6, l.w, 2.2); c.fillStyle = '#6f6a60'; c.fillRect(-l.w / 2 + 2, -4, 5, 3); c.restore(); };
  const mill = (c, m, a, t, run) => { // hoist tower, mill shed and the long chute that built the piles
    c.save(); c.translate(m.x, -9); c.scale(1, a); c.lineCap = 'round';
    c.strokeStyle = '#4d3f34'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-17, 0); c.lineTo(-5, -96); c.moveTo(17, 0); c.lineTo(5, -96); c.moveTo(5, -96); c.lineTo(50, 0); c.stroke();
    c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 5; i++) { const y = -i * 19, w = 17 - i * 2.4, w2 = w - 2.4; c.moveTo(-w, y); c.lineTo(w2, y - 19); c.moveTo(w, y); c.lineTo(-w2, y - 19); c.moveTo(-w2, y - 19); c.lineTo(w2, y - 19); } c.stroke();
    c.fillStyle = '#4d3f34'; c.beginPath(); c.moveTo(-13, -94); c.lineTo(0, -112); c.lineTo(13, -94); c.fill();
    c.strokeStyle = '#2c2724'; c.lineWidth = 2; c.beginPath(); c.arc(0, -90, 8, 0, 7); const q = run ? t * 2.4 : .6; for (let i = 0; i < 3; i++) { const e = q + i * 1.047; c.moveTo(Math.cos(e) * 8, -90 + Math.sin(e) * 8); c.lineTo(-Math.cos(e) * 8, -90 - Math.sin(e) * 8); } c.stroke();
    const tin = c.createLinearGradient(0, -62, 0, 0); tin.addColorStop(0, '#a9aaa6'); tin.addColorStop(1, '#7f7d78');
    c.fillStyle = tin; c.beginPath(); c.moveTo(34, 0); c.lineTo(34, -34); c.lineTo(58, -46); c.lineTo(58, -58); c.lineTo(92, -70); c.lineTo(92, 0); c.fill(); c.fillStyle = '#8b5a42'; c.fillRect(70, -30, 12, 18);
    c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 1; c.beginPath(); for (let x = 38; x < 92; x += 6) { c.moveTo(x, 0); c.lineTo(x, x < 58 ? -36 : -58); } c.stroke();
    c.fillStyle = '#2f3338'; for (let i = 0; i < 3; i++) c.fillRect(39 + i * 17, -22, 8, 8);
    c.strokeStyle = '#54463a'; c.lineWidth = 4; c.beginPath(); c.moveTo(88, -62); c.lineTo(178, -128); c.stroke(); c.lineWidth = 1.8; c.beginPath(); for (let i = 1; i < 5; i++) { const x = 88 + i * 20; c.moveTo(x, -62 - i * 14.6); c.lineTo(x - 5, 0); c.moveTo(x, -62 - i * 14.6); c.lineTo(x + 6, 0); } c.stroke();
    { const hp = clamp((pos - .7 - m.k * .5) / 2.2) * 104 + 6; c.fillStyle = '#d9d0bf'; c.beginPath(); c.moveTo(182 - hp * 1.25, 8); c.lineTo(178, 8 - hp); c.lineTo(186, 8 - hp); c.lineTo(184 + hp * 1.25, 8); c.fill(); c.fillStyle = 'rgba(70,60,48,.20)'; c.beginPath(); c.moveTo(184, 8 - hp); c.lineTo(184 + hp * 1.25, 8); c.lineTo(190, 8); c.fill();
      if (run) { c.fillStyle = '#efe7d6'; for (let i = 0; i < 26; i++) { const u = (t * 1.25 + i / 26 + m.k) % 1, y = -128 + u * u * (136 - hp); c.fillRect(177 + u * 9 + Math.sin(i * 9.7) * (1.5 + u * 5), y, 2.6, 3.4); } for (let i = 0; i < 9; i++) { const u = (t * .7 + i / 9) % 1, s = i % 2 ? 1 : -1; c.fillRect(182 + s * u * hp * 1.15, 8 - hp + u * hp - 3, 3, 3); } for (let i = 0; i < 6; i++) { const u = (t * .5 + i / 6) % 1; c.fillRect(88 + u * 90 - 3, -66 - u * 66, 7, 4); } } }
    c.restore();
  };

  // ---------------------------------------------------------------- the ground, cut open
  const RX = 1300, RD = 900, ROOM = {top: 330, floor: 474}, SHAFT = 470;
  const pillars = []; { const q = rnd(77); for (let x = -1240; x < 1260; x += 120 + q() * 90) if (Math.abs(x - SHAFT) > 74) pillars.push([x, 32 + q() * 34]); }
  const roof = x => ROOM.top + 13 * Math.sin(x * .021) + 9 * Math.sin(x * .057 + 2) + 5 * Math.sin(x * .13), floor = x => ROOM.floor + 7 * Math.sin(x * .017 + 1) + 4 * Math.sin(x * .09);
  const rooms = (c, bare) => { // the dug-out space: one big hall with rock pillars left to hold up the roof, and the shaft
    c.beginPath(); c.moveTo(-RX, roof(-RX)); for (let x = -RX; x <= RX; x += 12) c.lineTo(x, roof(x)); for (let x = RX; x >= -RX; x -= 12) c.lineTo(x, floor(x)); c.closePath();
    if (!bare) c.rect(SHAFT - 15, 0, 30, ROOM.top + 40);
  };
  let rock, shaft, hall; const rockMaker = () => {
    const c = canvas(RX * 2, RD), k = c.getContext('2d'), q = rnd(42); k.translate(RX, 0);
    const bands = [[0, '#4a3626'], [15, '#6a4d36'], [44, '#7b6147'], [88, '#6d6a62'], [128, '#5c5a55'], [178, '#6b6558'], [232, '#54534f'], [290, '#676052'], [492, '#4b4a48'], [560, '#5b554a'], [650, '#403f3e'], [760, '#4c4740'], [900, '#333']];
    bands.forEach(([y, col], i) => { k.fillStyle = col; k.beginPath(); k.moveTo(-RX, RD); for (let x = -RX; x <= RX; x += 16) k.lineTo(x, y + (y ? 5 * Math.sin(x * .006 + i * 2) + 3 * Math.sin(x * .023 + i) : 0)); k.lineTo(RX, RD); k.fill(); });
    for (let i = 0; i < 5200; i++) { const x = (q() * 2 - 1) * RX, y = 10 + q() * RD, w = 3 + q() * 26; k.fillStyle = q() < .5 ? `rgba(255,240,215,${.03 + q() * .06})` : `rgba(0,0,0,${.05 + q() * .10})`; k.fillRect(x, y, w, .8 + q() * 1.8); }
    k.strokeStyle = 'rgba(0,0,0,.22)'; k.lineWidth = 1.2; for (let i = 0; i < 260; i++) { const x = (q() * 2 - 1) * RX, y = 90 + q() * 700; k.beginPath(); k.moveTo(x, y); k.lineTo(x + (q() - .5) * 9, y + 14 + q() * 26); k.stroke(); }
    // ore in the rock around the hall
    for (let i = 0; i < 900; i++) { const x = (q() * 2 - 1) * RX, y = (q() < .5 ? roof(x) - q() * q() * 46 : floor(x) + q() * q() * 30), z = 1.4 + q() * 3.4; k.fillStyle = q() < .55 ? '#aeb7bd' : '#c07a3e'; k.globalAlpha = .35 + q() * .5; k.save(); k.translate(x, y); k.rotate(q() * 3); k.fillRect(-z / 2, -z / 2, z, z * .8); k.restore(); } k.globalAlpha = 1;
    // the hall, hollowed out
    k.save(); rooms(k, 1); k.clip(); const f = k.createLinearGradient(0, ROOM.top - 20, 0, ROOM.floor + 16); f.addColorStop(0, '#0d0c0d'); f.addColorStop(.7, '#1d1813'); f.addColorStop(1, '#2e241a'); k.fillStyle = f; k.fillRect(-RX, 0, RX * 2, 520);
    k.fillStyle = '#171310'; for (let i = 0; i < 26; i++) { const x = -RX + i * 104 + q() * 40; k.fillRect(x, 300, 26 + q() * 22, 180); } k.restore();
    const post = (x, w) => { k.beginPath(); k.moveTo(x - w * .95, roof(x) - 9); k.quadraticCurveTo(x - w * .35, ROOM.top + 55, x - w * .8, floor(x) + 6); k.lineTo(x + w * .8, floor(x) + 6); k.quadraticCurveTo(x + w * .35, ROOM.top + 55, x + w * .95, roof(x) - 9); k.closePath(); };
    for (const [x, w] of pillars) { k.save(); post(x, w * .5 + 12); k.clip(); const a = k.createLinearGradient(x - w, 0, x + w, 0); a.addColorStop(0, '#4e483d'); a.addColorStop(.45, '#7a7060'); a.addColorStop(1, '#37332d'); k.fillStyle = a; k.fillRect(x - w * 1.4, 290, w * 2.8, 220);
      for (let i = 0; i < 46; i++) { k.fillStyle = q() < .5 ? 'rgba(0,0,0,.2)' : 'rgba(255,235,205,.13)'; k.fillRect(x - w + q() * w * 2, 300 + q() * 190, 6 + q() * 20, 1.6); } for (let i = 0; i < 7; i++) { k.fillStyle = q() < .5 ? '#c3cbd0' : '#c98548'; k.fillRect(x - w * .5 + q() * w, 330 + q() * 140, 2.6, 2.2); } k.restore(); }
    k.strokeStyle = '#6d655b'; k.lineWidth = 1.6; k.beginPath(); for (let x = -RX; x <= RX; x += 14) x === -RX ? k.moveTo(x, floor(x) - 2) : k.lineTo(x, floor(x) - 2); k.stroke();
    shaft = canvas(40, 350); { const o = shaft.getContext('2d'); o.translate(20 - SHAFT, 0); const f = o.createLinearGradient(0, 0, 0, 340); f.addColorStop(0, '#0a0b0e'); f.addColorStop(1, '#0d0c0d'); o.fillStyle = f; o.fillRect(SHAFT - 15, 0, 30, 342); o.strokeStyle = '#5c4734'; o.lineWidth = 3; o.beginPath(); o.moveTo(SHAFT - 15, 0); o.lineTo(SHAFT - 15, roof(SHAFT)); o.moveTo(SHAFT + 15, 0); o.lineTo(SHAFT + 15, roof(SHAFT)); o.stroke(); o.lineWidth = 1.6; o.beginPath(); for (let y = 12; y < 326; y += 22) { o.moveTo(SHAFT - 15, y); o.lineTo(SHAFT + 15, y); } o.globalAlpha = .45; o.stroke(); o.globalAlpha = 1; }
    // the hall alone, for the water
    hall = canvas(RX * 2, 540); const m = hall.getContext('2d'); m.translate(RX, 0); m.fillStyle = '#000'; rooms(m); m.fill(); m.globalCompositeOperation = 'destination-out'; for (const [x, w] of pillars) { const ww = w * .5 + 12; m.beginPath(); m.moveTo(x - ww * .95, roof(x) - 9); m.quadraticCurveTo(x - ww * .35, ROOM.top + 55, x - ww * .8, floor(x) + 6); m.lineTo(x + ww * .8, floor(x) + 6); m.quadraticCurveTo(x + ww * .35, ROOM.top + 55, x + ww * .95, roof(x) - 9); m.fill(); }
    return c;
  };
  const MEN = [-905, -620, -410, -150, 95, 250, 640, 815, 1010].map((x, i) => ({x, i}));
  const glow = (() => { const c = canvas(128, 128), k = c.getContext('2d'), f = k.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, 'rgba(255,214,140,1)'); f.addColorStop(.22, 'rgba(255,186,96,.5)'); f.addColorStop(1, 'rgba(255,160,60,0)'); k.fillStyle = f; k.fillRect(0, 0, 128, 128); return c; })();
  const miner = (c, x, y, t, i) => { const sw = Math.sin(t * 2.6 + i * 1.7), dir = i % 2 ? 1 : -1; c.save(); c.translate(x, y); c.scale(dir * 1.25, 1.25); c.strokeStyle = '#3f4a57'; c.lineWidth = 4.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-3, 0); c.lineTo(-1, -9); c.moveTo(4, 0); c.lineTo(0, -9); c.stroke(); c.strokeStyle = '#59677a'; c.lineWidth = 6.4; c.beginPath(); c.moveTo(0, -10); c.lineTo(2, -18); c.stroke();
    c.fillStyle = '#c89a78'; c.beginPath(); c.arc(4, -24, 3.3, 0, 7); c.fill(); c.fillStyle = '#2f2a26'; c.fillRect(0, -28.4, 8.4, 2.6); c.beginPath(); c.arc(4, -27, 3.6, 3.14, 0); c.fill(); c.fillStyle = '#ffe3a6'; c.beginPath(); c.arc(8.2, -26.6, 1.7, 0, 7); c.fill();
    c.translate(3, -17); c.rotate(-.5 + sw * .55); c.strokeStyle = '#59677a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(9, -1); c.stroke(); c.strokeStyle = '#8a6b48'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(6, 4); c.lineTo(14, -9); c.stroke(); c.strokeStyle = '#aab0b5'; c.lineWidth = 2; c.beginPath(); c.moveTo(9, -11); c.quadraticCurveTo(15, -11, 19, -6); c.stroke(); c.restore(); };
  const CRACKS = [[-505, 0], [-180, 1], [160, 2], [760, 3]].map(([x, s]) => { const q = rnd(300 + s), p = [[x, roof(x)]]; let y = roof(x); while (y > 26) { y -= 18 + q() * 22; p.push([p[p.length - 1][0] + (q() - .5) * 34, Math.max(y, 10)]); } return p; });

  // ---------------------------------------------------------------- piles
  const PILES = [{im: img('img/pile-c.webp'), x: -960, w: 700, haze: .42, late: .30, par: .55}, {im: img('img/pile-c.webp'), x: 180, w: 620, haze: .46, late: .2, par: .55, flip: 1},
    {im: img('img/pile-b.webp'), x: -400, w: 780, haze: .22, late: .12, par: .8}, {im: img('img/pile-a.webp'), x: 640, w: 1360, haze: .06, late: 0, par: 1}];
  const pileTint = (p, w, h, haze, tint, shade) => { const key = [w | 0, haze.map(v => v | 0), tint.map(v => v | 0), shade.toFixed(2)].join(); if (p.key === key) return p.c; p.key = key; p.c ||= canvas(1, 1); const c = p.c; c.width = Math.max(1, w); c.height = Math.max(1, h); const k = c.getContext('2d');
    if (p.flip) { k.translate(w, 0); k.scale(-1, 1); } k.drawImage(p.im, 0, 0, w, h); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-atop'; k.fillStyle = rgba(tint, shade); k.fillRect(0, 0, w, h);
    const f = k.createLinearGradient(0, 0, 0, h); f.addColorStop(0, rgba(haze, p.haze * .55)); f.addColorStop(1, rgba(haze, Math.min(1, p.haze * 1.5 + .1))); k.fillStyle = f; k.fillRect(0, 0, w, h); return c; };

  // ---------------------------------------------------------------- sky and weather
  const puff = (() => { const c = canvas(512, 160), k = c.getContext('2d'), q = rnd(9); for (let i = 0; i < 70; i++) { const x = 60 + q() * 392, y = 98 - Math.sin((x - 60) / 392 * 3.14) * 46 * q() + q() * 14, z = 18 + q() * 40, f = k.createRadialGradient(x, y, 0, x, y, z); f.addColorStop(0, 'rgba(255,255,255,.17)'); f.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = f; k.fillRect(0, 0, 512, 160); } return c; })();
  const q2 = rnd(5), STARS = Array.from({length: 240}, () => [q2(), q2() * .8, .5 + q2() * 1.1, q2() * 6]), CL = Array.from({length: 11}, (_, i) => [q2(), .06 + q2() * .46, .7 + q2() * 1.3, .4 + q2() * .6]), DROPS = Array.from({length: 420}, () => [q2(), q2(), .5 + q2() * .5, q2()]);
  const tinted = {}; const puffs = col => { const k = col.map(v => v >> 3).join(); if (tinted.k !== k) { tinted.k = k; tinted.c ||= canvas(512, 160); const c = tinted.c.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(puff, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = rgba(col); c.fillRect(0, 0, 512, 160); } return tinted.c; };

  // ---------------------------------------------------------------- things that move
  const RIDGE = [.05,.105,.161,.207,.259,.314,.368,.441,.495,.548,.609,.682,.725,.766,.78,.82,.852,.889,.914,.945,.98,.959,.939,.932,.92,.868,.814,.786,.748,.723,.652,.58,.534,.498,.43,.373,.323,.27,.218,.164,.102]; // the outline of pile-a
  const ridgeAt = u => { const v = clamp(u) * 40, i = Math.min(39, v | 0); return mix(RIDGE[i], RIDGE[i + 1], v - i); };
  const man = (x, y, s, col, step, arms) => { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#20242b'; g.lineWidth = 2; g.lineCap = 'round'; const w = Math.sin(step) * 2.6; g.beginPath(); g.moveTo(0, -5); g.lineTo(w, 0); g.moveTo(0, -5); g.lineTo(-w, 0); g.stroke(); g.strokeStyle = col; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, -5.5); g.lineTo(0, -9.5); g.stroke(); if (arms) { g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -9); g.lineTo(-3, -13); g.moveTo(0, -9); g.lineTo(3, -13); g.stroke(); } g.fillStyle = '#d9a989'; g.beginPath(); g.arc(0, -12.6, 1.9, 0, 7); g.fill(); g.restore(); };
  const COATS = ['#a63d32', '#3f6f8f', '#c99a3d', '#56734a', '#7a5a86', '#d8cdb8'];
  const sledders = (z, cx, gy, t, a) => { const w = 1360 * z, h = w * 440 / 1400, x0 = cx + (640 - (pos - 3) * 0) * z - w / 2, at = u => [x0 + u * w, gy - 7 * z - ridgeAt(u) * h];
    for (let i = 0; i < 5; i++) { const u = (t * .21 + i / 5) % 1, p = mix(.47, .07 + i * .012, u * u * .55 + u * .45), [x, y] = at(p), [x2, y2] = at(p - .012), k = z * 1.25; g.globalAlpha = a * clamp(u * 9) * clamp((1 - u) * 9);
      g.fillStyle = 'rgba(240,232,214,.75)'; for (let d = 1; d < 6; d++) { const [dx, dy] = at(p + d * .006); g.fillRect(dx, dy - (2 + (d * 7 + t * 20) % 5) * k, 2 * k, 2 * k); }
      g.save(); g.translate(x, y + 1 * k); g.rotate(Math.atan2(y - y2, x - x2)); g.fillStyle = '#c8362b'; g.fillRect(-9 * k, -3.6 * k, 18 * k, 2.8 * k); g.restore(); man(x, y - 1.5 * k, k * 1.05, COATS[i % 6], 0, 1); }
    for (let i = 0; i < 4; i++) { const u = (t * .045 + i / 4) % 1, p = mix(.90, .53, u), [x, y] = at(p); g.globalAlpha = a * clamp(u * 9) * clamp((1 - u) * 9); man(x, y + 1 * z, z * 1.25, COATS[(i + 2) % 6], t * 7 + i); }
    g.globalAlpha = 1; };
  const birds = (gy, t, a) => { g.strokeStyle = `rgba(20,24,32,${.62 * a})`; g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 9; i++) { const f = i < 5 ? 0 : 1, j = f ? i - 7 : i - 2, u = ((t * (.045 + f * .012) + .22 + f * .45) % 1.2 - .1) * W, x = u - Math.abs(j) * 17, y = gy * (.30 + f * .13) + j * 8 + Math.sin(t * .9 + f) * 9, q = Math.sin(t * 7 + i * 1.3) * 4.5; g.moveTo(x - 7, y - q); g.quadraticCurveTo(x - 3, y - q * .2 - 1.5, x, y); g.quadraticCurveTo(x + 3, y - q * .2 - 1.5, x + 7, y - q); } g.stroke(); };
  const twister = (z, cx, gy, t, a) => { const top = gy - Math.min(gy * .98, 640 * z), base = cx + (tall ? 150 : -60) * z + (Math.sin(t * .37) * 260 + 60) * z, n = 26; g.save();
    for (let i = n; i >= 0; i--) { const u = i / n, y = mix(gy - 12 * z, top, u), w = (10 + 24 * u + 190 * Math.pow(u, 2.6)) * z, x = base + (Math.sin(t * 1.5 + u * 4.2) * 24 * (1 - u * .5) + u * u * 90) * z, hh = (gy - top) / n * 1.7; g.globalAlpha = a * (.62 + .3 * (1 - u)); const f = g.createLinearGradient(x - w, 0, x + w, 0); f.addColorStop(0, '#2c3533'); f.addColorStop(.35, '#59655f'); f.addColorStop(1, '#141a1a'); g.fillStyle = f; g.beginPath(); g.ellipse(x, y, w, hh, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(200,210,200,.16)'; g.lineWidth = 1.4 * z; const q = t * 7 + i * 1.9; g.beginPath(); g.ellipse(x, y, w * .95, hh * .7, 0, q, q + 1.5); g.stroke(); }
    for (let i = 0; i < 16; i++) { const q = t * 3 + i * .8, rr = (34 + (i * 13 % 60)) * z; g.globalAlpha = a * .55; const s = (60 + i % 4 * 18) * z; g.drawImage(puffs([64, 68, 60]), base + Math.cos(q) * rr - s, gy - (16 + (i * 5 % 24)) * z - s * .3, s * 2, s * .8); } g.fillStyle = '#1b1e1c'; for (let i = 0; i < 26; i++) { const q = t * (3.2 + i % 3) + i * 2.1, rr = (20 + i * 5) * z, s = (2 + i % 3) * z; g.globalAlpha = a * .8; g.fillRect(base + Math.cos(q) * rr, gy - (12 + (i * 23 % 130)) * z + Math.sin(q) * 7 * z, s * 1.7, s); } g.restore(); };
  const car = (x, y, k, kind, i, t, dir, dark) => { g.save(); g.translate(x, y); g.scale(dir * k, k); const wheel = (a, b) => { g.fillStyle = '#17181a'; g.beginPath(); g.arc(a, -b, b, 0, 7); g.fill(); g.fillStyle = '#8f8b82'; g.beginPath(); g.arc(a, -b, b * .42, 0, 7); g.fill(); };
    const P = (c, p) => { g.fillStyle = c; g.beginPath(); p.forEach(([a, b], n) => n ? g.lineTo(a, b) : g.moveTo(a, b)); g.fill(); };
    if (kind === 0) { P('#23211f', [[-18, -6], [-18, -22], [3, -22], [5, -13], [19, -12], [20, -5]]); P('#b9b3a2', [[-14, -13], [-14, -19.5], [-7, -19.5], [-7, -13]]); P('#b9b3a2', [[-4, -13], [-4, -19.5], [1, -19.5], [2.5, -13]]); wheel(-12, 5); wheel(14, 5); }
    else if (kind === 1) { const c = ['#8d3b33', '#3f6775', '#8a7a55', '#4d6a55'][i % 4]; P(c, [[-24, -5], [-24, -13], [-2, -13], [1, -21], [12, -21], [15, -13], [26, -12], [26, -5]]); P('#b7c4c8', [[2, -13], [4, -19], [11, -19], [13, -13]]); wheel(-15, 4.6); wheel(17, 4.6); }
    else if (kind === 2) { P('#b0552b', [[12, -7], [12, -28], [25, -28], [30, -17], [30, -7]]); P('#c3d0d3', [[16, -18], [16, -25], [24, -25], [27, -18]]); P('#ddd3c0', [[-32, -25], [-14, -37], [4, -30], [9, -25]]); P('#6a6258', [[-36, -26], [10, -26], [6, -9], [-32, -9]]); wheel(-24, 6); wheel(-11, 6); wheel(21, 6); }
    else { P('#e2dccf', [[-34, -8], [-34, -38], [10, -38], [10, -8]]); P('#b0552b', [[-34, -20], [-34, -24], [10, -24], [10, -20]]); P('#d8d2c4', [[12, -8], [12, -28], [21, -28], [28, -17], [28, -8]]); P('#93a6ad', [[15, -18], [15, -25], [20.5, -25], [24.5, -18]]); wheel(-24, 5.4); wheel(20, 5.4); }
    if (dark > .22) { g.globalCompositeOperation = 'lighter'; g.globalAlpha *= .8; g.drawImage(glow, 14, -30, 52, 44); g.globalCompositeOperation = 'source-over'; }
    g.restore(); };
  const street = (z, toX, gy, t, shade) => { const tr = val('traffic'), fo = val('folk'), mid = tall ? 300 : 0, span = tall ? 620 : 1160;
    if (fo > .03) for (let i = 0; i < 26; i++) { if (i / 26 > fo) break; const d = i % 2 ? 1 : -1, x = ((i * 97.3 + d * t * (9 + i % 4 * 2) + 9e3) % (span * 2)) - span + mid; g.globalAlpha = clamp(fo * 2); man(toX(x), gy + (8 + i % 3) * z, z * 1.3, COATS[i % 6], t * 6.5 + i); }
    if (tr > .03) for (let i = 0; i < 9; i++) { if (i / 9 >= tr) break; const out = pos > 5.4, kind = pos < 3.5 ? 0 : pos < 4.6 ? (i % 3 === 2 ? 2 : 1) : pos < 5.5 ? (i % 2 ? 1 : 2) : i % 3 === 1 ? 1 : 3, d = out ? 1 : i % 2 ? 1 : -1, x = ((i * 263 + d * t * (52 + i % 3 * 13) + 9e4) % (span * 2)) - span + mid; g.globalAlpha = clamp(tr * 3) * clamp((span - Math.abs(x - mid)) / 60); car(toX(x), gy + (d > 0 ? 21 : 15) * z, z * 1.12, kind, i, t, d, shade); if (kind > 1 || pos < 4) { g.globalAlpha *= .3; const s = 34 * z; g.drawImage(puff, toX(x - d * 38) - s, gy - 2 * z, s * 2, s * .9); } }
    const ca = val('caps'); if (ca > .05) { const u0 = clamp((T - (from[at8] + 1.5)) / 2.6), o = tall ? 150 : 260; for (let i = 0; i < 11; i++) { const x = toX(o + (i - 5) * 25), y = gy + 15 * z, u = clamp(u0 * 1.25 - (i * 7 % 11) * .02), k = z * 1.7; g.globalAlpha = clamp(ca * 1.6 - .5); man(x, y, k, '#1c1d24', 0, 1); const up = 4 * u * (1 - u) * (120 + i % 4 * 26) * z, cy = y - 15.6 * k - up; g.save(); g.translate(x + Math.sin(i * 2.4) * u * 26 * z, cy); g.rotate(u > 0 && u < 1 ? u * 9 * (i % 2 ? 1 : -1) : 0); g.fillStyle = '#14151b'; g.fillRect(-4.6 * k, -.8 * k, 9.2 * k, 1.8 * k); g.fillRect(-2.2 * k, .4 * k, 4.4 * k, 2.2 * k); g.fillStyle = '#ffc95e'; g.fillRect(3.6 * k, 0, 1 * k, 3.4 * k); g.restore(); } }
    g.globalAlpha = 1; };

  const val = k => { const a = KEY[k], i = Math.min(a.length - 2, pos | 0); return mix(a[i], a[i + 1], (pos - i)); };
  const land = canvas(1, 1), lg = land.getContext('2d');
  const draw = time => {
    const t = time, camX = still ? 0 : 46 * Math.sin(time * .31), camZ = still ? 1 : 1 + .035 * Math.sin(time * .43), i = Math.min(SK.length - 2, pos | 0), f = (pos - i), col = n => SK[i][n].map((v, j) => mix(v, SK[i + 1][n][j], f));
    const top = col(0), mid = col(1), low = col(2), tint = col(3), shade = val('shade'), z = S * val('zoom') * camZ, gy = H * val(tall ? 'gyTall' : 'gy'), cx = W / 2 + (tall ? -W * .30 : 0) + camX * z;
    const toX = x => cx + x * z, vis = (W / 2 + Math.abs(cx - W / 2)) / z + 160;
    g.setTransform(D, 0, 0, D, 0, 0);
    // sky
    const sk = g.createLinearGradient(0, gy - H * .95, 0, gy); sk.addColorStop(0, rgba(top)); sk.addColorStop(.55, rgba(mid)); sk.addColorStop(1, rgba(low)); g.fillStyle = sk; g.fillRect(0, 0, W, Math.max(0, gy) + 2);
    const st = val('stars'); if (st > .02) { g.fillStyle = '#fff'; for (const [x, y, s, p] of STARS) { g.globalAlpha = st * (.45 + .4 * Math.sin(t * 1.1 + p)) * clamp(1.25 - y); g.fillRect(x * W, y * gy, s * 1.3, s * 1.3); } g.globalAlpha = 1; }
    const cl = val('cloud'), rain = val('rain'); if (cl > .03 && gy > 20) { const pc = puffs(rain > .3 ? [52, 62, 62] : low.map((v, j) => mix(v, 255, .25 * (1 - shade)))); for (const [x, y, s, a] of CL) { const w = 620 * s * Math.max(.6, S) * (1 + rain * .8), xx = ((x + t * .0032 * (1 + rain * 9) * s) % 1.4 - .2) * (W + w) - w * .5; g.globalAlpha = clamp(cl * a * 1.1); g.drawImage(pc, xx, y * gy - w * .16, w, w * (.27 + rain * .16)); } g.globalAlpha = 1; }
    const bi = val('birds') * (1 - rain); if (bi > .05 && gy > 60) birds(gy, t, bi);
    if (gy > 0) {
      // far plain and piles; they lag a little behind the ground as the view moves
      g.fillStyle = rgba(low.map((v, j) => mix(v, tint[j], .45))); g.fillRect(0, gy - 22 * z, W, 30 * z);
      const gr = val('grow');
      for (const p of PILES) { const b = clamp((gr - p.late * .4) / (1 - p.late * .4)); if (b < .02 || !p.im.naturalWidth) continue; const k = Math.pow(b, .62), w = p.w * z * k, h = w * p.im.naturalHeight / p.im.naturalWidth, x = cx + (p.x - (pos - 3) * 9 * (1 - p.par)) * z - w / 2; if (x > W || x + w < 0) continue; g.drawImage(pileTint(p, Math.round(w), Math.round(h), low.map((v, j) => mix(v, tint[j], shade * .7)), tint, shade), x, gy - h - 7 * z); }
      const sl = val('sleds'); if (sl > .05) sledders(z, cx, gy, t, sl);
      const tw = val('twister'); if (tw > .03) twister(z, cx, gy, t, tw);
      const work = val('work');
      // the town, drawn on its own sheet so it can take the evening's color as one
      const mills = val('mills'), town = val('town'), seen = val('seen'), lamps = val('lamps'), lh = Math.ceil(190 * z), ly = gy - 160 * z;
      const lw = Math.ceil(W * D), lhh = Math.ceil(lh * D); if (land.width !== lw || land.height !== lhh) { land.width = lw; land.height = lhh; }
      lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, lw, lhh);
      const A = [D * z, 0, 0, D * z, D * cx, D * (gy - ly)]; lg.setTransform(...A);
      const grass = lg.createLinearGradient(0, -22, 0, 24); const dead = clamp((pos - 3) / 3); grass.addColorStop(0, rgba([mix(142, 158, dead), mix(134, 143, dead), mix(88, 112, dead)])); grass.addColorStop(1, rgba([mix(96, 104, dead), mix(88, 88, dead), mix(52, 64, dead)]));
      lg.fillStyle = grass; lg.beginPath(); lg.moveTo(-vis, 30); for (let x = -vis; x <= vis; x += 40) lg.lineTo(x, -19 + 3 * Math.sin(x * .004) + 1.6 * Math.sin(x * .013)); lg.lineTo(vis, 30); lg.fill();
      const cr = val('creek'); if (cr > .02) { lg.fillStyle = `rgba(196,104,38,${.95 * cr})`; lg.beginPath(); lg.moveTo(-vis, 17); for (let x = -vis; x <= vis; x += 30) lg.lineTo(x, 15 + 2.5 * Math.sin(x * .011)); for (let x = vis; x >= -vis; x -= 30) lg.lineTo(x, 15 + 6 * cr + 3 * Math.sin(x * .011 + .5)); lg.fill(); lg.fillStyle = `rgba(255,196,130,${.35 * cr})`; for (let x = -vis; x < vis; x += 70) lg.fillRect(x + (t * 9 % 70), 18 + 2.5 * Math.sin(x * .011), 26, 1); }
      for (let row = 0; row < 3; row++) { for (const l of LOTS) { if (l.row !== row || Math.abs(l.x) > vis) continue; const a = clamp((town - l.rank) * 22 + (town > .999 ? 1 : 0)), b = clamp((seen - l.rank) * 22); if (b > .3 && a < .98) slab(lg, l, b * (1 - a) * .9); if (a > .02) house(lg, l, a < 1 ? ease(a) : 1, lamps, t); } if (row === 0) for (const m of MILLS) { const a = clamp((mills - m.k) * 7); if (a > .01 && Math.abs(m.x) < vis + 200) mill(lg, m, ease(a), t, work > .2); } }
      lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-atop'; lg.fillStyle = rgba(tint, clamp(shade * 1.02)); lg.fillRect(0, 0, lw, lhh);
      g.drawImage(land, 0, ly, W, lhh / D);
      // lamps on top of the dusk
      g.globalCompositeOperation = 'lighter'; const li = clamp(shade * 2.2); if (li > .15) for (const l of LOTS) { if (Math.abs(l.x) > vis || town < l.rank + .03) continue; const px = (dx, w, dy, hh) => { const X = toX(l.x + dx * l.s), Y = gy + (l.y - dy * l.s) * z; g.fillStyle = `rgba(255,190,95,${.85 * li})`; g.fillRect(X, Y, w * l.s * z, hh * l.s * z); g.globalAlpha = .34 * li; const q = 46 * l.s * z; g.drawImage(glow, X - q * .43, Y - q * .42, q, q); g.globalAlpha = 1; };
        if (l.shop) { if (l.lit < lamps) { px(-l.w / 2 + 3, l.w * .34, 10.5, 8); px(l.w * .1, l.w * .3, 10.5, 8); } } else { if (l.lit < lamps) px(-l.w * .36, 6.5, l.h * .72, 7); if (l.lit2 < lamps * .8) px(l.w * .2, 6.5, l.h * .72, 7); } }
      g.globalCompositeOperation = 'source-over';
      if (work > .05) for (const m of MILLS) { const a = clamp((mills - m.k) * 7) * work; if (a < .1) continue; for (let n = 0; n < 7; n++) { const u = (t * .11 + n / 7 + m.k) % 1, s = (14 + u * 70) * z; g.globalAlpha = a * .5 * Math.sin(u * 3.14); g.drawImage(puff, toX(m.x + 76 + u * 90 + Math.sin(u * 5 + n) * 6) - s, gy - (76 + u * 120) * z - s * .4, s * 2, s * .9); } g.globalAlpha = 1; }
      street(z, toX, gy, t, shade);
      const pa = val('parade'); if (pa > .02) { // the Christmas parade, back on the old street
        const HUE = ['#ff5a4a', '#ffd166', '#6ee7a0', '#6fb7ff', '#ff9de0']; for (let n = 0; n < 11; n++) { const x = ((n * 118 + t * 15) % 1298) - 649 + (tall ? 80 : 160), y = gy + 13 * z, X = toX(x), k = z * 1.15; g.globalAlpha = pa * clamp((649 - Math.abs(x - (tall ? 80 : 160))) / 90);
          g.fillStyle = '#0c131e'; if (n % 3 === 1) { g.fillRect(X - 34 * k, y - 11 * k, 60 * k, 7 * k); g.beginPath(); g.moveTo(X - 20 * k, y - 11 * k); g.lineTo(X - 7 * k, y - 38 * k); g.lineTo(X + 6 * k, y - 11 * k); g.fill(); } else { g.beginPath(); g.moveTo(X - 27 * k, y - 4 * k); g.lineTo(X - 27 * k, y - 12 * k); g.lineTo(X - 5 * k, y - 13 * k); g.lineTo(X + 1 * k, y - 21 * k); g.lineTo(X + 14 * k, y - 21 * k); g.lineTo(X + 19 * k, y - 13 * k); g.lineTo(X + 28 * k, y - 12 * k); g.lineTo(X + 28 * k, y - 4 * k); g.fill(); }
          for (const w of [-17, 17]) { g.beginPath(); g.arc(X + w * k, y - 3.6 * k, 4.6 * k, 0, 7); g.fill(); }
          g.globalCompositeOperation = 'lighter'; for (let b = 0; b < 9; b++) { const e = b / 8, tree = n % 3 === 1, bx = tree ? X + (-20 + 26 * (b % 5) / 4) * k * (1 - (b / 9) * .7) - 3 * k : X + (-26 + 53 * e) * k, by = tree ? y - (12 + b * 2.9) * k : y - (13 + 7 * Math.sin(e * 3.14)) * k; g.fillStyle = HUE[(b + n) % 5]; const tw = .65 + .35 * Math.sin(t * 3 + b * 2 + n); const aa = g.globalAlpha; g.globalAlpha = aa * tw; g.beginPath(); g.arc(bx, by, 1.7 * k, 0, 7); g.fill(); g.globalAlpha = aa * tw * .16; g.beginPath(); g.arc(bx, by, 7 * k, 0, 7); g.fill(); g.globalAlpha = aa; }
          g.globalAlpha *= .5; g.drawImage(glow, X + 8 * k, y - 34 * k, 58 * k, 52 * k); g.globalCompositeOperation = 'source-over'; } g.globalAlpha = 1; }
    }
    // underground
    if (gy + 24 * z < H) {
      rock ||= rockMaker(); const y0 = gy + 22 * z; g.save(); g.translate(cx, y0); g.scale(z, z); g.drawImage(rock, -RX, 0); g.globalAlpha = clamp(pos * 2.5); g.drawImage(shaft, SHAFT - 20, 0); g.globalAlpha = 1;
      const work = val('work'), wa = val('water'), dim = clamp(shade * .55);
      if (work > .03) { g.globalCompositeOperation = 'lighter'; for (const m of MEN) { const y = floor(m.x) - 30, fl = .8 + .1 * Math.sin(t * 7 + m.i * 3) + .06 * Math.sin(t * 17 + m.i); g.globalAlpha = work * fl * .85; g.drawImage(glow, m.x - 105, y - 105, 210, 210); } g.globalAlpha = work * .5; g.drawImage(glow, SHAFT - 70, ROOM.top - 30, 140, 140); g.globalCompositeOperation = 'source-over'; g.globalAlpha = work;
        for (const m of MEN) miner(g, m.x, floor(m.x) - 1, t, m.i);
        // ore cars on the floor, and the can that goes up the shaft
        for (let n = 0; n < 3; n++) { const x = ((t * 24 + n * 610) % 1800) - 1250; if (x > SHAFT - 30) continue; const y = floor(x) - 3; g.fillStyle = '#5d6063'; g.beginPath(); g.moveTo(x - 17, y - 19); g.lineTo(x + 17, y - 19); g.lineTo(x + 12, y - 5); g.lineTo(x - 12, y - 5); g.fill(); g.fillStyle = '#a99a83'; g.beginPath(); g.moveTo(x - 15, y - 19); g.quadraticCurveTo(x, y - 31, x + 15, y - 19); g.fill(); g.fillStyle = '#26231f'; for (const w of [-8, 8]) { g.beginPath(); g.arc(x + w, y - 3, 3.6, 0, 7); g.fill(); } }
        const u = (Math.sin(t * .5) + 1) / 2, by = mix(roof(SHAFT) + 88, -8, ease(u)); g.strokeStyle = '#1d1a18'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(SHAFT, -24); g.lineTo(SHAFT, by - 16); g.stroke(); g.fillStyle = '#6c6f72'; g.fillRect(SHAFT - 9, by - 14, 18, 18); g.fillStyle = '#b3a48c'; g.beginPath(); g.ellipse(SHAFT, by - 14, 9, 3.6, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
      if (wa > .01) { // the mine fills once the pumps stop
        const lvl = wa <= .62 ? mix(ROOM.floor + 12, ROOM.top + 34, wa / .62) : mix(ROOM.top + 34, 8, (wa - .62) / .38), c = water(lvl, t); g.drawImage(c, -RX, 0, RX * 2, 540); }
      const fall = clamp((pos - 5.25) * 2.2) * clamp((7 - pos) * 2); if (fall > .02) CRACKS.forEach((p, n) => { const x = p[0][0]; g.fillStyle = '#8b8171'; for (let i = 0; i < 9; i++) { const u = (t * .75 + i / 9 + n * .31) % 1, s = 5 + (i * 7 % 9), y = roof(x) + u * u * (floor(x) - roof(x)); g.globalAlpha = fall; g.fillRect(x + Math.sin(i * 5.1) * 30 - s / 2, y - s, s * 1.3, s); } g.globalAlpha = fall * .55; for (let i = 0; i < 4; i++) { const u = (t * .5 + i / 4 + n * .2) % 1; g.drawImage(puff, x - 60 - u * 40, floor(x) - 34 - u * 30, 120 + u * 80, 44 + u * 24); } g.globalAlpha = 1; });
      const ck = val('crack'); if (ck > .02) { g.lineCap = 'round'; for (const p of CRACKS) for (const [lw, c2] of [[7, 'rgba(0,0,0,.35)'], [3, '#0c0a09']]) { g.strokeStyle = c2; g.lineWidth = lw; g.beginPath(); const n = p.length * ck; p.forEach(([x, y], j) => { if (j <= n) j ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); } }
      g.fillStyle = rgba(tint, dim); g.fillRect(-RX, 0, RX * 2, RD); g.restore();
      if (y0 + RD * z < H) { g.fillStyle = '#2c2b2b'; g.fillRect(0, y0 + RD * z, W, H); }
      const d = g.createLinearGradient(0, y0, 0, Math.max(y0 + 1, H)); d.addColorStop(0, 'rgba(8,8,10,0)'); d.addColorStop(1, 'rgba(8,8,10,.42)'); g.fillStyle = d; g.fillRect(0, y0, W, H - y0);
    }
    if (rain > .02) { g.strokeStyle = `rgba(190,205,205,${.34 * rain})`; g.lineWidth = 1.1; g.beginPath(); for (const [x, y, s] of DROPS) { const Y = ((y + t * 1.5 * s) % 1.1) * H, X = ((x + t * .5 * s) % 1.2 - .1) * W; if (Y < gy + 10) { g.moveTo(X, Y); g.lineTo(X + 9 * s, Y + 24 * s); } } g.stroke(); }
    { const e = val('twister'), u = T - from[at7]; const fl = e > .5 ? Math.max(0, 1 - Math.abs(u - 2.1) / .22) + .7 * Math.max(0, 1 - Math.abs(u - 3.9) / .2) : 0; if (fl > 0 && !still) { g.fillStyle = `rgba(214,226,220,${.16 * fl})`; g.fillRect(0, 0, W, Math.max(0, gy)); } }
    const sn = val('snow'); if (sn > .02) { g.fillStyle = '#fff'; for (const [x, y, s, p] of DROPS) { if (p > sn) continue; const Y = ((y + t * .045 * s) % 1.05) * gy, X = ((x + Math.sin(t * .4 + p * 30) * .008 + t * .006) % 1.04) * W; const words = Y < H * .46 && (tall || X < W * .40); g.globalAlpha = (words ? .22 : .8) * s; g.beginPath(); g.arc(X, Y, .8 + s * 1.5, 0, 7); g.fill(); } g.globalAlpha = 1; }
  };
  let wc; const water = (lvl, t) => { wc ||= canvas(RX, 270); const k = wc.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'copy'; k.drawImage(hall, 0, 0, RX, 270); k.globalCompositeOperation = 'source-in'; const f = k.createLinearGradient(0, lvl / 2, 0, 245); f.addColorStop(0, 'rgba(158,88,42,.92)'); f.addColorStop(.16, 'rgba(112,78,54,.88)'); f.addColorStop(.6, 'rgba(38,74,82,.88)'); f.addColorStop(1, 'rgba(16,44,54,.94)'); k.fillStyle = f; k.fillRect(0, 0, RX, 270); k.globalCompositeOperation = 'destination-out'; k.beginPath(); k.moveTo(0, 0); k.lineTo(0, lvl / 2); for (let x = 0; x <= RX; x += 10) k.lineTo(x, lvl / 2 + Math.sin(x * .06 + t * 1.4) * .9); k.lineTo(RX, 0); k.fill(); return wc; };

  // ---------------------------------------------------------------- the player
  const secs = steps.map(s => +s.dataset.secs), keys = steps.map(s => +s.dataset.key), from = []; const TOTAL = secs.reduce((a, s) => (from.push(a), a + s), 0);
  const at7 = keys.indexOf(7), at8 = keys.indexOf(8), years = steps.map(s => +s.dataset.year || 0), turn = i => Math.min(2.4, secs[i] * .46); // seconds a scene takes to change into the next
  const seek = $('.seek'), bar = seek.firstElementChild, play = $('.play'), clock = $('.time'), yrs = $('.yrs'), big = $('.start'), yearBox = $('.year'), full = $('.full');
  let T = 0, fresh = true, going = false, asked = null, near = false, prior = 0, drag = false, wasOn = false; // asked: what the person last chose, play or pause
  const heads = steps.map((s, i) => i).filter(i => steps[i].dataset.tick && steps[i].dataset.tick !== steps[i - 1]?.dataset.tick);
  for (const i of heads) { const b = document.createElement('button'); b.type = 'button'; b.textContent = steps[i].dataset.tick; b.dataset.i = i; yrs.append(b); const m = document.createElement('s'); m.style.left = from[i] / TOTAL * 100 + '%'; seek.append(m); }
  const mmss = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const measure = () => { W = stage.clientWidth; H = stage.clientHeight; tall = W < H * .9; D = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.round(W * D); cv.height = Math.round(H * D); S = tall ? Math.max(W / 780, H / 1650) : Math.max(H / 900, W / 1920); dirty = true; };
  let secShown = '', yearShown = '';
  const place = () => { // everything on screen follows from T
    let i = steps.length - 1; while (i && T < from[i]) i--; const into = T - from[i], a = keys[i - 1] ?? keys[0], u = still ? 1 : clamp(into / turn(i)); pos = mix(a, keys[i], ease(u));
    if (fresh) pos = 2.9; // before it has played, the picture is the town at its height
    const word = into < .3 && i && !still ? -1 : i; if (word !== shown) { shown = word; steps.forEach((s, j) => s.classList.toggle('now', j === word)); }
    // the year counter rolls through the years in between
    const ya = years[i - 1], yb = years[i], y = !yb ? '' : ya ? Math.round(mix(ya, yb, ease(u))) : yb; if (y !== yearShown) { yearShown = y; yearBox.textContent = y; }
    stage.classList.toggle('rolling', word === -1 && !!yb);
    bar.style.transform = `scaleX(${T / TOTAL})`; const n = mmss(T) + ' / ' + mmss(TOTAL); if (n !== secShown) { secShown = n; clock.textContent = n; seek.setAttribute('aria-valuenow', Math.floor(T)); seek.setAttribute('aria-valuetext', `${n}, ${steps[i].dataset.tick || 'start'}`); }
    const h = heads.filter(j => j <= i).pop(); for (const b of yrs.children) +b.dataset.i === h ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); dirty = true; };
  const PLAY = 'M7 4.5v15l13-7.5z', PAUSE = 'M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z', AGAIN = 'M12 5V1.6L6.8 6.2 12 10.8V7.4a5.3 5.3 0 1 1-5.3 5.3H4.3A7.7 7.7 0 1 0 12 5z';
  const show = () => { const end = T >= TOTAL, d = going ? PAUSE : end ? AGAIN : PLAY, l = going ? 'Pause' : end ? 'Watch again' : 'Play'; play.querySelector('path').setAttribute('d', d); play.setAttribute('aria-label', l); big.hidden = going || end || drag; stage.classList.toggle('going', going); };
  const run = v => { if (v) fresh = false; if (v && T >= TOTAL) T = 0; going = v; place(); show(); };
  const toggle = () => { asked = !going; run(!going); };
  const jump = (s, on = true) => { fresh = false; T = clamp(s, 0, TOTAL); if (still) { place(); show(); return; } if (on) asked = true; run(on ? true : going && T < TOTAL); };
  const chapter = i => still ? jump(from[i] + turn(i)) : jump(from[i]);
  cv.hidden = ctl.hidden = yearBox.hidden = false; story.classList.add('live'); seek.setAttribute('aria-valuemax', Math.floor(TOTAL)); new ResizeObserver(measure).observe(stage); measure(); place(); show();
  play.addEventListener('click', toggle); big.addEventListener('click', toggle); cv.addEventListener('click', () => { if (!swiped) toggle(); }); yrs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) chapter(+b.dataset.i); });
  const byX = e => { const r = seek.getBoundingClientRect(); fresh = false; T = clamp((e.clientX - r.left) / r.width) * TOTAL; place(); };
  seek.addEventListener('pointerdown', e => { if (e.button) return; drag = true; wasOn = going || T >= TOTAL; going = false; seek.setPointerCapture(e.pointerId); byX(e); show(); });
  seek.addEventListener('pointermove', e => { if (drag) byX(e); });
  for (const n of ['pointerup', 'pointercancel']) seek.addEventListener(n, () => { if (!drag) return; drag = false; run(wasOn && T < TOTAL); });
  seek.addEventListener('keydown', e => { const d = {ArrowRight: 3, ArrowUp: 3, ArrowLeft: -3, ArrowDown: -3, PageUp: 10, PageDown: -10, Home: -1e3, End: 1e3}[e.key]; if (d) { e.preventDefault(); jump(T + d, false); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });
  let tx = null, ty = 0, swiped = false; stage.addEventListener('touchstart', e => { swiped = false; tx = e.touches.length === 1 && !ctl.contains(e.target) ? e.touches[0].clientX : null; ty = e.touches[0].clientY; }, {passive: true});
  stage.addEventListener('touchend', e => { if (tx === null) return; const x = e.changedTouches[0].clientX - tx, y = e.changedTouches[0].clientY - ty; tx = null; if (Math.abs(x) > 44 && Math.abs(x) > Math.abs(y) * 1.6) { swiped = true; let i = steps.length - 1; while (i && T < from[i]) i--; chapter(clamp(i + (x < 0 ? 1 : -1), 0, steps.length - 1)); } }, {passive: true});
  if (document.fullscreenEnabled) { full.hidden = false; full.addEventListener('click', () => { document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen().catch(() => { full.hidden = true; }); }); }
  // links such as #name or #y1967 open the film at that place
  const byHash = () => { const i = location.hash.length > 1 ? steps.findIndex(s => '#' + s.id === location.hash) : -1; if (i >= 0) { chapter(i); stage.scrollIntoView({block: 'center'}); } };
  addEventListener('hashchange', byHash); byHash(); document.querySelectorAll('.bar a').forEach(a => a.addEventListener('click', () => { if (a.hash === location.hash) byHash(); if (a.hash === '#picher' && T >= TOTAL) jump(0); }));
  new IntersectionObserver(e => { on = e[0].isIntersecting; dirty = true; }).observe(stage);
  // it starts by itself as soon as half of it can be seen, and waits when it can't
  new IntersectionObserver(e => { const v = e[0].intersectionRatio >= .5; if (v === near) return; near = v; if (still || drag) return; if (!near) { if (going) run(false); } else if (asked !== false && T < TOTAL) run(true); }, {threshold: [0, .5, .8]}).observe(stage);
  let drawn = 0; const loop = t => { requestAnimationFrame(loop); const dt = Math.min(.1, (t - prior) / 1000); prior = t; if (!on || document.hidden) return; if (going) { T = Math.min(TOTAL, T + dt); place(); if (T >= TOTAL) { going = false; show(); } } if (!dirty || (going && t - drawn < 15)) return; dirty = false; drawn = t; draw(fresh ? 14 : T); };
  requestAnimationFrame(loop); window.__film = s => { fresh = false; asked = false; T = s; going = false; place(); show(); big.hidden = true; };
}
