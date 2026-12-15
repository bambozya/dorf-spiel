// ================= Verbrechen und Polizei auf der Glücksinsel =================
// Leute schlagen (N), Fußgänger umfahren und andere Autos rammen ist auf der Insel verboten. Ein
// Zeuge meldet es sofort der Polizei, oben rechts erscheinen Totenköpfe: 1 bis 10, je schlimmer,
// desto mehr. Streifenwagen jagen dich. Hält einer bei dir an, steigt ein Polizist aus, und wenn er
// dich erreicht (ohne dass du ihn umfährst), wirst du festgenommen: Strafe und ein paar Sekunden
// Zelle. Ab 7 Totenköpfen ist fast die ganze Inselpolizei hinter dir her. Wer lange genug außer
// Sicht der Polizei bleibt, ist die Totenköpfe los. Das eigene Auto bekommt nie einen Kratzer, die
// Autos der Bewohner schon. Alles läuft im eigenen Browser; die anderen Spieler sehen nur deine
// Totenköpfe (Anwesenheit `wl`).

const CRIMES = {
  punch: { n: 'jemanden geschlagen', min: 1, heat: 1 },
  bump: { n: 'ein Auto angefahren', min: 2, heat: 3 },
  runover: { n: 'jemanden umgefahren', min: 3, heat: 6 },
  wreck: { n: 'ein Auto zu Schrott gefahren', min: 4, heat: 6 },
  copCar: { n: 'einen Streifenwagen gerammt', min: 5, heat: 8 },
  copHit: { n: 'einen Polizisten geschlagen', min: 5, heat: 10 },
  copRun: { n: 'einen Polizisten umgefahren', min: 7, heat: 20 },
};
// Ab dieser „Hitze“ gibt es 1, 2, … 10 Totenköpfe
const CRIME_HEAT = [1, 3, 6, 10, 16, 24, 34, 46, 60, 76];
// Streifenwagen je Stufe (Index = Totenköpfe)
const COP_CARS = [0, 1, 1, 2, 2, 3, 4, 7, 9, 11, 14];
const CRIME_FINE = [0, 50, 100, 200, 350, 500, 800, 1500, 2500, 4000, 6000];
const COP_RUN = [0, 3.7, 3.7, 3.9, 3.9, 4.0, 4.1, 4.6, 4.7, 4.8, 5.0];
const COP_LOOK = {
  g: 'm',
  skin: '#e8b98f',
  hair: '#1d2a4a', // dunkelblaue Mütze
  shirt: '#2b4f8c',
  pants: '#1d2433',
  shoes: '#151515',
  eye: '#4a2e1a',
  hs: 0,
  cl: 0,
};
ICARS.police = { n: 'Streifenwagen', L: 48, W: 21 };

const CRIME = {
  lvl: 0,
  heat: 0,
  lost: 0,
  arrest: 0,
  list: [],
  cops: [],
  men: [],
  sw: -1,
  cd: 0,
  spawnT: 0,
  flowT: 0,
  smokeT: 0,
  jail: 0,
  stay: 0, // sitzen bleiben: Sekunden bis zum Hofgang
  road: null,
  walk: null,
  RF: null,
  WF: null,
  tgt: [0, 0],
  gridMap: null,
  hud: '',
  isl: false,
};

const crimeEscapeT = (l) => 6 + l * 2.5;
const crimeSkulls = (n) => '💀'.repeat(n);

// ----- Wegekarten: Straßen für Streifenwagen, Gehbares für Polizisten -----
function crimeGrids() {
  if (CRIME.gridMap === ISL.map) return;
  const M = ISL.map,
    n = ISW * ISH;
  CRIME.road = new Uint8Array(n);
  CRIME.walk = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    const t = M.T[k],
      s = M.S[k];
    CRIME.road[k] = (t === IT_ROAD || t === IT_LOT) && !s ? 1 : 0;
    CRIME.walk[k] = !s && t !== IT_WATER && t !== IT_POND ? 1 : 0;
  }
  CRIME.gridMap = ISL.map;
}

function crimeBFS(pass, k0) {
  const D = new Int16Array(ISW * ISH).fill(-1);
  if (k0 < 0) return D;
  const Q = new Int32Array(ISW * ISH);
  let h = 0,
    t = 0;
  D[k0] = 0;
  Q[t++] = k0;
  while (h < t) {
    const k = Q[h++],
      i = k % ISW,
      d = D[k] + 1;
    if (i > 0 && pass[k - 1] && D[k - 1] < 0) ((D[k - 1] = d), (Q[t++] = k - 1));
    if (i < ISW - 1 && pass[k + 1] && D[k + 1] < 0) ((D[k + 1] = d), (Q[t++] = k + 1));
    if (k >= ISW && pass[k - ISW] && D[k - ISW] < 0) ((D[k - ISW] = d), (Q[t++] = k - ISW));
    if (k < ISW * (ISH - 1) && pass[k + ISW] && D[k + ISW] < 0) ((D[k + ISW] = d), (Q[t++] = k + ISW));
  }
  return D;
}

function crimeNearest(pass, x, y, R) {
  const i0 = Math.floor(x),
    j0 = Math.floor(y);
  let best = -1,
    bd = 1e9;
  for (let j = j0 - R; j <= j0 + R; j++)
    for (let i = i0 - R; i <= i0 + R; i++) {
      if (i < 0 || j < 0 || i >= ISW || j >= ISH || !pass[j * ISW + i]) continue;
      const q = (i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2;
      if (q < bd) {
        bd = q;
        best = j * ISW + i;
      }
    }
  return best;
}

function crimeFlows() {
  CRIME.tgt = [player.x, player.y];
  CRIME.RF = crimeBFS(CRIME.road, crimeNearest(CRIME.road, player.x, player.y, 14));
  CRIME.WF = crimeBFS(CRIME.walk, crimeNearest(CRIME.walk, player.x, player.y, 3));
}

const crimeCell = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y);
  return i < 0 || j < 0 || i >= ISW || j >= ISH ? -1 : j * ISW + i;
};

// Ein paar Felder dem Weg folgen (away: vom Spieler weg) und den Punkt dort liefern
function crimeFollow(D, x, y, steps, away) {
  if (!D) return null;
  let k = crimeCell(x, y);
  if (k < 0) return null;
  if (D[k] < 0) {
    let best = -1,
      bd = 1e9;
    const i = k % ISW,
      j = (k / ISW) | 0;
    for (let dj = -3; dj <= 3; dj++)
      for (let di = -3; di <= 3; di++) {
        const kk = crimeCell(i + di + 0.5, j + dj + 0.5);
        if (kk >= 0 && D[kk] >= 0 && di * di + dj * dj < bd) {
          bd = di * di + dj * dj;
          best = kk;
        }
      }
    return best < 0 ? null : [(best % ISW) + 0.5, ((best / ISW) | 0) + 0.5];
  }
  const [tx, ty] = CRIME.tgt;
  for (let s = 0; s < steps; s++) {
    const d = D[k],
      i = k % ISW;
    if (!away && d === 0) break;
    let nk = -1,
      nb = away ? -1e9 : 1e9;
    for (const o of [1, -1, ISW, -ISW]) {
      if ((o === 1 && i === ISW - 1) || (o === -1 && i === 0)) continue;
      const kk = k + o;
      if (kk < 0 || kk >= ISW * ISH || D[kk] < 0) continue;
      if (away ? D[kk] <= d : D[kk] >= d) continue;
      // unter gleich guten Nachbarn den nehmen, der näher (bzw. weiter weg) am Ziel liegt
      const q = D[kk] * 1000 + ((kk % ISW) + 0.5 - tx) ** 2 + (((kk / ISW) | 0) + 0.5 - ty) ** 2;
      if (away ? q > nb : q < nb) {
        nb = q;
        nk = kk;
      }
    }
    if (nk < 0) break;
    k = nk;
  }
  return [(k % ISW) + 0.5, ((k / ISW) | 0) + 0.5];
}

// ----- Verbrechen melden -----
function crimeCommit(kind) {
  if (GHOST || !islOn()) return;
  const C = CRIMES[kind],
    was = CRIME.lvl;
  CRIME.heat += C.heat;
  let lvl = 0;
  while (lvl < 10 && CRIME.heat >= CRIME_HEAT[lvl]) lvl++;
  lvl = Math.min(10, Math.max(lvl, C.min, was));
  CRIME.heat = Math.max(CRIME.heat, CRIME_HEAT[lvl - 1]);
  CRIME.lvl = lvl;
  CRIME.lost = 0;
  if (!CRIME.list.includes(C.n)) CRIME.list.push(C.n);
  if (!was) {
    crimeGrids();
    crimeFlows();
    crimeSpawn(true);
    CRIME.spawnT = 2;
    toast(
      `<b>📞 Ein Zeuge hat die Polizei gerufen!</b> Du hast ${C.n}. Die Polizei ist unterwegs. Bleib lange genug außer Sicht, dann bist du die Totenköpfe los.`,
      6000,
    );
  } else if (lvl >= 7 && was < 7)
    toast('<b>🚨 Großalarm!</b> Fast die ganze Inselpolizei ist jetzt hinter dir her!', 5000);
  else if (lvl > was) toast(`<b>${crimeSkulls(lvl - was)} Mehr Totenköpfe!</b> Du hast ${C.n}.`, 3500);
}

// Faustschlag mit N (auf der Insel, zu Fuß)
function crimePunch() {
  if (!islOn() || ISL.drive || GHOST) return false;
  if (player.sit || player.sleep || player.work || !modal.hidden || CRIME.cd > 0) return true;
  CRIME.cd = 0.45;
  CRIME.sw = 0;
  const fa = player.rang,
    fx = player.x + Math.cos(fa) * 0.6,
    fy = player.y + Math.sin(fa) * 0.6;
  let best = null,
    bd = 0.95,
    cop = false;
  for (const p of ISL.peds)
    if (!p.hid && !(p.down > 0)) {
      const d = Math.hypot(p.x - fx, p.y - fy);
      if (d < bd) ((bd = d), (best = p), (cop = false));
    }
  for (const m of CRIME.men)
    if (!(m.down > 0)) {
      const d = Math.hypot(m.x - fx, m.y - fy);
      if (d < bd) ((bd = d), (best = m), (cop = true));
    }
  if (!best) return true;
  best.down = cop ? 3 : 2.5;
  float(best.x, best.y - 1.4, 'Aua!', '#ff8a8a');
  chips(best.x, best.y - 0.5, 6, ['#fff8e6', '#ffd23f'], 20);
  crimeCommit(cop ? 'copHit' : 'punch');
  return true;
}

// Fußgänger mit dem Auto angefahren (aus islDriveTick)
function crimeRunOver(p, car) {
  const sx = -Math.sin(car.a),
    sy = Math.cos(car.a),
    side = (p.x - car.x) * sx + (p.y - car.y) * sy >= 0 ? 1 : -1;
  const nx = p.x + sx * side * 1.0,
    ny = p.y + sy * side * 1.0;
  if (!blocked(nx, ny)) {
    p.x = nx;
    p.y = ny;
  }
  p.down = 5;
  float(p.x, p.y - 1.4, 'Aua!', '#ff8a8a');
  chips(p.x, p.y - 0.4, 10, ['#fff8e6', '#c9c6bf', '#ffd23f'], 10);
  crimeCommit('runover');
}

// Mit dem eigenen Auto gegen ein anderes gefahren (aus islDriveTick)
function crimeCarBump(h, speed) {
  if (speed < 2.5 || h.bumpT > 0) return;
  h.bumpT = 0.8;
  if (h.m === 'police') {
    h.v = 0;
    float(h.x, h.y - 1.2, 'Krach!', '#ff8a8a');
    crimeCommit('copCar');
    return;
  }
  if (!ISL.cars.includes(h)) return; // eigene Autos der Spieler
  h.dmg = (h.dmg || 0) + (speed > 7 ? 2 : 1);
  h.dents = h.dents || [];
  for (let q = 0; q < 2; q++) h.dents.push([Math.random() - 0.5, Math.random() - 0.5, Math.random() * 6]);
  h.v = 0;
  chips(h.x, h.y - 0.3, 12, ['#c9c6bf', '#8a8a8a', '#fff', h.col.length === 7 ? h.col : '#888'], 8);
  if (h.dmg >= 3 && !(h.wreck > 0)) {
    h.wreck = 25;
    float(h.x, h.y - 1.4, 'Totalschaden!', '#ff8a8a');
    crimeCommit('wreck');
  } else {
    float(h.x, h.y - 1.4, pick(['Hey, mein Auto!', 'Krach!', 'Spinnst du?!'], Math.random), '#ffd0d0');
    crimeCommit('bump');
  }
}

function crimeRespawnCar(car) {
  car.dmg = 0;
  car.dents = [];
  car.wreck = 0;
  car.c = Math.floor(Math.random() * 6);
  car.r = Math.floor(Math.random() * 5);
  car.d = Math.floor(Math.random() * 4);
  car.v = 0;
  car.pts = [];
  islAiNext(car);
  car.x = car.pts[0][0];
  car.y = car.pts[0][1];
  car.a = Math.atan2(IDV[car.d][1], IDV[car.d][0]);
}

// Nur zu Fuß und nicht im Auto: Türen sind zu, solange Polizei in der Nähe ist
function crimeDoorBlocked() {
  if (!CRIME.lvl) return false;
  const near =
    CRIME.cops.some((k) => k.mode !== 'leave' && Math.hypot(k.x - player.x, k.y - player.y) < 12) ||
    CRIME.men.some((m) => !(m.down > 0) && Math.hypot(m.x - player.x, m.y - player.y) < 12);
  if (near) toast('<b>Die Polizei ist dir auf den Fersen!</b> Hier kommst du jetzt nicht rein.');
  return near;
}

// ----- Polizei -----
function crimeSpawn(first) {
  const R = CRIME.RF;
  if (!R) return;
  const r0 = first ? 13 : CRIME.lvl >= 7 ? 12 : 18;
  for (let t = 0; t < 120; t++) {
    const a = Math.random() * Math.PI * 2,
      r = r0 + Math.random() * 12,
      k = crimeCell(player.x + Math.cos(a) * r, player.y + Math.sin(a) * r);
    if (k < 0 || !CRIME.road[k] || R[k] < 0) continue;
    const x = (k % ISW) + 0.5,
      y = ((k / ISW) | 0) + 0.5;
    if ([...ISL.cars, ...CRIME.cops].some((c) => Math.hypot(c.x - x, c.y - y) < 2.2)) continue;
    const aim = crimeFollow(R, x, y, 2) || [player.x, player.y];
    CRIME.cops.push({
      m: 'police',
      x,
      y,
      a: Math.atan2(aim[1] - y, aim[0] - x),
      v: 3,
      mode: 'chase',
      man: null,
      blockT: 0,
      ghostT: 0,
      leaveT: 0,
      bumpT: 0,
      ph: Math.random() * 4,
    });
    return;
  }
}

function crimeManOut(k) {
  const a = k.a;
  let x = k.x,
    y = k.y;
  for (const s of [1, -1]) {
    const nx = k.x - Math.sin(a) * 0.95 * s,
      ny = k.y + Math.cos(a) * 0.95 * s;
    if (!blocked(nx, ny)) {
      x = nx;
      y = ny;
      break;
    }
  }
  const m = {
    x,
    y,
    car: k,
    mode: 'out',
    down: 0,
    phase: 0,
    face: 'down',
    ang: Math.PI / 2,
    stuck: 0,
    look: Object.assign({}, COP_LOOK, {
      skin: pick(SKIN, Math.random),
      g: Math.random() < 0.4 ? 'f' : 'm',
    }),
  };
  k.man = m;
  CRIME.men.push(m);
  float(x, y - 1.4, pick(['Halt! Polizei!', 'Stehen bleiben!', 'Hände hoch!'], Math.random), '#bfe0ff');
}

function crimeCopTick(k, dt) {
  const lvl = CRIME.lvl,
    vmax = lvl >= 7 ? 10.5 : 8.5,
    dist = Math.hypot(player.x - k.x, player.y - k.y),
    pv = ISL.drive ? Math.abs(ISL.drive.v) : 0,
    fast = pv > 3.5;
  if (k.bumpT > 0) k.bumpT -= dt;
  let aim = null,
    want = vmax;
  if (k.mode === 'chase' && !lvl) k.mode = 'leave';
  if (k.mode === 'park') {
    want = 0;
    if (!k.man) k.mode = lvl ? 'chase' : 'leave';
  } else if (k.mode === 'leave') {
    k.leaveT += dt;
    aim = crimeFollow(CRIME.RF, k.x, k.y, 4, true);
    want = 7;
  } else {
    const kc = crimeCell(k.x, k.y),
      rd = kc >= 0 && CRIME.RF ? CRIME.RF[kc] : -1;
    // Nah dran (oder am nächsten Straßenstück, wenn du zu Fuß wo bist, wo kein Auto hinkommt): anhalten
    if (!fast && (dist < 3.4 || (!ISL.drive && rd >= 0 && rd <= 1 && dist < 18))) {
      want = 0;
      if (Math.abs(k.v) < 0.6 && !GHOST) {
        k.mode = 'park';
        crimeManOut(k);
      }
    } else if (dist < 6 && ISL.drive) aim = [player.x, player.y];
    else aim = crimeFollow(CRIME.RF, k.x, k.y, 4);
  }
  if (aim) {
    const ta = Math.atan2(aim[1] - k.y, aim[0] - k.x);
    const da = Math.atan2(Math.sin(ta - k.a), Math.cos(ta - k.a));
    const turn = 3.4 * dt * Math.min(1, 0.35 + Math.abs(k.v) / 4);
    k.a += Math.max(-turn, Math.min(turn, da));
    if (Math.abs(da) > 0.9) want = Math.min(want, 3);
  } else want = 0;
  // Nicht in den Spieler, andere Autos oder Leute hineinfahren
  const ca = Math.cos(k.a),
    sa = Math.sin(k.a);
  let block = false;
  if (k.ghostT > 0) k.ghostT -= dt;
  else if (want > 0) {
    const obs = [];
    if (!GHOST) obs.push(player);
    for (const c of ISL.cars) obs.push(c);
    for (const c of CRIME.cops) if (c !== k) obs.push(c);
    for (const m of CRIME.men) obs.push(m);
    for (const o of obs) {
      const rx = o.x - k.x,
        ry = o.y - k.y,
        f = rx * ca + ry * sa;
      if (f <= 0.2 || f > 2.2) continue;
      if (Math.abs(-rx * sa + ry * ca) < 0.9) {
        block = true;
        break;
      }
    }
  }
  if (block) {
    want = 0;
    k.blockT += dt;
    if (k.blockT > 2.5 && !(dist < 4)) {
      k.ghostT = 1.2;
      k.blockT = 0;
    }
  } else k.blockT = 0;
  k.v += Math.max(-16 * dt, Math.min(6 * dt, want - k.v));
  if (k.v > 0.01) {
    const nx = k.x + ca * k.v * dt,
      ny = k.y + sa * k.v * dt,
      c = crimeCell(nx, ny);
    if (c >= 0 && CRIME.walk[c]) {
      k.x = nx;
      k.y = ny;
    } else {
      // An der Hauskante: zur Straßenmitte drehen
      k.v *= 0.4;
      const p = crimeFollow(CRIME.RF, k.x, k.y, 1);
      if (p) k.a = Math.atan2(p[1] - k.y, p[0] - k.x);
    }
  }
}

function crimeManTick(m, dt) {
  if (m.down > 0) {
    m.down -= dt;
    m.phase = 0;
    if (m.down <= 0) float(m.x, m.y - 1.4, 'Na warte!', '#bfe0ff');
    return;
  }
  const lvl = CRIME.lvl,
    pv = ISL.drive ? Math.abs(ISL.drive.v) : 0,
    dP = Math.hypot(player.x - m.x, player.y - m.y);
  if (!CRIME.cops.includes(m.car)) m.car = null;
  if (m.mode === 'out' && (!lvl || GHOST || (ISL.drive && pv > 3 && dP > 6) || dP > 22)) m.mode = 'back';
  else if (m.mode === 'back' && lvl && !GHOST && dP < 6 && pv < 3) m.mode = 'out';
  let tx, ty;
  if (m.mode === 'out') {
    if (dP < 0.6) {
      m.phase = 0;
      return;
    }
    if (dP < 2.5) [tx, ty] = [player.x, player.y];
    else {
      const p = crimeFollow(CRIME.WF, m.x, m.y, 2);
      [tx, ty] = p || [player.x, player.y];
    }
  } else {
    const k = m.car;
    if (!k) {
      m.gone = true;
      return;
    }
    if (Math.hypot(k.x - m.x, k.y - m.y) < 1.1 || m.stuck > 2) {
      m.gone = true;
      k.man = null;
      return;
    }
    tx = k.x;
    ty = k.y;
  }
  const dx = tx - m.x,
    dy = ty - m.y,
    d = Math.hypot(dx, dy) || 1,
    sp = (m.mode === 'out' ? COP_RUN[lvl] || 4 : 4) * dt;
  const ox = m.x,
    oy = m.y;
  moveBody(m, (dx / d) * sp, (dy / d) * sp);
  m.stuck = Math.hypot(m.x - ox, m.y - oy) < sp * 0.2 ? m.stuck + dt : 0;
  m.phase += dt * 11;
  m.ang = Math.atan2(dy, dx);
  m.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
}

function crimeClear(how) {
  CRIME.lvl = 0;
  CRIME.heat = 0;
  CRIME.lost = 0;
  CRIME.arrest = 0;
  CRIME.list = [];
  for (const m of CRIME.men) m.mode = 'back';
  for (const k of CRIME.cops) if (!k.man) k.mode = 'leave';
  if (how === 'escaped') {
    const s = islS();
    s.escapes = (s.escapes | 0) + 1;
    toast('<b>Entkommen!</b> Die Polizei hat deine Spur verloren. Die Totenköpfe sind weg.', 5000);
    moment('escape1', 'Der Polizei entkommen!', 'coin');
    changed();
  }
}

function crimeReset() {
  CRIME.lvl = CRIME.heat = CRIME.lost = CRIME.arrest = 0;
  CRIME.list = [];
  CRIME.cops = [];
  CRIME.men = [];
}

// extra: { dmg: Schaden, der zusätzlich zur Strafe gezahlt wird, extra: weiterer Text }
function crimeArrest(extra) {
  const lvl = CRIME.lvl,
    s = islS(),
    want = CRIME_FINE[lvl],
    fine = Math.min(state.coins, want),
    what = CRIME.list.slice();
  state.coins -= fine;
  const dmgWant = (extra && extra.dmg) || 0,
    dmg = Math.min(state.coins, dmgWant);
  state.coins -= dmg;
  s.arrests = (s.arrests | 0) + 1;
  if (ISL.drive) ISL.drive = null; // das Auto bleibt dort stehen
  if (ISL.job) islJobEnd('Du wurdest festgenommen. Der Auftrag ist abgebrochen.');
  crimeReset();
  const st = ISL.blds.find((b) => b.police);
  if (st) {
    player.x = st.fx;
    player.y = st.fy + 0.3;
  }
  player.face = 'down';
  player.ang = player.rang = Math.PI / 2;
  player.moving = false;
  changed();
  CRIME.jail = 3 + lvl * 2;
  openModal(
    `<h2>🚔 Festgenommen!</h2><p><b>Die Polizistin:</b> „Du hast ${listDe(what)}. Das geht so nicht!“</p>
    <p>Strafe: <b>${fmtC(fine)} Glücksmünzen</b>${fine < want ? ' (mehr hattest du nicht dabei)' : ''}.</p>${
      dmgWant
        ? `<p>Dazu kommt der Schaden an der Stadt: <b>${fmtC(dmg)} Glücksmünzen</b>${dmg < dmgWant ? ' (mehr hattest du nicht)' : ''}.</p>`
        : ''
    }${extra && extra.extra ? `<p>${extra.extra}</p>` : ''}
    <p id="jailtxt"></p><div class="actions"><button class="go" id="jailok" disabled>Warten …</button></div>`,
    false,
  );
  moment('jail1', 'Zum ersten Mal von der Polizei geschnappt.', 'coin', true);
  crimeJailText();
}

function crimeJailText() {
  const el = $('jailtxt'),
    b = $('jailok');
  if (!el || !b) return;
  if (CRIME.jail > 0) {
    el.innerHTML = `Du sitzt noch <b>${Math.ceil(CRIME.jail)} Sekunden</b> in der Zelle.`;
    return;
  }
  if (CRIME.stay > 0) return;
  el.textContent = 'Die Zellentür geht auf. Du kannst gehen oder noch sitzen bleiben.';
  if (b.disabled) {
    b.disabled = false;
    b.textContent = 'Raus hier';
    b.onclick = () => {
      modalClosable = true;
      closeModal();
      toast('Du stehst vor der Polizeiwache. Benimm dich!', 3500);
    };
    const st = document.createElement('button');
    st.id = 'jailstay';
    st.textContent = 'Sitzen bleiben';
    st.onclick = jailStay;
    b.after(st);
  }
}

// Polizeiwache: informieren oder sich stellen
function crimeStation() {
  const s = islS(),
    l = CRIME.lvl;
  if (l) {
    const fine = CRIME_FINE[l];
    openModal(
      `<h2>Polizeiwache</h2><p>Du wirst gesucht: <b>${crimeSkulls(l)}</b></p><p><b>Der Wachtmeister:</b> „Wenn du dich selbst stellst, zahlst du nur die Strafe von <b>${fmtC(fine)} Münzen</b> und musst nicht in die Zelle.“</p>
      <div class="actions"><button class="go" id="surr">Stellen (${fmtC(fine)} 🪙)</button><button id="cls">Lieber nicht</button></div>`,
    );
    $('cls').onclick = closeModal;
    $('surr').onclick = () => {
      if (!CRIME.lvl) return closeModal();
      const f = Math.min(state.coins, CRIME_FINE[CRIME.lvl]);
      state.coins -= f;
      crimeClear('surrender');
      changed();
      closeModal();
      toast(`Du hast dich gestellt und ${fmtC(f)} Münzen Strafe bezahlt. Die Totenköpfe sind weg.`, 4500);
    };
    return;
  }
  openModal(
    `<h2>Polizeiwache</h2><p><b>Der Wachtmeister:</b> „Auf der Glücksinsel passen wir auf. Wer Leute schlägt, jemanden umfährt oder andere Autos rammt, wird gesucht. Je schlimmer, desto mehr Totenköpfe, bis zu zehn. Ab sieben kommt fast die ganze Polizei!“</p>
    <p>Wer gesucht wird und lange genug außer Sicht der Polizei bleibt, ist die Totenköpfe los. Wer sich hier selbst stellt, zahlt nur die Strafe.</p>
    <p class="keys">Festnahmen: ${s.arrests | 0} · Entkommen: ${s.escapes | 0}</p><div class="actions"><button class="go" id="cls">Alles klar</button></div>`,
  );
  $('cls').onclick = closeModal;
}

// ----- Takt -----
function crimeTick(dt, on, inIsl) {
  if (CRIME.isl !== on) {
    CRIME.isl = on;
    document.body.classList.toggle('island', on);
  }
  if (CRIME.jail > 0) {
    CRIME.jail -= dt;
    crimeJailText();
  } else if ($('jailok') && $('jailok').disabled) crimeJailText();
  if (!inIsl) {
    if (CRIME.lvl || CRIME.cops.length || CRIME.men.length) crimeReset();
    crimeHud();
    return;
  }
  if (CRIME.cd > 0) CRIME.cd -= dt;
  if (CRIME.sw >= 0 && (CRIME.sw += dt) > 0.35) CRIME.sw = -1;
  if (on) {
    crimeGrids();
    // Beschädigte Autos der Bewohner
    CRIME.smokeT -= dt;
    const puff = CRIME.smokeT <= 0;
    if (puff) CRIME.smokeT = 0.25;
    for (const car of ISL.cars) {
      if (car.bumpT > 0) car.bumpT -= dt;
      if (car.wreck > 0) {
        car.wreck -= dt;
        if (car.wreck <= 0) {
          if (Math.hypot(car.x - player.x, car.y - player.y) > 14) crimeRespawnCar(car);
          else car.wreck = 3;
        }
      }
      if (puff && (car.dmg >= 2 || car.wreck > 0) && Math.abs(car.x - player.x) < 16)
        chips(car.x, car.y - 0.2, car.wreck > 0 ? 3 : 1, ['#6d6d6d', '#9a9a9a', '#4a4a4a'], 18);
    }
    if (CRIME.lvl || CRIME.cops.length || CRIME.men.length) {
      CRIME.flowT -= dt;
      if (CRIME.flowT <= 0) {
        CRIME.flowT = 0.35;
        crimeFlows();
      }
      const active = CRIME.cops.filter((k) => k.mode !== 'leave').length;
      if (CRIME.lvl && active < COP_CARS[CRIME.lvl]) {
        CRIME.spawnT -= dt;
        if (CRIME.spawnT <= 0) {
          CRIME.spawnT = CRIME.lvl >= 7 ? 0.5 : 2.5;
          crimeSpawn(false);
        }
      }
      for (const k of CRIME.cops) crimeCopTick(k, dt);
      for (const m of CRIME.men) crimeManTick(m, dt);
      CRIME.men = CRIME.men.filter((m) => !m.gone);
      CRIME.cops = CRIME.cops.filter(
        (k) =>
          !(
            k.mode === 'leave' &&
            !k.man &&
            (Math.hypot(k.x - player.x, k.y - player.y) > 24 || k.leaveT > 16)
          ),
      );
      const d = ISL.drive,
        pv = d ? Math.abs(d.v) : 0;
      // Polizisten anfahren
      if (d && pv > 1) {
        const car = islS().cars[d.i];
        if (car) {
          const fx = car.x + Math.cos(car.a) * 0.75,
            fy = car.y + Math.sin(car.a) * 0.75;
          for (const m of CRIME.men) {
            if (m.down > 0) continue;
            if (Math.hypot(m.x - fx, m.y - fy) < 0.8 || Math.hypot(m.x - car.x, m.y - car.y) < 0.6) {
              if (pv > 2.5) {
                crimeRunOver(m, car);
                m.down = 7;
                CRIME.list = CRIME.list.filter((n) => n !== CRIMES.runover.n);
                crimeCommit('copRun');
              } else {
                const sx = -Math.sin(car.a),
                  sy = Math.cos(car.a),
                  side = (m.x - car.x) * sx + (m.y - car.y) * sy >= 0 ? 1 : -1;
                moveBody(m, sx * side * 0.6, sy * side * 0.6);
              }
            }
          }
        }
      }
      // Festnahme: ein Polizist steht direkt bei dir (und du fährst nicht davon)
      const grab =
        CRIME.lvl &&
        !GHOST &&
        pv < 2 &&
        CRIME.men.some(
          (m) => m.mode === 'out' && !(m.down > 0) && Math.hypot(m.x - player.x, m.y - player.y) < 0.8,
        );
      if (grab) {
        CRIME.arrest += dt / (CRIME.lvl >= 7 ? 0.8 : 1.1);
        if (CRIME.arrest >= 1) return crimeArrest();
      } else CRIME.arrest = Math.max(0, CRIME.arrest - dt * 0.7);
      // Sieht dich noch jemand von der Polizei?
      if (CRIME.lvl) {
        const R = CRIME.lvl <= 3 ? 12 : 15;
        const seen =
          !GHOST &&
          (CRIME.cops.some((k) => k.mode !== 'leave' && Math.hypot(k.x - player.x, k.y - player.y) < R) ||
            CRIME.men.some((m) => !(m.down > 0) && Math.hypot(m.x - player.x, m.y - player.y) < R));
        CRIME.lost = seen ? 0 : CRIME.lost + dt;
      }
    }
  } else if (CRIME.lvl) CRIME.lost += dt * 2; // im eigenen Haus versteckt
  if (CRIME.lvl && CRIME.lost >= crimeEscapeT(CRIME.lvl)) crimeClear('escaped');
  crimeHud();
}

function crimeHud() {
  const el = $('wanted'),
    l = CRIME.lvl;
  let h = '';
  if (l) {
    const rows = l > 5 ? [5, l - 5] : [l];
    h = `<div class="wtitle">Gesucht!</div>${rows.map((n) => `<div class="sk">${crimeSkulls(n)}</div>`).join('')}`;
    if (CRIME.arrest > 0.02)
      h += `<div class="arr"><span>Festnahme!</span><i style="width:${Math.round(CRIME.arrest * 20) * 5}%"></i></div>`;
    const cls = (l >= 7 ? ' hot' : '') + (CRIME.lost > 1 ? ' lost' : '');
    h = cls + '|' + h;
  }
  if (h === CRIME.hud) return;
  CRIME.hud = h;
  el.hidden = !l;
  if (!l) return;
  const [cls, body] = [h.slice(0, h.indexOf('|')), h.slice(h.indexOf('|') + 1)];
  el.className = 'panel' + cls;
  el.innerHTML = body;
}

// ----- Zeichnen -----
function crimeDrawDown(c, x, y, look) {
  const X = x * TILE,
    Y = y * TILE;
  c.fillStyle = 'rgba(0,0,0,.2)';
  c.beginPath();
  c.ellipse(X, Y, 22, 6, 0, 0, 7);
  c.fill();
  c.save();
  c.translate(X + 18, Y - 4);
  c.rotate(-Math.PI / 2);
  drawPerson(c, 0, 0, look, 'down', 0, { ang: Math.PI / 2, noShadow: true });
  c.restore();
  c.font = 'bold 11px sans-serif';
  c.textAlign = 'center';
  for (let q = 0; q < 3; q++) {
    const a = now * 4 + q * 2.09;
    c.fillStyle = '#ffd23f';
    c.fillText('✦', X - 22 + Math.cos(a) * 10, Y - 14 + Math.sin(a) * 4);
  }
}

function crimePedDraw(c, p) {
  if (p.down > 0) crimeDrawDown(c, p.x, p.y, p.look);
  else drawPerson(c, p.x * TILE, p.y * TILE, p.look, p.face, p.pause > 0 ? 0 : p.phase, { ang: p.ang });
}

function crimeDamageDraw(c, car) {
  if (!car.dmg && !(car.wreck > 0)) return;
  const M = ICARS[car.m],
    l = M.L / 2,
    w = M.W / 2;
  c.save();
  c.translate(car.x * TILE, car.y * TILE);
  c.rotate(car.a);
  if (car.wreck > 0) {
    c.fillStyle = 'rgba(25,20,18,.5)';
    islRR(c, -l, -w, M.L, M.W, 5);
    c.fill();
  }
  c.strokeStyle = 'rgba(30,22,16,.85)';
  c.lineWidth = 1.3;
  for (const [u, v, s] of car.dents || []) {
    const x = u * M.L * 0.8,
      y = v * M.W * 0.8;
    c.beginPath();
    c.moveTo(x - 4, y - 2 + s * 0.3);
    c.lineTo(x, y + 1);
    c.lineTo(x + 3, y - 3);
    c.lineTo(x + 5, y + 2);
    c.stroke();
  }
  c.restore();
}

function crimeCopCarDraw(c, k) {
  const M = ICARS.police,
    l = M.L / 2,
    w = M.W / 2;
  drawIsCar(c, k.x * TILE, k.y * TILE, k.a, 'police', '#f4f6f8');
  c.save();
  c.translate(k.x * TILE, k.y * TILE);
  c.rotate(k.a);
  c.fillStyle = '#1f4fa0';
  c.fillRect(-l + 3, -w, M.L - 8, 3);
  c.fillRect(-l + 3, w - 3, M.L - 8, 3);
  c.fillStyle = '#1f4fa0';
  c.fillRect(l - 9, -w + 4, 4, M.W - 8);
  // Blaulicht
  const on = k.mode !== 'leave',
    f = Math.floor(now * 7 + k.ph) % 2;
  c.fillStyle = '#222';
  c.fillRect(-4, -w + 3, 7, M.W - 6);
  c.fillStyle = on && f ? '#3d9bff' : '#1b3d73';
  c.fillRect(-3, -w + 4, 5, (M.W - 8) / 2);
  c.fillStyle = on && !f ? '#ff4040' : '#6e1f1f';
  c.fillRect(-3, 0, 5, (M.W - 8) / 2);
  if (on) {
    c.globalAlpha = 0.3;
    c.fillStyle = f ? '#4aa8ff' : '#ff5a5a';
    c.beginPath();
    c.arc(0, f ? -w / 2 : w / 2, 14, 0, 7);
    c.fill();
    c.globalAlpha = 1;
  }
  c.restore();
}

function crimeTagDraw(c, x, y, n) {
  const t = n > 5 ? `💀×${n}` : crimeSkulls(n);
  c.font = '11px sans-serif';
  c.textAlign = 'center';
  c.fillText(t, x * TILE, y * TILE - 44);
}

// aus drawIsland: Streifenwagen, Polizisten und die Totenköpfe der anderen in die Zeichenliste
function crimeDraw(D, vis, c) {
  for (const k of CRIME.cops)
    if (vis(k.x, k.y)) {
      D.push([k.y, () => crimeCopCarDraw(c, k)]);
      ISL.heads.push([k.x, k.y, k.a, ICARS.police.L / 2]);
    }
  for (const m of CRIME.men)
    if (vis(m.x, m.y))
      D.push([
        m.y,
        () => {
          if (m.down > 0) crimeDrawDown(c, m.x, m.y, m.look);
          else drawPerson(c, m.x * TILE, m.y * TILE, m.look, m.face, m.phase, { ang: m.ang });
        },
      ]);
  const sid = sceneId();
  for (const o of others.values())
    if (o.sc === sid && o.wl > 0 && !o.gh && vis(o.x, o.y))
      D.push([o.y + 200, () => crimeTagDraw(c, o.x, o.y - (o.ic ? -0.6 : 0.4), o.wl)]);
}

// Touch: Faust-Knopf auf der Insel
$('punchbtn').onpointerdown = (e) => {
  e.preventDefault();
  crimePunch();
};
