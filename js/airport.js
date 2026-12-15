// ================= Pausenhof, geheime Karte und geheimer Flughafen =================
// Wer im Gefängnis der Glücksinsel nach Ablauf der Zeit sitzen bleibt, darf auf den Pausenhof.
// Dort verrät ein Häftling, dass es draußen im Meer einen geheimen Flughafen gibt, und steckt einem
// seine Karte zu. Wer die Karte in der Hand hat und hüpft, landet am Flughafen.
// Der Flughafen steht auf keiner Karte. In der 3D-Sicht kann man dort in ein Flugzeug steigen
// (mit dem Flugcode, den nur der Server kennt). Das Fliegen selbst steht in flight.js.

const APW = 88,
  APH = 56,
  AP_K = 0.62; // wie hoch Gebäude in der normalen Sicht nach oben ragen
// Lage von Dorf, Insel und Flughafen in der gemeinsamen Flugwelt (in Kacheln)
const SKY = {
  vil: { x: 0, y: 0, w: MAP_W, h: MAP_H },
  isl: { x: 200, y: -30, w: ISW, h: ISH },
  ap: { x: 100, y: 70, w: APW, h: APH },
  x0: -90,
  y0: -130,
  x1: 450,
  y1: 230,
};

const AP = {
  map: null,
  G: null, // Boden 32 px pro Kachel
  FT: null, // Boden für die 3D-Sicht
  planes: [],
  crew: [],
  back: null,
  hold: false,
  SM: null,
  yard: null,
};

// Gebäude: k = Art, H = Höhe in Kacheln
const APB = [
  { k: 'term', x: 14, y: 38, w: 48, h: 6, H: 2.8, roof: '#5d646c' },
  { k: 'tower', x: 64, y: 38, w: 3, h: 3, H: 7.4, roof: '#e9ecef' },
  { k: 'hangar', x: 70, y: 38, w: 14, h: 8, H: 4.2, roof: '#9aa3ac' },
  { k: 'fire', x: 6, y: 39, w: 6, h: 4, H: 2.2, roof: '#6e2a24' },
  { k: 'tank', x: 1, y: 39, w: 3, h: 3, H: 2.3, roof: '#e7e7e2' },
  { k: 'tank', x: 1, y: 43, w: 3, h: 3, H: 2.3, roof: '#e7e7e2' },
];
const APBK = { fence: 1, term: 2, tower: 3, hangar: 4, tank: 5, fire: 6 };
// Parkpositionen: Mitte x und Nase bei y = 34.5, Nase nach Süden
const AP_STANDS = [15, 32.5, 45.5, 56.5, 68, 78.5];
const AP_ORDER = [4, 3, 5, 2, 1, 0]; // A380, 747, Concorde, Connie, DC-3, Cessna von West nach Ost
const AP_ARRIVE = [38.5, 36.6];

// ---------- Boden malen (Kachel-Einheiten) ----------
function paintAirGround(c) {
  const R = rng(4711);
  // Gras mit Mähstreifen
  c.fillStyle = '#6aa94a';
  c.fillRect(0, 0, APW, APH);
  for (let y = 0; y < APH; y += 3) {
    c.fillStyle = (y / 3) % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.035)';
    c.fillRect(0, y, APW, 3);
  }
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = R() < 0.5 ? 'rgba(40,80,30,.22)' : 'rgba(170,210,120,.2)';
    c.fillRect(R() * APW, R() * APH, 0.08 + R() * 0.1, 0.06);
  }
  const asph = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
    for (let i = 0; i < w * h * 3; i++) {
      c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.06)';
      c.fillRect(x + R() * w, y + R() * h, 0.06, 0.06);
    }
  };
  // Startbahn 09/27
  asph(5, 5.6, 78, 5.8, '#3a3e43');
  c.fillStyle = 'rgba(20,20,20,.35)';
  for (let i = 0; i < 40; i++) {
    const x = 9 + R() * 14 + (R() < 0.5 ? 0 : 52);
    c.fillRect(x, 7.3 + R() * 2.2, 1.5 + R() * 3, 0.07);
  }
  c.fillStyle = '#f2f2ee';
  c.fillRect(5, 5.85, 78, 0.12);
  c.fillRect(5, 11.03, 78, 0.12);
  for (let x = 14; x < 74; x += 2.6) c.fillRect(x, 8.44, 1.5, 0.12);
  for (const x0 of [5.6, 79.6])
    for (let k = 0; k < 8; k++) {
      const y = 6.3 + k * 0.6 + (k >= 4 ? 0.4 : 0);
      c.fillRect(x0, y, 2.4, 0.3);
    }
  for (const x of [17, 69]) {
    c.fillRect(x, 6.9, 2.6, 0.6);
    c.fillRect(x, 9.5, 2.6, 0.6);
  }
  for (const x of [22, 25, 61, 64]) {
    c.fillRect(x, 7.1, 1.4, 0.22);
    c.fillRect(x, 7.45, 1.4, 0.22);
    c.fillRect(x, 9.3, 1.4, 0.22);
    c.fillRect(x, 9.65, 1.4, 0.22);
  }
  c.save();
  c.font = 'bold 2.4px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.translate(11.4, 8.5);
  c.rotate(Math.PI / 2);
  c.fillText('09', 0, 0);
  c.restore();
  c.save();
  c.font = 'bold 2.4px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.translate(76.6, 8.5);
  c.rotate(-Math.PI / 2);
  c.fillText('27', 0, 0);
  c.restore();
  // Rollweg und Verbindungen
  asph(5, 13.4, 79, 2.8, '#44484d');
  for (const x of [10, 42, 76]) asph(x, 11.4, 2.6, 2.1, '#44484d');
  c.fillStyle = '#f0c419';
  c.fillRect(5, 14.74, 79, 0.1);
  for (const x of [10, 42, 76]) {
    c.fillRect(x + 1.25, 11.4, 0.1, 3.4);
    c.fillRect(x, 12.3, 2.6, 0.08);
    c.fillRect(x, 12.48, 2.6, 0.08);
    for (let k = 0; k < 4; k++) {
      c.fillRect(x + k * 0.7, 12.7, 0.4, 0.08);
      c.fillRect(x + k * 0.7, 12.88, 0.4, 0.08);
    }
  }
  // Vorfeld: Betonplatten
  c.fillStyle = '#bdb9b0';
  c.fillRect(5, 16.2, 79, 21.8);
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.08)';
    c.fillRect(5 + R() * 79, 16.2 + R() * 21.8, 0.12, 0.12);
  }
  c.strokeStyle = 'rgba(80,76,70,.35)';
  c.lineWidth = 0.05;
  for (let x = 5; x <= 84; x += 2.5) {
    c.beginPath();
    c.moveTo(x, 16.2);
    c.lineTo(x, 38);
    c.stroke();
  }
  for (let y = 16.2; y <= 38; y += 2.5) {
    c.beginPath();
    c.moveTo(5, y);
    c.lineTo(84, y);
    c.stroke();
  }
  for (let i = 0; i < 26; i++) {
    c.fillStyle = 'rgba(40,30,20,.12)';
    c.beginPath();
    c.ellipse(6 + R() * 76, 18 + R() * 18, 0.4 + R() * 0.9, 0.25 + R() * 0.5, R() * 3, 0, 7);
    c.fill();
  }
  // Markierungen der Parkpositionen
  AP_STANDS.forEach((x, i) => {
    const sp = PLANES[AP_ORDER[i]],
      half = Math.max(2.6, (sp.wing[sp.wing.length - 1][1] || 3) + 0.8);
    c.fillStyle = '#f0c419';
    c.fillRect(x - 0.05, 16.2, 0.1, 18.4);
    c.fillRect(x - 1, 34.55, 2, 0.14);
    c.strokeStyle = '#d23a32';
    c.lineWidth = 0.12;
    c.setLineDash([0.6, 0.4]);
    c.strokeRect(x - half, 34.5 - sp.L - 0.8, half * 2, sp.L + 1.6);
    c.setLineDash([]);
    c.fillStyle = '#f0c419';
    c.font = 'bold 1.1px sans-serif';
    c.textAlign = 'center';
    c.fillText('A' + (i + 1), x + 1.4, 36.6);
  });
  // Straße vor dem Terminal (Luftseite) und Landseite
  asph(5, 36, 79, 2, '#55595e');
  c.fillStyle = '#f2f2ee';
  for (let x = 6; x < 84; x += 2) c.fillRect(x, 36.95, 1, 0.08);
  c.fillStyle = '#cfccc4';
  c.fillRect(1, 44, 86, 2.6);
  c.fillStyle = 'rgba(0,0,0,.08)';
  for (let x = 1; x < 87; x += 1) c.fillRect(x, 44, 0.04, 2.6);
  asph(1, 46.6, 86, 3.2, '#4b4f54');
  c.fillStyle = '#f2f2ee';
  for (let x = 2; x < 86; x += 2.2) c.fillRect(x, 48.15, 1.1, 0.1);
  asph(14, 50.4, 48, 4.4, '#5a5e63');
  c.fillStyle = '#f2f2ee';
  for (let x = 14; x <= 62; x += 1.6) {
    c.fillRect(x, 50.4, 0.07, 1.8);
    c.fillRect(x, 53, 0.07, 1.8);
  }
  // Flächen bei Hangar, Tower, Feuerwehr und Tanks
  c.fillStyle = '#b3afa6';
  c.fillRect(63, 37.9, 22, 8.4);
  c.fillRect(0.6, 38.4, 12, 7.8);
  // Lichter am Rand der Startbahn
  c.fillStyle = '#fff6c8';
  for (let x = 5.5; x < 83; x += 3) {
    c.fillRect(x, 5.5, 0.18, 0.18);
    c.fillRect(x, 11.3, 0.18, 0.18);
  }
  c.fillStyle = '#6fd36a';
  for (let y = 5.9; y < 11.4; y += 0.7) c.fillRect(4.6, y, 0.18, 0.18);
  c.fillStyle = '#e04a3a';
  for (let y = 5.9; y < 11.4; y += 0.7) c.fillRect(83.2, y, 0.18, 0.18);
  c.fillStyle = '#5aa7e8';
  for (let x = 5.5; x < 84; x += 4) {
    c.fillRect(x, 13.25, 0.15, 0.15);
    c.fillRect(x, 16.15, 0.15, 0.15);
  }
}

function airGround() {
  if (AP.G) return AP.G;
  const g = document.createElement('canvas');
  g.width = APW * TILE;
  g.height = APH * TILE;
  const c = g.getContext('2d');
  c.scale(TILE, TILE);
  paintAirGround(c);
  AP.G = g;
  // für die 3D-Sicht: 16 Punkte pro Kachel
  const s = document.createElement('canvas'),
    FS = 16;
  s.width = APW * FS;
  s.height = APH * FS;
  const sc = s.getContext('2d');
  sc.imageSmoothingEnabled = true;
  sc.drawImage(g, 0, 0, s.width, s.height);
  AP.FT = new Uint32Array(sc.getImageData(0, 0, s.width, s.height).data.buffer);
  AP.FTS = FS;
  AP.FTW = s.width;
  return g;
}

// ---------- Karte des Flughafens ----------
function apPlaneSpots() {
  return AP_ORDER.map((mi, i) => {
    const sp = PLANES[mi],
      x = AP_STANDS[i],
      y = 34.5 - sp.L / 2 - 0.1,
      a = Math.PI / 2,
      d = doorInfo(sp),
      ca = Math.cos(a),
      sa = Math.sin(a),
      // Modell -> Welt: vorn (ca, sa), rechts (-sa, ca)
      W2 = (mx, my) => [x + ca * mx - sa * my, y + sa * mx + ca * my];
    const [ix, iy] = W2(d.x, -(d.hw + d.len + 0.55));
    return {
      mi,
      x,
      y,
      a,
      ix,
      iy,
      W: planeXform(mi, x, y, 0, a, sp.pitch || 0, 0, null, parkedMesh(mi)),
      W2,
    };
  });
}

function buildAirport() {
  const N = APW * APH,
    m = {
      w: APW,
      h: APH,
      S: new Uint8Array(N),
      T: new Uint8Array(N).fill(9),
      K: new Uint8Array(N),
      H3: new Float32Array(N),
      BK: new Uint8Array(N),
      OI: new Int16Array(N).fill(-1),
      AOM: new Uint8Array(N),
      FC: [],
      objs: [],
      labels: [],
      open: 1,
      airport: 1,
    };
  const g = rgb('#8c8c8c');
  for (let i = 0; i < N; i++) m.FC[i] = g;
  const put = (x, y, w, h, kind, H) => {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) {
        const t = j * APW + i;
        m.K[t] = 30;
        m.H3[t] = H;
        m.BK[t] = APBK[kind];
        m.S[t] = 1;
      }
  };
  put(0, 0, APW, 1, 'fence', 1.15);
  put(0, APH - 1, APW, 1, 'fence', 1.15);
  put(0, 0, 1, APH, 'fence', 1.15);
  put(APW - 1, 0, 1, APH, 'fence', 1.15);
  for (const b of APB) put(b.x, b.y, b.w, b.h, b.k, b.H);
  aoMask(m.K, APW, APH, (t) => m.H3[t] >= 1.5, m.AOM);
  airGround();
  m.FT = AP.FT;
  m.FTS = AP.FTS;
  m.FTW = AP.FTW;
  m.wall3 = apWall3;
  m.top3 = apTop3;
  m.mesh3 = apMesh3;
  m.add3 = apAdd3;
  m.ground = apGroundDraw;
  m.extraD = apExtraD;
  // Flugzeuge: Rumpf und Triebwerke sind fest, unter den Flügeln kann man durchlaufen
  AP.planes = apPlaneSpots();
  for (const p of AP.planes) {
    const sp = PLANES[p.mi];
    for (let s = 0.02; s <= 0.99; s += 0.25 / sp.L) {
      const f = fuseAt(sp, s);
      for (let yy = -f.hw; yy <= f.hw; yy += 0.25) {
        const [wx, wy] = p.W2(f.x, yy);
        const t = Math.floor(wy) * APW + Math.floor(wx);
        if (t >= 0 && t < N) m.S[t] = 1;
      }
    }
    for (const e of sp.eng || [])
      if (sp.gear + sp.R * sp.H + e.z - e.r < 1.1)
        for (let xx = e.x - e.l; xx <= e.x; xx += 0.25) {
          const [wx, wy] = p.W2(xx, e.y);
          m.S[Math.floor(wy) * APW + Math.floor(wx)] = 1;
        }
    for (const [nx, ny, len, w] of sp.nacelles || [])
      for (let xx = nx - len; xx <= nx; xx += 0.25)
        for (const yy of [ny - w / 2, ny, ny + w / 2]) {
          const [wx, wy] = p.W2(xx, yy);
          m.S[Math.floor(wy) * APW + Math.floor(wx)] = 1;
        }
    const img = parkedPlaneImg(p.mi, p.a);
    m.objs.push({
      k: 'applane',
      x: Math.floor(p.x + img.x0),
      y: Math.floor(p.y),
      w: Math.ceil(img.w),
      h: Math.ceil(34.6 - Math.floor(p.y)),
      draw: (c) => {
        c.drawImage(img.cv, (p.x + img.x0) * TILE, (p.y + img.y0) * TILE, img.w * TILE, img.h * TILE);
      },
    });
    m.objs.push({
      k: 'apstair',
      x: Math.floor(p.ix),
      y: Math.floor(p.iy),
      w: 1,
      h: 1,
      ix: p.ix,
      iy: p.iy,
      r: 1.5,
      get txt() {
        return apStairText(p);
      },
      act: () => apPlaneAct(p),
      draw: () => {},
    });
  }
  // Gebäude
  for (const b of APB)
    m.objs.push({
      k: 'apb',
      x: b.x,
      y: b.y,
      w: b.w,
      h: b.h,
      draw: (c) => drawApBld(c, b),
    });
  // Bäume an der Landseite und am Zaun
  const R = rng(99);
  const trees = [];
  for (let x = 3; x < 86; x += 3.2 + R() * 1.2) trees.push([x, 55 - 0.4 - R() * 0.4]);
  for (let y = 18; y < 36; y += 3.5) trees.push([2.1, y + R()]);
  for (let x = 64; x < 86; x += 4) trees.push([x, 52 + R() * 2]);
  for (const [x, y] of trees) {
    const tx = Math.floor(x),
      ty = Math.floor(y);
    if (m.S[ty * APW + tx]) continue;
    m.S[ty * APW + tx] = 1;
    const v = (R() * 3) | 0;
    m.objs.push({ k: 'aptree', x: tx, y: ty, w: 1, h: 1, tx: x, ty: y, v, draw: (c, o) => drawApTree(c, o) });
  }
  AP.trees = m.objs.filter((o) => o.k === 'aptree');
  // Windsack, Gepäckwagen, Tankwagen
  m.objs.push({ k: 'apsock', x: 85, y: 12, w: 1, h: 1, draw: (c) => drawApSock(c, 85.5, 12.8) });
  m.S[12 * APW + 85] = 1;
  AP.props = [
    { k: 'tug', x: 27.6, y: 33.2, a: 0 },
    { k: 'fuel', x: 38.2, y: 22.5, a: -Math.PI / 2 },
    { k: 'tug', x: 51.2, y: 32.6, a: Math.PI },
    { k: 'tug', x: 62.4, y: 33.4, a: 0 },
  ];
  for (const pr of AP.props) {
    const len = pr.k === 'fuel' ? 3 : 3.6;
    for (let s = -len / 2; s <= len / 2; s += 0.5) {
      const xx = pr.x + Math.cos(pr.a) * s,
        yy = pr.y + Math.sin(pr.a) * s;
      m.S[Math.floor(yy) * APW + Math.floor(xx)] = 1;
    }
    m.objs.push({ k: 'approp', x: Math.floor(pr.x), y: Math.floor(pr.y), w: 1, h: 1, draw: (c) => drawApProp(c, pr) });
  }
  // Ausgang durchs Terminal und Abflugtafel
  m.objs.push({
    k: 'apexit',
    x: 38,
    y: 37,
    w: 1,
    h: 1,
    ix: 38.5,
    iy: 37.4,
    r: 1.3,
    txt: 'Flughafen verlassen',
    act: leaveAirport,
    draw: () => {},
  });
  m.objs.push({
    k: 'apinfo',
    x: 30,
    y: 37,
    w: 1,
    h: 1,
    ix: 30.5,
    iy: 37.4,
    r: 1.2,
    txt: 'Abflugtafel: welche Flugzeuge gibt es?',
    act: apInfoBoard,
    draw: (c) => drawApBoard(c, 30.5, 37.9),
  });
  // Bodenpersonal
  AP.crew = [
    { x: 24, y: 30, tx: 24, ty: 30, look: apCrewLook(0), ph: 0, w: 0 },
    { x: 50, y: 24, tx: 50, ty: 24, look: apCrewLook(1), ph: 0, w: 1 },
    { x: 66, y: 31, tx: 66, ty: 31, look: apCrewLook(2), ph: 0, w: 2 },
  ];
  return m;
}

function apCrewLook(i) {
  return {
    skin: ['#e8b98f', '#a8754a', '#f1cfb0'][i],
    hair: ['#2a1d14', '#121212', '#c9a15b'][i],
    shirt: '#ff8c1a',
    pants: '#2d3640',
    shoes: '#222222',
    hs: i,
    cl: 0,
    eye: '#4a2e1a',
    g: i === 1 ? 'f' : 'm',
  };
}

function apMap() {
  if (!AP.map) AP.map = buildAirport();
  return AP.map;
}

// ---------- Hin und zurück ----------
function enterAirport() {
  const fromIsl = !!(scene && scene.island);
  AP.back = { isl: fromIsl, x: player.x, y: player.y };
  if (fromIsl && ISL.job) islJobEnd('Du bist weggezaubert worden. Der Auftrag ist abgebrochen.');
  if (player.mount) dismount();
  player.sit = null;
  player.work = null;
  player.jz = 0;
  AP.hold = false;
  scene = {
    shop: true,
    label: 'Geheimer Flughafen',
    house: { n: 0 },
    floor: 'ap',
    map: apMap(),
    outX: fromIsl ? 34.5 : player.x,
    outY: fromIsl ? 8.9 : player.y,
    nomap: 1,
    airport: 1,
  };
  player.x = AP_ARRIVE[0];
  player.y = AP_ARRIVE[1];
  player.face = 'up';
  player.ang = player.rang = -Math.PI / 2;
  renderHUD();
  moment('airport1', 'Den geheimen Flughafen gefunden!', 'coin');
  toast(
    '<b>Der geheime Flughafen!</b> Auf keiner Karte zu finden. Einsteigen kannst du nur in der <b>3D-Sicht</b> (Taste V): geh zur Treppe eines Flugzeugs und drück E.',
    8000,
  );
}

function leaveAirport() {
  const b = AP.back || { isl: false, x: 34.5, y: 8.9 };
  if (b.isl) {
    islScene();
    player.x = b.x;
    player.y = b.y;
  } else {
    scene = null;
    player.x = b.x;
    player.y = b.y;
  }
  if (blocked(player.x, player.y)) unstick();
  player.face = 'down';
  player.ang = player.rang = Math.PI / 2;
  toast('Du gehst durch das Terminal hinaus … und stehst wieder da, wo du losgehüpft bist.', 4000);
}

// Bei Bedarf ein freies Plätzchen in der Nähe suchen
function unstick() {
  for (let r = 0.3; r < 8; r += 0.3)
    for (let a = 0; a < 6.28; a += 0.35) {
      const nx = player.x + Math.cos(a) * r,
        ny = player.y + Math.sin(a) * r;
      if (!blocked(nx, ny)) {
        player.x = nx;
        player.y = ny;
        return;
      }
    }
}

// ---------- Einsteigen ----------
// Wer gerade an dieser Position als Pilot wartet (Mitspieler im Cockpit, noch am Boden)
function apBoarding(mi) {
  const L = [];
  for (const o of others.values())
    if (o.fl && o.fl.st === 0 && o.fl.m === mi && !o.fp && o.uid) L.push(o);
  return L;
}

function apPaxOf(uid) {
  let n = 0;
  for (const o of others.values()) if (o.fp === uid) n++;
  return n;
}

function apStairText(p) {
  const sp = PLANES[p.mi],
    b = apBoarding(p.mi);
  if (view !== '3d') return `${sp.n}: einsteigen nur in der 3D-Sicht (V)`;
  if (b.length) return `${sp.n}: ${b[0].nm || 'Jemand'} sitzt im Cockpit`;
  return `In die ${sp.n} einsteigen`;
}

function planeCard(sp) {
  return `<div class="planecard"><b>${sp.n}</b>, ${sp.nick}<br>${sp.desc}<br><span class="keys">Plätze: ${sp.seats} · Tempo: ${'✈'.repeat(Math.max(1, Math.round(sp.speed / 6)))}</span></div>`;
}

function apPlaneAct(p) {
  const sp = PLANES[p.mi];
  if (FLY.on) return;
  if (view !== '3d') {
    openModal(
      `<h2>✈️ ${sp.n}</h2>${planeCard(sp)}<p>Einsteigen kannst du nur in der <b>3D-Sicht</b>. Drück <b>V</b> (oder oben auf <b>3D</b>), geh die Treppe hoch und drück <b>E</b>.</p><div class="actions"><button class="go" id="cls">Alles klar</button></div>`,
    );
    $('cls').onclick = closeModal;
    return;
  }
  const b = apBoarding(p.mi);
  let html = `<h2>✈️ ${sp.n}</h2>${planeCard(sp)}`;
  if (b.length)
    html += `<p>Im Cockpit ${b.length === 1 ? 'sitzt' : 'sitzen'} schon ${b.map((o) => '<b>' + esc(o.nm || 'Jemand') + '</b>').join(' und ')}. Du kannst mitfliegen, auch ohne den Code.</p>`;
  else
    html += `<p>Die Tür zum Cockpit hat ein Zahlenschloss. Nur wer den <b>Flugcode</b> kennt, darf fliegen.</p>`;
  html += '<div class="actions">';
  b.forEach((o, i) => {
    const full = apPaxOf(o.uid) >= sp.seats;
    html += `<button class="go" id="pax${i}" ${full ? 'disabled' : ''}>${full ? 'Voll: ' : 'Bei '}${esc(o.nm || 'Jemand')} mitfliegen</button>`;
  });
  html += `<button ${b.length ? '' : 'class="go"'} id="pilot">Selbst fliegen (Code)</button><button id="cls">Lieber nicht</button></div>`;
  openModal(html);
  $('cls').onclick = closeModal;
  $('pilot').onclick = () => apAskCode(p);
  b.forEach((o, i) => {
    const el = $('pax' + i);
    if (el) el.onclick = () => flyJoinAsPax(o, p);
  });
}

let apCodeBusy = false;
function apAskCode(p) {
  const sp = PLANES[p.mi];
  openModal(
    `<h2>🔒 Cockpit der ${sp.n}</h2><p>Gib den Flugcode ein.</p><div class="codebox"><input id="hcode" type="password" autocomplete="off" maxlength="40" placeholder="Code"><button class="go" id="hok">Einsteigen</button><button id="cls">Abbrechen</button></div>`,
  );
  bindCode(async (code, ci) => {
    if (apCodeBusy || !code) return;
    if (!(window.dorfServer && window.dorfServer.checkFlightCode))
      return toast('Fliegen geht nur, wenn das Spiel mit dem Dorf-Server verbunden ist.');
    apCodeBusy = true;
    let r = null;
    try {
      r = await window.dorfServer.checkFlightCode(code);
    } catch (e) {
      r = { ok: false, error: 'Keine Verbindung zum Server.' };
    }
    apCodeBusy = false;
    if (!r.ok) return toast(esc(r.error || 'Das hat nicht geklappt.'), 4000);
    if (!r.valid) {
      ci.value = '';
      return toast('🔒 Falscher Code. Die Cockpittür bleibt zu.', 3000);
    }
    modalClosable = true;
    closeModal();
    flyStartPilot(p.mi);
  });
}

function apInfoBoard() {
  let html = '<h2>🛫 Abflüge</h2><p>Am geheimen Flughafen stehen sechs berühmte Flugzeuge:</p>';
  for (const mi of AP_ORDER) html += planeCard(PLANES[mi]);
  html +=
    '<p class="keys">Einsteigen: in der 3D-Sicht zur Treppe gehen und E drücken. Fliegen: WASD lenken, R steigen, E sinken, L zurück zum Flughafen, N Absturz.</p><div class="actions"><button class="go" id="cls">Danke</button></div>';
  openModal(html);
  $('cls').onclick = closeModal;
}

// ---------- jede Runde ----------
function airportTick(dt) {
  if (CRIME.stay > 0) {
    CRIME.stay -= dt;
    if (CRIME.stay <= 0) jailYardCall();
  }
  if (scene && scene.yard) yardTick(dt);
  if (!(scene && scene.airport)) return;
  for (const p of AP.crew) {
    const dx = p.tx - p.x,
      dy = p.ty - p.y,
      d = Math.hypot(dx, dy);
    if (p.w > 0) {
      p.w -= dt;
      p.mv = false;
      continue;
    }
    if (d < 0.1) {
      p.w = 1 + Math.random() * 3;
      for (let k = 0; k < 10; k++) {
        const nx = 8 + Math.random() * 74,
          ny = 17 + Math.random() * 18;
        if (!blocked(nx, ny, AP.map)) {
          p.tx = nx;
          p.ty = ny;
          break;
        }
      }
      continue;
    }
    const sp = Math.min(d, 1.6 * dt),
      nx = p.x + (dx / d) * sp,
      ny = p.y + (dy / d) * sp;
    if (blocked(nx, ny, AP.map)) {
      p.tx = p.x;
      p.ty = p.y;
      continue;
    }
    p.x = nx;
    p.y = ny;
    p.a = Math.atan2(dy, dx);
    p.mv = true;
    p.ph = (p.ph || 0) + dt * 10;
  }
}

// ---------- normale Sicht ----------
function apGroundDraw(c, cx, cy, vw, vh) {
  const g = airGround(),
    x0 = Math.max(0, cx),
    y0 = Math.max(0, cy),
    x1 = Math.min(APW * TILE, cx + vw),
    y1 = Math.min(APH * TILE, cy + vh);
  c.fillStyle = '#5f9b42';
  c.fillRect(cx, cy, vw, vh);
  if (x1 > x0 && y1 > y0) {
    c.imageSmoothingEnabled = false;
    c.drawImage(g, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  }
  // Startbahnlichter leuchten nachts
  const n = night();
  if (n > 0.1) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = `rgba(255,240,190,${n * 0.5})`;
    for (let x = 5.5; x < 83; x += 3)
      for (const y of [5.6, 11.4]) {
        c.beginPath();
        c.arc(x * TILE, y * TILE, 6, 0, 7);
        c.fill();
      }
    c.restore();
  }
}

function apExtraD(c, D) {
  for (const p of AP.crew)
    D.push([
      p.y,
      () => drawPerson(c, p.x * TILE, p.y * TILE, p.look, 'down', p.mv ? p.ph : 0, { ang: p.a ?? Math.PI / 2 }),
    ]);
  // Wer gerade im Cockpit wartet: Schild über dem Flugzeug
  for (const p of AP.planes) {
    const b = apBoarding(p.mi);
    if (!b.length) continue;
    D.push([
      99,
      () => {
        const X = p.ix * TILE,
          Y = (p.iy - 2.2) * TILE + Math.sin(now * 3) * 3;
        nameTag(c, X, Y, `✈ ${b[0].nm || 'Jemand'} wartet: einsteigen!`);
      },
    ]);
  }
}

function drawApTree(c, o) {
  const X = o.tx * TILE,
    Y = o.ty * TILE,
    cols = [
      ['#2f6b2c', '#3f8a37', '#5aa84a'],
      ['#2a5f34', '#357a3f', '#4f9a52'],
      ['#3b6b23', '#4f8a2c', '#6fa83c'],
    ][o.v];
  c.fillStyle = 'rgba(0,0,0,.22)';
  c.beginPath();
  c.ellipse(X + 6, Y + 2, 20, 8, 0, 0, 7);
  c.fill();
  c.fillStyle = '#6b4a2e';
  c.fillRect(X - 3, Y - 14, 6, 16);
  for (let k = 0; k < 3; k++) {
    c.fillStyle = cols[k];
    c.beginPath();
    c.arc(X - 2 + k * 1.5, Y - 30 - k * 5, 20 - k * 5, 0, 7);
    c.fill();
  }
}

function drawApSock(c, x, y) {
  const X = x * TILE,
    Y = y * TILE,
    sw = Math.sin(now * 2.3) * 0.12;
  c.fillStyle = 'rgba(0,0,0,.2)';
  c.beginPath();
  c.ellipse(X, Y, 6, 3, 0, 0, 7);
  c.fill();
  c.fillStyle = '#9aa0a6';
  c.fillRect(X - 1.5, Y - 64, 3, 64);
  c.save();
  c.translate(X, Y - 60);
  c.rotate(0.25 + sw);
  for (let k = 0; k < 5; k++) {
    c.fillStyle = k % 2 ? '#ffffff' : '#ff6a13';
    const w = 10 - k * 1.3;
    c.fillRect(k * 7, -w / 2, 7.4, w);
  }
  c.restore();
}

function drawApProp(c, pr) {
  c.save();
  c.translate(pr.x * TILE, pr.y * TILE);
  c.rotate(pr.a);
  c.fillStyle = 'rgba(0,0,0,.22)';
  c.fillRect(-50, -10, 100, 22);
  if (pr.k === 'fuel') {
    c.fillStyle = '#e3e5e8';
    c.fillRect(-46, -14, 66, 28);
    c.fillStyle = '#c9ccd0';
    c.fillRect(-46, -14, 66, 5);
    c.fillStyle = '#d63a2e';
    c.fillRect(-46, -2, 66, 4);
    c.fillStyle = '#2f6fb0';
    c.fillRect(22, -13, 24, 26);
    c.fillStyle = '#9fd2f0';
    c.fillRect(38, -10, 6, 20);
  } else {
    c.fillStyle = '#f2c230';
    c.fillRect(20, -9, 24, 18);
    c.fillStyle = '#2b2b2b';
    c.fillRect(28, -7, 10, 14);
    for (let k = 0; k < 2; k++) {
      const x0 = -14 - k * 32;
      c.fillStyle = '#7d858d';
      c.fillRect(x0, -11, 28, 22);
      c.fillStyle = ['#c0392b', '#2f6fb0', '#3f8a37', '#8e5bd6'][((pr.x | 0) + k) % 4];
      c.fillRect(x0 + 3, -8, 22, 16);
    }
  }
  c.restore();
}

function drawApBoard(c, x, y) {
  const X = x * TILE,
    Y = y * TILE;
  c.fillStyle = '#2b2f35';
  c.fillRect(X - 18, Y - 44, 36, 26);
  c.fillStyle = '#11151a';
  c.fillRect(X - 16, Y - 42, 32, 22);
  c.fillStyle = '#ffcf3f';
  for (let k = 0; k < 4; k++) c.fillRect(X - 14, Y - 39 + k * 5, 12 + ((k * 7) % 12), 2);
  c.fillStyle = '#6b7178';
  c.fillRect(X - 2, Y - 18, 4, 18);
}

function drawApBld(c, b) {
  const T = TILE,
    X = b.x * T,
    Y = b.y * T,
    W = b.w * T,
    Hh = b.h * T,
    Z = b.H * AP_K * T,
    nt = night();
  c.fillStyle = 'rgba(0,0,0,.25)';
  c.fillRect(X + 6, Y + Hh - 4, W, 10);
  if (b.k === 'tower') {
    const cx = X + W / 2,
      sw = T * 1.4;
    c.fillStyle = '#d9dcd8';
    c.fillRect(cx - sw / 2, Y + Hh - Z, sw, Z);
    c.fillStyle = 'rgba(0,0,0,.08)';
    c.fillRect(cx - sw / 2, Y + Hh - Z, sw * 0.35, Z);
    const top = Y + Hh - Z,
      R0 = T * 1.9;
    c.fillStyle = '#3b4a52';
    c.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      c.lineTo(cx + Math.cos(a) * R0, top - 10 + Math.sin(a) * R0 * 0.55);
    }
    c.closePath();
    c.fill();
    c.fillStyle = nt > 0.2 ? '#ffd27a' : '#7fb3c4';
    c.fillRect(cx - R0 * 0.92, top - 18, R0 * 1.84, 14);
    c.fillStyle = '#2a3339';
    for (let k = 0; k < 6; k++) c.fillRect(cx - R0 * 0.92 + k * ((R0 * 1.84) / 5), top - 18, 2, 14);
    c.fillStyle = '#eef0f2';
    c.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      c.lineTo(cx + Math.cos(a) * R0 * 1.05, top - 22 + Math.sin(a) * R0 * 0.55);
    }
    c.closePath();
    c.fill();
    c.fillStyle = '#c9312f';
    c.fillRect(cx - 1.5, top - 44, 3, 22);
    c.fillStyle = Math.sin(now * 3) > 0 ? '#ff4d4d' : '#7a1f1f';
    c.beginPath();
    c.arc(cx, top - 45, 3, 0, 7);
    c.fill();
    return;
  }
  if (b.k === 'tank') {
    const cx = X + W / 2,
      r = W / 2;
    c.fillStyle = '#d5d6d0';
    c.fillRect(cx - r, Y + Hh / 2 - Z, r * 2, Z);
    c.fillStyle = 'rgba(0,0,0,.07)';
    c.fillRect(cx + r * 0.3, Y + Hh / 2 - Z, r * 0.7, Z);
    c.fillStyle = '#c9312f';
    c.fillRect(cx - r, Y + Hh / 2 - Z * 0.55, r * 2, 5);
    c.fillStyle = '#ecece7';
    c.beginPath();
    c.ellipse(cx, Y + Hh / 2 - Z, r, r * 0.6, 0, 0, 7);
    c.fill();
    c.strokeStyle = '#b9bab4';
    c.lineWidth = 2;
    c.stroke();
    return;
  }
  // Vorderwand (Süden, Landseite)
  const fy = Y + Hh - Z;
  if (b.k === 'term') {
    c.fillStyle = '#e8eaec';
    c.fillRect(X, fy, W, Z);
    const g = c.createLinearGradient(0, fy, 0, fy + Z);
    g.addColorStop(0, nt > 0.25 ? '#ffd890' : '#a9cfe6');
    g.addColorStop(1, nt > 0.25 ? '#e9a95a' : '#5f8fb0');
    c.fillStyle = g;
    c.fillRect(X + 4, fy + 8, W - 8, Z - 14);
    c.fillStyle = '#4a545e';
    for (let x = X + 4; x < X + W - 4; x += 16) c.fillRect(x, fy + 8, 2, Z - 14);
    c.fillRect(X + 4, fy + 8 + (Z - 14) / 2, W - 8, 2);
    c.fillStyle = '#2f6fb0';
    c.fillRect(X, fy, W, 6);
    // Eingang mit Vordach
    for (const ex of [X + W * 0.25, X + W * 0.5, X + W * 0.75]) {
      c.fillStyle = '#3a4048';
      c.fillRect(ex - 18, fy + Z - 26, 36, 26);
      c.fillStyle = 'rgba(160,210,240,.7)';
      c.fillRect(ex - 15, fy + Z - 23, 13, 23);
      c.fillRect(ex + 2, fy + Z - 23, 13, 23);
      c.fillStyle = '#d8dcdf';
      c.fillRect(ex - 28, fy + Z - 32, 56, 6);
    }
  } else if (b.k === 'hangar') {
    c.fillStyle = '#b9c1c9';
    c.fillRect(X, fy, W, Z);
    c.fillStyle = 'rgba(0,0,0,.07)';
    for (let x = X; x < X + W; x += 6) c.fillRect(x, fy, 2, Z);
    c.fillStyle = '#7d868f';
    c.fillRect(X + W - 50, fy + Z - 30, 22, 30);
  } else if (b.k === 'fire') {
    c.fillStyle = '#b8473a';
    c.fillRect(X, fy, W, Z);
    c.fillStyle = 'rgba(255,255,255,.12)';
    for (let y = fy + 4; y < fy + Z; y += 6) c.fillRect(X, y, W, 1);
    c.fillStyle = '#ffd27a';
    c.fillRect(X + 10, fy + 10, 18, 10);
    c.fillRect(X + W - 28, fy + 10, 18, 10);
  }
  // Dach: bleibt innerhalb der Grundfläche, damit es nichts davor verdeckt
  const ry = Y,
    rh = Hh - Z;
  if (b.k === 'hangar') {
    const g = c.createLinearGradient(X, 0, X + W, 0);
    g.addColorStop(0, '#7f8993');
    g.addColorStop(0.5, '#c3cad1');
    g.addColorStop(1, '#8a949e');
    c.fillStyle = g;
    c.fillRect(X, ry, W, rh);
    c.fillStyle = 'rgba(0,0,0,.08)';
    for (let x = X; x < X + W; x += 5) c.fillRect(x, ry, 1.5, rh);
  } else {
    c.fillStyle = b.roof;
    c.fillRect(X, ry, W, rh);
    c.strokeStyle = 'rgba(255,255,255,.25)';
    c.lineWidth = 3;
    c.strokeRect(X + 1.5, ry + 1.5, W - 3, rh - 3);
  }
  if (b.k === 'term') {
    c.fillStyle = 'rgba(160,210,240,.55)';
    for (let x = X + 40; x < X + W - 40; x += 90) c.fillRect(x, ry + 22, 50, rh - 44);
    c.fillStyle = '#8c949c';
    for (let x = X + 20; x < X + W - 20; x += 140) c.fillRect(x, ry + 10, 22, 14);
    c.font = 'bold 20px "Nunito", sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#fff8e6';
    c.fillText('GEHEIMER FLUGHAFEN', X + W / 2, ry + rh / 2 + 7);
  }
  if (b.k === 'fire') {
    c.fillStyle = '#fff8e6';
    c.font = 'bold 12px "Nunito", sans-serif';
    c.textAlign = 'center';
    c.fillText('FEUERWEHR', X + W / 2, ry + rh / 2 + 4);
  }
}

// ---------- 3D-Sicht ----------
function apWall3(ti, face, wc, u, v) {
  const k = AP.map.BK[ti],
    nt = night();
  let r = 128,
    g = 128,
    b = 128;
  if (k === 1) {
    const mesh = (wc * 6) % 1 < 0.14 || (v * 7) % 1 < 0.14,
      post = (wc / 3) % 1 < 0.03;
    if (v > 1.05 || post) (r = 150), (g = 156), (b = 160);
    else if (mesh) (r = 128), (g = 134), (b = 138);
    else (r = 104), (g = 150), (b = 84);
  } else if (k === 2) {
    if (v < 0.22) (r = 150), (g = 150), (b = 146);
    else if (v > 2.45) {
      if (v < 2.62) (r = 47), (g = 111), (b = 176);
      else (r = 232), (g = 236), (b = 240);
    } else {
      const fr = (wc * 2) % 1 < 0.07 || Math.abs(v - 1.35) < 0.05;
      if (fr) (r = 70), (g = 78), (b = 86);
      else if (nt > 0.25) {
        const w = Math.min(1, (nt - 0.25) * 3);
        r = 120 + 130 * w;
        g = 160 + 50 * w;
        b = 190 - 60 * w;
      } else {
        const t = (v - 0.22) / 2.23,
          sh = 0.08 * Math.sin(wc * 1.3 + v * 2);
        r = 150 - 70 * t + 30 * sh;
        g = 196 - 70 * t + 30 * sh;
        b = 226 - 60 * t + 30 * sh;
      }
    }
  } else if (k === 3) {
    if (v > 7.05) (r = 236), (g = 238), (b = 240);
    else if (v > 6.1) {
      const fr = (wc * 3) % 1 < 0.08;
      if (fr) (r = 40), (g = 50), (b = 56);
      else if (nt > 0.25) (r = 255), (g = 214), (b = 140);
      else (r = 70), (g = 130), (b = 150);
    } else {
      const gr = (wc * 2) % 1 < 0.05 ? 0.85 : 1;
      r = 214 * gr;
      g = 216 * gr;
      b = 210 * gr;
    }
  } else if (k === 4) {
    const cor = 0.9 + 0.1 * Math.sin(wc * Math.PI * 10);
    if (face === 'n' && v < 3.5) {
      const seam = (wc / 2) % 1 < 0.025 || v > 3.42;
      r = (seam ? 70 : 132) * cor;
      g = (seam ? 76 : 142) * cor;
      b = (seam ? 84 : 152) * cor;
    } else {
      r = 176 * cor;
      g = 184 * cor;
      b = 192 * cor;
    }
    if (v > 3.9) (r = 120), (g = 128), (b = 136);
  } else if (k === 5) {
    const band = Math.abs(v - 1.3) < 0.08;
    r = band ? 200 : 228;
    g = band ? 50 : 228;
    b = band ? 46 : 222;
  } else if (k === 6) {
    if (face === 'n' && v < 1.6 && (wc % 2.2) / 2.2 > 0.12 && (wc % 2.2) / 2.2 < 0.88) {
      const st = (v * 6) % 1 < 0.1;
      r = st ? 150 : 196;
      g = st ? 40 : 58;
      b = st ? 34 : 46;
    } else {
      const brick = (v * 8) % 1 < 0.08 || ((wc * 4 + (((v * 8) | 0) % 2) * 0.5) % 1) < 0.05;
      r = brick ? 150 : 184;
      g = brick ? 120 : 72;
      b = brick ? 110 : 58;
    }
  }
  CC[0] = r;
  CC[1] = g;
  CC[2] = b;
}

function apTop3(ti) {
  return ['#777777', '#9aa0a6', '#5d646c', '#e9ecef', '#9aa3ac', '#e7e7e2', '#6e2a24'][AP.map.BK[ti]] || '#777777';
}

function apMesh3(R) {
  const n = R.RW * R.RH;
  if (!AP.SM || AP.SM.length !== n) AP.SM = new Uint8Array(n);
  R.SM = AP.SM;
  R.SL = [];
  const inv = 1 / (R.plX * R.dY - R.dX * R.plY),
    vis = [];
  for (const p of AP.planes) {
    const sp = PLANES[p.mi],
      ax = p.x - R.px,
      ay = p.y - R.py,
      tx = inv * (R.dY * ax - R.dX * ay),
      ty = inv * (-R.plY * ax + R.plX * ay),
      rad = sp.L * 0.75 + 2;
    if (ty < -rad || ty > R.MAXD + rad || Math.abs(tx) > Math.max(0, ty) * 1.6 + rad) continue;
    vis.push(p);
  }
  for (const p of vis) raster3D(R, p.W, parkedMesh(p.mi), false, true);
  const RB = R.RB;
  for (const i of R.SL) {
    const v = RB[i];
    RB[i] =
      (255 << 24) | ((((v >> 16) & 255) * 0.6) << 16) | ((((v >> 8) & 255) * 0.6) << 8) | ((v & 255) * 0.6);
    R.SM[i] = 0;
  }
  for (const p of vis) raster3D(R, p.W, parkedMesh(p.mi), false, false);
}

const sprApTree = (v) =>
  mkSpr(
    'aptree' + v,
    64,
    100,
    (c) => {
      c.translate(32, 97);
      drawApTree(c, { tx: 0, ty: 0, v });
    },
    2,
    97,
  );

const sprApSock = () =>
  mkSpr(
    'apsock',
    40,
    80,
    (c) => {
      c.fillStyle = '#9aa0a6';
      c.fillRect(8, 6, 3, 74);
      for (let k = 0; k < 5; k++) {
        c.fillStyle = k % 2 ? '#ffffff' : '#ff6a13';
        const w = 10 - k * 1.3;
        c.fillRect(11 + k * 5.5, 10 - w / 2 + k * 1.2, 5.8, w);
      }
    },
    3,
    80,
  );

const sprApLight = (col) =>
  mkSpr(
    'aplight' + col,
    8,
    10,
    (c) => {
      c.fillStyle = '#5e646a';
      c.fillRect(3, 4, 2, 6);
      c.fillStyle = col;
      c.fillRect(1.5, 1, 5, 4);
    },
    3,
    10,
  );

const sprApTug = (k) =>
  mkSpr(
    'aptug' + k,
    90,
    36,
    (c) => {
      if (k === 'fuel') {
        c.fillStyle = '#2f6fb0';
        c.fillRect(66, 6, 22, 24);
        c.fillStyle = '#9fd2f0';
        c.fillRect(70, 9, 14, 9);
        c.fillStyle = '#e3e5e8';
        c.fillRect(4, 4, 62, 26);
        c.fillStyle = '#d63a2e';
        c.fillRect(4, 18, 62, 4);
      } else {
        c.fillStyle = '#f2c230';
        c.fillRect(64, 12, 24, 18);
        c.fillStyle = '#2b2b2b';
        c.fillRect(70, 6, 12, 8);
        c.fillStyle = '#7d858d';
        c.fillRect(4, 14, 26, 14);
        c.fillRect(34, 14, 26, 14);
        c.fillStyle = '#c0392b';
        c.fillRect(6, 8, 22, 8);
        c.fillStyle = '#2f6fb0';
        c.fillRect(36, 8, 22, 8);
      }
      c.fillStyle = '#1d1f22';
      for (const x of [12, 52, 76]) {
        c.beginPath();
        c.arc(x, 31, 5, 0, 7);
        c.fill();
      }
    },
    2,
    36,
  );

function apAdd3(add) {
  for (const o of AP.trees) add(o.tx, o.ty, sprApTree(o.v), 1.3);
  add(85.5, 12.8, sprApSock(), 1);
  for (let x = 5.5; x < 83; x += 3) {
    add(x + 0.1, 5.6, sprApLight('#fff6c8'), 1, 1);
    add(x + 0.1, 11.4, sprApLight('#fff6c8'), 1, 1);
  }
  for (const pr of AP.props) add(pr.x, pr.y, sprApTug(pr.k), 1);
  for (const p of AP.crew) add(p.x, p.y, sprPerson(p.look, p.a ?? Math.PI / 2, p.mv ? p.ph : null));
}

// ================= Gefängnis: sitzen bleiben und Pausenhof =================
function jailStay() {
  CRIME.stay = 9;
  const el = $('jailtxt');
  if (el) el.innerHTML = 'Du bleibst auf deiner Pritsche sitzen. Es ist still. Irgendwo tropft ein Wasserhahn …';
  for (const id of ['jailok', 'jailstay']) {
    const b = $(id);
    if (b) b.hidden = true;
  }
}

function jailYardCall() {
  CRIME.stay = 0;
  openModal(
    `<h2>🔔 Hofgang!</h2><p><b>Die Wärterin:</b> „Alle Häftlinge raus auf den Pausenhof! Eine halbe Stunde frische Luft.“</p><div class="actions"><button class="go" id="yardgo">Auf den Pausenhof</button></div>`,
    false,
  );
  $('yardgo').onclick = () => {
    modalClosable = true;
    closeModal();
    enterYard();
  };
}

const YW = 26,
  YH = 16;
const INMATES = [
  { nm: 'Ede', x: 2.6, y: 4.4, skin: '#e8b98f', hair: '#6b6b6b', hs: 2, still: 1, ede: 1 },
  { nm: 'Bruno', x: 9, y: 9, skin: '#a8754a', hair: '#121212', hs: 0 },
  { nm: 'Kalle', x: 16, y: 6, skin: '#f1cfb0', hair: '#c9a15b', hs: 1 },
  { nm: 'Mo', x: 20, y: 10, skin: '#7a4f2e', hair: '#121212', hs: 3 },
];
const INMATE_TALK = [
  '„Was guckst du so? Ich bin unschuldig!“',
  '„Die Suppe hier schmeckt wie Socken.“',
  '„Rede mal mit Ede da drüben an der Mauer. Der weiß Sachen …“',
  '„Ich hab nur ein bisschen zu schnell geparkt.“',
  '„Noch 312 Tage. Aber wer zählt schon?“',
];

function buildYard() {
  const m = {
    w: YW,
    h: YH,
    S: new Uint8Array(YW * YH),
    T: new Uint8Array(YW * YH).fill(9),
    objs: [],
    labels: [[1.15, YH - 1.45, 'Pausenhof']],
    yard: 1,
  };
  for (let j = 0; j < YH; j++)
    for (let i = 0; i < YW; i++)
      if (i === 0 || j === 0 || i === YW - 1 || j === YH - 1) m.T[j * YW + i] = 0;
  m.T[(YH - 1) * YW + 12] = 9;
  m.T[(YH - 1) * YW + 13] = 9;
  for (let i = 0; i < m.S.length; i++) if (m.T[i] === 0) m.S[i] = 1;
  const O = (o) => {
    m.objs.push(o);
    if (o.solid) for (let j = o.y; j < o.y + o.h; j++) for (let i = o.x; i < o.x + o.w; i++) m.S[j * YW + i] = 1;
    return o;
  };
  O({ k: 'hoop', x: 12, y: 1, w: 2, h: 1, solid: true, draw: drawYardObj });
  O({ k: 'bench', x: 3, y: 13, w: 3, h: 1, solid: true, draw: drawYardObj });
  O({ k: 'bench', x: 20, y: 13, w: 3, h: 1, solid: true, draw: drawYardObj });
  O({ k: 'weights', x: 21, y: 2, w: 2, h: 1, solid: true, draw: drawYardObj });
  O({
    k: 'ygate',
    x: 12,
    y: 15,
    w: 2,
    h: 1,
    solid: true,
    ix: 13,
    iy: 14.2,
    r: 1.3,
    txt: 'Raus aus dem Gefängnis',
    act: leaveYard,
    draw: drawYardObj,
  });
  m.S[(YH - 1) * YW + 12] = 1;
  m.S[(YH - 1) * YW + 13] = 1;
  O({
    k: 'guard',
    x: 15,
    y: 13,
    w: 1,
    h: 1,
    solid: true,
    ix: 15.5,
    iy: 13.9,
    r: 1.1,
    txt: 'Mit der Wärterin reden',
    act: () => toast('<b>Die Wärterin:</b> „Wenn du gehen willst: Das Tor ist gleich hier. Benimm dich draußen!“', 4000),
    draw: drawYardObj,
  });
  m.under = drawYardCourt;
  m.tileFn = drawYardTile;
  m.addIL = yardInteractions;
  m.extraD = yardExtraD;
  m.add3 = yardAdd3;
  AP.yard = INMATES.map((p, i) => ({
    ...p,
    tx: p.x,
    ty: p.y,
    a: Math.PI / 2,
    ph: 0,
    w: i,
    look: {
      skin: p.skin,
      hair: p.hair,
      shirt: '#e8731c',
      pants: '#e8731c',
      shoes: '#3b2a1e',
      hs: p.hs,
      cl: 0,
      eye: '#4a2e1a',
      g: 'm',
    },
  }));
  return m;
}

function enterYard() {
  scene = {
    shop: true,
    label: 'Pausenhof',
    house: { n: 0 },
    floor: 'yd',
    map: buildYard(),
    outX: 34.5,
    outY: 8.9,
    nomap: 1,
    yard: 1,
  };
  player.x = 13;
  player.y = 12.5;
  player.face = 'up';
  player.ang = player.rang = -Math.PI / 2;
  toast('<b>Pausenhof.</b> Hohe Mauern, ein Basketballkorb und ein paar Häftlinge. Der an der Mauer winkt dir zu …', 6000);
}

function yardTalk(p) {
  if (!p.ede) return toast(`<b>${p.nm}:</b> ${INMATE_TALK[(Math.random() * INMATE_TALK.length) | 0]}`, 4000);
  if (state.fmap || state.fmapTold) {
    openModal(
      `<h2>Ede</h2><p><b>Ede (flüstert):</b> „Na, hast du meine Karte noch? Nimm sie in die Hand und <b>hüpf</b>. Und denk dran: Ohne den <b>Code</b> kommst du in kein Cockpit. Den musst du selbst rausfinden.“</p><div class="actions"><button class="go" id="cls">Mach ich</button></div>`,
    );
    $('cls').onclick = closeModal;
    return;
  }
  openModal(
    `<h2>Ede</h2><p><b>Ede (flüstert):</b> „Psst. Komm näher. Du siehst aus, als könntest du ein Geheimnis gebrauchen.“</p>
    <p>„Draußen im Meer, gleich südwestlich von der Glücksinsel, liegt ein <b>geheimer Flughafen</b>. Steht auf keiner Karte. Riesige Flugzeuge, sag ich dir, sogar ein Jumbo-Jet und eine Concorde!“</p>
    <p>„Ich hab ihn mit eigenen Augen gesehen, bevor sie mich geschnappt haben. Hier, ich steck dir <b>meine Karte</b> zu. Wenn du draußen bist: Nimm sie in die Hand und <b>hüpf</b>. Dann bist du da.“</p>
    <p>„Aber ins Cockpit kommst du nur mit dem <b>Flugcode</b>. Und von mir hast du das alles nicht, klar?“</p>
    <div class="actions"><button class="go" id="cls">Danke, Ede!</button></div>`,
  );
  $('cls').onclick = closeModal;
  state.fmapTold = true;
  changed();
}

function leaveYard() {
  if (state.fmapTold && !state.fmap) {
    state.fmap = true;
    setTimeout(
      () =>
        toast(
          '🗺️ In deiner Tasche knistert etwas: <b>Edes Karte</b>! Du findest sie im Rucksack. Antippen, in die Hand nehmen und hüpfen.',
          8000,
        ),
      600,
    );
  }
  islScene();
  const st = ISL.blds.find((b) => b.police);
  if (st) {
    player.x = st.fx;
    player.y = st.fy + 0.3;
  }
  player.face = 'down';
  player.ang = player.rang = Math.PI / 2;
  changed();
  toast('Das Tor geht auf. <b>Du bist frei!</b>', 3000);
}

function yardTick(dt) {
  for (const p of AP.yard || []) {
    if (p.still) continue;
    const dx = p.tx - p.x,
      dy = p.ty - p.y,
      d = Math.hypot(dx, dy);
    if (p.w > 0) {
      p.w -= dt;
      p.mv = false;
      continue;
    }
    if (d < 0.1) {
      p.w = 1.5 + Math.random() * 4;
      for (let k = 0; k < 10; k++) {
        const nx = 2 + Math.random() * (YW - 4),
          ny = 3 + Math.random() * (YH - 6);
        if (!blocked(nx, ny, scene.map)) {
          p.tx = nx;
          p.ty = ny;
          break;
        }
      }
      continue;
    }
    const sp = Math.min(d, 1.2 * dt),
      nx = p.x + (dx / d) * sp,
      ny = p.y + (dy / d) * sp;
    if (blocked(nx, ny, scene.map) || Math.hypot(nx - player.x, ny - player.y) < 0.6) {
      p.w = 0.6;
      p.tx = p.x;
      p.ty = p.y;
      continue;
    }
    p.x = nx;
    p.y = ny;
    p.a = Math.atan2(dy, dx);
    p.mv = true;
    p.ph += dt * 9;
  }
}

function yardInteractions(IL) {
  for (const p of AP.yard || [])
    IL.push({ x: p.x, y: p.y + 0.4, r: 1.1, text: `Mit ${p.nm} reden`, act: () => yardTalk(p) });
}

function yardExtraD(c, D) {
  for (const p of AP.yard || [])
    D.push([
      p.y,
      () => {
        drawPerson(c, p.x * TILE, p.y * TILE, p.look, 'down', p.mv ? p.ph : 0, {
          ang: p.ede ? 0 : (p.a ?? Math.PI / 2),
        });
        nameTag(c, p.x * TILE, p.y * TILE - 44, p.nm);
      },
    ]);
}

function yardAdd3(add) {
  for (const p of AP.yard || [])
    add(p.x, p.y, sprPerson(p.look, p.ede ? 0 : (p.a ?? Math.PI / 2), p.mv ? p.ph : null));
  add(15.5, 13.8, sprPerson(YARD_GUARD, -Math.PI / 2, null));
}

function drawYardTile(c, X, Y, i, j, m) {
  const t = m.T[j * m.w + i];
  if (t !== 0) {
    c.fillStyle = '#80858a';
    c.fillRect(X, Y, TILE + 0.6, TILE + 0.6);
    const h = hh(i, j);
    for (let q = 0; q < 5; q++) {
      c.fillStyle = q % 2 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.06)';
      c.fillRect(X + ((h >> (q * 3)) % 30), Y + ((h >> (q * 3 + 2)) % 30), 2, 2);
    }
    return;
  }
  c.fillStyle = '#9b9a93';
  c.fillRect(X, Y, TILE + 0.6, TILE + 0.6);
  c.fillStyle = 'rgba(0,0,0,.12)';
  c.fillRect(X, Y + 10, TILE, 1);
  c.fillRect(X, Y + 21, TILE, 1);
  c.fillRect(X + (j % 2 ? 8 : 24), Y, 1, 10);
  c.fillRect(X + (j % 2 ? 24 : 8), Y + 11, 1, 10);
  if (j < m.h - 1 && m.T[(j + 1) * m.w + i] !== 0) {
    c.fillStyle = '#86857e';
    c.fillRect(X, Y + TILE - 12, TILE + 0.6, 12);
    c.fillStyle = 'rgba(0,0,0,.25)';
    c.fillRect(X, Y + TILE, TILE + 0.6, 5);
  }
  // Stacheldraht oben
  c.strokeStyle = '#5b5f63';
  c.lineWidth = 1;
  c.beginPath();
  for (let x = 0; x <= TILE; x += 4) c.lineTo(X + x, Y + 4 + ((x / 4) % 2) * 3);
  c.stroke();
}

function drawYardCourt(c) {
  c.strokeStyle = 'rgba(255,255,255,.7)';
  c.lineWidth = 2;
  c.strokeRect(7 * TILE, 2 * TILE, 12 * TILE, 8 * TILE);
  c.beginPath();
  c.arc(13 * TILE, 2 * TILE, 3 * TILE, 0, Math.PI);
  c.stroke();
  c.beginPath();
  c.arc(13 * TILE, 10 * TILE, 1.4 * TILE, Math.PI, 0);
  c.stroke();
  c.fillStyle = 'rgba(40,40,40,.12)';
  c.beginPath();
  c.ellipse(6 * TILE, 8 * TILE, 40, 18, 0.3, 0, 7);
  c.fill();
}

function drawYardObj(c, o) {
  const X = o.x * TILE,
    Y = o.y * TILE;
  if (o.k === 'hoop') {
    c.fillStyle = '#6b7178';
    c.fillRect(X + 30, Y - 40, 4, 60);
    c.fillStyle = '#f4f4f4';
    c.fillRect(X + 12, Y - 52, 40, 26);
    c.strokeStyle = '#d23a32';
    c.lineWidth = 2;
    c.strokeRect(X + 24, Y - 44, 16, 12);
    c.beginPath();
    c.ellipse(X + 32, Y - 24, 9, 3, 0, 0, 7);
    c.stroke();
  } else if (o.k === 'bench') {
    c.fillStyle = 'rgba(0,0,0,.2)';
    c.fillRect(X + 4, Y + 22, o.w * TILE - 4, 6);
    c.fillStyle = '#5d6369';
    c.fillRect(X + 4, Y + 8, o.w * TILE - 8, 12);
    c.fillStyle = '#7b8288';
    c.fillRect(X + 4, Y + 8, o.w * TILE - 8, 3);
    c.fillStyle = '#3f4448';
    c.fillRect(X + 8, Y + 20, 4, 8);
    c.fillRect(X + o.w * TILE - 12, Y + 20, 4, 8);
  } else if (o.k === 'weights') {
    c.fillStyle = '#3a3a3a';
    c.fillRect(X + 6, Y + 14, 52, 6);
    c.fillStyle = '#1f1f1f';
    for (const x of [4, 10, 48, 54]) c.fillRect(X + x, Y + 6, 6, 22);
  } else if (o.k === 'ygate') {
    c.fillStyle = '#4d5357';
    c.fillRect(X, Y, 2 * TILE, TILE);
    c.fillStyle = '#80878d';
    for (let x = 4; x < 64; x += 8) c.fillRect(X + x, Y + 2, 3, TILE - 4);
  } else if (o.k === 'guard') {
    drawPerson(c, X + 16, Y + 26, YARD_GUARD, 'up', 0, { ang: -Math.PI / 2 });
    nameTag(c, X + 16, Y - 22, 'Wärterin');
  }
}
const YARD_GUARD = {
  skin: '#e8b98f',
  hair: '#3a2416',
  shirt: '#2c3e66',
  pants: '#1d2840',
  shoes: '#111111',
  hs: 3,
  cl: 0,
  eye: '#4a2e1a',
  g: 'f',
};
FURN.hoop = [1.9, '#d0d4d8'];
FURN.weights = [0.5, '#3a3a3a'];
FURN.ygate = [1.9, '#4d5357'];

// ================= Die geheime Karte =================
let FMAPICON = null;
function fmapIcon() {
  if (FMAPICON) return FMAPICON;
  const c2 = document.createElement('canvas');
  c2.width = c2.height = 64;
  const c = c2.getContext('2d');
  c.fillStyle = '#e9d6a6';
  c.beginPath();
  c.moveTo(8, 12);
  c.lineTo(56, 8);
  c.lineTo(58, 52);
  c.lineTo(10, 56);
  c.closePath();
  c.fill();
  c.strokeStyle = '#8a6a3a';
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = '#7cc35a';
  c.fillRect(14, 18, 12, 10);
  c.fillStyle = '#5aa0d0';
  c.fillRect(28, 16, 14, 30);
  c.fillStyle = '#d8b06a';
  c.fillRect(42, 14, 12, 18);
  c.strokeStyle = '#d23a32';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(32, 38);
  c.lineTo(42, 48);
  c.moveTo(42, 38);
  c.lineTo(32, 48);
  c.stroke();
  return (FMAPICON = c2.toDataURL());
}

function fmapSlot() {
  if (!state.fmap) return '';
  return `<button class="slot${AP.hold ? ' sel' : ''}" data-fm="1" title="Edes geheime Karte"><img src="${fmapIcon()}" alt="Karte"></button>`;
}

function drawSecretMap(c, W, H) {
  c.fillStyle = '#ead9ad';
  c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, W * 0.7);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(110,70,20,.35)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const bx = SKY.x0 + 40,
    by = SKY.y0 + 80,
    bw = SKY.x1 - SKY.x0 - 80,
    bh = SKY.y1 - SKY.y0 - 140,
    s = Math.min(W / bw, H / bh),
    P = (x, y) => [(x - bx) * s + (W - bw * s) / 2, (y - by) * s + (H - bh * s) / 2];
  c.fillStyle = 'rgba(70,130,170,.35)';
  for (let k = 0; k < 40; k++) {
    const [x, y] = P(bx + ((k * 97) % bw), by + ((k * 53) % bh));
    c.fillRect(x, y, 10, 1.5);
  }
  const land = (r, col) => {
    const [x, y] = P(r.x, r.y);
    c.fillStyle = col;
    c.beginPath();
    c.roundRect ? c.roundRect(x, y, r.w * s, r.h * s, 10) : c.rect(x, y, r.w * s, r.h * s);
    c.fill();
    c.strokeStyle = '#8a6a3a';
    c.lineWidth = 2;
    c.stroke();
  };
  land(SKY.vil, '#a9c97a');
  land({ x: SKY.isl.x + 10, y: SKY.isl.y + 8, w: SKY.isl.w - 20, h: SKY.isl.h - 18 }, '#c9b77a');
  c.fillStyle = '#5b4a2e';
  c.font = `bold ${Math.round(H / 16)}px "Nunito", sans-serif`;
  c.textAlign = 'center';
  let [x, y] = P(SKY.vil.x + SKY.vil.w / 2, SKY.vil.y + SKY.vil.h / 2);
  c.fillText('Heimatdorf', x, y);
  [x, y] = P(SKY.isl.x + SKY.isl.w / 2, SKY.isl.y + SKY.isl.h / 2);
  c.fillText('Glücksinsel', x, y);
  [x, y] = P(150, 45);
  c.font = `italic ${Math.round(H / 18)}px "Nunito", sans-serif`;
  c.fillText('Meer', x, y);
  const [ax, ay] = P(SKY.ap.x + SKY.ap.w / 2, SKY.ap.y + SKY.ap.h / 2);
  c.strokeStyle = '#c0392b';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(ax - 9, ay - 9);
  c.lineTo(ax + 9, ay + 9);
  c.moveTo(ax + 9, ay - 9);
  c.lineTo(ax - 9, ay + 9);
  c.stroke();
  c.fillStyle = '#c0392b';
  c.font = `bold ${Math.round(H / 18)}px "Nunito", sans-serif`;
  c.fillText('Flughafen?!', ax, ay + 26);
  c.strokeStyle = 'rgba(192,57,43,.6)';
  c.setLineDash([5, 5]);
  c.lineWidth = 2;
  c.beginPath();
  const [px0, py0] = P(SKY.isl.x + 20, SKY.isl.y + SKY.isl.h - 20);
  c.moveTo(px0, py0);
  c.quadraticCurveTo(ax + 30, ay - 40, ax + 10, ay - 12);
  c.stroke();
  c.setLineDash([]);
}

function openFmap() {
  const cvm = document.createElement('canvas');
  cvm.width = 520;
  cvm.height = 300;
  drawSecretMap(cvm.getContext('2d'), cvm.width, cvm.height);
  openModal(
    `<h2>🗺️ Edes Karte</h2><img class="fmapimg" src="${cvm.toDataURL()}" alt="Karte"><p>Krakelig steht darauf: <i>„Geheimer Flughafen, südwestlich der Glücksinsel. Karte in die Hand, dann hüpfen!“</i></p><div class="actions"><button class="go" id="fmhold">${AP.hold ? 'Wieder einstecken' : 'In die Hand nehmen'}</button><button id="cls">Schließen</button></div>`,
  );
  $('cls').onclick = closeModal;
  $('fmhold').onclick = () => {
    AP.hold = !AP.hold;
    closeModal();
    renderHUD();
    toast(AP.hold ? 'Du hältst <b>Edes Karte</b> in der Hand. Jetzt <b>hüpfen</b> (Leertaste)!' : 'Karte eingesteckt.', 3000);
  };
}

// Hüpfen mit der Karte in der Hand: ab zum Flughafen. Gibt true zurück, wenn das Hüpfen damit erledigt ist.
function mapJump() {
  if (scene && scene.flight) return true;
  if (!AP.hold || !state.fmap || !modal.hidden || player.jz > 0) return false;
  if (scene && scene.airport) {
    toast('Du bist doch schon am geheimen Flughafen!');
    return true;
  }
  if (scene && !scene.island) {
    toast('Hier drinnen tut sich nichts. Geh erst nach draußen.');
    return true;
  }
  if (CRIME.lvl) {
    toast('Die Karte bleibt stumm. Mit der Polizei auf den Fersen klappt das nicht.');
    return true;
  }
  if (player.mount) {
    toast('Steig erst ab.');
    return true;
  }
  player.jv = 300;
  player.jz = 0.01;
  chips(player.x, player.y, 30, ['#ead9ad', '#ffd23f', '#ffffff', '#c0392b'], 30);
  toast('<b>Die Karte leuchtet auf …</b> und zieht dich mit!', 2500);
  setTimeout(() => {
    if (scene && !scene.island) return;
    enterAirport();
  }, 650);
  return true;
}
