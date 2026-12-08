// ================= Polarwelt =================
// Im Winter fährt vom Hafen ein Boot in die Polarwelt: Schnee, Eis, Tiere, Iglus und
// Schneeballschlachten mit anderen Spielern (N oder der Knopf „Wurf“).

function drawPolarBoat(c) {
  const X = 3.7 * TILE,
    Y = 1.75 * TILE;
  drawBoat(c, X, Y, Math.PI, 1.3);
  c.save();
  c.translate(X + 4, Y - 6 + Math.sin(now * 1.8 + 1.3) * 1.2);
  c.fillStyle = '#5a3a1e';
  c.fillRect(-1.5, -26, 3, 20);
  c.fillStyle = '#e8f4fb';
  c.fillRect(-30, -42, 60, 17);
  c.strokeStyle = '#1f4f7a';
  c.lineWidth = 1.5;
  c.strokeRect(-30, -42, 60, 17);
  c.fillStyle = '#1f4f7a';
  c.font = 'bold 6.5px "Pixelify Sans", monospace';
  c.textAlign = 'center';
  c.fillText('ÜBERFAHRT', 0, -34.5);
  c.fillText('POLARWELT ❄', 0, -27.5);
  c.restore();
}

const PW = 34,
  PH = 22;

function polarLand(i, j) {
  const dx = (i + 0.5 - 17) / 15.6,
    dy = (j + 0.5 - 10.6) / 9.6,
    a = Math.atan2(dy, dx),
    w = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7 + 2) + 0.03 * Math.sin(a * 11);
  return dx * dx + dy * dy <= w * w;
}

function buildPolarMap() {
  const m = {
    w: PW,
    h: PH,
    S: new Uint8Array(PW * PH),
    T: new Uint8Array(PW * PH).fill(8),
    objs: [],
    labels: [
      [1.3, PH - 0.55, 'Polarwelt'],
      [4.6, 14.4, 'Eissee'],
    ],
    polar: 1,
  };
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) if (!polarLand(i, j)) m.T[j * PW + i] = 6;
  // Bootssteg unten in der Mitte: Land bis zum Rand
  for (let j = PH - 4; j < PH; j++) for (let i = 16; i <= 17; i++) m.T[j * PW + i] = 8;
  const O = (o) => {
    o.solid = o.solid !== false;
    m.objs.push(o);
    return o;
  };
  O({ k: 'icelake', x: 3, y: 9, w: 7, h: 5, solid: false });
  O({ k: 'fishhole', x: 6, y: 11, w: 1, h: 1, solid: false });
  for (const [k, x, y] of [
    ['pbear', 19, 5],
    ['pbear', 20, 17],
    ['fox', 16, 4],
    ['fox', 22, 10],
    ['fox', 8, 16],
    ['hare', 21, 3],
    ['hare', 25, 5],
    ['hare', 18, 9],
    ['hare', 28, 14],
    ['hare', 6, 6],
  ])
    O({ k, x, y, w: 1, h: 1, solid: false, animal: 1 });
  O({
    k: 'snowman',
    x: 12,
    y: 6,
    w: 1,
    h: 1,
    ix: 12.5,
    iy: 7.6,
    r: 1.3,
    txt: 'Schneemann anschauen',
    act: () =>
      toast('Der Schneemann hat eine Möhre als Nase. Probier mal, ihn mit einem Schneeball zu treffen!'),
  });
  O({
    k: 'sled',
    x: 26,
    y: 12,
    w: 2,
    h: 1,
    ix: 27,
    iy: 13.4,
    r: 1.4,
    txt: 'Schlitten anschauen',
    act: () => toast('Ein roter Holzschlitten. Hier wurde schon fleißig gerodelt.'),
  });
  O({
    k: 'bear',
    x: 27,
    y: 7,
    w: 2,
    h: 1,
    ix: 28,
    iy: 8.6,
    r: 1.6,
    txt: 'Leise am Eisbären vorbei',
    act: () => toast('Psst! Der Eisbär schläft tief und fest. Zzz …'),
  });
  for (const [x, y] of [
    [3, 4],
    [5, 3],
    [2, 7],
    [30, 5],
    [31, 9],
    [29, 15],
    [10, 17],
    [23, 17],
    [12, 2],
    [28, 3],
  ])
    O({ k: 'spine', x, y, w: 1, h: 1 });
  for (const [x, y] of [
    [9, 4],
    [25, 9],
    [14, 15],
    [21, 14],
    [31, 12],
  ])
    O({ k: 'icerock', x, y, w: 1, h: 1 });
  for (const [x, y] of [
    [11, 10],
    [12, 11],
    [13, 10],
    [12, 12],
    [14, 12],
    [10, 12],
  ])
    O({ k: 'penguin', x, y, w: 1, h: 1, solid: false });
  for (const [x, y] of [
    [7, 6],
    [16, 9],
    [24, 15],
    [19, 12],
    [8, 15],
    [27, 11],
    [13, 17],
  ])
    O({ k: 'drift', x, y, w: 1, h: 1, solid: false });
  for (const [x, y] of [
    [1, 12],
    [33, 6],
    [20, 20],
    [0, 4],
  ])
    O({ k: 'floe', x, y, w: 1, h: 1, solid: false });
  O({
    k: 'polarsign',
    x: 11,
    y: 15,
    w: 2,
    h: 1,
    ix: 12,
    iy: 16.4,
    r: 1.3,
    txt: 'Schild lesen',
    act: () =>
      toast(
        '<b>Willkommen in der Polarwelt!</b> Sammle Schnee mit <b>E</b> und wirf Schneebälle mit <b>N</b>. Schau dafür einfach jemanden an!',
        6500,
      ),
  });
  O({
    k: 'polarboat',
    x: 16,
    y: PH - 1,
    w: 1,
    h: 1,
    solid: false,
    ix: 16.5,
    iy: PH - 1.8,
    r: 1.4,
    txt: 'Zurück zum Hafen fahren',
    act: () => {
      leaveHouse();
      toast('Zurück im Hafen.');
    },
  });
  for (let i = 0; i < m.S.length; i++) if (m.T[i] === 6) m.S[i] = 1;
  for (const o of m.objs)
    if (o.solid)
      for (let j = o.y; j < o.y + o.h; j++) for (let i = o.x; i < o.x + o.w; i++) m.S[j * PW + i] = 1;
  return m;
}

function enterPolar() {
  if (player.mount) return toast('Steig zuerst ab.');
  scene = {
    polar: true,
    shop: true,
    label: 'Polarwelt',
    house: { n: 0 },
    floor: 'po',
    map: buildPolarMap(),
    outX: 3.8,
    outY: 3.4,
  };
  player.x = 16.5;
  player.y = PH - 4.6;
  player.face = 'up';
  player.ang = player.rang = -Math.PI / 2;
  SNOWB.n = 0;
  STEPS.length = 0;
  toast(
    '<b>Überfahrt Polarwelt!</b> Brrr, hier ist es eisig. Sammle Schnee mit <b>E</b> und wirf Schneebälle mit <b>N</b>.',
    5500,
  );
  moment('polar1', 'Zum ersten Mal in die Polarwelt gefahren!', 'fish');
}

const SNOWB = { n: 0, max: 10, seq: 0, last: null, lastT: 0, splat: 0, by: '' },
  BALLS = [],
  POOF = [],
  STEPS = [];

let stepAcc = null;

function snowPick() {
  if (SNOWB.n >= SNOWB.max) return toast('Mehr Schneebälle kannst du nicht tragen.');
  SNOWB.n++;
  player.work = null;
  chips(player.x, player.y, 6, ['#ffffff', '#e8f2fb'], 4);
  float(player.x, player.y - 2.2, '❄ ' + SNOWB.n + '/' + SNOWB.max, '#ffffff');
}

function snowTargets() {
  const L = [],
    sid = sceneId();
  for (const [k, o] of others) if (o.sc === sid) L.push({ x: o.x, y: o.y, peer: k, o });
  for (const o of scene.map.objs) {
    if (o.k === 'penguin' || o.k === 'snowman') L.push({ x: o.x + 0.5, y: o.y + 0.6, obj: o });
    else if (o.animal) {
      const q = animPos(o);
      L.push({ x: q.x, y: q.y, obj: o });
    }
  }
  return L;
}

function snowThrow() {
  if (!(scene && scene.polar)) return false;
  if (player.work || player.sleep || player.sit) return true;
  if (SNOWB.n <= 0) {
    toast('Du hast keinen Schnee. Sammle zuerst Schnee mit <b>E</b>.');
    return true;
  }
  if (now - SNOWB.lastT < 0.35) return true;
  SNOWB.lastT = now;
  SNOWB.n--;
  let a = player.ang,
    best = null,
    bs = 0;
  for (const t of snowTargets()) {
    const dx = t.x - player.x,
      dy = t.y - player.y,
      d = Math.hypot(dx, dy);
    if (d < 0.4 || d > 9) continue;
    const cs = (dx * Math.cos(a) + dy * Math.sin(a)) / d;
    if (cs < 0.75) continue;
    const sc = cs - d * 0.03;
    if (sc > bs) {
      bs = sc;
      best = t;
    }
  }
  if (best) a = Math.atan2(best.y - player.y, best.x - player.x);
  player.ang = player.rang = a;
  player.face =
    Math.abs(Math.cos(a)) > Math.abs(Math.sin(a))
      ? Math.cos(a) < 0
        ? 'left'
        : 'right'
      : Math.sin(a) < 0
        ? 'up'
        : 'down';
  SNOWB.seq++;
  SNOWB.last = [SNOWB.seq, +player.x.toFixed(2), +player.y.toFixed(2), +a.toFixed(3)];
  spawnBall(player.x, player.y, a, 'me', best && best.peer);
  return true;
}

function spawnBall(x, y, a, from, aim) {
  BALLS.push({ x: x + Math.cos(a) * 0.5, y: y + Math.sin(a) * 0.5, a, d: 0, max: 9, from, aim });
}

function ballPoof(x, y) {
  for (let k = 0; k < 9; k++)
    POOF.push({
      x: x * TILE,
      y: y * TILE - 10,
      vx: (Math.random() - 0.5) * 70,
      vy: -Math.random() * 60,
      life: 0.6 + Math.random() * 0.3,
      s: 2 + Math.random() * 2,
    });
}

function snowTick(dt) {
  document.body.classList.toggle('polar', !!(scene && scene.polar));
  if (!(scene && scene.polar)) {
    SNOWB.n = 0;
    BALLS.length = 0;
    STEPS.length = 0;
    SNOWB.splat = 0;
    return;
  }
  const m = scene.map;
  SNOWB.splat = Math.max(0, SNOWB.splat - dt);
  if (!stepAcc || Math.hypot(player.x - stepAcc.x, player.y - stepAcc.y) > 0.38) {
    if (stepAcc && Math.hypot(player.x - stepAcc.x, player.y - stepAcc.y) < 1.5) {
      STEPS.push({
        x: player.x,
        y: player.y + 0.1,
        a: Math.atan2(player.y - stepAcc.y, player.x - stepAcc.x),
        t: now,
        s: STEPS.length % 2,
      });
      if (STEPS.length > 160) STEPS.shift();
    }
    stepAcc = { x: player.x, y: player.y };
  }
  for (let i = BALLS.length - 1; i >= 0; i--) {
    const b = BALLS[i],
      st2 = 11 * dt;
    b.x += Math.cos(b.a) * st2;
    b.y += Math.sin(b.a) * st2;
    b.d += st2;
    let hit = false;
    const tx = Math.floor(b.x),
      ty = Math.floor(b.y);
    if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h || b.d >= b.max) hit = true;
    else if (m.S[ty * m.w + tx] && m.T[ty * m.w + tx] !== 6) hit = true;
    if (
      !hit &&
      b.from !== 'me' &&
      Math.hypot(b.x - player.x, b.y - 0.4 - player.y + 0.4) < 0.55 &&
      !player.sleep
    ) {
      hit = true;
      SNOWB.splat = 1.6;
      SNOWB.by = b.from;
      const o = others.get(b.from);
      toast(`<b>Platsch!</b> ${esc((o && o.nm) || 'Jemand')} hat dich mit einem Schneeball getroffen!`, 3000);
    }
    if (!hit)
      for (const [k, o] of others) {
        if (k === b.from || o.sc !== sceneId()) continue;
        if (Math.hypot(b.x - o.x, b.y - o.y) < 0.55) {
          hit = true;
          o.snowT = 1.4;
          if (b.from === 'me') {
            float(o.x, o.y - 1.6, 'Treffer!', '#ffffff');
            moment('snow1', 'Den ersten Schneeball-Treffer gelandet!', 'fish');
          }
          break;
        }
      }
    if (!hit)
      for (const o of m.objs) {
        if (
          (o.k === 'penguin' || o.k === 'snowman') &&
          Math.hypot(b.x - (o.x + 0.5), b.y - (o.y + 0.6)) < 0.5
        ) {
          hit = true;
          o.snowT = 1.2;
          if (b.from === 'me') float(o.x + 0.5, o.y - 0.6, o.k === 'penguin' ? 'Quak!' : 'Plopp!', '#ffffff');
          break;
        }
        if (o.animal) {
          const q = animPos(o),
            r = o.k === 'pbear' ? 0.9 : 0.5;
          if (Math.hypot(b.x - q.x, b.y - (q.y - 0.3)) < r) {
            hit = true;
            o.snowT = 1.2;
            if (o.k !== 'pbear') {
              o.flee = now + 1.2;
              o.fx = Math.cos(b.a) * 1.5;
              o.fy = Math.sin(b.a) * 1.5;
            }
            if (b.from === 'me')
              float(q.x, q.y - 1.4, o.k === 'pbear' ? 'Grrr?' : o.k === 'fox' ? 'Kiek!' : 'Hui!', '#ffffff');
            break;
          }
        }
      }
    if (hit) {
      ballPoof(b.x, b.y);
      BALLS.splice(i, 1);
    }
  }
  for (let i = POOF.length - 1; i >= 0; i--) {
    const p = POOF[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt;
    if (p.life <= 0) POOF.splice(i, 1);
  }
}

function snowIncoming(k, o, pr) {
  const sb = pr.sb;
  const ok = Array.isArray(sb) && sb.length === 4 && typeof sb[0] === 'number';
  // Beim ersten Blick auf einen Spieler keinen alten Wurf nachholen; ohne Wurf zählt 0,
  // damit sein allererster Wurf (Nummer 1) bei uns ankommt.
  if (o._sb === undefined) {
    o._sb = ok ? sb[0] : 0;
    return;
  }
  if (!ok || sb[0] === o._sb) return;
  o._sb = sb[0];
  if (o.sc !== sceneId() || !(scene && scene.polar)) return;
  const x = num(sb[1], 0, 90),
    y = num(sb[2], 0, 50),
    a = num(sb[3], -7, 7);
  if (x === null || y === null || a === null) return;
  spawnBall(x, y, a, k);
}

function animPos(o) {
  const t = now * (o.k === 'pbear' ? 0.12 : o.k === 'fox' ? 0.3 : 0.22) + o.x * 1.3 + o.y * 0.7,
    R = o.k === 'pbear' ? 2.2 : o.k === 'fox' ? 2.6 : 1.8;
  let x = o.x + 0.5 + Math.sin(t) * R,
    y = o.y + 0.6 + Math.sin(t * 1.7 + 1) * R * 0.45;
  const vx = Math.cos(t);
  if (o.k === 'hare') {
    const ph = (now * 1.6 + o.x) % 1;
    const step = Math.floor(now * 1.6 + o.x),
      tt = (step + (ph < 0.35 ? ph / 0.35 : 1)) * 0.35 + o.y;
    x = o.x + 0.5 + Math.sin(tt) * R;
    y = o.y + 0.6 + Math.sin(tt * 1.6) * R * 0.5;
    return { x, y, dir: Math.cos(tt) >= 0 ? 1 : -1, hop: ph < 0.35 ? Math.sin((ph / 0.35) * Math.PI) : 0 };
  }
  if (o.flee > now) {
    const k = o.flee - now;
    x += (o.fx || 0) * k;
    y += (o.fy || 0) * k;
  }
  return { x, y, dir: vx >= 0 ? 1 : -1, hop: 0 };
}

function drawPolarAnimal(c, o) {
  const p = animPos(o),
    X = p.x * TILE,
    Y = p.y * TILE,
    d = p.dir,
    hit = o.snowT > 0;
  c.fillStyle = 'rgba(100,130,160,.3)';
  c.beginPath();
  c.ellipse(X, Y + 2, o.k === 'pbear' ? 26 : o.k === 'fox' ? 13 : 8, o.k === 'pbear' ? 6 : 4, 0, 0, 7);
  c.fill();
  c.save();
  c.translate(X, Y - p.hop * 10);
  c.scale(d, 1);
  c.shadowColor = 'rgba(55,75,95,.85)';
  c.shadowBlur = 3;
  if (o.k === 'pbear') {
    const w = Math.sin(now * 5 + o.x) * 2.5;
    c.fillStyle = '#e9e4d6';
    for (const [lx, ph] of [
      [-14, 0],
      [-6, Math.PI],
      [8, Math.PI],
      [15, 0],
    ]) {
      c.fillRect(lx - 3, -10 + Math.sin(now * 5 + ph) * 0, 7, 11 + Math.sin(now * 5 + ph) * 1.5);
    }
    c.fillStyle = '#f5f2e8';
    c.beginPath();
    c.ellipse(0, -17, 22, 12, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.ellipse(21, -20 + w * 0.3, 9, 8, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.ellipse(28, -18 + w * 0.3, 5, 4, 0, 0, 7);
    c.fill();
    c.fillStyle = '#e2ddcd';
    c.beginPath();
    c.arc(17, -27 + w * 0.3, 3.2, 0, 7);
    c.fill();
    c.fillStyle = '#1d1d1d';
    c.beginPath();
    c.arc(32, -18.5 + w * 0.3, 1.8, 0, 7);
    c.fill();
    c.fillRect(23.5, -22 + w * 0.3, 2, 2);
    c.shadowBlur = 0;
    c.fillStyle = 'rgba(200,195,180,.5)';
    c.beginPath();
    c.ellipse(-4, -10, 16, 3, 0, 0, 7);
    c.fill();
  } else if (o.k === 'fox') {
    const r = Math.sin(now * 10 + o.x);
    c.fillStyle = '#f4f6f8';
    c.beginPath();
    c.ellipse(-13, -10, 9, 4.5, -0.4 + r * 0.15, 0, 7);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.ellipse(-19, -13, 3.5, 3, -0.4, 0, 7);
    c.fill();
    c.fillStyle = '#e6ebf0';
    for (const [lx, ph] of [
      [-6, 0],
      [-3, Math.PI],
      [4, Math.PI],
      [7, 0],
    ])
      c.fillRect(lx - 1.2, -6, 2.4, 6 + Math.sin(now * 10 + ph) * 1.2);
    c.fillStyle = '#f7f9fb';
    c.beginPath();
    c.ellipse(0, -9, 9, 5, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.ellipse(10, -13, 5, 4.2, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(13, -13);
    c.lineTo(19, -11.5);
    c.lineTo(13, -10);
    c.fill();
    c.beginPath();
    c.moveTo(7, -16);
    c.lineTo(8, -21);
    c.lineTo(10.5, -16.5);
    c.moveTo(10.5, -16.5);
    c.lineTo(12.5, -21);
    c.lineTo(13.5, -15.5);
    c.fill();
    c.fillStyle = '#1d1d1d';
    c.beginPath();
    c.arc(19, -11.5, 1.1, 0, 7);
    c.fill();
    c.fillRect(12.4, -14.5, 1.6, 1.6);
  } else {
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.ellipse(0, -6, 7, 5.5, 0, 0, 7);
    c.fill();
    c.fillStyle = '#eef2f6';
    c.beginPath();
    c.ellipse(-2, -3, 5, 3, 0, 0, 7);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(-7, -7, 2.4, 0, 7);
    c.fill();
    c.beginPath();
    c.ellipse(6, -10, 4, 3.5, 0, 0, 7);
    c.fill();
    c.fillStyle = '#f7f7f7';
    c.beginPath();
    c.ellipse(4, -18, 1.6, 5.5, -0.25, 0, 7);
    c.fill();
    c.beginPath();
    c.ellipse(6.5, -18, 1.6, 5.5, 0.15, 0, 7);
    c.fill();
    c.fillStyle = '#2a2a2a';
    c.beginPath();
    c.ellipse(4, -22.5, 1.3, 1.2, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.ellipse(6.6, -22.5, 1.3, 1.2, 0, 0, 7);
    c.fill();
    c.fillRect(7.6, -11, 1.3, 1.3);
    c.fillStyle = '#e8a0a8';
    c.fillRect(9.4, -9.6, 1.2, 1);
  }
  c.shadowBlur = 0;
  if (hit) {
    c.fillStyle = '#ffffff';
    const hy = o.k === 'pbear' ? -28 : o.k === 'fox' ? -18 : -14;
    c.beginPath();
    c.arc(o.k === 'pbear' ? 18 : 6, hy, 4, 0, 7);
    c.arc(o.k === 'pbear' ? 22 : 9, hy + 1, 3, 0, 7);
    c.fill();
  }
  c.restore();
}

function drawPolarGround(c, m) {
  const sea = (i, j) => i < 0 || j < 0 || i >= m.w || j >= m.h || m.T[j * m.w + i] === 6;
  for (let j = 0; j < m.h; j++)
    for (let i = 0; i < m.w; i++) {
      if (sea(i, j)) continue;
      const X = i * TILE,
        Y = j * TILE,
        w = Math.sin(now * 2 + i + j) * 1.5;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        if (sea(i + dx, j + dy)) {
          c.fillStyle = 'rgba(255,255,255,.55)';
          c.beginPath();
          if (dx) c.ellipse(X + (dx > 0 ? TILE + 2 + w : -2 - w), Y + 16, 5, 17, 0, 0, 7);
          else c.ellipse(X + 16, Y + (dy > 0 ? TILE + 2 + w : -2 - w), 17, 5, 0, 0, 7);
          c.fill();
          c.fillStyle = '#e4edf5';
          c.beginPath();
          if (dx) c.ellipse(X + (dx > 0 ? TILE - 2 : 2), Y + 16, 5, 16, 0, 0, 7);
          else c.ellipse(X + 16, Y + (dy > 0 ? TILE - 2 : 2), 16, 5, 0, 0, 7);
          c.fill();
        }
    }
  for (const o of m.objs)
    if (o.k === 'icelake') {
      const cx = (o.x + o.w / 2) * TILE,
        cy = (o.y + o.h / 2) * TILE,
        rx = (o.w / 2) * TILE,
        ry = (o.h / 2) * TILE;
      c.fillStyle = 'rgba(150,190,215,.6)';
      c.beginPath();
      c.ellipse(cx, cy + 3, rx + 3, ry + 3, 0, 0, 7);
      c.fill();
      const g = c.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
      g.addColorStop(0, '#cfeaf7');
      g.addColorStop(0.5, '#9fd0ea');
      g.addColorStop(1, '#bfe2f3');
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(cx, cy, rx, ry, 0, 0, 7);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.75)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(cx - rx * 0.6, cy - ry * 0.2);
      c.lineTo(cx - rx * 0.2, cy - ry * 0.05);
      c.lineTo(cx - rx * 0.05, cy + ry * 0.35);
      c.moveTo(cx - rx * 0.2, cy - ry * 0.05);
      c.lineTo(cx + rx * 0.3, cy - ry * 0.4);
      c.moveTo(cx + rx * 0.15, cy + ry * 0.1);
      c.lineTo(cx + rx * 0.55, cy + ry * 0.25);
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,.55)';
      c.beginPath();
      c.ellipse(cx - rx * 0.35, cy - ry * 0.45, rx * 0.28, ry * 0.12, -0.3, 0, 7);
      c.fill();
      const sh = (now * 0.25) % 1;
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.beginPath();
      c.ellipse(cx - rx + sh * rx * 2, cy, 10, ry * 0.7, 0.5, 0, 7);
      c.fill();
    }
  for (const s of STEPS) {
    const age = now - s.t;
    if (age > 25) continue;
    c.globalAlpha = Math.max(0, 0.4 * (1 - age / 25));
    c.fillStyle = '#8ea9c0';
    c.save();
    c.translate(s.x * TILE, s.y * TILE);
    c.rotate(s.a);
    c.beginPath();
    c.ellipse(0, s.s ? 3 : -3, 3.2, 1.8, 0, 0, 7);
    c.fill();
    c.restore();
  }
  c.globalAlpha = 1;
}

function drawPolarAir(c) {
  for (const b of BALLS) {
    const X = b.x * TILE,
      Y = b.y * TILE,
      h = Math.sin(Math.min(1, b.d / b.max) * Math.PI) * 14 + 12;
    c.fillStyle = 'rgba(80,110,140,.3)';
    c.beginPath();
    c.ellipse(X, Y, 4, 1.8, 0, 0, 7);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(X, Y - h, 4.2, 0, 7);
    c.fill();
    c.fillStyle = 'rgba(160,190,220,.8)';
    c.beginPath();
    c.arc(X + 1.2, Y - h + 1.2, 2, 0, 7);
    c.fill();
  }
  for (const p of POOF) {
    c.globalAlpha = Math.min(1, p.life * 2);
    c.fillStyle = '#ffffff';
    c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
  }
  c.globalAlpha = 1;
  const sid = sceneId();
  for (const o of others.values())
    if (o.sc === sid && o.snowT > 0) {
      o.snowT -= 1 / 60;
      snowCap(c, o.x * TILE, o.y * TILE - (o.jz || 0));
    }
  for (const o of scene.map.objs)
    if (o.snowT > 0) {
      o.snowT -= 1 / 60;
    }
  if (SNOWB.n > 0) {
    c.fillStyle = 'rgba(30,50,70,.75)';
    c.font = 'bold 11px "Nunito", sans-serif';
    c.textAlign = 'center';
    c.fillText('❄' + SNOWB.n, player.x * TILE + 15, player.y * TILE - 30);
  }
}

function snowCap(c, x, y) {
  c.fillStyle = '#ffffff';
  for (const [dx, dy, r] of [
    [-5, -34, 4],
    [0, -37, 5],
    [5, -33, 4],
    [-2, -30, 3],
    [7, -28, 2.5],
  ]) {
    c.beginPath();
    c.arc(x + dx, y + dy, r, 0, 7);
    c.fill();
  }
}

function drawSnowSplat() {
  if (!(SNOWB.splat > 0) || !(scene && scene.polar)) return;
  const a = Math.min(1, SNOWB.splat / 1.6),
    W2 = cv.width,
    H2 = cv.height;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = a * 0.85;
  ctx.fillStyle = '#ffffff';
  const seed = SNOWB.by.length * 7 + 3;
  for (let k = 0; k < 11; k++) {
    const r = rng(seed + k),
      x = W2 * (0.25 + 0.5 * r()),
      y = H2 * (0.25 + 0.5 * r()),
      rr = Math.min(W2, H2) * (0.04 + 0.08 * r());
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, 7);
    ctx.fill();
  }
  const cx = W2 * 0.5,
    cy = H2 * 0.45,
    R = Math.min(W2, H2) * 0.16;
  ctx.beginPath();
  for (let k = 0; k < 14; k++) {
    const an = (k / 14) * Math.PI * 2,
      rr = R * (k % 2 ? 0.75 : 1.05);
    ctx.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPolarTile(c, X, Y, i, j) {
  const h = hh(i, j);
  c.fillStyle = '#eef3f8';
  c.fillRect(X, Y, TILE + 0.6, TILE + 0.6);
  for (let q = 0; q < 3; q++) {
    c.fillStyle = q % 2 ? 'rgba(190,210,230,.35)' : 'rgba(255,255,255,.7)';
    c.beginPath();
    c.ellipse(
      X + ((h >> (q * 3)) % 30),
      Y + ((h >> (q * 3 + 2)) % 30),
      6 + ((h >> q) % 6),
      3 + ((h >> (q + 2)) % 3),
      0,
      0,
      7,
    );
    c.fill();
  }
  if (h % 5 === 0) {
    c.fillStyle = 'rgba(255,255,255,.95)';
    c.fillRect(X + (h % 24) + 4, Y + ((h >> 3) % 24) + 4, 1.5, 1.5);
  }
}

function drawPolarObj(c, o) {
  const X = o.x * TILE,
    Y = o.y * TILE;
  if (o.k === 'igloo') {
    c.fillStyle = 'rgba(120,150,180,.3)';
    c.beginPath();
    c.ellipse(X + 48, Y + 60, 50, 10, 0, 0, 7);
    c.fill();
    const g = c.createRadialGradient(X + 38, Y + 20, 6, X + 48, Y + 40, 52);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#cfdeec');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(X + 48, Y + 58, 46, 46, 0, Math.PI, 0);
    c.fill();
    c.strokeStyle = 'rgba(140,170,200,.6)';
    c.lineWidth = 1;
    for (let k = 1; k < 5; k++) {
      const yy = Y + 58 - k * 10;
      const w = Math.sqrt(Math.max(0, 46 * 46 - (k * 10) ** 2));
      c.beginPath();
      c.moveTo(X + 48 - w, yy);
      c.lineTo(X + 48 + w, yy);
      c.stroke();
      for (let x = X + 48 - w + (k % 2) * 8; x < X + 48 + w; x += 16) {
        c.beginPath();
        c.moveTo(x, yy);
        c.lineTo(x, yy + 10);
        c.stroke();
      }
    }
    c.fillStyle = '#2a3a4a';
    c.beginPath();
    c.ellipse(X + 48, Y + 58, 11, 15, 0, Math.PI, 0);
    c.fill();
  } else if (o.k === 'icerock') {
    c.fillStyle = 'rgba(120,150,180,.3)';
    c.beginPath();
    c.ellipse(X + 16, Y + 28, 14, 4, 0, 0, 7);
    c.fill();
    c.fillStyle = '#bfe3f2';
    c.beginPath();
    c.moveTo(X + 4, Y + 28);
    c.lineTo(X + 8, Y + 8);
    c.lineTo(X + 18, Y + 2);
    c.lineTo(X + 28, Y + 12);
    c.lineTo(X + 28, Y + 28);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.7)';
    c.beginPath();
    c.moveTo(X + 9, Y + 9);
    c.lineTo(X + 18, Y + 4);
    c.lineTo(X + 15, Y + 16);
    c.closePath();
    c.fill();
  } else if (o.k === 'penguin') {
    const t = now * 2 + o.x * 1.7,
      wx = Math.sin(t * 0.5) * 6,
      wob = Math.sin(t * 4) * 0.12,
      PX = X + 16 + wx,
      PY = Y + 26;
    c.fillStyle = 'rgba(100,130,160,.3)';
    c.beginPath();
    c.ellipse(PX, PY + 2, 7, 2.5, 0, 0, 7);
    c.fill();
    c.save();
    c.translate(PX, PY);
    c.rotate(wob + (o.snowT > 0 ? Math.sin(now * 30) * 0.3 : 0));
    c.fillStyle = '#1d232b';
    c.beginPath();
    c.ellipse(0, -10, 7, 11, 0, 0, 7);
    c.fill();
    c.fillStyle = '#fdfdfd';
    c.beginPath();
    c.ellipse(0, -8, 4.6, 8, 0, 0, 7);
    c.fill();
    c.fillStyle = '#1d232b';
    c.beginPath();
    c.arc(0, -19, 5, 0, 7);
    c.fill();
    c.fillStyle = '#fff';
    c.fillRect(-2.6, -21, 1.6, 1.6);
    c.fillRect(1, -21, 1.6, 1.6);
    c.fillStyle = '#f2a33a';
    c.beginPath();
    c.moveTo(-1.5, -18);
    c.lineTo(1.5, -18);
    c.lineTo(0, -15.5);
    c.closePath();
    c.fill();
    c.fillRect(-4, 0, 3, 1.6);
    c.fillRect(1, 0, 3, 1.6);
    c.restore();
  } else if (o.k === 'polarsign') {
    c.fillStyle = '#5a3a1e';
    c.fillRect(X + 30, Y + 6, 4, 24);
    c.fillStyle = '#e8f4fb';
    c.fillRect(X + 2, Y - 6, 60, 16);
    c.strokeStyle = '#1f4f7a';
    c.lineWidth = 1.5;
    c.strokeRect(X + 2, Y - 6, 60, 16);
    c.fillStyle = '#1f4f7a';
    c.font = 'bold 8px "Pixelify Sans", monospace';
    c.textAlign = 'center';
    c.fillText('POLARWELT', X + 32, Y + 5);
    c.fillStyle = '#f3f7fb';
    c.fillRect(X, Y - 8, 64, 3);
  } else if (o.k === 'polarboat') {
    drawBoat(c, X + 16, Y + 16, 0, 2);
  } else if (o.k === 'spine') {
    const sx = X + 16,
      base = Y + 28,
      sw = Math.sin(now * 1.3 + o.x) * 1.2;
    c.fillStyle = 'rgba(100,130,160,.3)';
    c.beginPath();
    c.ellipse(sx + 3, base + 1, 15, 5, 0, 0, 7);
    c.fill();
    c.fillStyle = '#5a3a1e';
    c.fillRect(sx - 2.5, base - 8, 5, 9);
    for (let k = 0; k < 4; k++) {
      const w = 17 - k * 3.6,
        y0 = base - 6 - k * 11,
        tip = y0 - 15;
      c.fillStyle = k % 2 ? '#2c5e46' : '#24503b';
      c.beginPath();
      c.moveTo(sx - w, y0);
      c.lineTo(sx + sw * (k / 3), tip);
      c.lineTo(sx + w, y0);
      c.closePath();
      c.fill();
      c.fillStyle = '#f6fbff';
      c.beginPath();
      c.moveTo(sx - w * 0.75, y0 - 3);
      c.lineTo(sx + sw * (k / 3), tip);
      c.lineTo(sx + w * 0.6, y0 - 4);
      c.quadraticCurveTo(sx, y0 - 8, sx - w * 0.75, y0 - 3);
      c.fill();
    }
  } else if (o.k === 'snowman') {
    const sx = X + 16,
      b = Y + 28,
      hit = o.snowT > 0 ? Math.sin(now * 40) * 1.5 : 0;
    c.fillStyle = 'rgba(100,130,160,.3)';
    c.beginPath();
    c.ellipse(sx, b, 12, 4, 0, 0, 7);
    c.fill();
    const ball = (y, r) => {
      const g = c.createRadialGradient(sx - r * 0.4 + hit, y - r * 0.4, 1, sx + hit, y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#d3e2ef');
      c.fillStyle = g;
      c.beginPath();
      c.arc(sx + hit, y, r, 0, 7);
      c.fill();
    };
    ball(b - 8, 10);
    ball(b - 22, 7.5);
    ball(b - 33, 5.5);
    c.fillStyle = '#222';
    for (const yy of [b - 24, b - 19, b - 14]) c.fillRect(sx - 1 + hit, yy, 2, 2);
    c.fillRect(sx - 3 + hit, b - 35, 1.6, 1.6);
    c.fillRect(sx + 1.4 + hit, b - 35, 1.6, 1.6);
    c.fillStyle = '#f26b1d';
    c.beginPath();
    c.moveTo(sx + hit, b - 33.5);
    c.lineTo(sx + 8 + hit, b - 32.5);
    c.lineTo(sx + hit, b - 31.5);
    c.fill();
    c.fillStyle = '#1d1d1d';
    c.fillRect(sx - 6 + hit, b - 40, 12, 2);
    c.fillRect(sx - 4 + hit, b - 48, 8, 8);
    c.fillStyle = '#c92a2a';
    c.fillRect(sx - 4 + hit, b - 42, 8, 2);
    c.strokeStyle = '#5a3a1e';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(sx - 6, b - 23);
    c.lineTo(sx - 15, b - 29);
    c.moveTo(sx + 6, b - 23);
    c.lineTo(sx + 15, b - 30);
    c.stroke();
    c.fillStyle = '#c92a2a';
    c.fillRect(sx - 6 + hit, b - 28, 12, 2.5);
  } else if (o.k === 'campfire') {
    const sx = X + 16,
      b = Y + 24;
    const g = c.createRadialGradient(sx, b, 2, sx, b, 46);
    g.addColorStop(0, 'rgba(255,180,80,.35)');
    g.addColorStop(1, 'rgba(255,180,80,0)');
    c.fillStyle = g;
    c.fillRect(sx - 46, b - 46, 92, 92);
    for (let k = 0; k < 8; k++) {
      const an = (k / 8) * Math.PI * 2;
      c.fillStyle = k % 2 ? '#7d8790' : '#9aa3ab';
      c.beginPath();
      c.ellipse(sx + Math.cos(an) * 11, b + Math.sin(an) * 6, 4, 3, 0, 0, 7);
      c.fill();
    }
    c.fillStyle = '#5a3a1e';
    c.save();
    c.translate(sx, b);
    c.rotate(0.5);
    c.fillRect(-9, -2, 18, 4);
    c.rotate(-1);
    c.fillRect(-9, -2, 18, 4);
    c.restore();
    for (let k = 0; k < 3; k++) {
      const f = Math.sin(now * 12 + k * 2) * 2,
        hgt = 14 + Math.sin(now * 9 + k) * 3 - k * 3;
      c.fillStyle = ['#f26b1d', '#ffb02e', '#fff1a8'][k];
      c.beginPath();
      c.moveTo(sx - 7 + k * 2.5, b);
      c.quadraticCurveTo(sx - 6 + k * 2 + f, b - hgt * 0.6, sx + f * 0.5, b - hgt);
      c.quadraticCurveTo(sx + 6 - k * 2 + f, b - hgt * 0.6, sx + 7 - k * 2.5, b);
      c.closePath();
      c.fill();
    }
    c.fillStyle = 'rgba(200,200,200,.35)';
    for (let k = 0; k < 3; k++) {
      const t = (now * 0.6 + k / 3) % 1;
      c.beginPath();
      c.arc(sx + Math.sin(t * 6 + k) * 4, b - 20 - t * 30, 3 + t * 5, 0, 7);
      c.fill();
    }
  } else if (o.k === 'logseat') {
    c.fillStyle = 'rgba(100,130,160,.3)';
    c.fillRect(X + 3, Y + 22, 26, 4);
    c.fillStyle = '#6b4226';
    c.fillRect(X + 3, Y + 14, 26, 9);
    c.fillStyle = '#8a5a35';
    c.beginPath();
    c.ellipse(X + 29, Y + 18.5, 3, 4.5, 0, 0, 7);
    c.fill();
    c.fillStyle = '#f6fbff';
    c.fillRect(X + 5, Y + 12, 20, 3);
  } else if (o.k === 'sled') {
    c.fillStyle = 'rgba(100,130,160,.3)';
    c.fillRect(X + 4, Y + 24, 58, 4);
    c.strokeStyle = '#5a5f66';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(X + 4, Y + 24);
    c.lineTo(X + 54, Y + 24);
    c.quadraticCurveTo(X + 64, Y + 24, X + 62, Y + 14);
    c.stroke();
    c.fillStyle = '#b3372a';
    c.fillRect(X + 8, Y + 10, 46, 8);
    c.fillStyle = '#8a2a20';
    for (let k = 0; k < 4; k++) c.fillRect(X + 12 + k * 11, Y + 17, 3, 7);
    c.fillStyle = 'rgba(255,255,255,.3)';
    c.fillRect(X + 8, Y + 10, 46, 2);
    c.strokeStyle = '#e8d6a0';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(X + 54, Y + 12);
    c.quadraticCurveTo(X + 64, Y + 4, X + 60, Y + 0);
    c.stroke();
  } else if (o.k === 'bear') {
    const sx = X + 32,
      b = Y + 26,
      br = Math.sin(now * 1.6) * 1.2;
    c.fillStyle = 'rgba(100,130,160,.3)';
    c.beginPath();
    c.ellipse(sx, b + 2, 30, 6, 0, 0, 7);
    c.fill();
    c.fillStyle = '#f3f0e6';
    c.beginPath();
    c.ellipse(sx - 4, b - 9, 24, 11 + br, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.ellipse(sx + 20, b - 6, 10, 8, 0, 0, 7);
    c.fill();
    c.fillStyle = '#e2ddcd';
    c.beginPath();
    c.arc(sx + 15, b - 14, 3.5, 0, 7);
    c.fill();
    c.fillRect(sx - 22, b - 3, 9, 5);
    c.fillRect(sx + 6, b - 3, 9, 5);
    c.fillStyle = '#2a2a2a';
    c.beginPath();
    c.arc(sx + 29, b - 5, 2, 0, 7);
    c.fill();
    c.strokeStyle = '#2a2a2a';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(sx + 21, b - 8);
    c.lineTo(sx + 25, b - 8);
    c.stroke();
    const z = (now * 0.5) % 1;
    c.globalAlpha = 1 - z;
    c.fillStyle = '#4a6f8f';
    c.font = `bold ${9 + z * 5}px "Pixelify Sans", monospace`;
    c.textAlign = 'center';
    c.fillText('z', sx + 26 + z * 8, b - 18 - z * 16);
    c.globalAlpha = 1;
  } else if (o.k === 'drift') {
    c.fillStyle = 'rgba(150,180,210,.35)';
    c.beginPath();
    c.ellipse(X + 17, Y + 24, 14, 5, 0, 0, 7);
    c.fill();
    c.fillStyle = '#fbfdff';
    c.beginPath();
    c.ellipse(X + 15, Y + 21, 13, 6, 0, Math.PI, 0);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.9)';
    c.beginPath();
    c.ellipse(X + 11, Y + 18, 5, 2, 0, 0, 7);
    c.fill();
  } else if (o.k === 'fishhole') {
    c.fillStyle = '#1d4b6b';
    c.beginPath();
    c.ellipse(X + 16, Y + 18, 9, 5, 0, 0, 7);
    c.fill();
    c.strokeStyle = '#e8f6fd';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(X + 16, Y + 18, 10, 6, 0, 0, 7);
    c.stroke();
    c.strokeStyle = '#6b4226';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(X + 28, Y + 24);
    c.lineTo(X + 20, Y + 2);
    c.stroke();
    c.strokeStyle = 'rgba(40,40,40,.7)';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(X + 20, Y + 2);
    c.lineTo(X + 16, Y + 17 + Math.sin(now * 2) * 1.5);
    c.stroke();
  } else if (o.k === 'floe') {
    const bob = Math.sin(now * 1.4 + o.x) * 1.5;
    c.fillStyle = 'rgba(20,60,90,.35)';
    c.beginPath();
    c.ellipse(X + 16, Y + 22 + bob, 18, 8, 0, 0, 7);
    c.fill();
    c.fillStyle = '#eef7fc';
    c.beginPath();
    c.moveTo(X, Y + 18 + bob);
    c.lineTo(X + 8, Y + 11 + bob);
    c.lineTo(X + 26, Y + 10 + bob);
    c.lineTo(X + 33, Y + 17 + bob);
    c.lineTo(X + 24, Y + 24 + bob);
    c.lineTo(X + 6, Y + 24 + bob);
    c.closePath();
    c.fill();
    c.fillStyle = '#7d8790';
    c.beginPath();
    c.ellipse(X + 16, Y + 14 + bob, 9, 4.5, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.arc(X + 24, Y + 11 + bob, 3.6, 0, 7);
    c.fill();
    c.fillStyle = '#1d1d1d';
    c.fillRect(X + 25, Y + 10 + bob, 1.4, 1.4);
    c.fillStyle = '#646c74';
    c.beginPath();
    c.moveTo(X + 7, Y + 14 + bob);
    c.lineTo(X + 3, Y + 11 + bob);
    c.lineTo(X + 4, Y + 17 + bob);
    c.fill();
  } else if (o.k === 'icelake') {
  } else if (o.animal) drawPolarAnimal(c, o);
}
