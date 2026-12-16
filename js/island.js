// ================= Glücksinsel =================
// Wer innerhalb von 10 Sekunden fünfmal in die Scheune hinein- und wieder hinausgeht, wird auf die
// Glücksinsel geweht. Dort liegt eine große Stadt: Straßen für Autos, Fußwege, ein Autohaus, Läden,
// in denen man arbeiten und Münzen verdienen kann, Wohnhäuser und Hochhäuser mit Bewohnern und ein
// paar Häuser, die man kaufen kann. Autos fahren nur auf Straßen und Parkplätzen.
// Die Insel ist eine eigene Szene (scene.island) mit eigener Zeichnung (drawIsland) und eigener
// Kachelkarte. Gekaufte Häuser liegen gemeinsam in der Sammlung `ihomes`, alles andere (Autos,
// Erfahrung in den Jobs) im eigenen Spielstand unter state.isl.

const ISW = 152,
  ISH = 112;
// linke Spalte jeder Nord-Süd-Straße und obere Zeile jeder Ost-West-Straße (je 4 Kacheln breit)
const IRX = [10, 36, 62, 88, 114, 140],
  IRY = [10, 32, 54, 76, 98];
// Fußgängerzone: hier ist die Ost-West-Straße zwischen zwei Kreuzungen gepflastert
const IZONE = { x0: 66, x1: 87, y0: 75, y1: 80, c: 2, r: 3 };
const IT_WATER = 0,
  IT_SAND = 1,
  IT_GRASS = 2,
  IT_ROAD = 3,
  IT_WALK = 4,
  IT_PATH = 5,
  IT_PLAZA = 6,
  IT_PARK = 7,
  IT_LOT = 8,
  IT_DOCK = 9,
  IT_BLD = 10,
  IT_POND = 11;
const IDV = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
// Viertel, IAREA[Spalte][Reihe]
const IAREA = [
  ['Lindenviertel', 'Autohaus', 'Westviertel', 'Tankstelle'],
  ['Turmviertel', 'Supermarkt', 'Marktviertel', 'Südviertel'],
  ['Rathausplatz', 'Stadtpark', 'Fußgängerzone', 'Schulviertel'],
  ['Hotelviertel', 'Café-Ecke', 'Bankviertel', 'Hafenviertel'],
  ['Sonnenhang', 'Gartenviertel', 'Skyline', 'Strandvillen'],
];

const ICARS = {
  klein: { n: 'Kleinwagen', price: 9000, v: 9, acc: 7, L: 40, W: 20, st: 2, desc: 'Klein und wendig.' },
  kombi: { n: 'Kombi', price: 12000, v: 9.5, acc: 7, L: 48, W: 21, st: 2, desc: 'Viel Platz für Einkäufe.' },
  gelaende: {
    n: 'Geländewagen',
    price: 18000,
    v: 10.5,
    acc: 8,
    L: 50,
    W: 24,
    st: 3,
    desc: 'Groß und kräftig, mit Dachträger.',
  },
  sport: {
    n: 'Sportwagen',
    price: 50000,
    v: 15,
    acc: 12,
    L: 50,
    W: 21,
    st: 5,
    desc: 'Offen, flach und der schnellste Wagen der Insel.',
  },
  taxi: { n: 'Taxi', L: 46, W: 21 },
  bus: { n: 'Bus', L: 92, W: 26 },
};
const ICAR_SHOP = ['klein', 'kombi', 'gelaende', 'sport'];
const ICOLS = [
  '#e5484d',
  '#3fa7d6',
  '#f2b134',
  '#3f9a3a',
  '#8e5bd6',
  '#f5f5f5',
  '#2b2b2b',
  '#ff8fb1',
  '#e8731c',
];
const IMAXCARS = 4;

const IJOBS = {
  pizza: {
    n: 'Pizzabote',
    kind: 'deliver',
    item: 'Pizza',
    stops: 1,
    base: 30,
    per: 2.2,
    desc: 'Bring heiße Pizza zu Kunden in der Stadt. Je weiter weg, desto mehr Lohn. Wer schnell ist, zum Beispiel mit dem Auto, bekommt Trinkgeld.',
    pay: 'etwa 80 bis 450 Münzen pro Lieferung',
  },
  blumen: {
    n: 'Blumenbote',
    kind: 'deliver',
    item: 'Blumenstrauß',
    stops: 1,
    base: 30,
    per: 2.2,
    desc: 'Bring Blumensträuße zu Leuten in der Stadt. Schnell geliefert gibt es Trinkgeld.',
    pay: 'etwa 80 bis 450 Münzen pro Strauß',
  },
  post: {
    n: 'Postbote',
    kind: 'deliver',
    item: 'Paket',
    stops: 3,
    base: 25,
    per: 1.6,
    desc: 'Trag drei Pakete nacheinander aus. Jede Haustür hat ihre eigene Zeit.',
    pay: 'etwa 60 bis 350 Münzen pro Paket',
  },
  kasse: {
    n: 'Kassierer',
    kind: 'kasse',
    pay1: 40,
    desc: 'Rechne an der Kasse aus, was die Kunden bezahlen müssen. Fünf Kunden pro Schicht.',
    pay: '40 Münzen pro richtiger Rechnung, 60 Bonus für eine fehlerfreie Schicht',
  },
  cafe: {
    n: 'Barista',
    kind: 'recipe',
    pay1: 40,
    desc: 'Mach jedes Getränk genau so, wie es bestellt wird. Die Rezeptkarte hilft dir.',
    pay: '40 Münzen pro richtigem Getränk, 60 Bonus für eine fehlerfreie Schicht',
  },
  eis: {
    n: 'Eisverkäufer',
    kind: 'recipe',
    pay1: 40,
    desc: 'Füll Waffel oder Becher genau mit dem, was bestellt wird.',
    pay: '40 Münzen pro richtigem Eis, 60 Bonus für eine fehlerfreie Schicht',
  },
  werkstatt: {
    n: 'Mechaniker',
    kind: 'memo',
    pay1: 50,
    desc: 'Merk dir, in welcher Reihenfolge die Schrauben angezogen werden, und mach es nach. Jedes Auto hat eine Schraube mehr.',
    pay: '50 Münzen pro Auto, 60 Bonus für eine fehlerfreie Schicht',
  },
  taxi: {
    n: 'Taxifahrer',
    kind: 'taxi',
    base: 40,
    per: 3.2,
    desc: 'Fahr mit deinem eigenen Auto Fahrgäste durch die Stadt. Gut bezahlt, aber nur mit Auto.',
    pay: 'etwa 150 bis 750 Münzen pro Fahrt',
  },
};

const ISL = {
  map: null,
  blds: [],
  props: [],
  peds: [],
  cars: [],
  doors: [],
  curbs: [],
  spots: [],
  mapLabels: [],
  mini: null,
  drive: null,
  job: null,
  shift: null,
  zoom: 1,
  lights: [],
  lamps: [],
  heads: [],
  barHtml: '',
  busy: false,
  pickCol: ICOLS[0],
  no3d: false,
  driveHelp: false,
};

const fmtC = (n) => Math.round(n).toLocaleString('de-DE');
const islOn = () => !!(scene && scene.island);

function islS() {
  if (!state.isl || typeof state.isl !== 'object') state.isl = {};
  const s = state.isl;
  if (!Array.isArray(s.cars)) s.cars = [];
  s.cars = s.cars.filter((c) => c && ICARS[c.m] && ICAR_SHOP.includes(c.m));
  if (!s.jobs || typeof s.jobs !== 'object') s.jobs = {};
  s.earned = +s.earned || 0;
  return s;
}

// ----- Gekaufte Häuser: gemeinsam für alle Spieler -----
let IHDB = null,
  IHOMES = {},
  ihReady = false;
const IH_HOLDER = 'i' + Math.random().toString(36).slice(2);

(async () => {
  try {
    if (!(window.claude && typeof window.claude.use === 'function')) return;
    const db = await window.claude.use('db');
    if (!db) return;
    const col = db.collection('ihomes');
    IHDB = col;
    col.onSnapshot(
      (qs) => {
        const N = {};
        qs.docs.forEach((d) => {
          if (d.exists) {
            const v = d.data();
            if (v && v.owner) N[d.id] = v;
          }
        });
        IHOMES = N;
        ihReady = true;
      },
      () => {
        IHDB = null;
      },
    );
  } catch (e) {}
})();

async function ihEdit(id, fn) {
  const ref = IHDB.doc(id);
  for (let t = 0; t < 8; t++) {
    const a = await ref.acquire({ holder: IH_HOLDER, ttlMs: 3000 });
    if (a.acquired) {
      const g = await ref.get();
      const d = g.exists ? JSON.parse(JSON.stringify(g.data())) : null;
      const r = fn(d);
      if (!r) return null;
      if (r === 'delete') {
        await ref.delete();
        delete IHOMES[id];
        return 'deleted';
      }
      await ref.set(r);
      IHOMES[id] = r;
      return r;
    }
    await new Promise((r) => setTimeout(r, 300 + Math.random() * 400));
  }
  throw new Error('busy');
}

function ihOf(sid) {
  if (IHDB && MYID) return IHOMES[sid] || null;
  return islS().home === sid ? { owner: 'me', by: state.name || 'Du' } : null;
}
const ihMine = (sid) => {
  const d = ihOf(sid);
  return !!d && (d.owner === 'me' || d.owner === MYID);
};

function islHomeB() {
  const s = islS();
  if (!s.home) return null;
  if (IHDB && MYID && ihReady && !ihMine(s.home)) return null;
  return ISL.blds.find((b) => b.sid === s.home) || null;
}

// ----- Karte bauen -----
function islBuild() {
  const w = ISW,
    h = ISH,
    T = new Uint8Array(w * h),
    S = new Uint8Array(w * h),
    MK = new Uint8Array(w * h);
  const m = { w, h, T, S, MK, objs: [], labels: [], island: 1 };
  ISL.blds = [];
  ISL.props = [];
  ISL.doors = [];
  ISL.curbs = [];
  ISL.spots = [];
  ISL.mapLabels = [];
  const inb = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const fill = (x, y, ww, hh, v) => {
    for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) if (inb(i, j)) T[j * w + i] = v;
  };
  const tAt = (x, y) => (inb(x, y) ? T[y * w + x] : IT_WATER);
  // Land und Strand
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const dx = Math.max(9 - i, 0, i - 144),
        dy = Math.max(9 - j, 0, j - 102),
        d = Math.hypot(dx, dy),
        coast = 3.6 + 1.2 * Math.sin(i * 0.23 + j * 0.11) + 0.8 * Math.sin(j * 0.31 - i * 0.07 + 2);
      T[j * w + i] = d === 0 ? IT_GRASS : d <= coast ? IT_SAND : IT_WATER;
    }
  // Gehwege, dann Straßen darüber
  for (const x of IRX) fill(x - 1, 9, 6, 94, IT_WALK);
  for (const y of IRY) fill(9, y - 1, 136, 6, IT_WALK);
  for (const x of IRX) fill(x, 10, 4, 92, IT_ROAD);
  for (const y of IRY) fill(10, y, 134, 4, IT_ROAD);
  fill(IZONE.x0, IZONE.y0, IZONE.x1 - IZONE.x0 + 1, IZONE.y1 - IZONE.y0 + 1, IT_PLAZA);
  // Steg zur Fähre
  fill(75, 103, 2, 6, IT_DOCK);
  fill(73, 107, 6, 3, IT_DOCK);

  const BX = (c) => IRX[c] + 5,
    BY = (r) => IRY[r] + 5;
  const R = rng(4242);
  const HW = [
      '#f3d48a',
      '#f6e7c8',
      '#dbe8c6',
      '#f1c9b0',
      '#d8c3a0',
      '#e3eef5',
      '#f1d0c0',
      '#e8e0f5',
      '#fde2c4',
    ],
    HR = ['#c0452f', '#3d6fb0', '#7a4a8c', '#2f7a5a', '#6b4a2f', '#9a3a3a', '#44515e'],
    TW = ['#9fb3c8', '#b8c4d0', '#c9b8a6', '#8fa7b3', '#d0d4dc', '#a9b9a0', '#c4a99a'];
  let bid = 0;
  const num = {};
  const bld = (c, r, rx, ry, bw, bh, o) => {
    const x = BX(c) + rx,
      y = BY(r) + ry;
    const b = Object.assign(
      { id: bid++, x, y, w: bw, h: bh, c, r, z: 58, kind: 'house', door: x + Math.floor(bw / 2) },
      o,
    );
    if (b.solid !== false) {
      fill(x, y, bw, bh, IT_BLD);
      for (let j = y; j < y + bh; j++) for (let i = x; i < x + bw; i++) S[j * w + i] = 1;
      const ft = tAt(b.door, y + bh);
      if (ft === IT_GRASS || ft === IT_PARK) T[(y + bh) * w + b.door] = IT_PATH;
      const k = c + ',' + r;
      num[k] = (num[k] || 0) + 1;
      b.addr = IAREA[c][r] + ' ' + num[k];
    }
    b.fx = b.door + 0.5;
    b.fy = y + bh + 0.5;
    ISL.blds.push(b);
    return b;
  };
  const house = (c, r, rx, ry, bw = 5, bh = 5) =>
    bld(c, r, rx, ry, bw, bh, {
      kind: 'house',
      z: 54 + Math.floor(R() * 12),
      wall: pick(HW, R),
      roof: pick(HR, R),
      res: 1,
    });
  const tower = (c, r, rx, ry, bw, bh) =>
    bld(c, r, rx, ry, bw, bh, {
      kind: 'tower',
      z: 150 + Math.floor(R() * 110),
      wall: pick(TW, R),
      roof: '#6c7884',
      res: 1,
      heli: R() < 0.3,
    });
  const shop = (c, r, rx, ry, bw, bh, name, o) =>
    bld(
      c,
      r,
      rx,
      ry,
      bw,
      bh,
      Object.assign({ kind: 'shop', z: 66, wall: '#f4efe4', roof: '#8d949b', name, aw: '#e5484d' }, o),
    );
  const big = (c, r, rx, ry, bw, bh, name, o) =>
    bld(
      c,
      r,
      rx,
      ry,
      bw,
      bh,
      Object.assign({ kind: 'big', z: 90, wall: '#efe7d8', roof: '#7d858c', name }, o),
    );
  const sale = (c, r, rx, ry, bw, bh, name, price, sid, o) =>
    bld(
      c,
      r,
      rx,
      ry,
      bw,
      bh,
      Object.assign(
        { kind: 'sale', z: 64, wall: '#fbf3e4', roof: '#4a5560', name, price, sid, villa: price >= 40000 },
        o,
      ),
    );
  const std = (c, r) => fill(BX(c), BY(r) + 7, 20, 2, IT_PATH);
  const prop = (o) => {
    ISL.props.push(o);
    if (o.solid) {
      const sx = o.sw || 1,
        sy = o.sh || 1,
        x0 = Math.floor(o.x - sx / 2 + 0.01),
        y0 = Math.ceil(o.y - sy - 0.5);
      for (let j = y0; j < y0 + sy; j++) for (let i = x0; i < x0 + sx; i++) if (inb(i, j)) S[j * w + i] = 1;
    }
    return o;
  };
  const tree = (i, j) => {
    if (!inb(i, j) || S[j * w + i]) return;
    const t = T[j * w + i];
    if (t !== IT_GRASS && t !== IT_PARK) return;
    prop({ k: 'tree', x: i + 0.5, y: j + 0.8, solid: 1, v: hh(i, j) % 3 });
  };
  const pcar = (x, y, a, m, col, price) => {
    const o = prop({ k: 'pcar', x, y, a, m, col, price });
    const M = ICARS[m],
      hl = M.L / TILE / 2,
      hw = M.W / TILE / 2,
      ca = Math.abs(Math.cos(a)),
      sa = Math.abs(Math.sin(a)),
      ex = ca * hl + sa * hw,
      ey = sa * hl + ca * hw;
    for (let j = Math.floor(y - ey + 0.1); j <= Math.floor(y + ey - 0.1); j++)
      for (let i = Math.floor(x - ex + 0.1); i <= Math.floor(x + ex - 0.1); i++)
        if (inb(i, j)) S[j * w + i] = 1;
    return o;
  };

  // --- Reihe 0 ---
  std(0, 0);
  house(0, 0, 1, 2);
  house(0, 0, 7, 2);
  house(0, 0, 14, 2);
  house(0, 0, 1, 10);
  house(0, 0, 7, 10);
  house(0, 0, 14, 10);
  std(1, 0);
  tower(1, 0, 2, 1, 7, 6);
  tower(1, 0, 11, 1, 7, 6);
  tower(1, 0, 1, 9, 6, 6);
  tower(1, 0, 8, 9, 6, 6);
  shop(1, 0, 15, 10, 4, 5, 'Kiosk', { aw: '#e5484d', act: islKiosk, txt: 'Am Kiosk die Inselzeitung lesen' });
  std(2, 0);
  house(2, 0, 2, 2);
  shop(2, 0, 8, 2, 4, 5, 'Bücherei', {
    aw: '#6b4a2f',
    act: islBooks,
    txt: 'In die Bücherei gehen',
  });
  // Polizeiwache (war ein Wohnhaus; house() bleibt, damit der Zufall für den Rest der Stadt gleich bleibt)
  Object.assign(house(2, 0, 13, 2), {
    kind: 'shop',
    res: 0,
    z: 70,
    wall: '#e3eef5',
    roof: '#2c3e66',
    name: 'Polizei',
    aw: '#1f4fa0',
    police: 1,
    act: () => crimeStation(),
    txt: 'In die Polizeiwache gehen',
  });
  big(2, 0, 3, 9, 14, 6, 'Rathaus', {
    z: 96,
    wall: '#efe3c8',
    roof: '#9a3a3a',
    clock: 1,
    act: islRathaus,
    txt: 'Ins Rathaus gehen (Infos zur Insel)',
  });
  std(3, 0);
  tower(3, 0, 3, 1, 6, 6);
  house(3, 0, 12, 2);
  big(3, 0, 1, 9, 11, 6, 'Hotel Seeblick', {
    z: 210,
    wall: '#f2efe6',
    roof: '#4a5560',
    rows: 1,
    act: islHotel,
    txt: 'Ins Hotel Seeblick gehen',
  });
  shop(3, 0, 13, 10, 6, 5, 'Apotheke', {
    aw: '#3f9a3a',
    act: () => toast('<b>Apotheke:</b> „Gegen Muskelkater vom Arbeiten hilft am besten: Pause machen!“'),
    txt: 'In die Apotheke gehen',
  });
  std(4, 0);
  house(4, 0, 2, 2);
  house(4, 0, 9, 2);
  house(4, 0, 15, 2, 4, 5);
  sale(4, 0, 1, 10, 5, 5, 'Reihenhaus', 12000, 'r1');
  sale(4, 0, 7, 10, 5, 5, 'Reihenhaus', 12000, 'r2');
  house(4, 0, 14, 10);

  // --- Reihe 1 ---
  // Autohaus mit Werkstatt und Parkplatz
  fill(BX(0), BY(1) + 7, 11, 2, IT_LOT); // Einfahrt vor der Werkstatt
  fill(BX(0) + 11, BY(1), 9, 16, IT_LOT);
  fill(BX(0) + 20, BY(1) + 6, 1, 4, IT_LOT);
  shop(0, 1, 0, 1, 10, 6, 'Autowerkstatt', { aw: '#3d6fb0', z: 72, garage: 1, job: 'werkstatt' });
  big(0, 1, 0, 9, 10, 6, 'Autohaus', {
    z: 78,
    wall: '#e9eef2',
    roof: '#5d6870',
    glass: 1,
    act: islAutohaus,
    txt: 'Ins Autohaus gehen (Autos kaufen)',
  });
  ICAR_SHOP.forEach((k, n) => {
    pcar(
      BX(0) + 13 + n * 2,
      BY(1) + 2.2,
      Math.PI / 2,
      k,
      ['#e5484d', '#3fa7d6', '#3f9a3a', '#f2b134'][n],
      ICARS[k].price,
    );
    MK[(BY(1) + 1) * w + BX(0) + 12 + n * 2] = 5;
  });
  for (let n = 0; n < 4; n++) {
    ISL.spots.push([BX(0) + 13 + n * 2, BY(1) + 13.4, -Math.PI / 2]);
    for (let j = 12; j <= 14; j++) MK[(BY(1) + j) * w + BX(0) + 12 + n * 2] = 5;
  }
  tree(BX(0) + 10, BY(1) + 1);
  tree(BX(0) + 10, BY(1) + 4);
  tree(BX(0) + 10, BY(1) + 12);
  // Supermarkt mit Parkplatz
  std(1, 1);
  fill(BX(1), BY(1), 20, 6, IT_LOT);
  fill(BX(1) + 8, BY(1) - 1, 4, 1, IT_LOT);
  for (let x = 2; x <= 18; x += 2)
    for (const j of [0, 1, 4, 5]) if (x < 8 || x > 12) MK[(BY(1) + j) * w + BX(1) + x] = 5;
  big(1, 1, 1, 9, 12, 6, 'Supermarkt', {
    z: 72,
    wall: '#f4f1e8',
    roof: '#8d949b',
    aw: '#e5484d',
    job: 'kasse',
  });
  shop(1, 1, 14, 10, 6, 5, 'Bäckerei', { aw: '#f2b134', act: islBakery, txt: 'Brot kaufen (22 Münzen)' });
  [
    [3, 0.9, Math.PI / 2],
    [5, 0.9, Math.PI / 2],
    [15, 0.9, Math.PI / 2],
    [3, 5.1, -Math.PI / 2],
    [17, 5.1, -Math.PI / 2],
    [13, 5.1, -Math.PI / 2],
  ].forEach(([x, y, a], n) =>
    pcar(BX(1) + x, BY(1) + y, a, pick(['klein', 'kombi', 'gelaende'], R), ICOLS[(n * 4 + 1) % ICOLS.length]),
  );
  // Stadtpark
  {
    const x0 = BX(2),
      y0 = BY(1);
    fill(x0, y0, 20, 16, IT_PARK);
    fill(x0, y0 + 7, 20, 2, IT_PATH);
    fill(x0 + 9, y0, 2, 16, IT_PATH);
    fill(x0 + 1, y0 + 1, 18, 1, IT_PATH);
    fill(x0 + 1, y0 + 14, 18, 1, IT_PATH);
    fill(x0 + 1, y0 + 1, 1, 14, IT_PATH);
    fill(x0 + 18, y0 + 1, 1, 14, IT_PATH);
    fill(x0 + 8, y0 + 6, 4, 4, IT_PLAZA);
    prop({ k: 'fountain', x: x0 + 10, y: y0 + 9, solid: 1, sw: 2, sh: 2 });
    fill(x0 + 3, y0 + 3, 4, 3, IT_POND);
    fill(x0 + 12, y0 + 10, 4, 3, IT_SAND);
    prop({ k: 'swing', x: x0 + 14, y: y0 + 11, solid: 1, sw: 2 });
    for (const [bx, by] of [
      [x0 + 5.5, y0 + 6.6],
      [x0 + 14.5, y0 + 6.6],
      [x0 + 5.5, y0 + 10.2],
      [x0 + 8.4, y0 + 3.5],
      [x0 + 11.6, y0 + 12.5],
    ])
      prop({ k: 'bench', x: bx, y: by });
    for (let j = y0 + 2; j < y0 + 14; j++)
      for (let i = x0 + 2; i < x0 + 18; i++) if (T[j * w + i] === IT_PARK && hh(i, j) % 4 === 0) tree(i, j);
    ISL.mapLabels.push([x0 + 10, y0 + 4.5, 'Stadtpark']);
  }
  std(3, 1);
  house(3, 1, 1, 2);
  tower(3, 1, 8, 1, 6, 6);
  house(3, 1, 15, 2);
  shop(3, 1, 1, 10, 6, 5, 'Café Sonne', { aw: '#8e5bd6', job: 'cafe' });
  shop(3, 1, 8, 10, 6, 5, 'Eisdiele', { aw: '#ff8fb1', job: 'eis' });
  shop(3, 1, 15, 10, 5, 5, 'Friseur', {
    aw: '#3fa7d6',
    act: () => {
      toast('<b>Friseur:</b> „Setz dich! Such dir eine neue Frisur aus.“');
      openLook(false);
    },
    txt: 'Zum Friseur gehen (neue Frisur)',
  });
  std(4, 1);
  house(4, 1, 1, 2);
  house(4, 1, 7, 2);
  house(4, 1, 14, 2);
  sale(4, 1, 2, 9, 7, 6, 'Stadthaus', 20000, 's1');
  house(4, 1, 11, 10);
  house(4, 1, 16, 10, 4, 5);

  // --- Reihe 2 ---
  std(0, 2);
  house(0, 2, 1, 2);
  house(0, 2, 7, 2);
  tower(0, 2, 13, 1, 6, 6);
  tower(0, 2, 1, 9, 6, 6);
  house(0, 2, 8, 10);
  house(0, 2, 14, 10);
  std(1, 2);
  tower(1, 2, 2, 1, 7, 6);
  shop(1, 2, 11, 2, 8, 5, 'Taxizentrale', { aw: '#f2c200', job: 'taxi' });
  shop(1, 2, 1, 10, 6, 5, 'Pizzeria Sole', { aw: '#3f9a3a', job: 'pizza' });
  shop(1, 2, 8, 10, 6, 5, 'Blumenladen', { aw: '#d94f7a', job: 'blumen' });
  house(1, 2, 15, 10);
  std(2, 2);
  tower(2, 2, 1, 1, 6, 6);
  house(2, 2, 8, 2);
  house(2, 2, 14, 2);
  shop(2, 2, 0, 10, 6, 5, 'Modeladen', {
    aw: '#8e5bd6',
    act: () => {
      toast('<b>Modeladen:</b> „Probier ruhig alles an!“');
      openLook(false);
    },
    txt: 'In den Modeladen gehen (neue Kleidung)',
  });
  shop(2, 2, 7, 10, 6, 5, 'Spielwaren', { aw: '#f26b1d', act: islToys, txt: 'In den Spielwarenladen gehen' });
  big(2, 2, 14, 9, 6, 6, 'Kino', {
    z: 92,
    wall: '#3a2f4a',
    roof: '#2a2233',
    cinema: 1,
    act: islKino,
    txt: 'Ins Kino gehen (15 Münzen)',
  });
  ISL.mapLabels.push([(IZONE.x0 + IZONE.x1) / 2, IZONE.y0 + 3, 'Fußgängerzone']);
  for (const x of [IZONE.x0, IZONE.x1])
    for (let y = IZONE.y0 + 1; y < IZONE.y1; y++) prop({ k: 'bollard', x: x + 0.5, y: y + 0.6 });
  for (let x = IZONE.x0 + 3; x < IZONE.x1 - 1; x += 6) {
    prop({ k: 'tree', x: x + 0.5, y: IZONE.y0 + 2.8, solid: 1, v: 1 });
    prop({ k: 'bench', x: x + 2.5, y: IZONE.y0 + 4.2 });
  }
  std(3, 2);
  house(3, 2, 1, 2);
  house(3, 2, 7, 2);
  house(3, 2, 14, 2);
  shop(3, 2, 1, 10, 7, 5, 'Post', { aw: '#f2c200', job: 'post' });
  big(3, 2, 9, 9, 7, 6, 'Bank', {
    z: 240,
    wall: '#b9c6d2',
    roof: '#5d6870',
    rows: 1,
    heli: 1,
    act: islBank,
    txt: 'In die Bank gehen (Kontostand)',
  });
  house(3, 2, 16, 10, 4, 5);
  std(4, 2);
  house(4, 2, 1, 2);
  house(4, 2, 7, 2);
  house(4, 2, 14, 2);
  tower(4, 2, 1, 9, 6, 6);
  tower(4, 2, 8, 9, 6, 6);
  tower(4, 2, 15, 9, 5, 6);

  // --- Reihe 3 ---
  std(0, 3);
  house(0, 3, 1, 2);
  house(0, 3, 7, 2);
  house(0, 3, 14, 2);
  shop(0, 3, 1, 10, 7, 5, 'Tankstelle', {
    aw: '#2fbfa5',
    act: () =>
      toast(
        '<b>Tankstelle:</b> „Alle Autos auf der Insel fahren mit Strom. Laden ist hier umsonst, du musst nie tanken!“',
        4500,
      ),
    txt: 'In die Tankstelle gehen',
  });
  fill(BX(0) + 9, BY(3) + 9, 11, 7, IT_LOT);
  fill(BX(0) + 10, BY(3) + 16, 9, 1, IT_LOT);
  bld(0, 3, 11, 10, 8, 3, { kind: 'canopy', solid: false, z: 46, roof: '#eef2f4' });
  for (const x of [12.5, 15.5, 18.5]) prop({ k: 'charger', x: BX(0) + x, y: BY(3) + 11.9, solid: 1 });
  std(1, 3);
  tower(1, 3, 2, 1, 6, 6);
  house(1, 3, 10, 2);
  house(1, 3, 15, 2, 4, 5);
  house(1, 3, 1, 10);
  house(1, 3, 7, 10);
  house(1, 3, 14, 10);
  std(2, 3);
  house(2, 3, 1, 2);
  house(2, 3, 14, 2);
  big(2, 3, 3, 9, 14, 6, 'Schule', {
    z: 84,
    wall: '#f0d9b5',
    roof: '#b5543a',
    act: () => toast('<b>Schule:</b> Heute ist schulfrei! Auf dem Schulhof spielen ein paar Kinder Fangen.'),
    txt: 'Zur Schule gehen',
  });
  std(3, 3);
  house(3, 3, 1, 2);
  house(3, 3, 7, 2);
  house(3, 3, 14, 2);
  sale(3, 3, 1, 9, 7, 6, 'Stadthaus', 22000, 's2');
  house(3, 3, 10, 10);
  tower(3, 3, 15, 9, 5, 6);
  std(4, 3);
  house(4, 3, 1, 2);
  house(4, 3, 8, 2);
  house(4, 3, 14, 2);
  sale(4, 3, 1, 9, 8, 6, 'Strandvilla', 40000, 'v1');
  sale(4, 3, 11, 9, 8, 6, 'Strandvilla', 40000, 'v2');

  // Bäume in Gärten und Vorgärten
  for (let c = 0; c < 5; c++)
    for (let r = 0; r < 4; r++) {
      const x0 = BX(c),
        y0 = BY(r);
      for (let i = 0; i < 20; i++) {
        if (i % 3 === 1) tree(x0 + i, y0);
        if (i % 5 === 2 && tAt(x0 + i, y0 + 15) === IT_GRASS && tAt(x0 + i, y0 + 16) !== IT_LOT)
          tree(x0 + i, y0 + 15);
      }
      for (let j = 1; j < 15; j++)
        for (let i = 0; i < 20; i++)
          if (tAt(x0 + i, y0 + j) === IT_GRASS && hh(x0 + i, y0 + j) % 5 === 0) tree(x0 + i, y0 + j);
    }
  // Laternen an den Straßen
  for (const y of IRY)
    for (let x = 12; x < 143; x += 7)
      for (const yy of [y - 1, y + 4])
        if (tAt(x, yy) === IT_WALK) prop({ k: 'lamp', x: x + 0.5, y: yy + 0.55 });
  for (const x of IRX)
    for (let y = 13; y < 101; y += 7)
      for (const xx of [x - 1, x + 4])
        if (tAt(xx, y) === IT_WALK) prop({ k: 'lamp', x: xx + 0.5, y: y + 0.55 });
  // Strand: Palmen und Sonnenschirme
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (T[j * w + i] !== IT_SAND || Math.abs(i - 76) < 5) continue;
      const q = hh(i * 7, j * 3);
      if (q % 19 === 0) prop({ k: 'palm', x: i + 0.5, y: j + 0.8, solid: 1, v: q % 3 });
      else if (q % 37 === 1) prop({ k: 'umbrella', x: i + 0.5, y: j + 0.6, col: ICOLS[q % ICOLS.length] });
    }
  prop({ k: 'ferry', x: 76, y: 111.2 });
  ISL.mapLabels.push([76, 106, 'Fähre']);

  // feste Kacheln
  for (let i = 0; i < w * h; i++) if (T[i] === IT_WATER || T[i] === IT_POND || T[i] === IT_BLD) S[i] = 1;
  // Markierungen
  const inRows = (j) => IRY.some((y) => j >= y - 1 && j <= y + 4),
    inCols = (i) => IRX.some((x) => i >= x - 1 && i <= x + 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      if (T[k] !== IT_ROAD) continue;
      if (IRX.some((x) => i === x + 2) && !inRows(j)) MK[k] = 1;
      else if (IRY.some((y) => j === y + 2) && !inCols(i)) MK[k] = 2;
      if (IRX.some((x) => i >= x && i <= x + 3) && IRY.some((y) => j === y - 1 || j === y + 4)) MK[k] = 3;
      if (IRY.some((y) => j >= y && j <= y + 3) && IRX.some((x) => i === x - 1 || i === x + 4)) MK[k] = 4;
    }
  // Bordsteinplätze für Taxi-Fahrgäste
  for (let j = 1; j < h - 1; j++)
    for (let i = 1; i < w - 1; i++) {
      if (T[j * w + i] !== IT_WALK || S[j * w + i]) continue;
      const road = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([a, b]) => T[(j + b) * w + i + a] === IT_ROAD);
      if (road && !inRows(j) !== !inCols(i)) ISL.curbs.push([i + 0.5, j + 0.5]);
    }
  for (const b of ISL.blds) {
    if (b.res) ISL.doors.push(b);
    if (b.name && b.kind !== 'canopy' && b.kind !== 'sale')
      ISL.mapLabels.push([b.x + b.w / 2, b.y + b.h / 2, b.name]);
  }
  m.objs = [];
  ISL.map = m;
  islBuildMini();
}

function islBuildMini() {
  const m = ISL.map,
    k = 4,
    cv2 = document.createElement('canvas');
  cv2.width = ISW * k;
  cv2.height = ISH * k;
  const c = cv2.getContext('2d');
  const COL = {
    [IT_WATER]: '#2f86b8',
    [IT_SAND]: '#ecd59b',
    [IT_GRASS]: '#7cc35a',
    [IT_ROAD]: '#53585e',
    [IT_WALK]: '#cfccc4',
    [IT_PATH]: '#dcc9a0',
    [IT_PLAZA]: '#d4bd9a',
    [IT_PARK]: '#6db650',
    [IT_LOT]: '#6a6f75',
    [IT_DOCK]: '#b07a45',
    [IT_BLD]: '#9a9a9a',
    [IT_POND]: '#4aa3c9',
  };
  for (let j = 0; j < ISH; j++)
    for (let i = 0; i < ISW; i++) {
      c.fillStyle = COL[m.T[j * ISW + i]] || '#000';
      c.fillRect(i * k, j * k, k, k);
    }
  for (const o of ISL.props)
    if (o.k === 'tree' || o.k === 'palm') {
      c.fillStyle = o.k === 'palm' ? '#3f9a3a' : '#2f7a3a';
      c.beginPath();
      c.arc(o.x * k, (o.y - 0.3) * k, k * 0.6, 0, 7);
      c.fill();
    }
  for (const b of ISL.blds) {
    c.fillStyle = b.kind === 'canopy' ? '#eef2f4' : b.roof;
    c.fillRect(b.x * k, b.y * k, b.w * k, b.h * k);
    c.strokeStyle = 'rgba(0,0,0,.35)';
    c.lineWidth = 1;
    c.strokeRect(b.x * k + 0.5, b.y * k + 0.5, b.w * k - 1, b.h * k - 1);
  }
  ISL.mini = cv2;
}

// ----- Bewohner und Verkehr -----
const INAMES = [
  'Lena',
  'Tom',
  'Frau Yilmaz',
  'Herr Becker',
  'Opa Jupp',
  'Sara',
  'Ben',
  'Frau Novak',
  'Ali',
  'Mila',
  'Herr Ito',
  'Emma',
  'Paul',
  'Oma Rosi',
  'Jonas',
  'Lea',
  'Noah',
  'Frau Weber',
  'Can',
  'Ida',
];
const ILINES = [
  'Ich wohne im Hochhaus da drüben, ganz oben. Von dort sieht man das Meer!',
  'Hast du schon das Autohaus gesehen? Der Sportwagen ist ein Traum.',
  'In der Pizzeria suchen sie immer Boten. Mit dem Auto bekommst du mehr Trinkgeld.',
  'Autos dürfen nur auf der Straße fahren. Die Gehwege und Fußwege sind für uns!',
  'Wie bist du denn auf die Insel gekommen? Durch eine Scheune?! Komisch.',
  'Die Fähre unten am Strand bringt dich zurück aufs Festland.',
  'Ein paar Häuser hier sind zu verkaufen. Achte auf die roten Schilder!',
  'In der Fußgängerzone darf kein Auto fahren. Herrlich ruhig.',
  'Im Café kannst du arbeiten. Die Rezeptkarte hilft, wenn du nicht weißt, was in einen Cappuccino gehört.',
  'Ich arbeite in der Bank. Ganz oben ist ein Landeplatz für Hubschrauber!',
  'Mit einem eigenen Auto kannst du bei der Taxizentrale Fahrgäste fahren. Das bringt richtig viel.',
  'Im Rathaus erklärt dir die Bürgermeisterin alles über die Insel.',
];

function islCorner(c, r, k) {
  const bx = IRX[c] + 5,
    by = IRY[r] + 5;
  return [
    [bx - 0.5, by - 0.5],
    [bx + 20.5, by - 0.5],
    [bx + 20.5, by + 16.5],
    [bx - 0.5, by + 16.5],
  ][k];
}

function islInitLife() {
  const R = rng(777);
  ISL.peds = [];
  for (let n = 0; n < 48; n++) {
    const c = Math.floor(R() * 5),
      r = Math.floor(R() * 4),
      k = Math.floor(R() * 4),
      [x, y] = islCorner(c, r, k),
      p = {
        c,
        r,
        k,
        x,
        y,
        dir: R() < 0.5 ? 1 : -1,
        sp: 1.3 + R() * 0.6,
        look: randLook(R),
        name: INAMES[n % INAMES.length],
        face: 'down',
        ang: Math.PI / 2,
        phase: 0,
        pause: R() * 2,
        nightOut: n % 3 === 0,
      };
    p.k = (p.k + p.dir + 4) % 4;
    p.to = islCorner(c, r, p.k);
    // irgendwo auf der Strecke anfangen
    const t = R();
    p.x = x + (p.to[0] - x) * t;
    p.y = y + (p.to[1] - y) * t;
    ISL.peds.push(p);
  }
  ISL.cars = [];
  for (let n = 0; n < 26; n++) {
    const m = n < 2 ? 'bus' : n < 6 ? 'taxi' : pick(['klein', 'kombi', 'gelaende', 'klein'], R);
    const car = {
      m,
      col: m === 'bus' ? '#2f6fb0' : m === 'taxi' ? '#f2c200' : pick(ICOLS, R),
      c: Math.floor(R() * 6),
      r: Math.floor(R() * 5),
      d: Math.floor(R() * 4),
      v: 0,
      a: 0,
      pts: [],
      stopT: 0,
      ghostT: 0,
      x: 0,
      y: 0,
    };
    islAiNext(car);
    car.x = car.pts[0][0];
    car.y = car.pts[0][1];
    car.a = Math.atan2(IDV[car.d][1], IDV[car.d][0]);
    ISL.cars.push(car);
  }
}

function islEdge(c, r, d) {
  const c2 = c + IDV[d][0],
    r2 = r + IDV[d][1];
  if (c2 < 0 || r2 < 0 || c2 > 5 || r2 > 4) return false;
  if (d % 2 === 0 && r === IZONE.r && Math.min(c, c2) === IZONE.c) return false;
  return true;
}

function islAiNext(car) {
  const back = (car.d + 2) % 4;
  let opts = [0, 1, 2, 3].filter((d) => d !== back && islEdge(car.c, car.r, d));
  if (!opts.length) opts = [back];
  const d =
    opts.includes(car.d) && Math.random() < 0.45 ? car.d : opts[Math.floor(Math.random() * opts.length)];
  const [dx, dy] = IDV[d],
    rx = -dy,
    ry = dx;
  const cx = IRX[car.c] + 2,
    cy = IRY[car.r] + 2,
    c2 = car.c + dx,
    r2 = car.r + dy,
    nx = IRX[c2] + 2,
    ny = IRY[r2] + 2;
  car.pts = [
    [cx + dx * 2.3 + rx, cy + dy * 2.3 + ry],
    [nx - dx * 2.3 + rx, ny - dy * 2.3 + ry],
  ];
  car.c = c2;
  car.r = r2;
  car.d = d;
}

const islHour = () => 6 + state.t * 24;
const islTileAt = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y);
  return i < 0 || j < 0 || i >= ISW || j >= ISH ? IT_WATER : ISL.map.T[j * ISW + i];
};

function islPedTick(dt) {
  const late = islHour() >= 21.5;
  for (const p of ISL.peds) {
    p.hid = late && !p.nightOut && !(p.down > 0);
    if (p.hid) continue;
    if (p.down > 0) {
      // geschlagen oder angefahren: liegt kurz da, steht auf und rennt weg
      p.down -= dt;
      p.phase = 0;
      if (p.down <= 0) {
        p.flee = 4;
        p.pause = 0;
        float(p.x, p.y - 1.4, pick(['Hilfe!', 'Polizei!', 'Lass mich!'], Math.random), '#fff8e6');
      }
      continue;
    }
    if (p.flee > 0) p.flee -= dt;
    if (p.pause > 0) {
      p.pause -= dt;
      p.phase = 0;
      continue;
    }
    const dx = p.to[0] - p.x,
      dy = p.to[1] - p.y,
      d = Math.hypot(dx, dy);
    if (d < 0.05) {
      islPedNext(p);
      continue;
    }
    const sp = Math.min(d, p.sp * (p.flee > 0 ? 2.3 : 1) * dt);
    p.x += (dx / d) * sp;
    p.y += (dy / d) * sp;
    p.phase += dt * 10;
    p.ang = Math.atan2(dy, dx);
    p.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
  }
}

function islPedNext(p) {
  if (Math.random() < 0.3) {
    // über die Straße zum Nachbarblock
    const X = {
      0: [
        [-1, 0, 1],
        [0, -1, 3],
      ],
      1: [
        [1, 0, 0],
        [0, -1, 2],
      ],
      2: [
        [1, 0, 3],
        [0, 1, 1],
      ],
      3: [
        [-1, 0, 2],
        [0, 1, 0],
      ],
    }[p.k].filter(([a, b]) => p.c + a >= 0 && p.c + a < 5 && p.r + b >= 0 && p.r + b < 4);
    if (X.length) {
      const [a, b, k] = X[Math.floor(Math.random() * X.length)];
      p.c += a;
      p.r += b;
      p.k = k;
      p.to = islCorner(p.c, p.r, p.k);
      return;
    }
  }
  if (Math.random() < 0.2) p.pause = 0.5 + Math.random() * 2;
  p.k = (p.k + p.dir + 4) % 4;
  p.to = islCorner(p.c, p.r, p.k);
}

function islAiTick(dt) {
  const obs = [];
  if (!GHOST) obs.push([player.x, player.y, player]);
  for (const car of islS().cars) obs.push([car.x, car.y, car]);
  for (const p of ISL.peds) if (!p.hid && islTileAt(p.x, p.y) === IT_ROAD) obs.push([p.x, p.y, p]);
  for (const k of CRIME.cops) obs.push([k.x, k.y, k]);
  for (const m of CRIME.men) obs.push([m.x, m.y, m]);
  if (ISL.job && ISL.job.pax && ISL.job.phase === 'pick')
    obs.push([ISL.job.pick[0], ISL.job.pick[1], ISL.job]);
  const sid = sceneId();
  for (const o of others.values()) if (o.sc === sid && !o.gh) obs.push([o.x, o.y, o]);
  for (const car of ISL.cars) {
    obs.push([car.x, car.y, car]);
    if (car.m === 'bus') {
      obs.push([car.x - Math.cos(car.a) * 1.1, car.y - Math.sin(car.a) * 1.1, car]);
      obs.push([car.x + Math.cos(car.a) * 1.1, car.y + Math.sin(car.a) * 1.1, car]);
    }
  }
  for (const car of ISL.cars) {
    const look = car.m === 'bus' ? 3.4 : 2.3,
      ca = Math.cos(car.a),
      sa = Math.sin(car.a);
    let block = false;
    if (car.wreck > 0) {
      car.v = 0; // Totalschaden: steht, bis der Abschleppdienst kommt
      continue;
    }
    if (car.ghostT > 0) car.ghostT -= dt;
    else
      for (const [ox, oy, o] of obs) {
        if (o === car) continue;
        const rx = ox - car.x,
          ry = oy - car.y,
          f = rx * ca + ry * sa;
        if (f <= 0.2 || f > look) continue;
        if (Math.abs(-rx * sa + ry * ca) < 0.85) {
          block = true;
          break;
        }
      }
    const vmax = car.m === 'bus' ? 4.2 : 6;
    if (block) {
      car.v = Math.max(0, car.v - 14 * dt);
      car.stopT += dt;
      if (car.stopT > 4) {
        car.ghostT = 1.5;
        car.stopT = 0;
      }
    } else {
      car.stopT = 0;
      car.v = Math.min(vmax, car.v + 5 * dt);
    }
    let step = car.v * dt;
    while (step > 0) {
      const [tx, ty] = car.pts[0],
        dx = tx - car.x,
        dy = ty - car.y,
        d = Math.hypot(dx, dy);
      if (d <= step) {
        car.x = tx;
        car.y = ty;
        step -= d;
        car.pts.shift();
        if (!car.pts.length) islAiNext(car);
      } else {
        car.x += (dx / d) * step;
        car.y += (dy / d) * step;
        step = 0;
        let da = Math.atan2(dy, dx) - car.a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        car.a += da * Math.min(1, dt * 8);
      }
    }
  }
}

// ----- Selbst Auto fahren -----
function islDrivable(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y);
  if (i < 0 || j < 0 || i >= ISW || j >= ISH) return false;
  const k = j * ISW + i,
    t = ISL.map.T[k];
  return (t === IT_ROAD || t === IT_LOT || t === IT_WALK) && !ISL.map.S[k];
}

function islCarPts(x, y, a, M, pad) {
  const ca = Math.cos(a),
    sa = Math.sin(a),
    hl = M.L / TILE / 2 - (pad || 0.08),
    hw = M.W / TILE / 2 - (pad || 0.08);
  return [
    [x, y],
    [x + ca * hl, y + sa * hl],
    [x - ca * hl, y - sa * hl],
    [x + ca * hl - sa * hw, y + sa * hl + ca * hw],
    [x + ca * hl + sa * hw, y + sa * hl - ca * hw],
    [x - ca * hl - sa * hw, y - sa * hl + ca * hw],
    [x - ca * hl + sa * hw, y - sa * hl - ca * hw],
  ];
}

const islCarFits = (x, y, a, M) => islCarPts(x, y, a, M).every(([px, py]) => islDrivable(px, py));

// Stehende Laternen auf dem Bürgersteig sind im Weg (umgefahren werden sie in islLampHits)
function islLampBlocks(x, y, a, M) {
  const pts = islCarPts(x, y, a, M, 0.02);
  for (const o of ISL.props)
    if (o.k === 'lamp' && !o.down && Math.abs(o.x - x) < 2 && Math.abs(o.y - y) < 2)
      for (const [px, py] of pts) if (Math.hypot(o.x - px, o.y - py) < 0.32) return true;
  return false;
}

function islCarHit(x, y, a, M, self) {
  const mine = islCarPts(x, y, a, M, 0.2).slice(0, 3);
  const test = (o, N) => {
    const th = islCarPts(o.x, o.y, o.a, N, 0.2).slice(0, 3);
    for (const p of mine) for (const q of th) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.62) return true;
    return false;
  };
  for (const car of ISL.cars)
    if (Math.abs(car.x - x) < 4 && Math.abs(car.y - y) < 4 && test(car, ICARS[car.m])) return car;
  for (const car of islS().cars)
    if (car !== self && Math.abs(car.x - x) < 4 && Math.abs(car.y - y) < 4 && test(car, ICARS[car.m]))
      return car;
  for (const car of CRIME.cops)
    if (Math.abs(car.x - x) < 4 && Math.abs(car.y - y) < 4 && test(car, ICARS.police)) return car;
  return null;
}

function islEnterCar(i) {
  const car = islS().cars[i];
  if (!car) return;
  ISL.drive = { i, v: 0 };
  player.x = car.x;
  player.y = car.y;
  player.ang = player.rang = car.a;
  player.jz = 0;
  if (!ISL.driveHelp) {
    ISL.driveHelp = true;
    toast(
      `<b>Du sitzt in deinem ${ICARS[car.m].n}!</b> Lenk mit W/A/S/D oder den Pfeiltasten in die Richtung, in die du fahren willst. Leertaste: hupen. E: aussteigen. Autos fahren nur auf Straßen und Parkplätzen.`,
      7000,
    );
  }
}

function islExitCar() {
  const d = ISL.drive;
  if (!d) return;
  if (Math.abs(d.v) > 1.5) return toast('Halt zuerst an, dann kannst du aussteigen.');
  const car = islS().cars[d.i],
    a = car.a;
  const tries = [
    [Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2), 0.95],
    [Math.cos(a - Math.PI / 2), Math.sin(a - Math.PI / 2), 0.95],
    [Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2), 1.5],
    [Math.cos(a - Math.PI / 2), Math.sin(a - Math.PI / 2), 1.5],
    [Math.cos(a), Math.sin(a), 1.4],
    [-Math.cos(a), -Math.sin(a), 1.4],
  ];
  for (const [ux, uy, r] of tries) {
    const nx = car.x + ux * r,
      ny = car.y + uy * r;
    if (!blocked(nx, ny)) {
      ISL.drive = null;
      player.x = nx;
      player.y = ny;
      player.moving = false;
      changed();
      return;
    }
  }
  toast('Hier ist kein Platz zum Aussteigen.');
}

function islHorn() {
  ISL.honk = 0.4;
  float(player.x, player.y - 1.2, 'HUP HUP!', '#ffe08a');
  for (const p of ISL.peds)
    if (!p.hid && Math.hypot(p.x - player.x, p.y - player.y) < 4 && p.pause <= 0) {
      p.pause = 0.6;
      float(p.x, p.y - 1.4, '!', '#fff8e6');
    }
}

function islDriveTick(dt) {
  const d = ISL.drive,
    s = islS(),
    car = s.cars[d.i];
  if (!car) {
    ISL.drive = null;
    return;
  }
  const M = ICARS[car.m];
  let mx = 0,
    my = 0;
  if (modal.hidden && !tv) {
    if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
    if (keys.has('d') || keys.has('arrowright')) mx += 1;
    if (keys.has('w') || keys.has('arrowup')) my -= 1;
    if (keys.has('s') || keys.has('arrowdown')) my += 1;
    mx += joy.x;
    my += joy.y;
  }
  const mag = Math.min(1, Math.hypot(mx, my));
  let na = car.a;
  if (mag > 0.15) {
    const ta = Math.atan2(my, mx);
    let df = ta - car.a;
    df = Math.atan2(Math.sin(df), Math.cos(df));
    if (Math.abs(df) > 2.4) {
      // gegen die Fahrtrichtung: bremsen, dann rückwärts
      if (d.v > 0.3) d.v = Math.max(0, d.v - M.acc * 2.2 * dt);
      else d.v = Math.max(-3.5, d.v - M.acc * 0.6 * dt);
    } else if (d.v < -0.3) d.v = Math.min(0, d.v + M.acc * 2.2 * dt);
    else {
      const turn = 2.8 * Math.min(1, 0.4 + Math.abs(d.v) / 5);
      na = car.a + Math.max(-turn * dt, Math.min(turn * dt, df));
      const want = M.v * mag * (Math.abs(df) > 1.1 ? 0.45 : 1);
      if (d.v < want) d.v = Math.min(want, d.v + M.acc * dt);
      else d.v = Math.max(want, d.v - M.acc * 1.5 * dt);
    }
  } else d.v -= Math.sign(d.v) * Math.min(Math.abs(d.v), 6 * dt);
  // Steht das Auto irgendwie neben der Straße, darf es sich frei bewegen, bis es wieder passt.
  const free = !islCarFits(car.x, car.y, car.a, M);
  const hitNow = islCarHit(car.x, car.y, car.a, M, car),
    lampNow = islLampBlocks(car.x, car.y, car.a, M);
  const ok = (x, y, a) => {
    if (free) return true;
    if (!islCarFits(x, y, a, M) || (!lampNow && islLampBlocks(x, y, a, M))) return false;
    const h = islCarHit(x, y, a, M, car);
    return !h || h === hitNow;
  };
  if (na !== car.a) {
    // An einer Kante beim Lenken ein Stück zurückrutschen, damit man nicht hängen bleibt
    const ca = Math.cos(car.a),
      sa = Math.sin(car.a);
    for (const b of [0, 0.08, 0.16, 0.24])
      if (ok(car.x - ca * b, car.y - sa * b, na)) {
        car.x -= ca * b;
        car.y -= sa * b;
        car.a = na;
        break;
      }
  }
  const step = d.v * dt,
    v0 = d.v;
  let stuck = false;
  if (step) {
    const nx = car.x + Math.cos(car.a) * step,
      ny = car.y + Math.sin(car.a) * step;
    if (ok(nx, ny, car.a)) {
      car.x = nx;
      car.y = ny;
    } else if (Math.abs(nx - car.x) > 0.002 && ok(nx, car.y, car.a)) {
      car.x = nx;
      d.v *= 0.92;
    } else if (Math.abs(ny - car.y) > 0.002 && ok(car.x, ny, car.a)) {
      car.y = ny;
      d.v *= 0.92;
    } else {
      // Gegen ein anderes Auto: dein Auto bleibt heil, das andere nicht (und das ist ein Verbrechen)
      const other = islCarHit(nx, ny, car.a, M, car);
      if (other) crimeCarBump(other, Math.abs(d.v));
      if (Math.abs(d.v) > 4) {
        float(car.x, car.y - 1.2, 'Rums!', '#ff8a8a');
        chips(
          car.x + Math.cos(car.a) * 0.8,
          car.y + Math.sin(car.a) * 0.8,
          8,
          ['#c9c6bf', '#8a8a8a', '#fff'],
          6,
        );
      }
      d.v = -d.v * 0.2;
      stuck = true;
    }
  }
  islLampHits(car, M, v0, stuck);
  islGarageBug(car, M, stuck);
  // Fußgänger springen zur Seite
  if (Math.abs(d.v) > 1)
    for (const p of ISL.peds) {
      if (p.hid) continue;
      const fx = car.x + Math.cos(car.a) * 0.8,
        fy = car.y + Math.sin(car.a) * 0.8;
      if (Math.hypot(p.x - fx, p.y - fy) < 0.75) {
        // zu schnell zum Ausweichen: umgefahren
        if (Math.abs(d.v) > 3.5 && !(p.down > 0)) {
          crimeRunOver(p, car);
          continue;
        }
        const sx = -Math.sin(car.a),
          sy = Math.cos(car.a),
          side = (p.x - car.x) * sx + (p.y - car.y) * sy >= 0 ? 1 : -1;
        p.x += sx * side * 1.1;
        p.y += sy * side * 1.1;
        p.pause = 0.8;
        float(p.x, p.y - 1.4, 'Hey!', '#fff8e6');
      }
    }
  player.x = car.x;
  player.y = car.y;
  player.ang = player.rang = car.a;
  player.moving = Math.abs(d.v) > 0.2;
  const ca = Math.cos(car.a),
    sa = Math.sin(car.a);
  player.face = Math.abs(ca) > Math.abs(sa) ? (ca < 0 ? 'left' : 'right') : sa < 0 ? 'up' : 'down';
  const z = 1 - Math.min(0.36, (Math.abs(d.v) / 15) * 0.36);
  ISL.zoom += (z - ISL.zoom) * Math.min(1, dt * 2);
}

// Straßenlaternen umfahren: wer mit Schwung gegen den Bordstein neben einer Laterne fährt, knickt sie um.
// Am nächsten Morgen (oder nach zwei Minuten) haben die Stadtwerke sie wieder aufgestellt.
function islLampHits(car, M, v, stuck) {
  if (Math.abs(v) < 1.5) return;
  const dir = v > 0 ? 1 : -1,
    ca = Math.cos(car.a) * dir,
    sa = Math.sin(car.a) * dir,
    hl = M.L / TILE / 2,
    hw = M.W / TILE / 2;
  const front = [
    [car.x + ca * hl, car.y + sa * hl],
    [car.x + ca * hl - sa * hw, car.y + sa * hl + ca * hw],
    [car.x + ca * hl + sa * hw, car.y + sa * hl - ca * hw],
  ];
  const reach = stuck ? 0.62 : 0.42;
  for (const o of ISL.props) {
    if (o.k !== 'lamp' || o.down || Math.abs(o.x - car.x) > 3 || Math.abs(o.y - car.y) > 3) continue;
    if (!front.some(([x, y]) => Math.hypot(o.x - x, o.y - y) < reach)) continue;
    o.down = { t: 0, a: Math.atan2(o.y - car.y, o.x - car.x), day: state.day };
    chips(o.x, o.y - 0.6, 14, ['#3a3f45', '#e8eef2', '#fff3b0', '#9aa3ab'], 10);
    float(o.x, o.y - 1.6, 'Krach!', '#ffd23f');
    if (ISL.drive) ISL.drive.v *= 0.6;
    moment('lamp1', 'Eine Straßenlaterne umgefahren!', 'coin');
  }
}

function islLampTick(dt) {
  for (const o of ISL.props)
    if (o.k === 'lamp' && o.down) {
      o.down.t += dt;
      if (o.down.t > 120 || o.down.day !== state.day) o.down = null;
    }
}

// ----- Insel betreten und verlassen -----
function islEnsure() {
  if (ISL.map) return;
  islBuild();
  islInitLife();
}

function islScene() {
  islEnsure();
  scene = {
    island: true,
    shop: true,
    label: 'Glücksinsel',
    house: { n: 0 },
    floor: 'is',
    map: ISL.map,
    outX: 34.5,
    outY: 8.9,
  };
}

function enterIsland(how) {
  if (player.mount) dismount();
  player.sit = null;
  player.work = null;
  player.jz = 0;
  islScene();
  const hb = how === 'dock' ? null : islHomeB();
  if (hb) {
    player.x = hb.fx;
    player.y = hb.fy + 0.2;
    player.face = 'down';
    player.ang = player.rang = Math.PI / 2;
  } else {
    player.x = 75.9;
    player.y = 104.6;
    player.face = 'up';
    player.ang = player.rang = -Math.PI / 2;
  }
  ISL.zoom = 1;
  moment('island1', 'Die geheime Glücksinsel entdeckt!', 'coin');
  toast(
    hb
      ? '<b>Glücksinsel!</b> Du landest direkt vor deinem Inselhaus.'
      : '<b>Willkommen auf der Glücksinsel!</b> Eine ganze Stadt mit Autohaus, Läden und Hochhäusern. In der Pizzeria, im Café, an der Kasse im Supermarkt und an vielen anderen Orten kannst du arbeiten und Münzen verdienen. Die Fähre unten am Steg bringt dich zurück.',
    8000,
  );
}

function leaveIsland() {
  if (ISL.drive) return;
  if (CRIME.lvl)
    return toast(
      '<b>Die Polizei kontrolliert die Fähre!</b> Solange du gesucht wirst, kommst du hier nicht weg.',
    );
  if (ISL.job) islJobEnd('Du fährst zurück aufs Festland. Der Auftrag ist abgebrochen.');
  leaveHouse();
  player.x = 34.5;
  player.y = 8.9;
  toast('<b>Die Fähre bringt dich zurück.</b> Du stehst wieder vor der Scheune.', 4000);
}

// Scheune: fünfmal hinein und hinaus in 10 Sekunden
let barnTrips = [];

function leaveBarn() {
  leaveHouse();
  const t = Date.now();
  barnTrips = barnTrips.filter((x) => t - x < 10000);
  barnTrips.push(t);
  if (barnTrips.length >= 3 && barnTrips.length < 5)
    chips(34.5, 7.4, 6 + barnTrips.length * 3, ['#bfe8ff', '#ffe08a', '#ffffff'], 14);
  if (barnTrips.length >= 5) {
    barnTrips = [];
    chips(34.5, 7.2, 34, ['#bfe8ff', '#ffe08a', '#ffffff', '#8fd0ff'], 40);
    float(34.5, 6.4, '🌀', '#bfe8ff');
    toast('<b>Ein Wirbelwind fegt aus der Scheune…</b> und trägt dich übers Meer!', 3500);
    setTimeout(() => {
      if (scene || player.mount) return;
      enterIsland();
    }, 1200);
  }
}

// ----- Eigenes Haus auf der Insel -----
function buildIslHome(b) {
  const m = {
    w: IW,
    h: IH,
    S: new Uint8Array(IW * IH),
    T: new Uint8Array(IW * IH).fill(1),
    objs: [],
    labels: [],
  };
  const T = (x, y, w, hh, v) => {
    for (let j = y; j < y + hh; j++) for (let i = x; i < x + w; i++) m.T[j * IW + i] = v;
  };
  T(0, 0, IW, 1, 0);
  T(0, IH - 1, IW, 1, 0);
  T(0, 0, 1, IH, 0);
  T(IW - 1, 0, 1, IH, 0);
  T(11, 1, 1, IH - 2, 0);
  T(11, 4, 1, 2, 1);
  T(11, 9, 1, 2, 1);
  T(12, 7, 8, 1, 0);
  T(12, 8, 8, 5, 3);
  T(1, 8, 5, 5, 2);
  const O = (o) => {
    o.solid = o.solid !== false;
    m.objs.push(o);
    return o;
  };
  O({
    k: 'door',
    x: 5,
    y: 13,
    w: 1,
    h: 1,
    solid: false,
    ix: 5.5,
    iy: 12.6,
    r: 1.1,
    txt: 'Haus verlassen',
    act: () => islFromHome(b),
  });
  O({ k: 'rug', x: 3, y: 2, w: 5, h: 3, solid: false, c: b.villa ? '#2f7a5a' : '#5a7ab0' });
  O({
    k: 'tv',
    x: 4,
    y: 1,
    w: 2,
    h: 1,
    ix: 5,
    iy: 2.4,
    r: 1.2,
    txt: 'Fernsehen',
    act: () =>
      toast(
        pick(
          [
            'Inselfernsehen: „Neuer Rekord! Ein Pizzabote hat in 20 Sekunden geliefert.“',
            'Es läuft eine Sendung über Delfine vor der Glücksinsel.',
            'Wetterbericht: Sonne, ein bisschen Wind, und abends ein Regenbogen über dem Hafen.',
            'Werbung: „Der neue Sportwagen im Autohaus. Nur 50.000 Glücksmünzen!“',
          ],
          Math.random,
        ),
      ),
  });
  O({ k: 'ctable', x: 4, y: 3, w: 2, h: 1 });
  O({
    k: 'sofa',
    x: 3,
    y: 5,
    w: 4,
    h: 1,
    c: b.villa ? '#2f7a5a' : '#3d6fb0',
    ix: 5,
    iy: 6.4,
    r: 1.4,
    txt: 'Auf dem Sofa ausruhen',
    act: rest,
  });
  O({ k: 'plant', x: 1, y: 1, w: 1, h: 1 });
  O({ k: 'plant', x: 10, y: 1, w: 1, h: 1 });
  O({
    k: 'shelf',
    x: 8,
    y: 1,
    w: 2,
    h: 1,
    ix: 9,
    iy: 2.4,
    r: 1.2,
    txt: 'Hausvertrag lesen',
    act: () => islContract(b),
  });
  O({ k: 'table', x: 2, y: 10, w: 2, h: 1 });
  O({ k: 'chair', x: 1, y: 10, w: 1, h: 1, solid: false });
  O({ k: 'chair', x: 4, y: 10, w: 1, h: 1, solid: false });
  O({ k: 'plant', x: 1, y: 12, w: 1, h: 1 });
  if (b.villa)
    O({
      k: 'pingpong',
      x: 6,
      y: 9,
      w: 4,
      h: 2,
      ix: 8,
      iy: 11.6,
      r: 1.6,
      txt: 'Tischtennis spielen',
      act: pingpong,
    });
  const bed = O({
    k: 'bed',
    x: 13,
    y: 1,
    w: 1,
    h: 2,
    c: '#e5484d',
    ix: 14.2,
    iy: 2.1,
    r: 1.3,
    txt: 'Ins Bett legen',
  });
  bed.hx = 13.5;
  bed.hy = 1.55;
  bed.wx = 14.6;
  bed.wy = 3.4;
  bed.act = () => goSleep(bed);
  O({ k: 'nightstand', x: 14, y: 1, w: 1, h: 1 });
  O({ k: 'wardrobe', x: 18, y: 1, w: 1, h: 1 });
  O({ k: 'rug', x: 14, y: 4, w: 3, h: 2, solid: false, c: '#e5484d' });
  O({
    k: 'tub',
    x: 17,
    y: 11,
    w: 2,
    h: 1,
    ix: 18,
    iy: 10.3,
    r: 1.3,
    txt: 'Baden',
    act: () => toast('Herrlich, ein Schaumbad mit Meerblick!'),
  });
  O({
    k: 'toilet',
    x: 13,
    y: 8,
    w: 1,
    h: 1,
    ix: 13.5,
    iy: 9.4,
    r: 1.1,
    txt: 'Toilette benutzen',
    act: () => toast('Spülung drücken… rauscht!'),
  });
  O({
    k: 'basin',
    x: 15,
    y: 8,
    w: 1,
    h: 1,
    ix: 15.5,
    iy: 9.4,
    r: 1.1,
    txt: 'Hände waschen',
    act: () => toast('Hände gewaschen. Blitzsauber!'),
  });
  m.labels.push(
    [1.15, 12.55, b.villa ? 'Villa' : 'Wohnzimmer'],
    [12.15, 6.1, 'Schlafzimmer'],
    [12.15, 12.55, 'Bad'],
  );
  for (const o of m.objs)
    if (o.solid)
      for (let j = o.y; j < o.y + o.h; j++) for (let i = o.x; i < o.x + o.w; i++) m.S[j * IW + i] = 1;
  for (let i = 0; i < m.S.length; i++) if (m.T[i] === 0) m.S[i] = 1;
  return m;
}

function islEnterHome(b) {
  scene = {
    shop: true,
    label: b.name + ' (dein Haus)',
    house: { n: 0 },
    floor: 'ih' + b.sid,
    map: buildIslHome(b),
    outX: 34.5,
    outY: 8.9,
    ihome: b.sid,
  };
  player.x = 5.5;
  player.y = 11.9;
  player.face = 'up';
  player.ang = player.rang = -Math.PI / 2;
}

function islFromHome(b) {
  if (player.sleep) wake();
  player.sit = null;
  islScene();
  player.x = b.fx;
  player.y = b.fy + 0.2;
  player.face = 'down';
  player.ang = player.rang = Math.PI / 2;
}

function islContract(b) {
  const back = Math.round(b.price * 0.75);
  openModal(
    `<h2>Hausvertrag</h2><p><b>${esc(b.name)}</b>, ${esc(b.addr)}, Glücksinsel. Gekauft für ${fmtC(b.price)} Glücksmünzen.</p><p>Solange dir das Haus gehört, landest du nach dem Scheunen-Wirbel direkt vor deiner Haustür. Du kannst es für ${fmtC(back)} Münzen zurückverkaufen, dann darf es jemand anderes kaufen.</p><div class="actions"><button id="issell">Verkaufen (${fmtC(back)} Münzen)</button><button class="go" id="cls">Behalten</button></div>`,
  );
  $('cls').onclick = closeModal;
  $('issell').onclick = async () => {
    if (ISL.busy) return;
    ISL.busy = true;
    try {
      if (IHDB && MYID) await ihEdit(b.sid, (cur) => (cur && cur.owner === MYID ? 'delete' : null));
    } catch (e) {
      ISL.busy = false;
      return toast('Das hat nicht geklappt. Versuch es gleich nochmal.');
    }
    ISL.busy = false;
    const s = islS();
    if (s.home !== b.sid) return;
    s.home = null;
    state.coins += back;
    closeModal();
    islFromHome(b);
    toast(`<b>Haus verkauft.</b> Du bekommst ${fmtC(back)} Glücksmünzen zurück.`);
    changed();
  };
}

function islSaleCard(b) {
  const own = islHomeB();
  openModal(
    `<h2>${esc(b.name)} zu verkaufen</h2><p>${esc(b.addr)}. Preis: <b>${fmtC(b.price)} Glücksmünzen</b>. Du hast ${fmtC(state.coins)}.</p><p>Mit einem eigenen Haus hast du einen Wohnsitz auf der Insel: ein Bett zum Schlafen, ein Sofa, einen Fernseher${b.villa ? ' und sogar eine Tischtennisplatte' : ''}. Und wenn du durch die Scheune auf die Insel kommst, landest du direkt vor deiner Haustür.</p>${own ? `<p class="keys">Du hast schon ein Haus auf der Insel (${esc(own.name)}, ${esc(own.addr)}). Verkauf es zuerst, der Vertrag liegt dort im Regal.</p>` : ''}<div class="actions"><button class="go" id="isbuy" ${own || state.coins < b.price ? 'disabled' : ''}>Kaufen</button><button id="cls">Abbrechen</button></div>`,
  );
  $('cls').onclick = closeModal;
  $('isbuy').onclick = () => islBuyHouse(b);
}

async function islBuyHouse(b) {
  const s = islS();
  if (islHomeB() || state.coins < b.price || ISL.busy) return;
  ISL.busy = true;
  try {
    if (IHDB && MYID) {
      const r = await ihEdit(b.sid, (cur) =>
        cur && cur.owner ? null : { owner: MYID, by: (state.name || 'Jemand').slice(0, 14), at: Date.now() },
      );
      if (!r) {
        ISL.busy = false;
        closeModal();
        return toast('Schade, das Haus hat gerade jemand anderes gekauft.');
      }
    }
  } catch (e) {
    ISL.busy = false;
    return toast('Das hat nicht geklappt. Versuch es gleich nochmal.');
  }
  ISL.busy = false;
  if (state.coins < b.price) return;
  state.coins -= b.price;
  s.home = b.sid;
  closeModal();
  float(player.x, player.y - 1.6, '-' + fmtC(b.price), '#ffd23f');
  toast(
    `<b>Glückwunsch!</b> ${b.villa ? 'Die' : 'Das'} ${esc(b.name)} gehört jetzt dir. Geh zur Haustür und drück <b>E</b>.`,
    5000,
  );
  moment('islhome', 'Ein eigenes Haus auf der Glücksinsel gekauft!', 'house');
  changed();
}

// ----- Läden -----
function islEarn(n) {
  n = Math.round(n);
  if (n <= 0) return;
  const s = islS();
  state.coins += n;
  s.earned += n;
  float(player.x, player.y - 1.8, '+' + n, '#ffd23f');
  changed();
}

const islLvl = (k) => Math.min(10, Math.floor((islS().jobs[k] || 0) / 3));
const islMult = (k) => 1 + islLvl(k) * 0.1;

function islJobCard(b) {
  const k = b.job,
    J = IJOBS[k],
    lv = islLvl(k),
    s = islS();
  const needCar = J.kind === 'taxi' && !s.cars.length;
  openModal(
    `<h2>${esc(b.name)}</h2><p>Hier kannst du als <b>${J.n}</b> arbeiten. ${J.desc}</p><p>Lohn: ${J.pay}. Deine Erfahrung: <b>Stufe ${lv}</b>${lv ? ` (+${lv * 10} % Lohn)` : ''}. Alle drei Schichten steigst du eine Stufe auf, bis Stufe 10.</p>${needCar ? '<p class="keys">Dafür brauchst du ein eigenes Auto. Das gibt es im Autohaus.</p>' : ''}${ISL.job ? '<p class="keys">Du hast gerade schon einen Auftrag. Mach den zuerst fertig.</p>' : ''}<div class="actions"><button class="go" id="isgo" ${needCar || ISL.job ? 'disabled' : ''}>Arbeiten</button><button id="cls">Später</button></div>`,
  );
  $('cls').onclick = closeModal;
  $('isgo').onclick = () => islStartJob(k, b);
}

function islStartJob(k, b) {
  const J = IJOBS[k];
  if (ISL.job) return;
  if (J.kind === 'deliver') {
    closeModal();
    const stops = [];
    let px = b.fx,
      py = b.fy;
    for (let n = 0; n < J.stops; n++) {
      let t = null;
      for (let tries = 0; tries < 60; tries++) {
        const c = ISL.doors[Math.floor(Math.random() * ISL.doors.length)];
        if (stops.includes(c) || Math.abs(c.fx - px) + Math.abs(c.fy - py) < 18) continue;
        t = c;
        break;
      }
      if (!t) t = ISL.doors[Math.floor(Math.random() * ISL.doors.length)];
      stops.push(t);
      px = t.fx;
      py = t.fy;
    }
    ISL.job = { k, stops, i: 0, t: 0, fx: b.fx, fy: b.fy };
    islStopSetup();
    toast(
      `<b>${J.n}:</b> Bring ${J.stops > 1 ? `${J.stops} ${J.item === 'Paket' ? 'Pakete' : J.item}` : `${J.item === 'Pizza' ? 'die Pizza' : 'den Blumenstrauß'}`} zu <b>${esc(stops[0].addr)}</b>. Folge dem gelben Pfeil!`,
      5000,
    );
  } else if (J.kind === 'taxi') {
    closeModal();
    const pick0 = islFarCurb(player.x, player.y, 12, 45);
    ISL.job = {
      k,
      pax: { look: randLook(Math.random), name: pick(INAMES, Math.random) },
      phase: 'pick',
      pick: pick0,
      t: 0,
      lim: 60,
    };
    toast(
      `<b>Taxi:</b> ${esc(ISL.job.pax.name)} wartet am Straßenrand. Fahr mit deinem Auto hin (gelber Pfeil) und halt neben dem Fahrgast an.`,
      5500,
    );
  } else islShift(k);
}

function islFarCurb(x, y, dmin, dmax) {
  for (let t = 0; t < 200; t++) {
    const c = ISL.curbs[Math.floor(Math.random() * ISL.curbs.length)],
      d = Math.abs(c[0] - x) + Math.abs(c[1] - y);
    if (d >= dmin && d <= dmax) return c;
  }
  return ISL.curbs[Math.floor(Math.random() * ISL.curbs.length)];
}

function islStopSetup() {
  const j = ISL.job,
    t = j.stops[j.i],
    fx = j.i ? j.stops[j.i - 1].fx : j.fx,
    fy = j.i ? j.stops[j.i - 1].fy : j.fy;
  j.dist = Math.abs(t.fx - fx) + Math.abs(t.fy - fy);
  j.lim = Math.round(20 + j.dist * 0.42);
  j.t = 0;
}

function islJobEnd(msg) {
  ISL.job = null;
  if (msg) toast(msg, 4500);
}

function islJobTarget() {
  const j = ISL.job;
  if (!j) return null;
  if (j.stops) {
    const t = j.stops[j.i];
    return [t.fx, t.fy];
  }
  return j.phase === 'pick' ? j.pick : j.drop;
}

function islJobTick(dt) {
  const j = ISL.job;
  if (!j) return islBar('');
  const J = IJOBS[j.k];
  j.t += dt;
  const [tx, ty] = islJobTarget(),
    dd = Math.hypot(tx - player.x, ty - player.y),
    slow = !ISL.drive || Math.abs(ISL.drive.v) < 1.5,
    here = ISL.drive ? dd < 2.8 && slow : dd < 1.4;
  const left = Math.max(0, Math.ceil(j.lim - j.t)),
    far = Math.round(Math.abs(tx - player.x) + Math.abs(ty - player.y));
  if (j.stops) {
    const t = j.stops[j.i];
    if (here) {
      const fast = j.t < j.lim * 0.5,
        pay = (J.base + J.per * j.dist) * islMult(j.k) * (fast ? 1.5 : 1);
      islEarn(pay);
      toast(
        `<b>Geliefert!</b> ${fast ? 'So schnell! Mit Trinkgeld: ' : ''}+${Math.round(pay)} Glücksmünzen.`,
        3000,
      );
      chips(t.fx, t.fy - 0.4, 14, ['#ffd23f', '#fff8e6', '#ffb36b'], 10);
      j.i++;
      if (j.i >= j.stops.length) return islJobDone(j.k);
      islStopSetup();
      toast(`Nächstes ${J.item}: <b>${esc(j.stops[j.i].addr)}</b>.`, 4000);
      return;
    }
    if (j.t > j.lim)
      return islJobEnd(`<b>Zu spät!</b> Der Kunde hat nicht mehr gewartet. Diesmal gibt es nichts.`);
    islBar(
      `${J.item}${j.stops.length > 1 ? ` ${j.i + 1}/${j.stops.length}` : ''} → <b>${esc(t.addr)}</b> · noch <b>${left} s</b> · ${far} m`,
    );
    return;
  }
  // Taxi
  if (j.phase === 'pick') {
    if (ISL.drive && dd < 2.8 && slow) {
      j.phase = 'drop';
      j.from = j.pick;
      j.drop = islFarCurb(j.pick[0], j.pick[1], 30, 140);
      j.dist = Math.abs(j.drop[0] - j.pick[0]) + Math.abs(j.drop[1] - j.pick[1]);
      j.lim = Math.round(15 + j.dist * 0.3);
      j.t = 0;
      const a = islAreaAt(j.drop[0], j.drop[1]);
      j.to = a;
      toast(`<b>${esc(j.pax.name)} steigt ein:</b> „Bitte bring mich ${esc(islTo(a))}!“`, 4000);
      return;
    }
    if (j.t > j.lim) return islJobEnd('Der Fahrgast hat ein anderes Taxi genommen.');
    islBar(`Taxi: <b>${esc(j.pax.name)}</b> abholen · noch <b>${left} s</b> · ${far} m`);
    return;
  }
  if (!ISL.drive) {
    j.t -= dt * 0.5;
    islBar(`Taxi: Steig wieder ein, <b>${esc(j.pax.name)}</b> wartet im Auto!`);
    return;
  }
  if (dd < 2.8 && slow) {
    const fast = j.t < j.lim * 0.6,
      pay = (J.base + J.per * j.dist) * islMult(j.k) * (fast ? 1.4 : 1);
    islEarn(pay);
    toast(
      `<b>${esc(j.pax.name)}:</b> „Danke fürs Fahren!“ ${fast ? 'Mit Trinkgeld: ' : ''}+${Math.round(pay)} Glücksmünzen.`,
      3500,
    );
    return islJobDone(j.k);
  }
  if (j.t > j.lim)
    return islJobEnd(
      `<b>${esc(j.pax.name)}:</b> „Das dauert zu lange, ich laufe den Rest.“ Diesmal gibt es nichts.`,
    );
  islBar(`Taxi: <b>${esc(j.pax.name)}</b> ${esc(islTo(j.to))} · noch <b>${left} s</b> · ${far} m`);
}

function islJobDone(k) {
  const s = islS();
  const before = islLvl(k);
  s.jobs[k] = (s.jobs[k] || 0) + 1;
  ISL.job = null;
  islBar('');
  moment('isljob1', 'Zum ersten Mal auf der Glücksinsel gearbeitet!', 'coin');
  if (islLvl(k) > before)
    setTimeout(
      () =>
        toast(`<b>Stufe ${islLvl(k)} als ${IJOBS[k].n}!</b> Ab jetzt ${islLvl(k) * 10} % mehr Lohn.`, 4500),
      1200,
    );
  if (s.earned >= 9000)
    moment('isl9000', '9.000 Glücksmünzen auf der Insel verdient. Genug für ein Auto!', 'coin');
  changed();
}

function islBar(html) {
  let el = document.getElementById('isbar');
  if (!el) {
    el = document.createElement('div');
    el.id = 'isbar';
    el.className = 'panel';
    el.hidden = true;
    document.body.appendChild(el);
  }
  if (html === ISL.barHtml) return;
  ISL.barHtml = html;
  el.hidden = !html;
  el.innerHTML = html;
}

// „zum Autohaus“, „ins Lindenviertel“, „in die Fußgängerzone“ …
function islTo(a) {
  if (/viertel$/.test(a)) return 'ins ' + a;
  if (a === 'Strandvillen') return 'zu den Strandvillen';
  if (a === 'Skyline') return 'zur Skyline';
  if (/(zone|stelle|Ecke)$/.test(a)) return 'zur ' + a;
  return 'zum ' + a;
}

function islAreaAt(x, y) {
  const t = islTileAt(x, y);
  if (t === IT_SAND || t === IT_WATER) return 'Strand';
  if (t === IT_DOCK) return 'Fähranleger';
  if (x >= IZONE.x0 && x <= IZONE.x1 + 1 && y >= IZONE.y0 && y <= IZONE.y1 + 1) return 'Fußgängerzone';
  let best = null,
    bd = 1e9;
  for (let c = 0; c < 5; c++)
    for (let r = 0; r < 4; r++) {
      const cx = IRX[c] + 15,
        cy = IRY[r] + 13,
        d = Math.abs(cx - x) / 13 + Math.abs(cy - y) / 11;
      if (d < bd) {
        bd = d;
        best = IAREA[c][r];
      }
    }
  return best;
}

// ----- Schichten in den Läden (Kasse, Café, Eisdiele, Werkstatt) -----
const IGOODS = [
  ['Milch', 2],
  ['Brot', 3],
  ['Äpfel', 4],
  ['Käse', 5],
  ['Saft', 3],
  ['Nudeln', 2],
  ['Schokolade', 1],
  ['Eier', 3],
  ['Bananen', 2],
  ['Joghurt', 1],
  ['Reis', 2],
  ['Tomaten', 3],
  ['Pizza', 6],
  ['Müsli', 4],
];
const ICAFE = [
  ['Kakao', ['Milch', 'Kakaopulver']],
  ['Kakao mit Sahne', ['Milch', 'Kakaopulver', 'Sahne']],
  ['Cappuccino', ['Espresso', 'Milchschaum']],
  ['Latte macchiato', ['Espresso', 'Milch', 'Milchschaum']],
  ['Zitronentee mit Honig', ['Tee', 'Zitrone', 'Honig']],
  ['Chai Latte', ['Tee', 'Milch', 'Zimt']],
  ['Espresso', ['Espresso']],
  ['Heiße Milch mit Honig', ['Milch', 'Honig']],
];
const ICAFE_ING = [
  'Espresso',
  'Milch',
  'Milchschaum',
  'Kakaopulver',
  'Sahne',
  'Tee',
  'Zitrone',
  'Honig',
  'Zimt',
];
const IEIS_SORTS = ['Vanille', 'Schoko', 'Erdbeere', 'Zitrone', 'Minze', 'Mango'],
  IEIS_TOPS = ['Sahne', 'Streusel', 'Schokosoße'];
const IARR = ['⬆', '➡', '⬇', '⬅'];
const listDe = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1]);
const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function islShift(k) {
  ISL.shift = { k, i: 0, ok: 0, n: 5, fb: '' };
  islShiftNext();
}

function islShiftNext() {
  const sh = ISL.shift;
  if (!sh) return;
  if (sh.i >= sh.n) return islShiftEnd();
  const kind = IJOBS[sh.k].kind;
  if (kind === 'kasse') islKasse(sh);
  else if (kind === 'recipe') islRecipe(sh);
  else islMemo(sh);
}

function islAnswer(sh, ok, msg) {
  if (ISL.shift !== sh) return;
  sh.i++;
  if (ok) {
    sh.ok++;
    islEarn(IJOBS[sh.k].pay1 * islMult(sh.k));
  }
  sh.fb = `<p class="isfb ${ok ? 'ok' : 'bad'}">${ok ? '✔' : '✘'} ${msg}</p>`;
  islShiftNext();
}

function islShiftEnd() {
  const sh = ISL.shift;
  ISL.shift = null;
  modalClosable = true;
  closeModal();
  if (sh.ok === sh.n) islEarn(60 * islMult(sh.k));
  toast(
    `<b>Schicht geschafft!</b> ${sh.ok} von ${sh.n} richtig.${sh.ok === sh.n ? ' Fehlerfrei: 60 Münzen Bonus!' : ''}`,
    4500,
  );
  islJobDone(sh.k);
}

function islShiftBind(sh) {
  $('cls').onclick = () => {
    ISL.shift = null;
    closeModal();
    toast('Schicht beendet. Bis zum nächsten Mal!');
  };
}

function islKasse(sh) {
  const R = Math.random,
    n = 2 + Math.floor(R() * 3),
    list = [],
    used = new Set();
  let sum = 0;
  while (list.length < n) {
    const g = IGOODS[Math.floor(R() * IGOODS.length)];
    if (used.has(g[0])) continue;
    used.add(g[0]);
    const q = R() < 0.3 ? 2 : 1;
    list.push([g[0], g[1], q]);
    sum += g[1] * q;
  }
  const opts = new Set([sum]);
  while (opts.size < 4) {
    const v = sum + Math.floor(R() * 9) - 4;
    if (v > 0) opts.add(v);
  }
  openModal(
    `<h2>Supermarkt-Kasse</h2>${sh.fb}<p>Kunde ${sh.i + 1} von ${sh.n} legt aufs Band:</p><ul>${list.map(([nm, p, q]) => `<li>${q > 1 ? `<b>2 ×</b> ${nm} (je ${p} Münzen)` : `${nm}: ${p} Münzen`}</li>`).join('')}</ul><p>Wie viel kostet alles zusammen?</p><div class="actions">${shuffle(
      [...opts],
    )
      .map((v) => `<button class="go" data-v="${v}">${v} Münzen</button>`)
      .join('')}</div><div class="actions"><button id="cls">Schicht beenden</button></div>`,
  );
  islShiftBind(sh);
  sheet.querySelectorAll('[data-v]').forEach(
    (bt) =>
      (bt.onclick = () => {
        const v = +bt.dataset.v;
        islAnswer(
          sh,
          v === sum,
          v === sum ? `Richtig, ${sum} Münzen!` : `Leider falsch, es waren ${sum} Münzen.`,
        );
      }),
  );
}

function islRecipe(sh) {
  let name, need, ing, card, title;
  if (sh.k === 'cafe') {
    const r = ICAFE[Math.floor(Math.random() * ICAFE.length)];
    name = r[0];
    need = r[1];
    ing = ICAFE_ING;
    title = 'Café Sonne';
    card = `<p class="keys"><b>Rezeptkarte:</b> ${ICAFE.map((r) => `${r[0]} = ${r[1].join(' + ')}`).join(' · ')}</p>`;
  } else {
    const cont = Math.random() < 0.5 ? 'Waffel' : 'Becher',
      sorts = shuffle([...IEIS_SORTS]).slice(0, 1 + Math.floor(Math.random() * 3)),
      tops = shuffle([...IEIS_TOPS]).slice(0, Math.floor(Math.random() * 3));
    need = [cont, ...sorts, ...tops];
    name = `${cont === 'Waffel' ? 'Eine Waffel' : 'Ein Becher'} mit ${listDe(sorts)}${tops.length ? ', dazu ' + listDe(tops) : ''}`;
    ing = ['Waffel', 'Becher', ...IEIS_SORTS, ...IEIS_TOPS];
    title = 'Eisdiele';
    card = '<p class="keys">Tipp: Erst Waffel oder Becher, dann die Sorten, dann das Obendrauf.</p>';
  }
  const sel = new Set();
  openModal(
    `<h2>${title}</h2>${sh.fb}<p>Bestellung ${sh.i + 1} von ${sh.n}: <b>${name}</b></p>${card}<div class="isopts">${ing.map((x) => `<button data-i="${x}">${x}</button>`).join('')}</div><div class="actions"><button class="go" id="isok">Servieren</button><button id="cls">Schicht beenden</button></div>`,
  );
  islShiftBind(sh);
  sheet.querySelectorAll('[data-i]').forEach(
    (bt) =>
      (bt.onclick = () => {
        const x = bt.dataset.i;
        if (sel.has(x)) sel.delete(x);
        else sel.add(x);
        bt.classList.toggle('on', sel.has(x));
      }),
  );
  $('isok').onclick = () => {
    const ok = sel.size === need.length && need.every((x) => sel.has(x));
    islAnswer(
      sh,
      ok,
      ok ? 'Genau richtig, der Gast freut sich!' : `Nicht ganz. Richtig wäre: ${need.join(' + ')}.`,
    );
  };
}

function islMemo(sh) {
  const n = 3 + sh.i,
    seq = Array.from({ length: n }, () => Math.floor(Math.random() * 4)),
    i0 = sh.i;
  openModal(
    `<h2>Autowerkstatt</h2>${sh.fb}<p>Auto ${sh.i + 1} von ${sh.n}: Merk dir die Reihenfolge der Schrauben!</p><div class="ismemo">${seq.map((k) => IARR[k]).join(' ')}</div><div class="actions"><button id="cls">Schicht beenden</button></div>`,
  );
  islShiftBind(sh);
  setTimeout(
    () => {
      if (ISL.shift !== sh || sh.i !== i0 || modal.hidden) return;
      const got = [];
      openModal(
        `<h2>Autowerkstatt</h2><p>Auto ${sh.i + 1} von ${sh.n}: Jetzt du! Zieh die Schrauben in der richtigen Reihenfolge an.</p><div class="ismemo" id="ismg">${'·'.repeat(n).split('').join(' ')}</div><div class="isarrows">${IARR.map((a, k) => `<button class="go" data-k="${k}">${a}</button>`).join('')}</div><div class="actions"><button id="cls">Schicht beenden</button></div>`,
      );
      islShiftBind(sh);
      sheet.querySelectorAll('[data-k]').forEach(
        (bt) =>
          (bt.onclick = () => {
            if (ISL.shift !== sh || sh.i !== i0) return;
            const k = +bt.dataset.k;
            got.push(k);
            $('ismg').textContent =
              got.map((q) => IARR[q]).join(' ') +
              ' ' +
              '·'
                .repeat(n - got.length)
                .split('')
                .join(' ');
            if (k !== seq[got.length - 1])
              return islAnswer(
                sh,
                false,
                `Falsche Schraube! Richtig war: ${seq.map((q) => IARR[q]).join(' ')}`,
              );
            if (got.length === n) islAnswer(sh, true, 'Alle Schrauben sitzen. Das Auto ist fertig!');
          }),
      );
    },
    1400 + n * 550,
  );
}

// ----- andere Läden und Häuser -----
function islKiosk() {
  toast(
    '<b>Inselzeitung:</b> ' +
      pick(
        [
          '„Neuer Sportwagen im Autohaus eingetroffen!“',
          '„Pizzeria Sole sucht schnelle Boten.“',
          '„Strandvillen mit Meerblick zu verkaufen.“',
          '„Rätsel: Wie kommen eigentlich all die Leute vom Festland auf die Insel?“',
          '„Taxizentrale: Wer ein eigenes Auto hat, kann bei uns gut verdienen.“',
        ],
        Math.random,
      ),
    4500,
  );
}

function islBooks() {
  toast(
    '<b>Bücherei:</b> ' +
      pick(
        [
          'Du liest ein Buch über Leuchttürme. Spannend!',
          'Im Regal steht „Die Glücksinsel und ihre Geheimnisse“. Seite 1: „Manche kommen durch die Scheune…“',
          'Die Bibliothekarin flüstert: „Pssst! Hier wird gelesen.“',
        ],
        Math.random,
      ),
    4500,
  );
}

function islRathaus() {
  openModal(
    `<h2>Rathaus</h2><p><b>Die Bürgermeisterin:</b> „Willkommen auf der Glücksinsel! Hier ein paar Tipps:“</p><ul><li><b>Arbeiten:</b> Pizzeria, Blumenladen und Post liefern aus. Im Supermarkt, im Café, in der Eisdiele und in der Autowerkstatt arbeitest du drinnen. Mit eigenem Auto zahlt die Taxizentrale am besten.</li><li><b>Autohaus:</b> Ein Kleinwagen kostet 9.000, ein Sportwagen 50.000 Glücksmünzen. Autos fahren nur auf Straßen und Parkplätzen.</li><li><b>Wohnen:</b> Häuser mit rotem Schild sind zu verkaufen. Mit eigenem Haus landest du direkt vor deiner Tür.</li><li><b>Zurück:</b> Die Fähre am Steg unten bringt dich aufs Festland.</li></ul><div class="actions"><button class="go" id="cls">Danke!</button></div>`,
  );
  $('cls').onclick = closeModal;
}

function islHotel() {
  toast(
    islHour() >= 19
      ? '<b>Hotel Seeblick:</b> „Leider sind heute alle Zimmer belegt. Mit einem eigenen Haus hast du immer ein Bett!“'
      : '<b>Hotel Seeblick:</b> „Herzlich willkommen! Unser Restaurant oben im 20. Stock hat den schönsten Blick der Insel.“',
    4500,
  );
}

function islBakery() {
  if (state.coins < 22) return toast('Ein Brot kostet 22 Glücksmünzen.');
  state.coins -= 22;
  state.inv.bread = (state.inv.bread || 0) + 1;
  float(player.x, player.y - 1.6, '+1 Brot', '#ffb36b');
  toast('<b>Bäckerei:</b> „Frisch aus dem Ofen. Guten Appetit!“');
  changed();
}

function islToys() {
  toast(
    '<b>Spielwaren:</b> ' +
      pick(
        [
          'Im Schaufenster steht ein Modell vom Sportwagen. Genau wie im Autohaus!',
          'Du probierst einen Kreisel aus. Er dreht sich ewig.',
          'Ein ferngesteuertes Boot! Leider nur zum Anschauen.',
        ],
        Math.random,
      ),
  );
}

function islKino() {
  if (state.coins < 15) return toast('Eine Kinokarte kostet 15 Glücksmünzen.');
  state.coins -= 15;
  toast(
    '<b>Kino:</b> Heute läuft ' +
      pick(
        [
          '„Das Geheimnis der Scheune“. Sehr spannend!',
          '„Pizza-Turbo“, ein lustiger Film über einen Pizzaboten.',
          '„Die Brücke über den Fluss“. Am Ende klatschen alle.',
          '„Delfine vor der Glücksinsel“. Wunderschön!',
        ],
        Math.random,
      ),
    4500,
  );
  moment('islkino', 'Auf der Glücksinsel im Kino gewesen!', 'coin');
  changed();
}

function islBank() {
  const s = islS(),
    hb = islHomeB();
  openModal(
    `<h2>Bank</h2><p>Kontostand: <b>${fmtC(state.coins)} Glücksmünzen</b>.</p><p>Auf der Insel verdient: ${fmtC(s.earned)} Münzen.</p><p>Autos: ${s.cars.length ? s.cars.map((c) => ICARS[c.m].n).join(', ') : 'noch keins'}. Haus: ${hb ? esc(hb.name) + ', ' + esc(hb.addr) : 'noch keins'}.</p><p class="keys">Erfahrung: ${Object.keys(
      IJOBS,
    )
      .map((k) => `${IJOBS[k].n} Stufe ${islLvl(k)}`)
      .join(' · ')}</p><div class="actions"><button class="go" id="cls">Schließen</button></div>`,
  );
  $('cls').onclick = closeModal;
}

function islFreeSpot() {
  const s = islS();
  for (const sp of ISL.spots) if (!s.cars.some((c) => Math.hypot(c.x - sp[0], c.y - sp[1]) < 1.2)) return sp;
  return ISL.spots[0];
}

function islAutohaus() {
  const s = islS(),
    col = ISL.pickCol;
  const cards = ICAR_SHOP.map((k) => {
    const M = ICARS[k];
    return `<div class="iscar"><b>${M.n}</b> · ${fmtC(M.price)} Glücksmünzen<br><span class="keys">${M.desc} Tempo: ${'★'.repeat(M.st)}${'☆'.repeat(5 - M.st)}</span><br><button class="go" data-buy="${k}" ${state.coins < M.price || s.cars.length >= IMAXCARS ? 'disabled' : ''}>Kaufen</button></div>`;
  }).join('');
  const mine =
    s.cars.length
      ? `<h3>Deine Autos</h3>${s.cars.map((c, i) => `<div class="iscar"><span class="isdot" style="background:${c.col}"></span> <b>${ICARS[c.m].n}</b> <button data-fetch="${i}">Auf den Parkplatz holen</button></div>`).join('')}`
      : '';
  openModal(
    `<h2>Autohaus</h2>${vcarAutohausHtml()}<p>Du hast <b>${fmtC(state.coins)}</b> Glücksmünzen. Such dir zuerst eine Farbe aus:</p><div class="iscols">${ICOLS.map((cl) => `<button data-col="${cl}" style="background:${cl}" class="${cl === col ? 'on' : ''}" aria-label="Farbe ${cl}"></button>`).join('')}</div>${cards}${s.cars.length >= IMAXCARS ? `<p class="keys">Mehr als ${IMAXCARS} Autos passen nicht auf den Parkplatz.</p>` : ''}${mine}<div class="actions"><button id="cls">Schließen</button></div>`,
  );
  $('cls').onclick = closeModal;
  sheet.querySelectorAll('[data-col]').forEach(
    (bt) =>
      (bt.onclick = () => {
        ISL.pickCol = bt.dataset.col;
        sheet.querySelectorAll('[data-col]').forEach((q) => q.classList.toggle('on', q === bt));
      }),
  );
  sheet.querySelectorAll('[data-buy]').forEach((bt) => (bt.onclick = () => islBuyCar(bt.dataset.buy)));
  sheet.querySelectorAll('[data-vback]').forEach(
    (bt) =>
      (bt.onclick = () => {
        closeModal();
        vcarFetchBack();
      }),
  );
  sheet.querySelectorAll('[data-fetch]').forEach(
    (bt) =>
      (bt.onclick = () => {
        const c = s.cars[+bt.dataset.fetch];
        if (!c || (ISL.drive && s.cars[ISL.drive.i] === c)) return;
        c.x = -99;
        const sp = islFreeSpot();
        c.x = sp[0];
        c.y = sp[1];
        c.a = sp[2];
        closeModal();
        toast(`Dein ${ICARS[c.m].n} steht jetzt auf dem Parkplatz vor dem Autohaus.`);
        changed();
      }),
  );
}

function islBuyCar(k) {
  const s = islS(),
    M = ICARS[k];
  if (!M || state.coins < M.price || s.cars.length >= IMAXCARS) return;
  state.coins -= M.price;
  const sp = islFreeSpot();
  s.cars.push({ m: k, col: ISL.pickCol, x: sp[0], y: sp[1], a: sp[2] });
  closeModal();
  float(player.x, player.y - 1.6, '-' + fmtC(M.price), '#ffd23f');
  toast(
    `<b>Glückwunsch zum ${M.n}!</b> Er steht draußen auf dem Parkplatz neben dem Autohaus. Stell dich daneben und drück <b>E</b> zum Einsteigen.`,
    6000,
  );
  moment('islcar', 'Das erste eigene Auto gekauft!', 'coin');
  if (k === 'sport') moment('islsport', 'Den Sportwagen gekauft. Brumm!', 'coin');
  changed();
}

function islTalk(p) {
  p.pause = 3;
  p.face =
    Math.abs(player.x - p.x) > Math.abs(player.y - p.y)
      ? player.x < p.x
        ? 'left'
        : 'right'
      : player.y < p.y
        ? 'up'
        : 'down';
  p.ang = Math.atan2(player.y - p.y, player.x - p.x);
  toast(`<b>${esc(p.name)}:</b> ${pick(ILINES, Math.random)}`, 5000);
}

function islDoorText(b) {
  if (b.kind === 'sale') {
    const d = ihOf(b.sid);
    if (!d) return `${b.name} ansehen (zu verkaufen: ${fmtC(b.price)} Münzen)`;
    if (ihMine(b.sid)) return 'Nach Hause gehen';
    return `Hier wohnt ${d.by || 'jemand'}`;
  }
  if (b.job) return `Bei ${b.name} arbeiten (${IJOBS[b.job].n})`;
  if (b.txt) return b.txt;
  return b.kind === 'tower' ? `Im Hochhaus klingeln (${b.addr})` : `Klingeln (${b.addr})`;
}

function islDoorAct(b) {
  if (!b.police && crimeDoorBlocked()) return;
  if (b.kind === 'sale') {
    const d = ihOf(b.sid);
    if (!d) return islSaleCard(b);
    if (ihMine(b.sid)) return islEnterHome(b);
    return toast(`Hier wohnt <b>${esc(d.by || 'jemand')}</b>. Die Tür ist abgeschlossen.`);
  }
  if (b.job) return islJobCard(b);
  if (b.act) return b.act();
  const fl = Math.max(2, Math.round(b.z / 22));
  toast(
    pick(
      b.kind === 'tower'
        ? [
            `Aus der Gegensprechanlage: „Hallo? Ich wohne im ${1 + Math.floor(Math.random() * fl)}. Stock. Komm doch mal hoch!“`,
            '„Wer ist da? Ah, der Pizzabote? Nein? Schade!“',
            `${fl} Stockwerke! Auf den Klingelschildern stehen ganz viele Namen.`,
          ]
        : [
            '„Hallo! Schön, dass du vorbeischaust. Leider habe ich gerade Kuchen im Ofen.“',
            'Drinnen bellt ein Hund. Niemand macht auf.',
            '„Guten Tag! Bist du neu auf der Insel?“',
            'Ein Kind winkt aus dem Fenster.',
          ],
      Math.random,
    ),
    4000,
  );
}

function islandInteractions() {
  const L = [],
    s = islS();
  if (ISL.drive) {
    L.push({
      x: player.x,
      y: player.y,
      r: 99,
      text: Math.abs(ISL.drive.v) > 1.5 ? 'Anhalten zum Aussteigen' : 'Aussteigen',
      act: islExitCar,
    });
    return L;
  }
  const px = player.x,
    py = player.y,
    near = (x, y) => Math.abs(x - px) < 5 && Math.abs(y - py) < 5;
  for (const b of ISL.blds)
    if (b.kind !== 'canopy' && near(b.fx, b.fy))
      L.push({ x: b.fx, y: b.fy, r: 1.3, text: islDoorText(b), act: () => islDoorAct(b) });
  s.cars.forEach((car, i) => {
    if (near(car.x, car.y))
      L.push({
        x: car.x,
        y: car.y,
        r: 1.6,
        text: `In deinen ${ICARS[car.m].n} einsteigen`,
        act: () => islEnterCar(i),
      });
  });
  for (const p of ISL.peds)
    if (!p.hid && !(p.down > 0) && near(p.x, p.y))
      L.push({ x: p.x, y: p.y, r: 1.1, text: `Mit ${p.name} reden`, act: () => islTalk(p) });
  for (const o of ISL.props) {
    if (o.k === 'fountain' && near(o.x, o.y))
      L.push({
        x: o.x,
        y: o.y + 0.7,
        r: 1.8,
        text: 'Eine Münze in den Brunnen werfen',
        act: () => {
          if (state.coins < 1) return toast('Du hast keine Münze dabei.');
          state.coins--;
          chips(o.x, o.y - 0.6, 10, ['#bfe8ff', '#ffd23f', '#ffffff'], 12);
          if (Math.random() < 0.12) {
            state.coins += 10;
            toast('<b>Plopp!</b> Der Brunnen spuckt 10 Glücksmünzen aus. Glück gehabt!');
          } else toast('Du wirfst eine Münze in den Brunnen und wünschst dir etwas. Pssst, nicht verraten!');
          changed();
        },
      });
    else if (o.k === 'ferry' && near(o.x, o.y - 2))
      L.push({ x: 76, y: 108.8, r: 1.8, text: 'Mit der Fähre zurück ins Dorf', act: leaveIsland });
  }
  return L;
}

// ----- Takt -----
function islandTick(dt) {
  const on = islOn(),
    inIsl = on || !!(scene && scene.ihome);
  crimeTick(dt, on, inIsl);
  if (!inIsl) {
    if (ISL.drive) ISL.drive = null;
    if (ISL.job) islJobEnd('Du hast die Insel verlassen. Der Auftrag ist abgebrochen.');
    if (ISL.barHtml) islBar('');
    if (ISL.zoom !== 1) ISL.zoom = 1;
    return;
  }
  if (ISL.honk > 0) ISL.honk -= dt;
  if (on) {
    islPedTick(dt);
    islAiTick(dt);
    if (ISL.drive) islDriveTick(dt);
    else ISL.zoom += (1 - ISL.zoom) * Math.min(1, dt * 2);
    islLampTick(dt);
    const a = islAreaAt(player.x, player.y);
    scene.label = 'Glücksinsel · ' + a;
  }
  islJobTick(dt);
}

// ----- Zeichnen -----
function islRR(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

function islTile(c, m, i, j) {
  const k = j * ISW + i,
    t = m.T[k],
    X = i * TILE,
    Y = j * TILE,
    h = hh(i, j),
    S = TILE + 0.6;
  if (t === IT_WATER || t === IT_POND) {
    c.fillStyle = t === IT_POND ? '#4aa3c9' : '#2f86b8';
    c.fillRect(X, Y, S, S);
    drawSeaTile(c, X, Y, i, j);
    if (t === IT_WATER && j > 0 && m.T[k - ISW] === IT_SAND) {
      c.fillStyle = 'rgba(255,255,255,.45)';
      c.fillRect(X, Y + 1 + Math.sin(now * 2 + i) * 1.5, TILE, 2);
    }
    return;
  }
  if (t === IT_SAND) {
    c.fillStyle = '#ecd59b';
    c.fillRect(X, Y, S, S);
    c.fillStyle = '#d9bf80';
    c.fillRect(X + (h % 26) + 3, Y + ((h >> 4) % 26) + 3, 2, 2);
    c.fillRect(X + ((h >> 8) % 26) + 3, Y + ((h >> 12) % 26) + 3, 2, 2);
    return;
  }
  if (t === IT_GRASS || t === IT_PARK) {
    c.fillStyle = t === IT_PARK ? '#74bd52' : '#7cc35a';
    c.fillRect(X, Y, S, S);
    if (h % 3 === 0) {
      c.fillStyle = 'rgba(40,90,30,.18)';
      c.fillRect(X + (h % 24) + 4, Y + ((h >> 5) % 24) + 4, 3, 5);
    }
    if (h % 11 === 0) {
      c.fillStyle = (h >> 3) % 2 ? '#fff3a0' : '#ffb3c9';
      c.fillRect(X + ((h >> 6) % 24) + 4, Y + ((h >> 9) % 24) + 4, 3, 3);
    }
    return;
  }
  if (t === IT_ROAD || t === IT_LOT) {
    c.fillStyle = t === IT_LOT ? '#62676d' : '#53585e';
    c.fillRect(X, Y, S, S);
    if (h % 5 === 0) {
      c.fillStyle = 'rgba(255,255,255,.05)';
      c.fillRect(X + (h % 24) + 2, Y + ((h >> 5) % 24) + 2, 6, 4);
    }
    const mk = m.MK[k];
    c.fillStyle = '#f2efe6';
    if (mk === 1) c.fillRect(X - 1.5, Y + 6, 3, 20);
    else if (mk === 2) c.fillRect(X + 6, Y - 1.5, 20, 3);
    else if (mk === 3) {
      c.fillRect(X + 3, Y + 3, 8, 26);
      c.fillRect(X + 19, Y + 3, 8, 26);
    } else if (mk === 4) {
      c.fillRect(X + 3, Y + 3, 26, 8);
      c.fillRect(X + 3, Y + 19, 26, 8);
    } else if (mk === 5) c.fillRect(X - 1, Y, 2, TILE);
    return;
  }
  if (t === IT_WALK) {
    c.fillStyle = '#cfccc4';
    c.fillRect(X, Y, S, S);
    c.fillStyle = '#bdb9b0';
    c.fillRect(X, Y + 15, TILE, 1);
    c.fillRect(X, Y + 31, TILE, 1);
    c.fillRect(X + (j % 2 ? 8 : 24), Y, 1, TILE);
    c.fillStyle = '#8f8b83';
    if (i > 0 && m.T[k - 1] === IT_ROAD) c.fillRect(X, Y, 3, TILE);
    if (i < ISW - 1 && m.T[k + 1] === IT_ROAD) c.fillRect(X + TILE - 3, Y, 3, TILE);
    if (j > 0 && m.T[k - ISW] === IT_ROAD) c.fillRect(X, Y, TILE, 3);
    if (j < ISH - 1 && m.T[k + ISW] === IT_ROAD) c.fillRect(X, Y + TILE - 3, TILE, 3);
    return;
  }
  if (t === IT_PATH) {
    c.fillStyle = '#dcc9a0';
    c.fillRect(X, Y, S, S);
    c.fillStyle = '#c9b482';
    for (let q = 0; q < 4; q++)
      c.fillRect(X + ((h >> (q * 4)) % 28) + 2, Y + ((h >> (q * 4 + 2)) % 28) + 2, 2, 2);
    return;
  }
  if (t === IT_PLAZA || t === IT_BLD) {
    for (let a = 0; a < 2; a++)
      for (let b = 0; b < 2; b++) {
        c.fillStyle = (a + b + i + j) % 2 ? '#d8c2a2' : '#ccb593';
        c.fillRect(X + a * 16, Y + b * 16, 16.6, 16.6);
      }
    return;
  }
  if (t === IT_DOCK) {
    c.fillStyle = '#b07a45';
    c.fillRect(X, Y, S, S);
    c.fillStyle = '#8a5a30';
    for (let q = 0; q < 4; q++) c.fillRect(X, Y + q * 8 + 7, TILE, 1.2);
    return;
  }
}

function islCarLook(c, m, col, hair) {
  const M = ICARS[m] || ICARS.klein,
    l = M.L / 2,
    w = M.W / 2;
  c.fillStyle = 'rgba(0,0,0,.28)';
  islRR(c, -l + 3, -w + 4, M.L, M.W, 6);
  c.fill();
  c.fillStyle = '#151515';
  const wx = l * (m === 'bus' ? 0.75 : 0.6);
  for (const sx of [-wx, wx]) {
    c.fillRect(sx - 5, -w - 1.5, 10, 4);
    c.fillRect(sx - 5, w - 2.5, 10, 4);
  }
  c.fillStyle = col;
  islRR(c, -l, -w, M.L, M.W, m === 'sport' ? 9 : 5);
  c.fill();
  c.strokeStyle = shade(col.length === 7 ? col : '#888888', -60);
  c.lineWidth = 1.2;
  c.stroke();
  // Scheinwerfer und Rücklichter
  c.fillStyle = '#fff6c8';
  c.fillRect(l - 3, -w + 2, 3, 4);
  c.fillRect(l - 3, w - 6, 3, 4);
  c.fillStyle = '#d0262b';
  c.fillRect(-l, -w + 2, 2.5, 4);
  c.fillRect(-l, w - 6, 2.5, 4);
  if (m === 'bus') {
    c.fillStyle = '#1f2c38';
    c.fillRect(l - 9, -w + 3, 5, M.W - 6);
    c.fillStyle = '#f4f4f4';
    c.fillRect(-l + 6, -w + 3, M.L - 18, M.W - 6);
    c.fillStyle = '#c9d3da';
    for (let q = 0; q < 3; q++) c.fillRect(-l + 14 + q * 22, -5, 12, 10);
    c.fillStyle = '#2f6fb0';
    c.fillRect(-l + 6, -w + 3, M.L - 18, 3);
    c.fillRect(-l + 6, w - 6, M.L - 18, 3);
    return;
  }
  const cab0 = m === 'sport' ? -l * 0.4 : -l * 0.55,
    cab1 = m === 'sport' ? l * 0.2 : l * 0.38;
  if (m === 'sport') {
    // offenes Dach: Sitze und Fahrer
    c.fillStyle = '#2a2a2a';
    islRR(c, cab0, -w + 3, cab1 - cab0, M.W - 6, 3);
    c.fill();
    c.fillStyle = '#1f2c38';
    c.fillRect(cab1, -w + 3, 4, M.W - 6);
    c.fillStyle = 'rgba(255,255,255,.85)';
    c.fillRect(cab1 + 6, -2.5, l - cab1 - 8, 1.6);
    c.fillRect(cab1 + 6, 1, l - cab1 - 8, 1.6);
    c.fillRect(-l + 2, -2.5, cab0 + l - 4, 1.6);
    c.fillRect(-l + 2, 1, cab0 + l - 4, 1.6);
    c.fillStyle = shade(col.length === 7 ? col : '#888888', -50);
    c.fillRect(-l - 2, -w + 1, 3, M.W - 2);
    c.fillStyle = hair || '#2a1d14';
    c.beginPath();
    c.arc((cab0 + cab1) / 2, -w * 0.35, 3.6, 0, 7);
    c.fill();
    return;
  }
  c.fillStyle = '#1f2c38';
  islRR(c, cab0, -w + 2.5, cab1 - cab0, M.W - 5, 3);
  c.fill();
  c.fillStyle = shade(col.length === 7 ? col : '#888888', 22);
  islRR(c, cab0 + 4, -w + 4, cab1 - cab0 - 10, M.W - 8, 2);
  c.fill();
  if (m === 'gelaende') {
    c.strokeStyle = '#3a3a3a';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(cab0 + 6, -w + 6);
    c.lineTo(cab1 - 8, -w + 6);
    c.moveTo(cab0 + 6, w - 6);
    c.lineTo(cab1 - 8, w - 6);
    c.stroke();
  }
  if (m === 'taxi') {
    c.fillStyle = '#222';
    c.fillRect((cab0 + cab1) / 2 - 5, -3, 10, 6);
    c.fillStyle = '#fff';
    c.font = 'bold 4px sans-serif';
    c.textAlign = 'center';
    c.fillText('TAXI', (cab0 + cab1) / 2, 1.5);
  }
  c.fillStyle = 'rgba(255,255,255,.2)';
  c.fillRect(cab1 + 3, -w + 3, l - cab1 - 6, 2);
}

function drawIsCar(c, x, y, a, m, col, hair) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  islCarLook(c, m, col, hair);
  c.restore();
}

function islWin(c, x, y, w, h, b, n, nt) {
  const lit = nt > 0.12 && hh(b.id * 131 + n, b.id) % 3 !== 0;
  c.fillStyle = nt > 0.25 ? '#2b3550' : '#a9d0e6';
  c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(255,255,255,.35)';
  c.fillRect(x + 1, y + 1, Math.max(1, w * 0.3), h - 2);
  if (lit) ISL.lights.push([x, y, w, h]);
}

function drawIsBld(c, b) {
  const X = b.x * TILE,
    Y = b.y * TILE,
    W = b.w * TILE,
    H = b.h * TILE,
    z = b.z,
    top = Y - z,
    fy = Y + H - z,
    nt = night();
  const behind =
    player.x > b.x - 0.2 &&
    player.x < b.x + b.w + 0.2 &&
    player.y < b.y + b.h - 0.05 &&
    player.y > b.y - z / TILE - 0.6;
  c.save();
  if (behind) c.globalAlpha = 0.42;
  // Schatten nach Osten
  c.fillStyle = 'rgba(0,0,0,.16)';
  c.fillRect(X + W, top + 14, Math.min(24, 5 + z * 0.08), Y + H - top - 14);
  if (b.kind === 'canopy') {
    c.fillStyle = '#9aa3ab';
    for (const px of [X + 6, X + W - 10]) c.fillRect(px, fy + 4, 4, z - 4);
    c.fillStyle = b.roof;
    c.fillRect(X, top, W, H);
    c.fillStyle = '#2fbfa5';
    c.fillRect(X, top + H - 8, W, 8);
    c.fillStyle = '#fff';
    c.font = 'bold 8px "Pixelify Sans", monospace';
    c.textAlign = 'center';
    c.fillText('STROM-TANKE', X + W / 2, top + H - 1.5);
    c.restore();
    return;
  }
  // Dach
  const flat = b.kind !== 'house' && b.kind !== 'sale';
  c.fillStyle = b.roof;
  c.fillRect(X - 2, top, W + 4, H);
  if (flat) {
    c.strokeStyle = shade(b.roof, -30);
    c.lineWidth = 4;
    c.strokeRect(X + 2, top + 2, W - 4, H - 4);
    c.fillStyle = shade(b.roof, 20);
    c.fillRect(X + 10, top + 10, 14, 10);
    c.fillRect(X + W - 30, top + H - 26, 18, 12);
    if (b.heli) {
      const cx = X + W / 2,
        cy = top + H / 2;
      c.fillStyle = '#3a4048';
      c.beginPath();
      c.arc(cx, cy, Math.min(W, H) * 0.32, 0, 7);
      c.fill();
      c.strokeStyle = '#ffd23f';
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = '#fff';
      c.font = `bold ${Math.round(Math.min(W, H) * 0.3)}px "Pixelify Sans", monospace`;
      c.textAlign = 'center';
      c.fillText('H', cx, cy + Math.min(W, H) * 0.1);
    }
  } else {
    c.fillStyle = shade(b.roof, 25);
    c.fillRect(X - 2, top, W + 4, H / 2);
    c.fillStyle = shade(b.roof, -25);
    c.fillRect(X - 2, top + H / 2 - 1, W + 4, 3);
    for (let q = 6; q < H; q += 8) {
      c.fillStyle = 'rgba(0,0,0,.08)';
      c.fillRect(X - 2, top + q, W + 4, 1);
    }
    c.fillStyle = '#7a5a48';
    c.fillRect(X + W * 0.72, top + 4, 8, 14);
  }
  // Fassade
  c.fillStyle = b.wall;
  c.fillRect(X, fy, W, z);
  c.fillStyle = 'rgba(0,0,0,.12)';
  c.fillRect(X, Y + H - 4, W, 4);
  c.fillStyle = 'rgba(0,0,0,.18)';
  c.fillRect(X, fy, W, 3);
  const DX = (b.door + 0.5) * TILE;
  let n = 0;
  if (b.kind === 'shop' || b.kind === 'big') {
    // Schild
    const signY = fy + 5;
    if (b.cinema) {
      c.fillStyle = '#ffd23f';
      c.fillRect(X + 4, signY - 1, W - 8, 18);
      for (let q = X + 8; q < X + W - 6; q += 7) {
        c.fillStyle = Math.sin(now * 6 + q) > 0 ? '#fff6c8' : '#c99a2e';
        c.fillRect(q, signY - 1, 3, 2);
        c.fillRect(q, signY + 15, 3, 2);
      }
      c.fillStyle = '#3a2f4a';
    } else {
      c.fillStyle = '#fff8e6';
      c.fillRect(X + 4, signY, W - 8, 15);
      c.fillStyle = '#2e2216';
    }
    c.font = 'bold 10px "Pixelify Sans", monospace';
    c.textAlign = 'center';
    c.fillText(b.name.toUpperCase(), X + W / 2, signY + 11.5);
    // Fenster in den oberen Etagen
    if (z > 100) {
      for (let yy = signY + 22; yy < Y + H - 46; yy += 20)
        for (let xx = X + 6; xx < X + W - 12; xx += 15) islWin(c, xx, yy, 9, 12, b, n++, nt);
    } else if (z > 76 && !b.glass && !b.cinema) {
      for (let xx = X + 8; xx < X + W - 14; xx += 18) islWin(c, xx, signY + 22, 11, 12, b, n++, nt);
    }
    if (b.clock) {
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(X + W / 2, fy - 12, 10, 0, 7);
      c.fill();
      c.strokeStyle = '#2e2216';
      c.lineWidth = 1.5;
      c.stroke();
      const hr = islHour();
      c.beginPath();
      c.moveTo(X + W / 2, fy - 12);
      c.lineTo(
        X + W / 2 + Math.sin((hr / 12) * Math.PI * 2) * 5,
        fy - 12 - Math.cos((hr / 12) * Math.PI * 2) * 5,
      );
      c.moveTo(X + W / 2, fy - 12);
      c.lineTo(X + W / 2 + Math.sin(hr * Math.PI * 2) * 8, fy - 12 - Math.cos(hr * Math.PI * 2) * 8);
      c.stroke();
    }
    // Schaufenster oder Glasfront
    const sy = Y + H - 30;
    if (b.garage) {
      for (const gx of [X + 6, X + W - 58]) {
        c.fillStyle = '#8d949b';
        c.fillRect(gx, sy - 4, 52, 34);
        c.fillStyle = '#7a8088';
        for (let q = 0; q < 34; q += 5) c.fillRect(gx, sy - 4 + q, 52, 1.5);
      }
    } else {
      c.fillStyle = nt > 0.25 ? '#ffe7a8' : '#bfe0ee';
      c.fillRect(X + 5, sy, W - 10, 24);
      if (nt > 0.12) ISL.lights.push([X + 5, sy, W - 10, 24]);
      c.fillStyle = 'rgba(255,255,255,.35)';
      for (let q = X + 10; q < X + W - 10; q += 26) c.fillRect(q, sy + 2, 4, 20);
      if (b.aw) {
        for (let q = 0; q < W - 4; q += 8) {
          c.fillStyle = (q / 8) % 2 ? '#fff8e6' : b.aw;
          c.fillRect(X + 2 + q, sy - 9, 8, 8);
        }
        c.fillStyle = 'rgba(0,0,0,.15)';
        c.fillRect(X + 2, sy - 1, W - 4, 2);
      }
    }
    c.fillStyle = b.garage ? '#3a3f45' : '#6a8a9a';
    c.fillRect(DX - 9, Y + H - 28, 18, 28);
    c.fillStyle = 'rgba(255,255,255,.4)';
    c.fillRect(DX - 7, Y + H - 26, 6, 24);
  } else {
    // Wohnhäuser und Hochhäuser
    if (b.kind === 'tower') {
      for (let yy = fy + 8; yy < Y + H - 40; yy += 20)
        for (let xx = X + 6; xx < X + W - 12; xx += 15) islWin(c, xx, yy, 9, 12, b, n++, nt);
      c.fillStyle = '#5a6570';
      c.fillRect(DX - 14, Y + H - 34, 28, 6);
    } else {
      const wy = fy + 8;
      for (let xx = X + 6; xx < X + W - 14; xx += 22) {
        if (Math.abs(xx + 7 - DX) < 18) continue;
        islWin(c, xx, wy, 14, 14, b, n++, nt);
        c.fillStyle = '#ffffff';
        c.fillRect(xx - 1, wy + 14, 16, 2);
      }
      if (z > 60)
        for (let xx = X + 6; xx < X + W - 14; xx += 22) {
          if (Math.abs(xx + 7 - DX) >= 18) continue;
          islWin(c, xx, wy, 14, 12, b, n++, nt);
        }
    }
    c.fillStyle = b.kind === 'tower' ? '#4a5560' : '#6b4226';
    c.fillRect(DX - 8, Y + H - 26, 16, 26);
    c.fillStyle = '#ffd23f';
    c.fillRect(DX + 4, Y + H - 14, 2, 2);
    if (b.kind === 'sale') {
      const d = ihOf(b.sid),
        sx = X + W - 14,
        sy2 = Y + H + 2;
      c.fillStyle = '#6b4226';
      c.fillRect(sx, sy2 - 4, 3, 22);
      c.fillStyle = d ? '#fff8e6' : '#e5484d';
      c.fillRect(sx - 28, sy2 - 22, 58, 20);
      c.strokeStyle = '#2e2216';
      c.lineWidth = 1;
      c.strokeRect(sx - 28, sy2 - 22, 58, 20);
      c.fillStyle = d ? '#2e2216' : '#fff';
      c.font = 'bold 7px "Pixelify Sans", monospace';
      c.textAlign = 'center';
      if (d) {
        c.fillText('HIER WOHNT', sx + 1, sy2 - 14);
        c.fillText((d.by || 'jemand').slice(0, 12), sx + 1, sy2 - 5.5);
      } else {
        c.fillText('ZU VERKAUFEN', sx + 1, sy2 - 14);
        c.fillText(fmtC(b.price), sx + 1, sy2 - 5.5);
      }
    }
  }
  c.restore();
}

function drawIsProp(c, o) {
  const X = o.x * TILE,
    Y = o.y * TILE;
  if (o.k === 'tree') {
    c.fillStyle = 'rgba(0,0,0,.2)';
    c.beginPath();
    c.ellipse(X, Y, 14, 5, 0, 0, 7);
    c.fill();
    c.fillStyle = '#7a4c2c';
    c.fillRect(X - 4, Y - 20, 8, 20);
    const v = o.v * 3;
    c.fillStyle = o.v === 2 ? '#2f7a3a' : '#3c8a3a';
    c.beginPath();
    c.arc(X, Y - 34 - v, 17, 0, 7);
    c.arc(X - 11, Y - 24, 11, 0, 7);
    c.arc(X + 11, Y - 24, 11, 0, 7);
    c.fill();
    c.fillStyle = o.v === 1 ? '#6cbf4a' : '#55a846';
    c.beginPath();
    c.arc(X - 5, Y - 38 - v, 8, 0, 7);
    c.arc(X + 7, Y - 28, 6, 0, 7);
    c.fill();
  } else if (o.k === 'palm') {
    c.fillStyle = 'rgba(0,0,0,.18)';
    c.beginPath();
    c.ellipse(X + 8, Y, 16, 5, 0, 0, 7);
    c.fill();
    const lean = o.v === 1 ? -1 : 1;
    c.strokeStyle = '#9a6a3a';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(X, Y);
    c.quadraticCurveTo(X + lean * 10, Y - 30, X + lean * 6, Y - 52);
    c.stroke();
    const tx = X + lean * 6,
      ty = Y - 52,
      sw = Math.sin(now * 1.2 + o.x) * 0.06;
    c.fillStyle = '#3f9a3a';
    for (let q = 0; q < 6; q++) {
      const a = (q / 6) * Math.PI * 2 + sw;
      c.save();
      c.translate(tx, ty);
      c.rotate(a);
      c.beginPath();
      c.ellipse(13, 2, 15, 4.5, 0.25, 0, 7);
      c.fill();
      c.restore();
    }
    c.fillStyle = '#6b4a2a';
    c.beginPath();
    c.arc(tx - 3, ty + 4, 3, 0, 7);
    c.arc(tx + 3, ty + 4, 3, 0, 7);
    c.fill();
  } else if (o.k === 'lamp' && o.down) {
    // umgefahren: der Mast kippt in Fahrtrichtung um und bleibt liegen
    const f = Math.min(1, o.down.t / 0.5),
      tilt = f * f * (Math.PI / 2) * 0.96,
      side = Math.cos(o.down.a) >= 0 ? 1 : -1,
      along = Math.sin(o.down.a);
    c.fillStyle = 'rgba(0,0,0,.18)';
    c.fillRect(X - 4, Y - 1, 9, 3);
    c.fillStyle = '#2b2f33';
    c.fillRect(X - 2, Y - 4, 4, 4);
    c.save();
    c.translate(X, Y - 2);
    c.rotate(side * tilt);
    c.scale(1, 1 - Math.abs(along) * 0.45 * f);
    c.fillStyle = '#3a3f45';
    c.fillRect(-1.5, -40, 3, 38);
    c.fillRect(-6, -42, 12, 4);
    c.fillStyle = '#c9d2d8';
    c.fillRect(-5, -38, 10, 3);
    c.restore();
    if (f >= 1) {
      c.fillStyle = 'rgba(230,240,245,.8)';
      for (let k = 0; k < 5; k++) c.fillRect(X + side * (30 + k * 3) - 2, Y - 4 + (k % 3) * 2, 2, 2);
    }
  } else if (o.k === 'lamp') {
    c.fillStyle = 'rgba(0,0,0,.18)';
    c.fillRect(X - 3, Y - 1, 8, 3);
    c.fillStyle = '#3a3f45';
    c.fillRect(X - 1.5, Y - 40, 3, 40);
    c.fillRect(X - 6, Y - 42, 12, 4);
    c.fillStyle = night() > 0.1 ? '#fff3b0' : '#e8eef2';
    c.fillRect(X - 5, Y - 38, 10, 3);
    ISL.lamps.push([X, Y - 36]);
  } else if (o.k === 'bench') {
    c.fillStyle = 'rgba(0,0,0,.18)';
    c.fillRect(X - 15, Y + 1, 30, 3);
    c.fillStyle = '#6b4226';
    c.fillRect(X - 14, Y - 6, 2, 7);
    c.fillRect(X + 12, Y - 6, 2, 7);
    c.fillStyle = '#a8743f';
    c.fillRect(X - 15, Y - 8, 30, 4);
    c.fillRect(X - 15, Y - 15, 30, 4);
  } else if (o.k === 'fountain') {
    const cx = X,
      cy = Y - 32;
    c.fillStyle = '#9aa3ab';
    c.beginPath();
    c.ellipse(cx, cy + 8, 34, 22, 0, 0, 7);
    c.fill();
    c.fillStyle = '#4aa3c9';
    c.beginPath();
    c.ellipse(cx, cy + 6, 28, 17, 0, 0, 7);
    c.fill();
    c.fillStyle = '#7d858c';
    c.fillRect(cx - 4, cy - 22, 8, 28);
    c.fillStyle = 'rgba(220,245,255,.85)';
    for (let q = 0; q < 8; q++) {
      const a = (q / 8) * Math.PI * 2,
        t = (now * 1.4 + q / 8) % 1;
      c.beginPath();
      c.arc(cx + Math.cos(a) * 16 * t, cy - 24 + 30 * t * t - 10 * t + Math.sin(a) * 6 * t, 2, 0, 7);
      c.fill();
    }
  } else if (o.k === 'swing') {
    c.fillStyle = '#c0452f';
    c.fillRect(X - 30, Y - 44, 4, 44);
    c.fillRect(X + 26, Y - 44, 4, 44);
    c.fillRect(X - 30, Y - 46, 60, 4);
    const s = Math.sin(now * 2.2) * 6;
    c.strokeStyle = '#3a3a3a';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(X - 12, Y - 42);
    c.lineTo(X - 12 + s, Y - 12);
    c.moveTo(X + 12, Y - 42);
    c.lineTo(X + 12 - s, Y - 12);
    c.stroke();
    c.fillStyle = '#3d6fb0';
    c.fillRect(X - 16 + s, Y - 12, 8, 3);
    c.fillRect(X + 8 - s, Y - 12, 8, 3);
  } else if (o.k === 'bollard') {
    c.fillStyle = '#5a6068';
    c.fillRect(X - 3, Y - 14, 6, 14);
    c.fillStyle = '#e5484d';
    c.fillRect(X - 3, Y - 12, 6, 3);
  } else if (o.k === 'charger') {
    c.fillStyle = 'rgba(0,0,0,.2)';
    c.fillRect(X - 8, Y - 2, 18, 4);
    c.fillStyle = '#e8eef2';
    c.fillRect(X - 7, Y - 30, 14, 30);
    c.fillStyle = '#2fbfa5';
    c.fillRect(X - 7, Y - 30, 14, 5);
    c.fillStyle = '#1d2226';
    c.fillRect(X - 4, Y - 22, 8, 7);
    c.fillStyle = `rgba(120,255,170,${0.6 + 0.4 * Math.sin(now * 3 + o.x)})`;
    c.fillRect(X - 3, Y - 21, 6, 5);
  } else if (o.k === 'umbrella') {
    c.fillStyle = '#fff8e6';
    c.fillRect(X - 10, Y - 6, 22, 10);
    c.fillStyle = '#6b4226';
    c.fillRect(X - 1, Y - 30, 2, 30);
    c.fillStyle = o.col;
    c.beginPath();
    c.ellipse(X, Y - 30, 20, 9, 0, Math.PI, 0);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)';
    c.beginPath();
    c.ellipse(X, Y - 30, 7, 9, 0, Math.PI, 0);
    c.fill();
  } else if (o.k === 'pcar') {
    drawIsCar(c, X, Y, o.a, o.m, o.col);
    if (o.price) {
      c.fillStyle = '#fff8e6';
      c.fillRect(X - 22, Y + 24, 44, 13);
      c.strokeStyle = '#2e2216';
      c.lineWidth = 1;
      c.strokeRect(X - 22, Y + 24, 44, 13);
      c.fillStyle = '#2e2216';
      c.font = 'bold 8px "Pixelify Sans", monospace';
      c.textAlign = 'center';
      c.fillText(fmtC(o.price), X, Y + 34);
    }
  } else if (o.k === 'ferry') {
    c.save();
    c.translate(X, Y + Math.sin(now * 1.5) * 1.5);
    c.fillStyle = 'rgba(10,30,45,.3)';
    c.beginPath();
    c.ellipse(4, 6, 100, 22, 0, 0, 7);
    c.fill();
    c.fillStyle = '#f4f4f4';
    c.beginPath();
    c.moveTo(-96, -18);
    c.lineTo(80, -18);
    c.quadraticCurveTo(104, -16, 106, 0);
    c.quadraticCurveTo(104, 16, 80, 18);
    c.lineTo(-96, 18);
    c.closePath();
    c.fill();
    c.fillStyle = '#2f6fb0';
    c.fillRect(-96, 10, 182, 6);
    c.fillStyle = '#dfe6ea';
    c.fillRect(-88, -12, 160, 20);
    c.fillStyle = '#ffffff';
    c.fillRect(-40, -30, 70, 30);
    c.fillStyle = '#2b3550';
    for (let q = 0; q < 5; q++) c.fillRect(-34 + q * 13, -24, 9, 8);
    c.fillStyle = '#e5484d';
    c.fillRect(36, -42, 12, 26);
    c.fillStyle = '#fff';
    c.fillRect(36, -36, 12, 4);
    c.fillStyle = '#1f4f7a';
    c.font = 'bold 10px "Pixelify Sans", monospace';
    c.textAlign = 'center';
    c.fillText('FÄHRE · FESTLAND', -6, 6);
    c.restore();
  }
}

function islPedDraw(c, p) {
  crimePedDraw(c, p);
}

function drawIsland() {
  const m = scene.map,
    c = ctx;
  if (view === '3d' && !ISL.no3d) {
    ISL.no3d = true;
    toast('Auf der Glücksinsel gibt es keine 3D-Sicht. Du siehst die Stadt von oben.', 4000);
  }
  if (view === 'map') return drawIslandMap();
  const SCv = SC * ISL.zoom,
    vw = VW / SCv,
    vh = VH / SCv,
    mw = ISW * TILE,
    mh = ISH * TILE;
  let tx = player.x * TILE - vw / 2,
    ty = player.y * TILE - vh / 2 - 16;
  tx = mw < vw ? (mw - vw) / 2 : Math.max(0, Math.min(mw - vw, tx));
  ty = mh < vh ? (mh - vh) / 2 : Math.max(0, Math.min(mh - vh, ty));
  const k = SCv * DPR;
  camX = Math.round(tx * k) / k;
  camY = Math.round(ty * k) / k;
  c.setTransform(k, 0, 0, k, -camX * k, -camY * k);
  c.fillStyle = '#2f86b8';
  c.fillRect(camX, camY, vw, vh);
  const x0 = Math.max(0, Math.floor(camX / TILE)),
    x1 = Math.min(ISW - 1, Math.floor((camX + vw) / TILE)),
    y0 = Math.max(0, Math.floor(camY / TILE)),
    y1 = Math.min(ISH - 1, Math.floor((camY + vh) / TILE));
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) islTile(c, m, i, j);
  ISL.lights = [];
  ISL.lamps = [];
  ISL.heads = [];
  const L0 = camX / TILE - 3,
    L1 = (camX + vw) / TILE + 3,
    T0 = camY / TILE - 3,
    T1 = (camY + vh) / TILE + 3;
  const vis = (x, y) => x > L0 && x < L1 && y > T0 && y < T1 + 2;
  const D = [];
  for (const b of ISL.blds)
    if (b.x + b.w > L0 && b.x < L1 && b.y + b.h > T0 && b.y - b.z / TILE < T1)
      D.push([b.y + b.h, () => drawIsBld(c, b)]);
  for (const o of ISL.props)
    if (vis(o.x, o.y)) D.push([o.y + (o.k === 'ferry' ? 9 : 0), () => drawIsProp(c, o)]);
  for (const p of ISL.peds) if (!p.hid && vis(p.x, p.y)) D.push([p.y, () => islPedDraw(c, p)]);
  for (const car of ISL.cars)
    if (vis(car.x, car.y)) {
      D.push([
        car.y,
        () => {
          drawIsCar(c, car.x * TILE, car.y * TILE, car.a, car.m, car.col);
          crimeDamageDraw(c, car);
        },
      ]);
      if (!(car.wreck > 0)) ISL.heads.push([car.x, car.y, car.a, ICARS[car.m].L / 2]);
    }
  crimeDraw(D, vis, c);
  const s = islS();
  s.cars.forEach((car, i) => {
    if (ISL.drive && ISL.drive.i === i) return;
    if (vis(car.x, car.y))
      D.push([car.y, () => drawIsCar(c, car.x * TILE, car.y * TILE, car.a, car.m, car.col)]);
  });
  // Taxi-Fahrgast
  const j = ISL.job;
  if (j && j.pax && j.phase === 'pick')
    D.push([
      j.pick[1],
      () => {
        drawPerson(c, j.pick[0] * TILE, j.pick[1] * TILE, j.pax.look, 'down', 0, { ang: Math.PI / 2 });
        if (Math.sin(now * 6) > 0) {
          c.fillStyle = '#fff8e6';
          c.font = 'bold 14px "Pixelify Sans", monospace';
          c.textAlign = 'center';
          c.fillText('TAXI!', j.pick[0] * TILE, j.pick[1] * TILE - 48);
        }
      },
    ]);
  const sid = sceneId();
  for (const o of others.values())
    if (o.sc === sid && vis(o.x, o.y)) {
      if (o.ic)
        D.push([
          o.y,
          () => {
            drawIsCar(c, o.x * TILE, o.y * TILE, o.a || 0, o.ic, o.icc || '#e5484d', o.lk && o.lk.hair);
            nameTag(c, o.x * TILE, o.y * TILE - 26, o.nm || '');
          },
        ]);
      else D.push([o.y + (o.gh ? 99 : 0), () => drawOther(c, o)]);
    }
  if (ISL.drive) {
    const car = s.cars[ISL.drive.i];
    if (car) {
      D.push([
        car.y,
        () => {
          drawIsCar(c, car.x * TILE, car.y * TILE, car.a, car.m, car.col, state.look.hair);
          nameTag(c, car.x * TILE, car.y * TILE - 26, state.name);
        },
      ]);
      ISL.heads.push([car.x, car.y, car.a, ICARS[car.m].L / 2]);
    }
  } else if (GHOST)
    D.push([
      player.y + 99,
      () => {
        drawGhost(c, player.x * TILE, player.y * TILE, player.rang, GHOSTSW >= 0);
        nameTag(c, player.x * TILE, player.y * TILE - 52, state.name);
      },
    ]);
  else
    D.push([
      player.y,
      () => {
        const pjz = player.jz || 0;
        if (pjz > 0) {
          c.fillStyle = 'rgba(0,0,0,.2)';
          c.beginPath();
          c.ellipse(player.x * TILE, player.y * TILE, 9, 4, 0, 0, 7);
          c.fill();
        }
        drawPerson(
          c,
          player.x * TILE,
          player.y * TILE - pjz,
          state.look,
          player.face,
          player.moving ? player.phase : 0,
          {
            ang: player.rang,
            chop: FIGHT.sw >= 0 ? FIGHT.sw * 1.3 : CRIME.sw >= 0 ? CRIME.sw * 1.6 : undefined,
            tool: FIGHT.sw >= 0 ? 'sword' : undefined,
          },
        );
        nameTag(c, player.x * TILE, player.y * TILE - 44 - pjz, state.name);
      },
    ]);
  D.sort((a, b) => a[0] - b[0]);
  for (const d of D) d[1]();
  // Ziel des Auftrags
  const tgt = islJobTarget();
  if (tgt) {
    const X = tgt[0] * TILE,
      Y = tgt[1] * TILE,
      bob = Math.sin(now * 5) * 4;
    c.strokeStyle = 'rgba(255,210,63,.9)';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(X, Y, 22 + Math.sin(now * 4) * 3, 9, 0, 0, 7);
    c.stroke();
    c.fillStyle = '#ffd23f';
    c.strokeStyle = '#2e2216';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(X - 10, Y - 66 + bob);
    c.lineTo(X + 10, Y - 66 + bob);
    c.lineTo(X + 10, Y - 54 + bob);
    c.lineTo(X + 16, Y - 54 + bob);
    c.lineTo(X, Y - 40 + bob);
    c.lineTo(X - 16, Y - 54 + bob);
    c.lineTo(X - 10, Y - 54 + bob);
    c.closePath();
    c.fill();
    c.stroke();
  }
  if (cur && cur.act && !ISL.drive) {
    const mx = cur.x * TILE,
      my = (cur.y - 1.4) * TILE + Math.sin(now * 5) * 3;
    c.fillStyle = '#fff8e6';
    c.strokeStyle = '#2e2216';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(mx - 6, my - 6);
    c.lineTo(mx + 6, my - 6);
    c.lineTo(mx, my + 3);
    c.closePath();
    c.fill();
    c.stroke();
  }
  drawParts(c);
  floats.forEach((f) => {
    c.globalAlpha = Math.max(0, 1 - f.t / 1.6);
    c.font = 'bold 14px "Pixelify Sans", monospace';
    c.textAlign = 'center';
    c.fillStyle = '#2e2216';
    c.fillText(f.text, f.x * TILE + 1, (f.y - f.t * 0.8) * TILE + 1);
    c.fillStyle = f.col || '#ffd23f';
    c.fillText(f.text, f.x * TILE, (f.y - f.t * 0.8) * TILE);
    c.globalAlpha = 1;
  });
  // Nacht: dunkler, aber Fenster, Laternen und Scheinwerfer leuchten
  const n = night();
  if (n > 0) {
    c.fillStyle = `rgba(18,24,64,${n * 1.15})`;
    c.fillRect(camX, camY, vw, vh);
    const a = Math.min(1, n * 1.8);
    c.fillStyle = `rgba(255,214,120,${a * 0.9})`;
    for (const [x, y, w, h] of ISL.lights) c.fillRect(x, y, w, h);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const [x, y] of ISL.lamps) {
      const g = c.createRadialGradient(x, y, 2, x, y + 20, 64);
      g.addColorStop(0, `rgba(255,220,140,${0.5 * a})`);
      g.addColorStop(1, 'rgba(255,220,140,0)');
      c.fillStyle = g;
      c.fillRect(x - 64, y - 44, 128, 128);
    }
    for (const [x, y, ang, l] of ISL.heads) {
      const X = x * TILE + Math.cos(ang) * l,
        Y = y * TILE + Math.sin(ang) * l;
      c.fillStyle = `rgba(255,240,180,${0.28 * a})`;
      c.beginPath();
      c.moveTo(X, Y);
      c.arc(X, Y, 90, ang - 0.32, ang + 0.32);
      c.closePath();
      c.fill();
    }
    c.restore();
  }
  // Pfeil am Rand, wenn das Ziel nicht zu sehen ist
  if (tgt) {
    const sx = (tgt[0] * TILE - camX) * SCv,
      sy = (tgt[1] * TILE - camY) * SCv;
    if (sx < 30 || sy < 30 || sx > VW - 30 || sy > VH - 30) {
      const cx = VW / 2,
        cy = VH / 2,
        a = Math.atan2(sy - cy, sx - cx),
        r = Math.min(
          (VW / 2 - 46) / Math.abs(Math.cos(a) || 1e-6),
          (VH / 2 - 70) / Math.abs(Math.sin(a) || 1e-6),
        );
      const ex = cx + Math.cos(a) * r,
        ey = cy + Math.sin(a) * r;
      c.setTransform(DPR, 0, 0, DPR, 0, 0);
      c.save();
      c.translate(ex, ey);
      c.rotate(a);
      c.fillStyle = '#ffd23f';
      c.strokeStyle = '#2e2216';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(22, 0);
      c.lineTo(-10, -16);
      c.lineTo(-4, 0);
      c.lineTo(-10, 16);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
      const far = Math.round(Math.hypot(tgt[0] - player.x, tgt[1] - player.y));
      c.font = 'bold 13px "Nunito", sans-serif';
      c.textAlign = 'center';
      c.fillStyle = '#2e2216';
      c.fillText(far + ' m', ex - Math.cos(a) * 30 + 1, ey - Math.sin(a) * 30 + 5);
      c.fillStyle = '#fff8e6';
      c.fillText(far + ' m', ex - Math.cos(a) * 30, ey - Math.sin(a) * 30 + 4);
      c.setTransform(k, 0, 0, k, -camX * k, -camY * k);
    }
  }
}

function drawIslandMap() {
  const c = ctx,
    M = ISL.mini;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#173c57';
  c.fillRect(0, 0, cv.width, cv.height);
  const k = Math.min(cv.width / M.width, cv.height / M.height) * 0.94,
    ox = (cv.width - M.width * k) / 2,
    oy = (cv.height - M.height * k) / 2,
    s = 4 * k;
  c.imageSmoothingEnabled = true;
  c.drawImage(M, ox, oy, M.width * k, M.height * k);
  const P = (x, y) => [ox + x * s, oy + y * s];
  const fs = Math.max(9, Math.round(10 * DPR * Math.min(1.4, k)));
  c.font = `bold ${fs}px "Nunito", sans-serif`;
  c.textAlign = 'center';
  for (const [x, y, t] of ISL.mapLabels) {
    const [X, Y] = P(x, y),
      tw = c.measureText(t).width + 8;
    c.fillStyle = 'rgba(255,248,230,.85)';
    c.fillRect(X - tw / 2, Y - fs * 0.8, tw, fs * 1.15);
    c.fillStyle = '#2e2216';
    c.fillText(t, X, Y + fs * 0.15);
  }
  const dot = (x, y, col, r, label) => {
    const [X, Y] = P(x, y);
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(X, Y, r + 2 * DPR, 0, 7);
    c.fill();
    c.fillStyle = col;
    c.beginPath();
    c.arc(X, Y, r, 0, 7);
    c.fill();
    if (label) {
      c.fillStyle = '#fff';
      c.fillText(label, X, Y - r - 5 * DPR);
    }
  };
  const s0 = islS();
  const hb = islHomeB();
  if (hb) dot(hb.fx, hb.fy - 1, '#2f7a5a', 5 * DPR, 'Dein Haus');
  for (const car of s0.cars)
    if (!ISL.drive || s0.cars[ISL.drive.i] !== car) dot(car.x, car.y, car.col, 4 * DPR, '');
  const tgt = islJobTarget();
  if (tgt) dot(tgt[0], tgt[1], '#ffd23f', (6 + Math.sin(now * 5) * 2) * DPR, 'Ziel');
  const sid = sceneId();
  for (const o of others.values())
    if (o.sc === sid && !o.gh) dot(o.x, o.y, '#3d6fb0', 5 * DPR, o.nm || 'Jemand');
  dot(player.x, player.y, '#e5484d', 6 * DPR, state.name || 'Du');
}
