// ================= Flugzeuge: Modelle, 3D-Netze und Zeichnen =================
// Jedes Flugzeug ist ein echtes 3D-Netz aus Dreiecken (Rumpf, Flügel, Leitwerk, Triebwerke, Fahrwerk).
// Dasselbe Netz wird in der 3D-Sicht in das Bild gerastert (mit Tiefenpuffer) und in der normalen
// Sicht und beim Fliegen von schräg oben mit dem Canvas gezeichnet.
// Maße in Kacheln. Im Modell zeigt x nach vorn (Nase), y nach rechts, z nach oben; z = 0 ist der Boden.

const PLANES = [
  {
    key: 'cessna',
    n: 'Cessna 172',
    nick: 'die kleine Propellermaschine',
    desc: 'Das beliebteste Sportflugzeug der Welt. Klein, wendig und gemütlich.',
    L: 3.8,
    R: 0.42,
    H: 1.25,
    gear: 0.42,
    nose: 0.16,
    tail: 0.42,
    tailUp: 0.55,
    seats: 3,
    door: 0.1,
    speed: 9,
    turn: 2.3,
    maxA: 3,
    col: { body: '#f4f5f2', belly: '#e6e8e4', stripe: '#c8312f', tail: '#c8312f', wing: '#f1f2ef', eng: '#d9dcd8' },
    wing: [
      [0.45, 0.32, 1.0, 0.8, 0.09],
      [0.45, 2.75, 1.0, 0.68, 0.06],
    ],
    strut: [0.15, 1.6],
    htail: [
      [-1.35, 0.15, 0.15, 0.55, 0.05],
      [-1.5, 0.75, 0.16, 0.38, 0.04],
    ],
    vfin: [
      [-1.0, 0.0, 0.7, 0.06],
      [-1.62, 0.78, 0.38, 0.04],
    ],
    fins: [0],
    eng: [{ x: 1.85, y: 0, z: -0.02, r: 0.3, l: 0.7, kind: 'nose', blades: 2 }],
    gears: [
      [1.2, 0, 'nose'],
      [-0.05, 0.62, 'main'],
      [-0.05, -0.62, 'main'],
    ],
  },
  {
    key: 'dc3',
    n: 'Douglas DC-3',
    nick: 'der Oldtimer',
    desc: 'Der berühmteste Oldtimer der Luftfahrt, glänzendes Metall und zwei Sternmotoren.',
    L: 7.2,
    R: 0.62,
    H: 1.1,
    gear: 0.62,
    nose: 0.13,
    tail: 0.34,
    tailUp: 0.35,
    seats: 21,
    speed: 12,
    turn: 1.7,
    maxA: 4,
    pitch: 0.16,
    pivot: 1.3,
    door: -2.3,
    col: { body: '#cfd5dc', belly: '#bcc3cb', stripe: '#2d5aa0', tail: '#cfd5dc', wing: '#c3cad2', eng: '#9aa3ad' },
    wing: [
      [1.55, 0.45, -0.42, 2.5, 0.3],
      [1.25, 1.7, -0.33, 2.15, 0.26],
      [0.55, 4.7, -0.02, 0.85, 0.08],
    ],
    htail: [
      [-2.8, 0.2, 0.25, 1.05, 0.1],
      [-3.15, 1.6, 0.3, 0.55, 0.05],
    ],
    vfin: [
      [-2.15, 0.0, 1.3, 0.1],
      [-3.15, 1.45, 0.55, 0.05],
    ],
    fins: [0],
    eng: [
      { x: 2.05, y: 1.7, z: -0.25, r: 0.36, l: 1.4, kind: 'prop', blades: 3 },
      { x: 2.05, y: -1.7, z: -0.25, r: 0.36, l: 1.4, kind: 'prop', blades: 3 },
    ],
    gears: [
      [1.3, 1.7, 'main'],
      [1.3, -1.7, 'main'],
      [-3.15, 0, 'tail'],
    ],
  },
  {
    key: 'connie',
    n: 'Lockheed Super Constellation',
    nick: 'die „Connie“',
    desc: 'Die elegante „Connie“ mit dem geschwungenen Rumpf und den drei Seitenrudern. Flugzeugfans lieben sie.',
    L: 10.6,
    R: 0.72,
    H: 1.12,
    gear: 1.05,
    nose: 0.14,
    tail: 0.36,
    tailUp: 0.55,
    curve: 0.38,
    seats: 60,
    speed: 15,
    turn: 1.45,
    maxA: 4.5,
    col: { body: '#f3f4f6', belly: '#c5ccd4', stripe: '#c22f35', tail: '#f3f4f6', wing: '#c9d0d8', eng: '#b9c1ca' },
    wing: [
      [1.6, 0.5, -0.45, 2.9, 0.32],
      [0.9, 2.6, -0.3, 2.2, 0.24],
      [-0.1, 5.5, 0.05, 0.8, 0.08],
    ],
    htail: [
      [-4.35, 0.2, 0.55, 1.2, 0.1],
      [-4.65, 2.5, 0.65, 0.8, 0.06],
    ],
    vfin: [
      [-4.25, 0.0, 1.0, 0.08],
      [-4.65, 1.1, 0.7, 0.05],
    ],
    fins: [0, 2.5, -2.5],
    finZ: 0.4,
    eng: [
      { x: 2.15, y: 1.75, z: -0.35, r: 0.38, l: 1.9, kind: 'prop', blades: 3 },
      { x: 2.15, y: -1.75, z: -0.35, r: 0.38, l: 1.9, kind: 'prop', blades: 3 },
      { x: 1.55, y: 3.55, z: -0.2, r: 0.36, l: 1.7, kind: 'prop', blades: 3 },
      { x: 1.55, y: -3.55, z: -0.2, r: 0.36, l: 1.7, kind: 'prop', blades: 3 },
    ],
    gears: [
      [3.6, 0, 'nose'],
      [0.6, 1.75, 'main'],
      [0.6, -1.75, 'main'],
    ],
  },
  {
    key: 'b747',
    n: 'Boeing 747',
    nick: 'der Jumbo-Jet',
    desc: 'Die „Königin der Lüfte“ mit dem berühmten Buckel und vier Triebwerken.',
    L: 15.2,
    R: 1.05,
    H: 1.14,
    gear: 0.95,
    nose: 0.12,
    tail: 0.28,
    tailUp: 0.5,
    hump: 0.48,
    seats: 400,
    speed: 21,
    turn: 1.05,
    maxA: 5,
    col: { body: '#f6f7f9', belly: '#d4dae1', stripe: '#1f4f9c', tail: '#1f4f9c', wing: '#c9d0d8', eng: '#e9ecf0' },
    wing: [
      [2.9, 0.75, -0.7, 5.0, 0.42],
      [0.9, 3.0, -0.55, 3.2, 0.28],
      [-2.6, 7.1, -0.05, 1.1, 0.1],
    ],
    winglet: 0.7,
    htail: [
      [-5.6, 0.4, 0.35, 2.3, 0.16],
      [-7.1, 3.3, 0.5, 0.9, 0.06],
    ],
    vfin: [
      [-4.6, 0.0, 3.0, 0.18],
      [-7.0, 3.3, 1.15, 0.08],
    ],
    fins: [0],
    eng: [
      { x: 2.2, y: 2.75, z: -1.25, r: 0.42, l: 1.9, kind: 'jet' },
      { x: 2.2, y: -2.75, z: -1.25, r: 0.42, l: 1.9, kind: 'jet' },
      { x: 0.1, y: 4.85, z: -0.95, r: 0.4, l: 1.8, kind: 'jet' },
      { x: 0.1, y: -4.85, z: -0.95, r: 0.4, l: 1.8, kind: 'jet' },
    ],
    gears: [
      [5.4, 0, 'nose'],
      [0.2, 1.3, 'main'],
      [0.2, -1.3, 'main'],
      [-0.6, 0.6, 'main'],
      [-0.6, -0.6, 'main'],
    ],
  },
  {
    key: 'a380',
    n: 'Airbus A380',
    nick: 'der Riese',
    desc: 'Das größte Passagierflugzeug der Welt: durchgehend zwei Stockwerke.',
    L: 16,
    R: 1.18,
    H: 1.32,
    gear: 1.0,
    nose: 0.11,
    tail: 0.27,
    tailUp: 0.45,
    deck2: 1,
    seats: 500,
    speed: 20,
    turn: 0.95,
    maxA: 5,
    col: { body: '#f7f8fa', belly: '#dfe3e8', stripe: '#b8862b', tail: '#7a1f3d', wing: '#cdd3da', eng: '#eef0f3' },
    wing: [
      [3.0, 0.9, -1.0, 6.2, 0.5],
      [0.6, 3.6, -0.85, 3.6, 0.3],
      [-3.0, 8.0, -0.3, 1.25, 0.1],
    ],
    winglet: 0.55,
    htail: [
      [-5.9, 0.45, 0.35, 2.7, 0.18],
      [-7.5, 3.9, 0.55, 1.0, 0.07],
    ],
    vfin: [
      [-4.9, 0.0, 3.3, 0.2],
      [-7.6, 3.7, 1.3, 0.08],
    ],
    fins: [0],
    eng: [
      { x: 1.9, y: 3.1, z: -1.65, r: 0.5, l: 2.1, kind: 'jet' },
      { x: 1.9, y: -3.1, z: -1.65, r: 0.5, l: 2.1, kind: 'jet' },
      { x: -0.4, y: 5.4, z: -1.3, r: 0.46, l: 1.9, kind: 'jet' },
      { x: -0.4, y: -5.4, z: -1.3, r: 0.46, l: 1.9, kind: 'jet' },
    ],
    gears: [
      [5.8, 0, 'nose'],
      [0.0, 1.5, 'main'],
      [0.0, -1.5, 'main'],
      [-0.9, 0.65, 'main'],
      [-0.9, -0.65, 'main'],
    ],
  },
  {
    key: 'concorde',
    n: 'Concorde',
    nick: 'der Überschallflieger',
    desc: 'Schneller als der Schall: Deltaflügel und die Nase, die sich zum Landen absenkt.',
    L: 13.8,
    R: 0.56,
    H: 1.08,
    gear: 1.25,
    nose: 0.22,
    tail: 0.2,
    tailUp: 0.15,
    needle: 1,
    seats: 100,
    speed: 32,
    turn: 1.15,
    maxA: 5,
    col: { body: '#fbfbfc', belly: '#eceef1', stripe: '#24366e', tail: '#fbfbfc', wing: '#f1f2f4', eng: '#dfe2e6' },
    wing: [
      [3.4, 0.45, -0.35, 9.2, 0.34],
      [0.6, 1.5, -0.42, 6.6, 0.3],
      [-1.9, 2.4, -0.42, 4.2, 0.18],
      [-3.9, 3.05, -0.4, 1.9, 0.07],
    ],
    htail: null,
    vfin: [
      [-3.2, 0.0, 3.3, 0.14],
      [-5.7, 2.4, 1.0, 0.06],
    ],
    fins: [0],
    nacelles: [
      [-1.9, 1.35, 3.6, 0.95, 0.55],
      [-1.9, -1.35, 3.6, 0.95, 0.55],
    ],
    gears: [
      [3.9, 0, 'nose'],
      [-1.2, 1.25, 'main'],
      [-1.2, -1.25, 'main'],
    ],
  },
];

// ----- kleine Vektor-Helfer -----
const hex3 = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function meshMaker() {
  const P = [],
    T = [],
    C = [],
    G = [];
  let gear = 0;
  const M = {
    v(x, y, z) {
      P.push(x, y, z);
      return P.length / 3 - 1;
    },
    tri(a, b, c, col) {
      T.push(a, b, c);
      C.push(col);
      G.push(gear);
    },
    quad(a, b, c, d, col) {
      M.tri(a, b, c, col);
      M.tri(a, c, d, col);
    },
    gear(on) {
      gear = on ? 1 : 0;
    },
    box(x0, x1, y0, y1, z0, z1, col) {
      const v = [];
      for (const z of [z0, z1]) for (const y of [y0, y1]) for (const x of [x0, x1]) v.push(M.v(x, y, z));
      // v: 0..3 unten (x0y0, x1y0, x0y1, x1y1), 4..7 oben
      M.quad(v[0], v[1], v[3], v[2], col);
      M.quad(v[4], v[6], v[7], v[5], col);
      M.quad(v[0], v[4], v[5], v[1], col);
      M.quad(v[2], v[3], v[7], v[6], col);
      M.quad(v[0], v[2], v[6], v[4], col);
      M.quad(v[1], v[5], v[7], v[3], col);
    },
    // Zylinder entlang x, vorn Radius r0, hinten r1
    cyl(xb, xf, y, z, rb, rf, n, col, capF, capB) {
      const B = [],
        F = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2,
          ca = Math.cos(a),
          sa = Math.sin(a);
        B.push(M.v(xb, y + ca * rb, z + sa * rb));
        F.push(M.v(xf, y + ca * rf, z + sa * rf));
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        M.quad(B[i], B[j], F[j], F[i], col);
      }
      if (capF) {
        const c0 = M.v(xf - (capF.depth || 0), y, z);
        for (let i = 0; i < n; i++) M.tri(F[i], F[(i + 1) % n], c0, capF.col);
      }
      if (capB) {
        const c1 = M.v(xb - (capB.depth || 0), y, z);
        for (let i = 0; i < n; i++) M.tri(B[(i + 1) % n], B[i], c1, capB.col);
      }
    },
    done() {
      const nt = T.length / 3;
      return {
        P: new Float32Array(P),
        T: new Uint16Array(T),
        C: C.map((c) => (typeof c === 'string' ? hex3(c) : c)),
        G: new Uint8Array(G),
        nt,
      };
    },
  };
  return M;
}

// Flügel, Höhenleitwerk: Schnitte [xVorderkante, y, z (zur Rumpfachse), Tiefe, Dicke]; gespiegelt
function addWing(M, secs, zc, col, colB, mirror = true) {
  const sides = mirror ? [1, -1] : [1];
  for (const sg of sides) {
    const ring = secs.map(([xl, y, z, ch, th]) => {
      const zz = zc + z;
      return [
        M.v(xl, y * sg, zz), // Vorderkante
        M.v(xl - ch * 0.3, y * sg, zz + th * 0.55), // oben Wölbung
        M.v(xl - ch, y * sg, zz + th * 0.05), // Hinterkante
        M.v(xl - ch * 0.3, y * sg, zz - th * 0.35), // unten
      ];
    });
    for (let i = 0; i < ring.length - 1; i++) {
      const a = ring[i],
        b = ring[i + 1];
      M.quad(a[0], b[0], b[1], a[1], col);
      M.quad(a[1], b[1], b[2], a[2], col);
      M.quad(a[0], a[3], b[3], b[0], colB);
      M.quad(a[3], a[2], b[2], b[3], colB);
    }
    const t = ring[ring.length - 1];
    M.tri(t[0], t[1], t[2], col);
    M.tri(t[0], t[2], t[3], colB);
  }
}

// Seitenruder: Schnitte [xVorderkante, z (über Rumpfoberkante), Tiefe, Dicke]
function addFin(M, secs, y, zBase, col) {
  const ring = secs.map(([xl, z, ch, th]) => {
    const zz = zBase + z;
    return [
      M.v(xl, y, zz),
      M.v(xl - ch * 0.3, y + th * 0.5, zz),
      M.v(xl - ch, y, zz),
      M.v(xl - ch * 0.3, y - th * 0.5, zz),
    ];
  });
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i],
      b = ring[i + 1];
    M.quad(a[0], a[1], b[1], b[0], col);
    M.quad(a[1], a[2], b[2], b[1], col);
    M.quad(a[0], b[0], b[3], a[3], col);
    M.quad(a[3], b[3], b[2], a[2], col);
  }
  const t = ring[ring.length - 1];
  M.tri(t[0], t[1], t[2], col);
  M.tri(t[0], t[2], t[3], col);
}

// Rumpfform: Mittelpunkt und Halbachsen an der Stelle s (0 = Heck, 1 = Nase)
function fuseAt(sp, s) {
  const R = sp.R,
    Hh = sp.R * sp.H,
    zc0 = sp.gear + Hh;
  let hw = R,
    hu = Hh,
    hl = Hh,
    zc = zc0;
  if (sp.curve) zc += (0.5 - s) * sp.curve * R;
  if (s < sp.tail) {
    const t = 1 - s / sp.tail;
    zc += sp.tailUp * R * Math.pow(t, 1.4);
    hw *= 1 - 0.8 * Math.pow(t, 1.5);
    hl *= 1 - 0.88 * Math.pow(t, 1.1);
    hu *= 1 - 0.72 * Math.pow(t, 1.8);
  }
  const n0 = 1 - sp.nose;
  if (s > n0) {
    const t = (s - n0) / sp.nose;
    let f;
    if (sp.needle) {
      f = Math.pow(1 - t, 0.85);
      zc -= 0.35 * R * t * t;
    } else {
      f = Math.sqrt(Math.max(0, 1 - t * t * t * 0.92)) * (1 - 0.15 * t * t);
      zc -= 0.28 * Hh * t * t;
    }
    hw *= f;
    hl *= f;
    hu *= f;
  }
  if (sp.hump && s > 0.58) {
    const t = Math.min(1, (s - 0.58) / 0.09),
      sm = t * t * (3 - 2 * t);
    hu *= 1 + sp.hump * sm * (s > n0 ? Math.max(0.15, 1 - ((s - n0) / sp.nose) * 1.4) : 1);
  }
  return { x: -sp.L / 2 + s * sp.L, zc, hw, hu, hl };
}

function surfPt(sp, s, a) {
  const f = fuseAt(sp, s),
    ca = Math.cos(a),
    sa = Math.sin(a);
  return [f.x, f.hw * ca, f.zc + (sa > 0 ? f.hu : f.hl) * sa];
}

function buildPlaneMesh(sp) {
  const M = meshMaker(),
    C = sp.col,
    N = 16;
  // Stationen: hinten und vorn dichter
  const S = [];
  for (let i = 0; i <= 9; i++) S.push((i / 9) * sp.tail);
  for (let i = 1; i < 24; i++) S.push(sp.tail + (i / 24) * (1 - sp.nose - sp.tail));
  for (let i = 0; i <= 10; i++) S.push(1 - sp.nose + (i / 10) * sp.nose * 0.995);
  const rings = S.map((s) => {
    const r = [];
    for (let j = 0; j < N; j++) r.push(M.v(...surfPt(sp, s, (j / N) * Math.PI * 2)));
    return r;
  });
  const wsh = 0.82; // Cockpit-Fenster: kurz vor der Nase
  for (let i = 0; i < S.length - 1; i++) {
    const sm = (S[i] + S[i + 1]) / 2;
    for (let j = 0; j < N; j++) {
      const k = (j + 1) % N,
        am = ((j + 0.5) / N) * Math.PI * 2,
        sa = Math.sin(am);
      let col = sa < -0.55 ? C.belly : C.body;
      if ((j === 0 || j === N / 2 - 1) && sm > sp.tail * 0.6 && sm < 1 - sp.nose * 0.35) col = C.stripe;
      if (sm > 1 - sp.nose * wsh && sm < 1 - sp.nose * (sp.needle ? 0.55 : 0.45) && sa > 0.25 && sa < 0.85)
        col = '#22303f';
      M.quad(rings[i][j], rings[i + 1][j], rings[i + 1][k], rings[i][k], col);
    }
  }
  {
    const s = S[S.length - 1],
      f = fuseAt(sp, s),
      tip = M.v(f.x + sp.L * 0.006, 0, f.zc),
      r = rings[rings.length - 1];
    for (let j = 0; j < N; j++) M.tri(r[j], tip, r[(j + 1) % N], C.body);
    const r0 = rings[0],
      f0 = fuseAt(sp, 0),
      back = M.v(f0.x - 0.05, 0, f0.zc);
    for (let j = 0; j < N; j++) M.tri(r0[(j + 1) % N], back, r0[j], C.body);
  }
  // Fenster: kleine dunkle Vierecke, leicht über der Haut
  const winRow = (aBase, s0, s1, step) => {
    for (const side of [1, -1]) {
      const a = side > 0 ? aBase : Math.PI - aBase;
      for (let s = s0; s < s1; s += step / sp.L) {
        const w = 0.11 / sp.L + 0.004,
          p = [
            surfPt(sp, s - w, a - 0.09),
            surfPt(sp, s + w, a - 0.09),
            surfPt(sp, s + w, a + 0.09),
            surfPt(sp, s - w, a + 0.09),
          ].map(([x, y, z]) => M.v(x, y * 1.03, z));
        if (side > 0) M.quad(p[0], p[1], p[2], p[3], '#26394d');
        else M.quad(p[0], p[3], p[2], p[1], '#26394d');
      }
    }
  };
  const big = sp.L > 9;
  winRow(0.55, sp.tail * 0.9, 1 - sp.nose * 1.15, big ? 0.42 : 0.5);
  if (sp.deck2) winRow(1.08, sp.tail * 1.05, 1 - sp.nose * 1.3, 0.42);
  if (sp.hump) winRow(1.12, 0.71, 1 - sp.nose * 1.05, 0.42);
  // Flügel
  const zc = sp.gear + sp.R * sp.H,
    wingB = shade(C.wing, -18);
  addWing(M, sp.wing, zc, C.wing, wingB);
  if (sp.winglet) {
    const t = sp.wing[sp.wing.length - 1];
    for (const sg of [1, -1])
      addFin(
        M,
        [
          [t[0], 0, t[3], 0.06],
          [t[0] - t[3] * 0.55, sp.winglet, t[3] * 0.45, 0.04],
        ],
        t[1] * sg,
        zc + t[2],
        C.tail,
      );
  }
  if (sp.strut)
    for (const sg of [1, -1]) {
      const [x, y] = sp.strut,
        zb = zc - sp.R * sp.H * 0.55,
        zt = zc + sp.wing[0][2] - 0.02;
      const a = M.v(x, 0.4 * sg, zb),
        b = M.v(x - 0.08, 0.4 * sg, zb),
        c = M.v(x - 0.08, y * sg, zt),
        d = M.v(x, y * sg, zt);
      M.quad(a, b, c, d, '#d8dbd6');
      M.quad(a, d, c, b, '#d8dbd6');
    }
  if (sp.htail) addWing(M, sp.htail, fuseAt(sp, 0.08).zc, C.wing, wingB);
  // Seitenruder (Connie: drei Stück, zwei davon an den Enden des Höhenleitwerks)
  for (const y of sp.fins) {
    const zb = y === 0 ? fuseAt(sp, 0.12).zc + fuseAt(sp, 0.12).hu * 0.7 : fuseAt(sp, 0.08).zc + sp.htail[1][2] - 0.35;
    const secs =
      y === 0
        ? sp.vfin
        : [
            [sp.htail[1][0] + 0.3, 0, 0.95, 0.07],
            [sp.htail[1][0] + 0.05, 1.2, 0.75, 0.05],
          ];
    addFin(M, secs, y, zb - (y === 0 ? 0 : 0.2), y === 0 ? C.tail : C.tail);
  }
  // Triebwerke
  for (const e of sp.eng || []) {
    const ez = zc + e.z;
    if (e.kind === 'jet') {
      M.cyl(e.x - e.l, e.x, e.y, ez, e.r * 0.72, e.r, 12, C.eng, { col: '#3a3f46', depth: 0.2 }, { col: '#6b6f75', depth: -0.35 });
      // Pylon
      const wz = zc + sp.wing[0][2] - 0.05;
      const a = M.v(e.x - e.l * 0.2, e.y, ez + e.r * 0.8),
        b = M.v(e.x - e.l * 0.95, e.y, ez + e.r * 0.8),
        c = M.v(e.x - e.l * 1.3, e.y, wz),
        d = M.v(e.x - e.l * 0.35, e.y, wz);
      M.quad(a, b, c, d, shade(C.eng, -25));
      M.quad(a, d, c, b, shade(C.eng, -25));
      // farbiger Ring am Einlass
      M.cyl(e.x - 0.08, e.x + 0.02, e.y, ez, e.r * 1.01, e.r * 1.01, 12, '#b9bec5');
    } else {
      const xb = e.x - e.l;
      M.cyl(xb, e.x, e.y, ez, e.r * 0.55, e.r, 10, C.eng, null, { col: shade(C.eng, -30) });
      // Propellernabe und Blätter
      const hub = M.v(e.x + e.r * 0.9, e.y, ez);
      const ring = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ring.push(M.v(e.x, e.y + Math.cos(a) * e.r * 0.5, ez + Math.sin(a) * e.r * 0.5));
      }
      for (let i = 0; i < 8; i++) M.tri(ring[i], ring[(i + 1) % 8], hub, '#3a3a3a');
      const nb = e.blades || 3,
        bl = e.kind === 'nose' ? 0.75 : 1.05;
      for (let i = 0; i < nb; i++) {
        const a = (i / nb) * Math.PI * 2 + 0.4,
          ca = Math.cos(a),
          sa = Math.sin(a),
          px = -sa,
          pz = ca;
        const p = (r, w) => M.v(e.x + 0.06, e.y + ca * r + px * w, ez + sa * r + pz * w);
        const q = [p(0.1, -0.07), p(bl, -0.05), p(bl, 0.05), p(0.1, 0.07)];
        M.quad(q[0], q[1], q[2], q[3], '#2b2b2b');
        M.quad(q[0], q[3], q[2], q[1], '#2b2b2b');
      }
    }
  }
  for (const [x, y, len, w, h] of sp.nacelles || []) {
    const z1 = zc + sp.wing[1][2] - 0.12,
      z0 = z1 - h;
    M.box(x - len, x, y - w / 2, y + w / 2, z0, z1, C.eng);
    M.box(x - 0.05, x + 0.01, y - w * 0.45, y + w * 0.45, z0 + 0.06, z1 - 0.06, '#33373d');
  }
  // Fahrwerk (nur am Boden zu sehen)
  M.gear(1);
  for (const [x, y, kind] of sp.gears) {
    const wr = kind === 'tail' ? 0.14 : kind === 'nose' ? 0.2 : Math.min(0.32, 0.16 + sp.R * 0.12),
      top = kind === 'tail' ? fuseAt(sp, 0.03).zc - 0.1 : zc - sp.R * sp.H * 0.4,
      // Spornradflugzeug: steht mit erhobener Nase, das Spornrad hängt im Flug höher
      z0 = kind === 'tail' && sp.pitch ? (sp.pivot - x) * Math.tan(sp.pitch) : 0;
    M.box(x - 0.05, x + 0.05, y - 0.05, y + 0.05, z0 + wr, top, '#8d939a');
    const gw = sp.L > 12 && kind === 'main' ? 0.3 : 0.12;
    M.box(x - wr, x + wr, y - gw - 0.12, y - gw + 0.12, z0, z0 + wr * 2, '#1d1f22');
    M.box(x - wr, x + wr, y + gw - 0.12, y + gw + 0.12, z0, z0 + wr * 2, '#1d1f22');
  }
  M.gear(0);
  return M.done();
}

const PMESH = PLANES.map((sp) => buildPlaneMesh(sp));

// Lage im Raum: Position (Kacheln), Höhe z, Richtung a, Neigung (Nase hoch), Rollen (rechts runter < 0)
function planeXform(mi, x, y, z, a, pitch, roll, out, mesh) {
  const sp = PLANES[mi],
    m = mesh || PMESH[mi],
    P = m.P,
    n = P.length,
    o = out && out.length === n ? out : new Float32Array(n),
    ca = Math.cos(a),
    sa = Math.sin(a),
    cp = Math.cos(pitch || 0),
    spi = Math.sin(pitch || 0),
    cr = Math.cos(roll || 0),
    sr = Math.sin(roll || 0),
    zc = sp.gear + sp.R * sp.H,
    px0 = sp.pivot || 0;
  for (let i = 0; i < n; i += 3) {
    let mx = P[i],
      my = P[i + 1],
      mz = P[i + 2] - zc;
    // rollen um die Rumpfachse
    const y1 = my * cr - mz * sr,
      z1 = my * sr + mz * cr;
    // nicken
    const xr = mx - px0,
      zr = z1 + zc;
    const x2 = xr * cp - zr * spi + px0,
      z2 = xr * spi + zr * cp;
    o[i] = x + ca * x2 - sa * y1;
    o[i + 1] = y + sa * x2 + ca * y1;
    o[i + 2] = z + z2;
  }
  return o;
}

// Licht: Sonne von links oben
const PL_L = (() => {
  const v = [-0.45, -0.55, 0.7],
    l = Math.hypot(...v);
  return v.map((x) => x / l);
})();

// ----- Zeichnen von schräg oben (normale Sicht, Fliegen) -----
// k: wie stark die Höhe nach oben verschoben wird (0 = genau von oben)
function drawPlane2D(c, mi, W, ox, oy, sc, k, opt) {
  opt = opt || {};
  const m = typeof mi === 'object' ? mi : PMESH[mi],
    T = m.T,
    nt = m.nt,
    noGear = !!opt.noGear,
    vlen = Math.hypot(k, 1),
    vy = k / vlen,
    vz = 1 / vlen,
    order = drawPlane2D.ord && drawPlane2D.ord.length >= nt ? drawPlane2D.ord : (drawPlane2D.ord = new Uint32Array(nt * 2)),
    keys = drawPlane2D.keys && drawPlane2D.keys.length >= nt ? drawPlane2D.keys : (drawPlane2D.keys = new Float32Array(nt * 2));
  let cnt = 0;
  for (let t = 0; t < nt; t++) {
    if (noGear && m.G[t]) continue;
    const a = T[t * 3] * 3,
      b = T[t * 3 + 1] * 3,
      d = T[t * 3 + 2] * 3;
    keys[t] = k * (W[a + 1] + W[b + 1] + W[d + 1]) + (W[a + 2] + W[b + 2] + W[d + 2]);
    order[cnt++] = t;
  }
  const ord = Array.from(order.subarray(0, cnt)).sort((p, q) => keys[p] - keys[q]);
  const dark = opt.dark || 0,
    lit = 1 - dark * 0.75;
  c.lineJoin = 'round';
  c.lineWidth = opt.seam === undefined ? 0.6 : opt.seam;
  for (const t of ord) {
    const a = T[t * 3] * 3,
      b = T[t * 3 + 1] * 3,
      d = T[t * 3 + 2] * 3;
    const ux = W[b] - W[a],
      uy = W[b + 1] - W[a + 1],
      uz = W[b + 2] - W[a + 2],
      wx = W[d] - W[a],
      wy = W[d + 1] - W[a + 1],
      wz = W[d + 2] - W[a + 2];
    let nx = uy * wz - uz * wy,
      ny = uz * wx - ux * wz,
      nz = ux * wy - uy * wx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl;
    ny /= nl;
    nz /= nl;
    if (ny * vy + nz * vz < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const dif = Math.max(0, nx * PL_L[0] + ny * PL_L[1] + nz * PL_L[2]);
    const hx = PL_L[0],
      hy = PL_L[1] + vy,
      hz = PL_L[2] + vz,
      hl = Math.hypot(hx, hy, hz),
      spc = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), 18) * 0.35;
    const col = m.C[t],
      f = (0.5 + dif * 0.58) * lit,
      r = Math.min(255, col[0] * f + spc * 255 * lit) | 0,
      g = Math.min(255, col[1] * f + spc * 255 * lit) | 0,
      bb = Math.min(255, col[2] * f + spc * 255 * lit + dark * 22) | 0;
    const st = `rgb(${r},${g},${bb})`;
    c.fillStyle = st;
    c.strokeStyle = st;
    c.beginPath();
    c.moveTo(ox + W[a] * sc, oy + (W[a + 1] - k * W[a + 2]) * sc);
    c.lineTo(ox + W[b] * sc, oy + (W[b + 1] - k * W[b + 2]) * sc);
    c.lineTo(ox + W[d] * sc, oy + (W[d + 1] - k * W[d + 2]) * sc);
    c.closePath();
    c.fill();
    if (c.lineWidth > 0) c.stroke();
  }
}

// Schatten eines Flugzeugs auf dem Boden: alle Dreiecke flach gedrückt, ein einziger Pfad
function drawPlaneShadow(c, mi, W, ox, oy, sc, shx, shy, alpha, noGear) {
  const m = typeof mi === 'object' ? mi : PMESH[mi],
    T = m.T;
  c.beginPath();
  for (let t = 0; t < m.nt; t++) {
    if (noGear && m.G[t]) continue;
    for (let q = 0; q < 3; q++) {
      const a = T[t * 3 + q] * 3,
        X = ox + (W[a] + W[a + 2] * shx) * sc,
        Y = oy + (W[a + 1] + W[a + 2] * shy) * sc;
      if (q) c.lineTo(X, Y);
      else c.moveTo(X, Y);
    }
    c.closePath();
  }
  c.fillStyle = `rgba(10,20,30,${alpha})`;
  c.fill('nonzero');
}

// Fertiges Bild eines geparkten Flugzeugs (Nase nach Süden) für die normale Sicht, einmal gezeichnet
const PL_PARK = {};
function parkedPlaneImg(mi, a) {
  const key = mi + ':' + a.toFixed(2);
  if (PL_PARK[key]) return PL_PARK[key];
  const sp = PLANES[mi],
    K = 0.62,
    px = 64,
    PM = parkedMesh(mi),
    W = planeXform(mi, 0, 0, 0, a, sp.pitch || 0, 0, null, PM),
    pad = 1.2;
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  for (let i = 0; i < W.length; i += 3) {
    x0 = Math.min(x0, W[i]);
    x1 = Math.max(x1, W[i]);
    y0 = Math.min(y0, W[i + 1] - K * W[i + 2]);
    y1 = Math.max(y1, W[i + 1]);
  }
  x0 -= pad;
  x1 += pad;
  y0 -= pad;
  y1 += pad;
  const cvp = document.createElement('canvas');
  cvp.width = Math.ceil((x1 - x0) * px);
  cvp.height = Math.ceil((y1 - y0) * px);
  const c = cvp.getContext('2d');
  // Schatten nach rechts unten
  drawPlaneShadow(c, PM, W, -x0 * px, -y0 * px, px, 0.35, 0.25, 0.26, false);
  drawPlane2D(c, PM, W, -x0 * px, -y0 * px, px, K, { seam: 0.8 });
  const img = { cv: cvp, x0, y0, w: x1 - x0, h: y1 - y0 };
  PL_PARK[key] = img;
  return img;
}

// ----- Rastern in die 3D-Sicht (mit Tiefenpuffer) -----
// R: { RB, RW, RH, DB, px, py, dX, dY, plX, plY, proj, hor, eye, fog, MAXD, sky }
const R3V = { x: new Float32Array(0) };
function raster3D(R, W, mi, noGear, shadow) {
  const m = typeof mi === 'object' ? mi : PMESH[mi],
    T = m.T,
    nv = W.length / 3;
  if (R3V.x.length < nv) {
    R3V.x = new Float32Array(nv);
    R3V.y = new Float32Array(nv);
    R3V.z = new Float32Array(nv);
  }
  const VX = R3V.x,
    VY = R3V.y,
    VZ = R3V.z;
  const inv = 1 / (R.plX * R.dY - R.dX * R.plY);
  // Kamera-Raum: tx seitlich, ty Tiefe, z Höhe
  const shX = shadow ? -PL_L[0] / PL_L[2] : 0,
    shY = shadow ? -PL_L[1] / PL_L[2] : 0;
  for (let i = 0; i < nv; i++) {
    const wz = W[i * 3 + 2],
      ax = W[i * 3] + wz * shX - R.px,
      ay = W[i * 3 + 1] + wz * shY - R.py;
    VX[i] = inv * (R.dY * ax - R.dX * ay);
    VY[i] = inv * (-R.plY * ax + R.plX * ay);
    VZ[i] = shadow ? 0.002 : W[i * 3 + 2];
  }
  const NEAR = 0.12;
  const poly = [];
  const tmp = [];
  for (let t = 0; t < m.nt; t++) {
    if (noGear && m.G[t]) continue;
    const ia = T[t * 3],
      ib = T[t * 3 + 1],
      ic = T[t * 3 + 2];
    if (VY[ia] < NEAR && VY[ib] < NEAR && VY[ic] < NEAR) continue;
    if (VY[ia] > R.MAXD && VY[ib] > R.MAXD && VY[ic] > R.MAXD) continue;
    let col;
    if (shadow) col = null;
    else {
      // Normale in Weltkoordinaten
      const a3 = ia * 3,
        b3 = ib * 3,
        c3 = ic * 3;
      const ux = W[b3] - W[a3],
        uy = W[b3 + 1] - W[a3 + 1],
        uz = W[b3 + 2] - W[a3 + 2],
        wx = W[c3] - W[a3],
        wy = W[c3 + 1] - W[a3 + 1],
        wz = W[c3 + 2] - W[a3 + 2];
      let nx = uy * wz - uz * wy,
        ny = uz * wx - ux * wz,
        nz = ux * wy - uy * wx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl;
      ny /= nl;
      nz /= nl;
      // zur Kamera drehen
      const cx = R.px - W[a3],
        cy = R.py - W[a3 + 1],
        cz = R.eye - W[a3 + 2];
      if (nx * cx + ny * cy + nz * cz < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      const dif = Math.max(0, nx * PL_L[0] + ny * PL_L[1] + nz * PL_L[2]);
      const cl = Math.hypot(cx, cy, cz) || 1,
        hx = PL_L[0] + cx / cl,
        hy = PL_L[1] + cy / cl,
        hz = PL_L[2] + cz / cl,
        hl = Math.hypot(hx, hy, hz),
        spc = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), 22) * 0.4;
      const sky = Math.max(0, nz) * 0.12;
      const c0 = m.C[t],
        f = 0.48 + dif * 0.55 + sky;
      col = [
        Math.min(255, c0[0] * f + spc * 255),
        Math.min(255, c0[1] * f + spc * 255),
        Math.min(255, c0[2] * f + spc * 255),
      ];
      const dAvg = (VY[ia] + VY[ib] + VY[ic]) / 3,
        fa = R.sky ? Math.min(0.85, Math.pow(Math.min(1, Math.max(0, dAvg) / R.MAXD), 1.6)) : 0;
      if (fa > 0) for (let q = 0; q < 3; q++) col[q] += (R.fog[q] - col[q]) * fa;
    }
    // am nahen Rand abschneiden
    poly.length = 0;
    poly.push([VX[ia], VY[ia], VZ[ia]], [VX[ib], VY[ib], VZ[ib]], [VX[ic], VY[ic], VZ[ic]]);
    let P = poly;
    if (VY[ia] < NEAR || VY[ib] < NEAR || VY[ic] < NEAR) {
      tmp.length = 0;
      for (let q = 0; q < 3; q++) {
        const A = poly[q],
          B = poly[(q + 1) % 3],
          ain = A[1] >= NEAR,
          bin = B[1] >= NEAR;
        if (ain) tmp.push(A);
        if (ain !== bin) {
          const s = (NEAR - A[1]) / (B[1] - A[1]);
          tmp.push([A[0] + (B[0] - A[0]) * s, NEAR, A[2] + (B[2] - A[2]) * s]);
        }
      }
      P = tmp.slice();
    }
    if (P.length < 3) continue;
    const S = P.map(([tx, ty, z]) => [(R.RW / 2) * (1 + tx / ty), R.hor + ((R.eye - z) * R.proj) / ty, 1 / ty]);
    for (let q = 1; q < S.length - 1; q++) rasterTri(R, S[0], S[q], S[q + 1], col);
  }
}

function rasterTri(R, A, B, C, col) {
  const RW = R.RW,
    RH = R.RH,
    RB = R.RB,
    DB = R.DB;
  let x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))),
    x1 = Math.min(RW - 1, Math.ceil(Math.max(A[0], B[0], C[0]))),
    y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))),
    y1 = Math.min(RH - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
  if (x0 > x1 || y0 > y1) return;
  const area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
  if (Math.abs(area) < 1e-6) return;
  const ia = 1 / area;
  let pix;
  if (col) pix = (255 << 24) | ((col[2] | 0) << 16) | ((col[1] | 0) << 8) | (col[0] | 0);
  for (let y = y0; y <= y1; y++) {
    const py = y + 0.5;
    // Zeile: Spanne aus den drei Kanten bestimmen
    let xa = x0,
      xb = x1;
    {
      let lo = -1e9,
        hi = 1e9,
        ok = true;
      const E = [
        [A, B],
        [B, C],
        [C, A],
      ];
      for (const [P, Q] of E) {
        // Kantenfunktion e(x) = (Q.x-P.x)*(py-P.y) - (Q.y-P.y)*(x-P.x), Vorzeichen wie area
        const dy = Q[1] - P[1],
          base = (Q[0] - P[0]) * (py - P[1]);
        const sgn = area > 0 ? 1 : -1;
        // sgn*(base - dy*(x-P.x)) >= 0
        const k = -dy * sgn,
          c0 = sgn * (base + dy * P[0]);
        if (Math.abs(k) < 1e-9) {
          if (c0 < 0) ok = false;
        } else if (k > 0) lo = Math.max(lo, -c0 / k);
        else hi = Math.min(hi, -c0 / k);
      }
      if (!ok) continue;
      xa = Math.max(x0, Math.ceil(lo - 0.5));
      xb = Math.min(x1, Math.floor(hi - 0.5));
      if (xa > xb) continue;
    }
    const row = y * RW;
    for (let x = xa; x <= xb; x++) {
      const px = x + 0.5;
      const w0 = ((B[0] - px) * (C[1] - py) - (B[1] - py) * (C[0] - px)) * ia,
        w1 = ((C[0] - px) * (A[1] - py) - (C[1] - py) * (A[0] - px)) * ia,
        w2 = 1 - w0 - w1;
      const iz = A[2] * w0 + B[2] * w1 + C[2] * w2;
      if (iz <= 0) continue;
      const d = 1 / iz,
        i = row + x;
      if (d >= DB[i]) continue;
      if (col) {
        RB[i] = pix;
        DB[i] = d;
      } else if (!R.SM[i]) {
        // Schatten: Boden einmal abdunkeln
        R.SM[i] = 1;
        R.SL.push(i);
      }
    }
  }
}

// ----- Treppe an der Tür (nur geparkt) -----
const doorX = (sp) => (sp.door !== undefined ? sp.door : sp.L * 0.28);
function doorInfo(sp) {
  const x = doorX(sp),
    s = (x + sp.L / 2) / sp.L,
    f = fuseAt(sp, s),
    zd = Math.max(0.25, f.zc - f.hl * 0.45),
    len = Math.max(0.55, zd * 1.25);
  return { x, hw: f.hw, zd, len };
}

function stairsMesh(sp) {
  const M = meshMaker(),
    d = doorInfo(sp),
    y0 = -d.hw - 0.04,
    y1 = y0 - d.len,
    n = Math.max(2, Math.round(d.zd / 0.2)),
    xa = d.x - 0.42,
    xb = d.x + 0.42;
  if (d.zd > 0.7) M.box(xa - 0.15, xb + 0.15, y1 + 0.1, y0 - 0.25, 0, 0.32, '#f2c230');
  M.box(xa, xb, y0 - 0.35, y0, d.zd - 0.08, d.zd, '#e6e6e6');
  for (let i = 0; i < n; i++) {
    const t = i / n,
      z = d.zd * (1 - t) - 0.08,
      y = y0 - 0.35 - (d.len - 0.35) * t;
    M.box(xa, xb, y - (d.len - 0.35) / n, y, Math.max(0, z - 0.1), Math.max(0.06, z), '#d9dadb');
  }
  for (const x of [xa - 0.04, xb])
    for (const [ya, za, yb, zb] of [[y0, d.zd + 0.5, y1, 0.5]]) {
      const a = M.v(x, ya, za),
        b = M.v(x + 0.04, ya, za),
        c = M.v(x + 0.04, yb, zb),
        e = M.v(x, yb, zb);
      M.quad(a, b, c, e, '#9aa0a6');
      M.quad(a, e, c, b, '#9aa0a6');
    }
  return M.done();
}

function mergeMesh(a, b) {
  const nv = a.P.length / 3,
    P = new Float32Array(a.P.length + b.P.length),
    T = new Uint16Array(a.T.length + b.T.length);
  P.set(a.P);
  P.set(b.P, a.P.length);
  T.set(a.T);
  for (let i = 0; i < b.T.length; i++) T[a.T.length + i] = b.T[i] + nv;
  const G = new Uint8Array(a.nt + b.nt);
  G.set(a.G);
  G.fill(1, a.nt);
  return { P, T, C: a.C.concat(b.C), G, nt: a.nt + b.nt };
}

const PMESH_PARK = [];
const parkedMesh = (mi) => (PMESH_PARK[mi] ||= mergeMesh(PMESH[mi], stairsMesh(PLANES[mi])));
