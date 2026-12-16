// ================= Winter =================
// Von Anfang Dezember bis zum 20. März liegt Schnee (mit ?winter=1 / ?winter=0 erzwingen):
// Schnee auf Dächern, Bäumen und Wegen, Schneefall, Weihnachtsbaum, Rentiere und das Gewächshaus.

const WINTER = (() => {
  try {
    const q = new URLSearchParams(location.search).get('winter');
    if (q === '1') return true;
    if (q === '0') return false;
  } catch (e) {}
  const d = new Date(),
    m = d.getMonth() + 1,
    day = d.getDate();
  return (m === 12 && day >= 7) || m === 1 || m === 2 || (m === 3 && day <= 20);
})();

const DEERNAMES = ['Rudi', 'Schneeflocke', 'Zimt', 'Hasel'];

const GH = {
  x0: 9,
  y0: 1,
  x1: 28,
  y1: 8,
  doors: [
    [18, 8],
    [19, 8],
    [28, 5],
  ],
};

const inGreenhouse = (i, j) => i > GH.x0 && i < GH.x1 && j > GH.y0 && j < GH.y1;

function buildGreenhouse() {
  if (!WINTER) return;
  for (let x = GH.x0; x <= GH.x1; x++)
    for (const y of [GH.y0, GH.y1]) {
      const i = tileIndex(x, y);
      fence[i] = 0;
      solid[i] = 1;
      HOP[i] = 0;
    }
  for (let y = GH.y0; y <= GH.y1; y++)
    for (const x of [GH.x0, GH.x1]) {
      const i = tileIndex(x, y);
      fence[i] = 0;
      solid[i] = 1;
      HOP[i] = 0;
    }
  for (const [x, y] of GH.doors) solid[tileIndex(x, y)] = 0;
}

function snowOver(g, i, j, t, X, Y, r, R) {
  if (!WINTER || inGreenhouse(i, j)) return;
  const flake = (n, a) => {
    for (let k = 0; k < n; k++) {
      g.fillStyle = `rgba(255,255,255,${a})`;
      g.fillRect(X + R(0, 31), Y + R(0, 31), 1.2, 1.2);
    }
  };
  if (t === 0 || t === 8 || t === 5 || t === 6) {
    g.fillStyle = '#eef3f8';
    g.fillRect(X, Y, TILE + 0.5, TILE + 0.5);
    for (let k = 0; k < 5; k++)
      blob(
        g,
        X + R(0, 32),
        Y + R(0, 32),
        R(5, 13),
        R(3, 8),
        pick(['#dfe8f2', '#f8fbfe', '#d6e2ee', '#ffffff'], r),
        0.55,
      );
    for (let k = 0; k < 3; k++) blob(g, X + R(0, 32), Y + R(0, 32), R(2, 5), R(1, 3), '#c9d6e6', 0.35);
    flake(6, 0.9);
  } else if (t === 1) {
    for (let k = 0; k < 9; k++)
      blob(
        g,
        X + R(0, 32),
        Y + R(0, 32),
        R(4, 11),
        R(3, 7),
        pick(['#f2f6fa', '#e3ebf3', '#ffffff'], r),
        R(0.35, 0.7),
      );
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const a = i + dx,
        b = j + dy;
      if (a < 0 || b < 0 || a >= MAP_W || b >= MAP_H) continue;
      const tt = ground[tileIndex(a, b)];
      if (tt === 0 || tt === 8) {
        for (let k = 0; k < 5; k++) {
          const u = R(0, 32);
          blob(
            g,
            dx < 0 ? X + R(0, 4) : dx > 0 ? X + 32 - R(0, 4) : X + u,
            dy < 0 ? Y + R(0, 4) : dy > 0 ? Y + 32 - R(0, 4) : Y + u,
            R(3, 6),
            R(2, 4),
            '#eef3f8',
            0.95,
          );
        }
      }
    }
  } else if (t === 2 || t === 10) {
    for (let k = 0; k < 6; k++)
      blob(g, X + R(0, 32), Y + R(0, 32), R(3, 9), R(2, 6), '#f4f8fb', R(0.35, 0.65));
    flake(4, 0.8);
  }
}

function snowTufts(g, i, j) {
  const t = ground[tileIndex(i, j)];
  if (t === 0 || t === 8 || t === 3 || t === 7 || t === 9) return;
  if (inGreenhouse(i, j)) return;
  const r = rng(hh(i, j) + 99),
    X = i * TILE,
    Y = j * TILE;
  const isG = (a, b) =>
    a >= 0 &&
    b >= 0 &&
    a < MAP_W &&
    b < MAP_H &&
    (ground[tileIndex(a, b)] === 0 || ground[tileIndex(a, b)] === 8) &&
    !inGreenhouse(a, b);
  const side = (n, fn) => {
    if (!n) return;
    for (let k = 0; k < 6; k++) {
      const [x, y] = fn(r() * 32);
      blob(g, x, y, 2 + r() * 3, 1.5 + r() * 2, '#eef3f8', 1);
    }
  };
  side(isG(i, j - 1), (u) => [X + u, Y + r() * 2]);
  side(isG(i, j + 1), (u) => [X + u, Y + 32 - r() * 2]);
  side(isG(i - 1, j), (u) => [X + r() * 2, Y + u]);
  side(isG(i + 1, j), (u) => [X + 32 - r() * 2, Y + u]);
}

function roofSnow(c, X, ry0, ry1, w, r) {
  const y1 = ry0 + (ry1 - ry0) * 0.72;
  c.fillStyle = '#f3f7fb';
  c.beginPath();
  c.moveTo(X - 8, ry0 - 2);
  c.lineTo(X + w + 8, ry0 - 2);
  c.lineTo(X + w + 8, y1);
  for (let x = X + w + 8; x > X - 8; x -= 6)
    c.quadraticCurveTo(x - 3, y1 + r() * 5, x - 6, y1 + (r() * 3 - 1));
  c.closePath();
  c.fill();
  const g = c.createLinearGradient(0, ry0, 0, y1 + 4);
  g.addColorStop(0, 'rgba(255,255,255,.6)');
  g.addColorStop(1, 'rgba(150,175,205,.35)');
  c.fillStyle = g;
  c.fillRect(X - 8, ry0 - 2, w + 16, y1 - ry0 + 2);
  c.fillStyle = 'rgba(255,255,255,.9)';
  c.fillRect(X - 8, ry0 - 3, w + 16, 2.5);
  c.fillStyle = 'rgba(220,238,255,.95)';
  for (let x = X - 4; x < X + w + 4; x += 7 + r() * 8) {
    const L = 3 + r() * 7;
    c.beginPath();
    c.moveTo(x - 1.5, ry1);
    c.lineTo(x + 1.5, ry1);
    c.lineTo(x, ry1 + L);
    c.closePath();
    c.fill();
  }
}

const XMAS_BALLS = ['#e5484d', '#ffd23f', '#3fa7d6', '#d94f7a', '#f2a33a', '#c9d1da'];

function drawXmasTree(c, t, sway) {
  const X = t.x * TILE + 16,
    Y = t.y * TILE + 28,
    v = t.id % 3,
    r = rng(t.id * 17 + 3),
    s = v === 1 ? 1.12 : v === 2 ? 0.92 : 1,
    sw = sway || 0;
  blob(c, X + 5, Y, 17 * s, 6 * s, '#5a6b80', 0.28);
  c.fillStyle = '#5a3a22';
  c.fillRect(X - 3, Y - 10, 6, 11);
  c.fillStyle = '#8a5a35';
  c.fillRect(X - 3, Y - 10, 2, 11);
  const layers = [
    [0, 26, 18],
    [1, 21, 30],
    [2, 15, 41],
    [3, 9, 50],
  ];
  const tip = [X + sw * 1.4, Y - 64 * s];
  for (const [k, half, top] of layers) {
    const by = Y - 8 - k * 12 * s,
      ty = by - top * s * 0.55 - 6,
      hw = half * s,
      ox = sw * (k + 1) * 0.35;
    c.fillStyle = ['#1f5e34', '#226a39', '#277540', '#2c7f46'][k];
    c.beginPath();
    c.moveTo(X - hw + ox, by);
    c.quadraticCurveTo(X + ox, by + 4, X + hw + ox, by);
    c.lineTo(X + ox * 1.3, ty);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(0,0,0,.18)';
    c.beginPath();
    c.moveTo(X + ox, by + 2);
    c.quadraticCurveTo(X + hw * 0.6 + ox, by + 1, X + hw + ox, by);
    c.lineTo(X + ox * 1.3, ty);
    c.closePath();
    c.fill();
    c.fillStyle = '#f3f7fb';
    c.beginPath();
    c.moveTo(X - hw * 0.55 + ox, by - (by - ty) * 0.42);
    c.quadraticCurveTo(X + ox, by - (by - ty) * 0.55, X + hw * 0.5 + ox, by - (by - ty) * 0.4);
    c.lineTo(X + ox * 1.3, ty);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.9)';
    c.beginPath();
    c.moveTo(X - hw + ox, by);
    c.quadraticCurveTo(X + ox, by + 4, X + hw + ox, by);
    c.quadraticCurveTo(X + ox, by + 1.5, X - hw + ox, by);
    c.fill();
  }
  // Lichterkette und Kugeln
  const tw = now * 3;
  for (let k = 0; k < 11; k++) {
    const fy = Y - 14 * s - k * 4.4 * s,
      fx = X + Math.sin(k * 1.9 + t.id) * (22 - k * 1.8) * s * 0.8 + sw * (k * 0.15);
    const on = Math.sin(tw + k * 1.3 + t.id) > -0.2;
    c.fillStyle = on ? ['#fff3a8', '#ffb3c1', '#b7e3ff'][k % 3] : 'rgba(120,120,90,.6)';
    c.beginPath();
    c.arc(fx, fy, 1.4, 0, 7);
    c.fill();
    if (on) {
      c.fillStyle = 'rgba(255,240,170,.25)';
      c.beginPath();
      c.arc(fx, fy, 3.6, 0, 7);
      c.fill();
    }
  }
  for (let k = 0; k < 7; k++) {
    const ky = Y - 12 * s - r() * 42 * s,
      kw = (26 - (Y - ky) * 0.35) * s * 0.75,
      kx = X + (r() * 2 - 1) * Math.max(3, kw) + sw * 0.5;
    const col = pick(XMAS_BALLS, r);
    c.fillStyle = col;
    c.beginPath();
    c.arc(kx, ky, 2.4, 0, 7);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.fillRect(kx - 1.2, ky - 1.4, 1, 1);
  }
  // Stern
  const gl = 0.6 + 0.4 * Math.sin(now * 2.4 + t.id);
  c.save();
  c.translate(tip[0], tip[1]);
  c.fillStyle = `rgba(255,220,90,${0.3 * gl})`;
  c.beginPath();
  c.arc(0, 0, 9, 0, 7);
  c.fill();
  c.fillStyle = '#ffd23f';
  c.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5,
      rr = k % 2 ? 2.4 : 5.6;
    c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  c.closePath();
  c.fill();
  c.restore();
}

function deerParts(h, phase) {
  const sw = phase ? Math.sin(phase) * 0.6 : 0,
    B = h.body,
    light = shade(B, 25),
    belly = '#efe6d6',
    hoof = [[0, 0.84, 1, 1, '#2b2118']],
    ant = '#d9c39a';
  const leg = (x0, y0, r) => ({
    b: [x0, y0, 0, x0 + 2.8, y0 + 2.8, 15],
    pv: [y0 + 1.4, 15],
    r,
    col: B,
    deco: { front: hoof, back: hoof, side: hoof },
    bot: '#2b2118',
  });
  return [
    leg(-4.6, 6, sw),
    leg(1.8, 6, -sw),
    leg(-4.6, -11, -sw),
    leg(1.8, -11, sw),
    {
      b: [-4.8, -13, 13.5, 4.8, 10, 24],
      col: B,
      top: light,
      deco: {
        side: [
          [0, 0.72, 1, 1, belly],
          [0.2, 0.15, 0.27, 0.3, belly],
          [0.45, 0.2, 0.52, 0.35, belly],
          [0.7, 0.12, 0.77, 0.27, belly],
        ],
        top: [
          [0.3, 0.2, 0.4, 0.3, belly],
          [0.6, 0.5, 0.7, 0.6, belly],
        ],
      },
    },
    { b: [-2.2, 6, 20, 2.2, 11, 32], col: B, deco: { front: [[0.2, 0, 0.8, 1, belly]] } },
    {
      b: [-2.8, 9, 29, 2.8, 19, 35],
      col: B,
      top: B,
      deco: {
        front: [
          [0.3, 0.55, 0.7, 1, '#1a1a1a'],
          [0.15, 0.15, 0.3, 0.4, '#111111'],
          [0.7, 0.15, 0.85, 0.4, '#111111'],
        ],
        side: [
          [0.12, 0.2, 0.25, 0.45, '#111111'],
          [0.8, 0.4, 1, 1, '#2b2118'],
        ],
      },
    },
    { b: [-4.8, 10, 33, -2.6, 12, 36.5], col: B },
    { b: [2.6, 10, 33, 4.8, 12, 36.5], col: B },
    { b: [-2.4, 11, 35, -1.4, 12, 44], col: ant },
    { b: [1.4, 11, 35, 2.4, 12, 44], col: ant },
    { b: [-5.2, 11, 40, -1.4, 12, 41], col: ant },
    { b: [1.4, 11, 40, 5.2, 12, 41], col: ant },
    { b: [-2.4, 11, 43, -0.4, 14, 44], col: ant },
    { b: [0.4, 11, 43, 2.4, 14, 44], col: ant },
    { b: [-1.3, -15, 20, 1.3, -12.5, 24], col: belly },
  ];
}

function snowLevel() {
  if (!WINTER) return 0;
  const T = Date.now() / 1000,
    blk = Math.floor(T / 240),
    f = T / 240 - blk,
    on = (b) => hh(b, 91) % 5 < 2;
  const a = on(blk) ? 1 : 0,
    edge = 12 / 240;
  let v = a;
  if (f < edge) v = (on(blk - 1) ? 1 : 0) * (1 - f / edge) + a * (f / edge);
  else if (f > 1 - edge) v = a * ((1 - f) / edge) + (on(blk + 1) ? 1 : 0) * (1 - (1 - f) / edge);
  return Math.max(0, Math.min(1, v));
}

const FLAKES = [];

let flakeT = 0;

function drawSnowfall() {
  const lv = snowLevel();
  if (lv <= 0.01 || view === 'map') return;
  // Auf der Glücksinsel schneit es nicht
  if (scene && !scene.sea && !scene.polar) return;
  const dt = Math.min(0.05, now - (flakeT || now));
  flakeT = now;
  const W2 = cv.width,
    H2 = cv.height,
    n = Math.round(lv * 260);
  while (FLAKES.length < n)
    FLAKES.push({
      x: Math.random(),
      y: Math.random(),
      s: 0.6 + Math.random() * 1.6,
      v: 0.05 + Math.random() * 0.08,
      p: Math.random() * 7,
    });
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const k = W2 / 1000;
  for (let i = 0; i < n; i++) {
    const f = FLAKES[i];
    f.y += f.v * dt * (0.8 + f.s * 0.4);
    f.x += Math.sin(now * 0.7 + f.p) * 0.0006 + 0.0004;
    if (f.y > 1.02) {
      f.y = -0.02;
      f.x = Math.random();
    }
    if (f.x > 1.02) f.x = -0.02;
    ctx.globalAlpha = 0.55 + 0.4 * (f.s / 2.2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(f.x * W2, f.y * H2, f.s * k * 1.6 + 0.6, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = `rgba(225,235,248,${0.12 * lv})`;
  ctx.fillRect(0, 0, W2, H2);
  ctx.restore();
}

function drawGreenhouse(c, D) {
  if (!WINTER) return;
  const X0 = (GH.x0 + 0.5) * TILE,
    X1 = (GH.x1 + 0.5) * TILE,
    Y0 = (GH.y0 + 0.5) * TILE,
    Y1 = (GH.y1 + 0.5) * TILE,
    inside = player.x > GH.x0 && player.x < GH.x1 + 1 && player.y > GH.y0 + 0.5 && player.y < GH.y1 + 0.5;
  const frame = '#c9d1da',
    post = (x, y, h) => {
      c.fillStyle = '#8f9aa3';
      c.fillRect(x - 2, y - h, 4, h);
      c.fillStyle = frame;
      c.fillRect(x - 2, y - h, 1.5, h);
    };
  // hintere Wand und Seiten
  D.push([
    GH.y0 + 0.6,
    () => {
      c.fillStyle = 'rgba(190,225,240,.35)';
      c.fillRect(X0, Y0 - 34, X1 - X0, 34);
      for (let x = X0; x <= X1; x += TILE * 2) post(x, Y0, 34);
      c.fillStyle = '#8f9aa3';
      c.fillRect(X0, Y0 - 36, X1 - X0, 3);
      c.fillStyle = '#f3f7fb';
      c.fillRect(X0, Y0 - 39, X1 - X0, 3);
    },
  ]);
  for (let y = GH.y0; y < GH.y1; y++)
    D.push([
      y + 0.95,
      () => {
        for (const x of [X0, X1]) {
          c.fillStyle = 'rgba(190,225,240,.3)';
          c.fillRect(x - 3, y * TILE + 16, 6, TILE);
          post(x, y * TILE + TILE + 16, 34);
        }
      },
    ]);
  // vordere Wand mit Tür
  D.push([
    GH.y1 + 0.55,
    () => {
      const Yb = Y1 + 4;
      for (let x = X0; x < X1; x += TILE) {
        const isDoor = GH.doors.some(
          ([dx, dy]) => dy === GH.y1 && x / TILE - 0.5 >= dx - 0.01 && x / TILE - 0.5 < dx + 0.99,
        );
        if (isDoor) {
          c.fillStyle = 'rgba(255,255,255,.06)';
          c.fillRect(x, Yb - 34, TILE, 34);
          c.strokeStyle = '#8f9aa3';
          c.lineWidth = 2;
          c.strokeRect(x + 1, Yb - 34, TILE - 2, 34);
          continue;
        }
        const g = c.createLinearGradient(x, Yb - 34, x + TILE, Yb);
        g.addColorStop(0, 'rgba(220,240,250,.55)');
        g.addColorStop(0.5, 'rgba(170,210,230,.32)');
        g.addColorStop(1, 'rgba(220,240,250,.5)');
        c.fillStyle = g;
        c.fillRect(x, Yb - 34, TILE, 34);
        c.strokeStyle = 'rgba(255,255,255,.7)';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x + 6, Yb - 30);
        c.lineTo(x + 14, Yb - 22);
        c.stroke();
        post(x, Yb, 34);
      }
      post(X1, Yb, 34);
      c.fillStyle = '#8f9aa3';
      c.fillRect(X0, Yb - 36, X1 - X0, 3);
      c.fillStyle = '#f3f7fb';
      c.fillRect(X0, Yb - 39, X1 - X0, 3.5);
      c.fillStyle = '#e8eef3';
      c.fillRect(X0, Yb - 1, X1 - X0, 3);
      c.fillStyle = '#2e7d4f';
      c.fillRect((GH.doors[0][0] + 0.5) * TILE - 6, Yb - 46, TILE * 2 + 12, 10);
      c.fillStyle = '#fff';
      c.font = 'bold 8px "Pixelify Sans", monospace';
      c.textAlign = 'center';
      c.fillText('GEWÄCHSHAUS', (GH.doors[0][0] + 1.5) * TILE, Yb - 38.5);
    },
  ]);
  // Glasdach (oben drauf, durchsichtig)
  D.push([
    99,
    () => {
      const a = inside ? 0.08 : 0.2;
      c.fillStyle = `rgba(200,232,245,${a})`;
      c.fillRect(X0, Y0 - 38, X1 - X0, Y1 - Y0 + 38);
      c.strokeStyle = `rgba(230,240,248,${inside ? 0.25 : 0.55})`;
      c.lineWidth = 1.4;
      for (let x = X0; x <= X1; x += TILE * 2) {
        c.beginPath();
        c.moveTo(x, Y0 - 38);
        c.lineTo(x, Y1 - 34);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(X0, (Y0 + Y1) / 2 - 36);
      c.lineTo(X1, (Y0 + Y1) / 2 - 36);
      c.stroke();
      if (!inside) {
        c.fillStyle = 'rgba(255,255,255,.22)';
        for (let x = X0 + 20; x < X1; x += TILE * 3) {
          c.beginPath();
          c.moveTo(x, Y0 - 30);
          c.lineTo(x + 18, Y0 - 30);
          c.lineTo(x - 6, Y1 - 40);
          c.lineTo(x - 24, Y1 - 40);
          c.closePath();
          c.fill();
        }
        c.fillStyle = 'rgba(243,247,251,.85)';
        for (let x = X0; x < X1; x += TILE * 2) {
          c.beginPath();
          c.ellipse(x + TILE, Y0 - 36, TILE * 0.8, 3, 0, 0, 7);
          c.fill();
        }
      }
    },
  ]);
}
