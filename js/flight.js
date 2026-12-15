// ================= Fliegen =================
// Wer im Cockpit sitzt, rollt zur Startbahn, hebt ab und fliegt über eine gemeinsame Welt:
// Heimatdorf im Westen, Glücksinsel im Osten, dazwischen das Meer mit dem geheimen Flughafen.
// WASD lenkt, R steigt, E sinkt, L fliegt zurück zum Flughafen, N lässt das Flugzeug abstürzen.
// Mitspieler ohne Code können bei einem Piloten mitfliegen; sie bleiben auch nach einem Neuladen
// an Bord, bis der Pilot zum Flughafen zurückkehrt.
// Gemeinsame Daten: flights/<Pilot> (Lage, Zustand), flightpax/<Mitflieger>, flypay/<Mitflieger>.

const FLY = {
  on: false,
  role: null, // 'pilot' | 'pax'
  m: 0,
  id: '',
  x: 0,
  y: 0,
  A: 0, // Höhe 0 … maxA
  hd: 0,
  v: 0,
  roll: 0,
  pitch: 0,
  st: 0, // 0 wartet am Boden, 1 rollt, 2 Startlauf, 3 fliegt, 4 Absturz, 5 zurück
  path: null,
  pilot: '',
  pilotName: '',
  seen: 0,
  docT: 0,
  doc: null,
  paxDocs: [],
  unsub: [],
  crash: null,
  fade: 0,
  trail: [],
  W: null,
  smoke: [],
  out: false,
  btnUp: false,
  btnDown: false,
  hudT: 0,
};
const FST_NAME = ['board', 'air', 'air', 'air', 'crash', 'done'];
const FLY_MAP = { w: 1, h: 1, S: new Uint8Array(1), T: new Uint8Array(1), objs: [], labels: [] };
const PLANE_DMG = [1500, 3000, 5000, 9000, 10000, 8000];

const myUid = () => (window.dorfServer && window.dorfServer.userId) || '';
let FDB = null;
async function fdb() {
  if (FDB) return FDB;
  try {
    if (window.claude && typeof window.claude.use === 'function') FDB = await window.claude.use('db');
  } catch (e) {}
  return FDB;
}
const fcol = async (col, id) => {
  const db = await fdb();
  return db ? db.collection(col).doc(id) : null;
};

// ---------- Ein- und Aussteigen ----------
function flyScene(pilot) {
  scene = {
    flight: 1,
    shop: true,
    label: pilot ? 'Im Cockpit' : 'Im Flugzeug',
    house: { n: 0 },
    floor: 'sky',
    map: FLY_MAP,
    outX: 34.5,
    outY: 8.9,
  };
  player.sit = null;
  player.work = null;
  player.jz = 0;
  player.moving = false;
  if (view === '3d') setView('normal');
  if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
  FLY.on = true;
  FLY.crash = null;
  FLY.fade = 0;
  FLY.trail = [];
  FLY.smoke = [];
  FLY.out = false;
  AP.hold = false;
  $('flyhud').hidden = false;
  document.body.classList.add('flying');
  flyHudStatic();
  renderHUD();
}

function standOf(mi) {
  const i = AP_ORDER.indexOf(mi);
  return { x: SKY.ap.x + AP_STANDS[i], y: SKY.ap.y + 34.5 - PLANES[mi].L / 2 - 0.1 };
}

function flyStartPilot(mi, resume) {
  const sp = PLANES[mi];
  FLY.role = 'pilot';
  FLY.m = mi;
  if (resume) Object.assign(FLY, resume);
  else {
    const s = standOf(mi);
    FLY.id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    FLY.x = s.x;
    FLY.y = s.y;
    FLY.hd = Math.PI / 2;
    FLY.A = 0;
    FLY.v = 0;
    FLY.st = 0;
  }
  FLY.roll = 0;
  FLY.pitch = FLY.st === 0 ? sp.pitch || 0 : 0;
  FLY.path = null;
  FLY.paxDocs = [];
  flyScene(true);
  flyWriteDoc(true);
  flySubscribePax();
  if (!resume) {
    moment('pilot1', `Zum ersten Mal ins Cockpit gestiegen: ${sp.n}!`, 'coin');
    toast(
      `<b>Du sitzt im Cockpit der ${sp.n}!</b> Mitspieler am Flughafen können jetzt einsteigen. Drück eine Richtung (WASD), dann rollst du zur Startbahn und hebst ab.`,
      8000,
    );
  } else toast(`<b>Weiter geht's!</b> Du sitzt wieder im Cockpit der ${sp.n}.`, 4000);
}

async function flyJoinAsPax(o, p) {
  const me = myUid();
  if (!me || !o.fl) return toast('Mitfliegen geht nur, wenn das Spiel mit dem Dorf-Server verbunden ist.');
  closeModal();
  FLY.role = 'pax';
  FLY.m = o.fl.m;
  FLY.id = o.fl.id;
  FLY.pilot = o.uid;
  FLY.pilotName = o.nm || 'Jemand';
  FLY.x = o.fl.x;
  FLY.y = o.fl.y;
  FLY.A = o.fl.A;
  FLY.hd = o.fl.hd;
  FLY.st = o.fl.st;
  FLY.seen = now;
  flyScene(false);
  flySubscribePilot();
  try {
    const d = await fcol('flightpax', me);
    if (d) await d.set({ p: FLY.pilot, f: FLY.id, nm: state.name || '', t: Date.now() });
  } catch (e) {}
  toast(
    `<b>Du sitzt in der ${PLANES[FLY.m].n} von ${esc(FLY.pilotName)}.</b> Du fliegst mit, bis ${esc(FLY.pilotName)} zum Flughafen zurückkehrt.`,
    7000,
  );
  void p;
}

function flySubscribePax() {
  flyUnsub();
  const me = myUid();
  fdb().then((db) => {
    if (!db || !FLY.on || FLY.role !== 'pilot') return;
    FLY.unsub.push(
      db.collection('flightpax').onSnapshot((snap) => {
        FLY.paxDocs = snap.docs
          .map((d) => ({ uid: d.id, ...(d.data() || {}) }))
          .filter((d) => d.p === me && d.f === FLY.id);
      }),
    );
  });
}

function flySubscribePilot() {
  flyUnsub();
  fdb().then((db) => {
    if (!db || !FLY.on || FLY.role !== 'pax') return;
    FLY.unsub.push(
      db
        .collection('flights')
        .doc(FLY.pilot)
        .onSnapshot((s) => {
          FLY.doc = s.exists ? s.data() : null;
        }),
    );
  });
}

function flyUnsub() {
  for (const u of FLY.unsub) {
    try {
      u();
    } catch (e) {}
  }
  FLY.unsub = [];
}

async function flyWriteDoc(force, extra) {
  if (FLY.role !== 'pilot') return;
  if (!force && now - FLY.docT < 2) return;
  FLY.docT = now;
  const me = myUid();
  if (!me) return;
  try {
    const d = await fcol('flights', me);
    if (d)
      await d.set({
        id: FLY.id,
        m: FLY.m,
        st: FST_NAME[FLY.st],
        x: +FLY.x.toFixed(2),
        y: +FLY.y.toFixed(2),
        A: +FLY.A.toFixed(2),
        hd: +FLY.hd.toFixed(2),
        nm: state.name || '',
        t: Date.now(),
        ...(extra || {}),
      });
  } catch (e) {}
}

// Wo liegt ein Punkt der Flugwelt? 'vil' | 'isl' | 'ap' | 'sea' und die Koordinaten vor Ort
function flyPlace(x, y) {
  const inR = (r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
  if (inR(SKY.ap)) return { k: 'ap', x: x - SKY.ap.x, y: y - SKY.ap.y };
  if (inR(SKY.vil)) return { k: 'vil', x: x - SKY.vil.x, y: y - SKY.vil.y };
  if (inR(SKY.isl)) {
    islEnsure();
    const lx = x - SKY.isl.x,
      ly = y - SKY.isl.y,
      t = ISL.map.T[Math.floor(ly) * ISW + Math.floor(lx)];
    if (t !== IT_WATER) return { k: 'isl', x: lx, y: ly };
  }
  return { k: 'sea', x, y };
}

function flyLeave() {
  FLY.on = false;
  flyUnsub();
  $('flyhud').hidden = true;
  document.body.classList.remove('flying');
}

// Aussteigen: am Flughafen bei der Treppe, oder nach einem Absturz dort, wo es passiert ist
function flyExitTo(pl) {
  const mi = FLY.m;
  flyLeave();
  if (pl.k === 'ap') {
    scene = {
      shop: true,
      label: 'Geheimer Flughafen',
      house: { n: 0 },
      floor: 'ap',
      map: apMap(),
      outX: AP.back && !AP.back.isl ? AP.back.x : 34.5,
      outY: AP.back && !AP.back.isl ? AP.back.y : 8.9,
      nomap: 1,
      airport: 1,
    };
    if (pl.x === undefined) {
      const p = AP.planes.find((q) => q.mi === mi);
      player.x = p ? p.ix : AP_ARRIVE[0];
      player.y = p ? p.iy + 0.6 : AP_ARRIVE[1];
    } else {
      player.x = pl.x;
      player.y = pl.y;
    }
  } else if (pl.k === 'isl') {
    islScene();
    player.x = pl.x;
    player.y = pl.y;
  } else if (pl.k === 'vil') {
    scene = null;
    player.x = Math.max(1, Math.min(MAP_W - 1, pl.x));
    player.y = Math.max(1, Math.min(MAP_H - 1, pl.y));
  } else {
    scene = null;
    player.x = 20.5;
    player.y = 18.6;
  }
  if (blocked(player.x, player.y)) unstick();
  player.face = 'down';
  player.ang = player.rang = Math.PI / 2;
  renderHUD();
  save();
}

// Pilot: zurück zum Flughafen (L)
function flyReturn() {
  if (FLY.role !== 'pilot') {
    toast(`Nur ${esc(FLY.pilotName || 'der Pilot')} kann zum Flughafen zurückfliegen. Du fliegst mit, bis es so weit ist.`, 4000);
    return;
  }
  if (FLY.st === 4 || FLY.fade > 0) return;
  FLY.fade = 0.001;
}

function flyFinishReturn() {
  FLY.st = 5;
  flyWriteDoc(true);
  if (FLY.role === 'pilot') {
    const n = flyPaxCount();
    toast(
      n
        ? `🛬 <b>Gelandet!</b> Deine ${n === 1 ? 'Mitfliegerin oder dein Mitflieger steigt' : n + ' Mitflieger steigen'} mit dir aus.`
        : '🛬 <b>Gelandet!</b> Du stehst wieder am geheimen Flughafen.',
      4500,
    );
  } else toast(`🛬 <b>Gelandet!</b> ${esc(FLY.pilotName)} hat euch zurück zum Flughafen gebracht.`, 4500);
  flyPaxDone();
  flyExitTo({ k: 'ap' });
}

async function flyPaxDone() {
  if (FLY.role !== 'pax') return;
  try {
    const d = await fcol('flightpax', myUid());
    if (d) await d.delete();
  } catch (e) {}
}

function flyPaxCount() {
  const me = myUid();
  let live = 0;
  for (const o of others.values()) if (o.fp && o.fp === me) live++;
  return Math.max(live, FLY.paxDocs.length);
}

// ---------- Absturz ----------
function flyCrash() {
  if (FLY.role !== 'pilot') {
    toast(`Nur ${esc(FLY.pilotName || 'der Pilot')} sitzt am Steuer.`, 2500);
    return;
  }
  if (FLY.st < 3 || FLY.crash || FLY.fade > 0) {
    if (FLY.st < 3) toast('Am Boden kann man nicht abstürzen. Erst abheben!', 2500);
    return;
  }
  flyStartCrash();
  flyWriteDoc(true);
}

function flyStartCrash() {
  FLY.st = 4;
  FLY.crash = { t: 0, A0: Math.max(0.3, FLY.A), hit: false, done: false };
}

function flyCrashTick(dt) {
  const k = FLY.crash;
  k.t += dt;
  const T1 = 1.9;
  if (k.t < T1) {
    const f = k.t / T1;
    FLY.A = k.A0 * (1 - Math.pow(f, 1.5));
    FLY.hd += dt * (1.5 + f * 3);
    FLY.roll = Math.sin(k.t * 7) * 0.9;
    FLY.pitch = -0.35 * f;
    if (FLY.role === 'pilot') {
      FLY.x += Math.cos(FLY.hd) * FLY.v * dt * 0.5;
      FLY.y += Math.sin(FLY.hd) * FLY.v * dt * 0.5;
    }
    if (Math.random() < 0.8)
      FLY.smoke.push({ x: FLY.x, y: FLY.y, h: FLY.A, t: 0, r: 0.6 + Math.random() * 0.6, fire: Math.random() < 0.4 });
  } else if (!k.hit) {
    k.hit = true;
    FLY.A = 0;
    shakeT = 0.6;
    for (let i = 0; i < 60; i++)
      FLY.smoke.push({
        x: FLY.x + (Math.random() - 0.5) * 3,
        y: FLY.y + (Math.random() - 0.5) * 3,
        h: 0,
        t: -Math.random() * 0.4,
        r: 0.8 + Math.random() * 2,
        fire: Math.random() < 0.6,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
      });
    if (FLY.role === 'pilot') flyWriteDoc(true, { cx: +FLY.x.toFixed(2), cy: +FLY.y.toFixed(2) });
  } else if (k.t > T1 + 1.8 && !k.done) {
    k.done = true;
    flyResolveCrash();
  }
}

async function flyResolveCrash() {
  const sp = PLANES[FLY.m],
    pl = flyPlace(FLY.x, FLY.y),
    role = FLY.role;
  if (role === 'pax') {
    flyPaxDone();
    flyExitTo(pl);
    toast(
      pl.k === 'sea'
        ? `💥 <b>Platsch!</b> ${esc(FLY.pilotName)} hat die Maschine ins Meer stürzen lassen. Ein Rettungsboot bringt dich ins Heimatdorf.`
        : `💥 <b>Bruchlandung!</b> ${esc(FLY.pilotName)} hat die Maschine abstürzen lassen. Dir ist zum Glück nichts passiert. Als Entschädigung bekommst du 100 Glücksmünzen.`,
      7000,
    );
    return;
  }
  // Pilot: jedem Mitflieger 100 Münzen Schadensgeld
  const pax = FLY.paxDocs.slice(),
    me = myUid();
  for (const o of others.values())
    if (o.fp && o.fp === me && o.uid && !pax.some((d) => d.uid === o.uid)) pax.push({ uid: o.uid, nm: o.nm });
  let paid = 0;
  for (const p of pax) {
    const n = Math.min(100, state.coins);
    state.coins -= n;
    paid += n;
    flyPay(p.uid, n);
  }
  const id = FLY.id;
  flyExitTo(pl);
  const paxTxt = pax.length
    ? ` Deine ${pax.length} Mitflieger bekommen je 100 Glücksmünzen Schadensgeld (zusammen ${fmtC(paid)}).`
    : '';
  if (pl.k === 'isl') {
    CRIME.lvl = 6;
    CRIME.list = ['mit einem Flugzeug eine Bruchlandung in der Stadt gemacht'];
    crimeArrest({ dmg: PLANE_DMG[FLY.m], extra: paxTxt });
  } else if (pl.k === 'sea')
    toast(`💥 <b>Platsch!</b> Die ${sp.n} ist ins Meer gestürzt. Ein Rettungsboot fischt dich heraus und bringt dich ins Heimatdorf.${paxTxt}`, 8000);
  else if (pl.k === 'ap')
    toast(`💥 <b>Bruchlandung am Flughafen!</b> Die Feuerwehr löscht alles. Zum Glück ist nichts kaputt.${paxTxt}`, 7000);
  else toast(`💥 <b>Bruchlandung im Heimatdorf!</b> Zum Glück ist nichts kaputtgegangen.${paxTxt}`, 7000);
  moment('crash1', 'Mit einem Flugzeug abgestürzt!', 'coin');
  changed();
  void id;
}

async function flyPay(uid, n) {
  try {
    const d = await fcol('flypay', uid);
    if (!d) return;
    const cur = await d.get(),
      items = (cur.exists && Array.isArray(cur.data().items) ? cur.data().items : []).slice(-30);
    items.push({ id: FLY.id + ':' + myUid(), n, from: state.name || 'Jemand' });
    await d.set({ items });
  } catch (e) {}
}

// Schadensgeld abholen, auch wenn es kam, während man offline war
function flyPayWatch() {
  const me = myUid();
  fdb().then((db) => {
    if (!db || !me) return;
    db.collection('flypay')
      .doc(me)
      .onSnapshot((s) => {
        if (!s.exists || !state) return;
        const items = (s.data() && s.data().items) || [];
        state.flyPaid = Array.isArray(state.flyPaid) ? state.flyPaid : [];
        let got = 0,
          from = '';
        for (const it of items)
          if (it && typeof it.id === 'string' && !state.flyPaid.includes(it.id) && Number.isInteger(it.n) && it.n >= 0 && it.n <= 100) {
            state.flyPaid.push(it.id);
            state.coins += it.n;
            got += it.n;
            from = String(it.from || '').slice(0, 14);
          }
        state.flyPaid = state.flyPaid.slice(-40);
        if (got) {
          changed();
          setTimeout(() => toast(`💰 <b>${fmtC(got)} Glücksmünzen Schadensgeld</b> von ${esc(from)} für die Bruchlandung.`, 6000), 1500);
        }
        db.collection('flypay').doc(me).delete();
      });
  });
}

// ---------- nach dem Neuladen wieder ins Flugzeug ----------
async function flyResume() {
  const db = await fdb(),
    me = myUid();
  if (!db || !me) return;
  flyPayWatch();
  if (state.fmapTold && !state.fmap) state.fmap = true;
  try {
    const f = await db.collection('flights').doc(me).get();
    if (f.exists) {
      const d = f.data();
      if ((d.st === 'board' || d.st === 'air') && Date.now() - d.t < 6 * 3600 * 1000 && PLANES[d.m]) {
        const st = d.st === 'board' ? 0 : 3;
        if (st === 0) {
          const s = standOf(d.m);
          flyStartPilot(d.m, { id: d.id, x: s.x, y: s.y, A: 0, hd: Math.PI / 2, v: 0, st });
        } else
          flyStartPilot(d.m, {
            id: d.id,
            x: d.x,
            y: d.y,
            A: Math.max(0.6, d.A),
            hd: d.hd,
            v: PLANES[d.m].speed,
            st,
          });
        return;
      }
    }
    const p = await db.collection('flightpax').doc(me).get();
    if (!p.exists) return;
    const pd = p.data(),
      f2 = await db.collection('flights').doc(pd.p).get(),
      d2 = f2.exists ? f2.data() : null;
    if (d2 && d2.id === pd.f && (d2.st === 'board' || d2.st === 'air') && PLANES[d2.m]) {
      FLY.role = 'pax';
      FLY.m = d2.m;
      FLY.id = d2.id;
      FLY.pilot = pd.p;
      FLY.pilotName = d2.nm || 'Jemand';
      FLY.x = d2.x;
      FLY.y = d2.y;
      FLY.A = d2.A;
      FLY.hd = d2.hd;
      FLY.st = d2.st === 'board' ? 0 : 3;
      FLY.seen = now;
      flyScene(false);
      flySubscribePilot();
      toast(`✈️ <b>Du sitzt noch im Flugzeug von ${esc(FLY.pilotName)}!</b> Ihr fliegt weiter, bis es zurück zum Flughafen geht.`, 7000);
    } else {
      await db.collection('flightpax').doc(me).delete();
      if (d2 && d2.id === pd.f && d2.st === 'crash' && typeof d2.cx === 'number') {
        const pl = flyPlace(d2.cx, d2.cy);
        if (pl.k !== 'sea') flyExitTo(pl);
        toast(`💥 Während du weg warst, ist das Flugzeug von ${esc(d2.nm || 'jemandem')} abgestürzt. Dir ist nichts passiert.`, 7000);
      } else if (d2 && d2.id === pd.f) {
        FLY.m = d2.m;
        flyExitTo({ k: 'ap' });
        toast(`🛬 Während du weg warst, ist ${esc(d2.nm || 'der Pilot')} am Flughafen gelandet. Du steigst aus.`, 6000);
      }
    }
  } catch (e) {}
}

// ---------- Tasten ----------
function flyKey(k, rep) {
  if (!(scene && scene.flight)) return false;
  if (k === 'n') {
    if (!rep) flyCrash();
    return true;
  }
  if (k === 'l') {
    if (!rep) flyReturn();
    return true;
  }
  if (k === 'v') {
    if (!rep) setView(view === 'map' ? 'normal' : 'map');
    return true;
  }
  if (k === 'e' || k === 'r') {
    keys.add(k);
    return true;
  }
  if (k === 'enter' || k === ' ' || k === 'b' || k === 'p' || k === 'q' || k === 'x') return true;
  return false;
}

function flyInput() {
  let mx = 0,
    my = 0;
  if (modal.hidden) {
    if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
    if (keys.has('d') || keys.has('arrowright')) mx += 1;
    if (keys.has('w') || keys.has('arrowup')) my -= 1;
    if (keys.has('s') || keys.has('arrowdown')) my += 1;
    mx += joy.x;
    my += joy.y;
  }
  const up = modal.hidden && (keys.has('r') || FLY.btnUp),
    dn = modal.hidden && (keys.has('e') || FLY.btnDown);
  return { mx, my, up, dn };
}

// ---------- Rollen zur Startbahn ----------
function flyTaxiPath() {
  const ax = SKY.ap.x,
    ay = SKY.ap.y,
    west = FLY.x - ax < 44,
    cx = west ? 11.3 : 77.3;
  return {
    west,
    pts: [
      { x: FLY.x, y: ay + 14.8, back: 1 },
      { x: ax + cx, y: ay + 14.8 },
      { x: ax + cx, y: ay + 8.5 },
      { x: ax + (west ? 14 : 74.6), y: ay + 8.5 },
    ],
    i: 0,
  };
}

function flyTaxiTick(dt) {
  const P = FLY.path,
    sp = PLANES[FLY.m];
  const q = P.pts[P.i];
  if (!q) {
    FLY.st = 2;
    FLY.v = 0;
    toast('🛫 <b>Startfreigabe!</b> Vollgas …', 2500);
    return;
  }
  const dx = q.x - FLY.x,
    dy = q.y - FLY.y,
    d = Math.hypot(dx, dy),
    spd = q.back ? 2.6 : 6.5;
  if (!q.back) {
    let df = Math.atan2(dy, dx) - FLY.hd;
    df = Math.atan2(Math.sin(df), Math.cos(df));
    FLY.hd += Math.max(-2.2 * dt, Math.min(2.2 * dt, df));
  }
  FLY.pitch += ((sp.pitch || 0) - FLY.pitch) * Math.min(1, dt * 3);
  if (d < 0.15) {
    P.i++;
    return;
  }
  const st = Math.min(d, spd * dt);
  FLY.x += (dx / d) * st;
  FLY.y += (dy / d) * st;
}

// ---------- jede Runde ----------
function flyTick(dt) {
  if (!FLY.on) return;
  if (!(scene && scene.flight)) {
    flyLeave();
    return;
  }
  const sp = PLANES[FLY.m];
  if (FLY.fade > 0) {
    FLY.fade += dt;
    if (FLY.fade > 1.1) {
      FLY.fade = 0;
      flyFinishReturn();
      return;
    }
  }
  if (FLY.role === 'pax') flyPaxTick(dt);
  else if (FLY.crash) flyCrashTick(dt);
  else {
    const inp = flyInput(),
      mag = Math.hypot(inp.mx, inp.my);
    if (FLY.st === 0) {
      FLY.pitch = sp.pitch || 0;
      if (mag > 0.3 && modal.hidden) {
        FLY.st = 1;
        FLY.path = flyTaxiPath();
        flyWriteDoc(true);
        toast('Rollen zur Startbahn …', 2500);
      }
    } else if (FLY.st === 1) flyTaxiTick(dt);
    else if (FLY.st === 2) {
      const vr = sp.speed * 0.62;
      FLY.v = Math.min(sp.speed, FLY.v + (sp.speed / 3.2) * dt);
      FLY.pitch += ((FLY.v > vr ? 0.16 : sp.pitch ? sp.pitch * (1 - FLY.v / vr) : 0) - FLY.pitch) * Math.min(1, dt * 3);
      if (FLY.v > vr) FLY.A += dt * 0.45;
      FLY.x += Math.cos(FLY.hd) * FLY.v * dt;
      FLY.y += Math.sin(FLY.hd) * FLY.v * dt;
      if (FLY.A >= 0.7) {
        FLY.st = 3;
        moment('takeoff1', `Abgehoben mit der ${sp.n}!`, 'coin');
        toast('✈️ <b>Abgehoben!</b> WASD lenken · R steigen · E sinken · L zurück zum Flughafen · N Absturz', 7000);
        flyWriteDoc(true);
      }
    } else if (FLY.st === 3) {
      let tr = 0;
      if (mag > 0.25) {
        let df = Math.atan2(inp.my, inp.mx) - FLY.hd;
        df = Math.atan2(Math.sin(df), Math.cos(df));
        const step = Math.max(-sp.turn * dt, Math.min(sp.turn * dt, df));
        FLY.hd += step;
        tr = Math.max(-1, Math.min(1, df * 1.4));
      }
      // Rand der Welt: dahinter gibt es nur noch Meer
      const out = FLY.x < SKY.x0 || FLY.x > SKY.x1 || FLY.y < SKY.y0 || FLY.y > SKY.y1;
      if (out) {
        const back = Math.atan2(80 - FLY.y, 180 - FLY.x);
        let df = back - FLY.hd;
        df = Math.atan2(Math.sin(df), Math.cos(df));
        FLY.hd += Math.max(-sp.turn * dt, Math.min(sp.turn * dt, df));
        tr = Math.max(-1, Math.min(1, df));
        if (!FLY.out) toast('Weiter draußen gibt es nur noch Meer. Du drehst um.', 3000);
      }
      FLY.out = out;
      FLY.roll += (-tr * 0.6 - FLY.roll) * Math.min(1, dt * 3);
      let climb = 0;
      if (inp.up) climb = 1;
      if (inp.dn) climb = -1;
      const rate = sp.L < 5 ? 0.7 : 0.95;
      FLY.A = Math.max(0.3, Math.min(sp.maxA, FLY.A + climb * rate * dt));
      FLY.pitch += (climb * 0.14 - FLY.pitch) * Math.min(1, dt * 3);
      FLY.v += (sp.speed - FLY.v) * Math.min(1, dt);
      FLY.x += Math.cos(FLY.hd) * FLY.v * dt;
      FLY.y += Math.sin(FLY.hd) * FLY.v * dt;
    }
    FLY.hd = Math.atan2(Math.sin(FLY.hd), Math.cos(FLY.hd));
    if (FLY.st >= 1 && FLY.st <= 3) flyWriteDoc(false);
  }
  // Kondensstreifen der Düsenjets ganz oben
  // Merkt sich, wo das Flugzeug war; gezeichnet wird ab den Triebwerken
  if (FLY.st === 3 && FLY.A > 2.6 && sp.eng && sp.eng.length && !sp.eng.some((e) => e.kind !== 'jet'))
    FLY.trail.push({ x: FLY.x, y: FLY.y, t: 0 });
  else if (FLY.trail.length && !FLY.trail[FLY.trail.length - 1].gap) FLY.trail.push({ gap: 1, t: 0 });
  for (const t of FLY.trail) t.t += dt;
  FLY.trail = FLY.trail.filter((t) => t.t < 3.5);
  for (const s of FLY.smoke) {
    s.t += dt;
    if (s.vx) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
    }
  }
  FLY.smoke = FLY.smoke.filter((s) => s.t < 3);
  flyHudTick(dt);
}

function flyPaxTick(dt) {
  let o = null;
  for (const q of others.values()) if (q.uid === FLY.pilot && q.fl && q.fl.id === FLY.id) o = q;
  let src = null;
  if (o) {
    FLY.seen = now;
    src = o.fl;
  } else if (FLY.doc && FLY.doc.id === FLY.id) {
    const d = FLY.doc;
    src = { x: d.x, y: d.y, A: d.A, hd: d.hd, st: FST_NAME.indexOf(d.st), roll: 0 };
    if (d.st === 'crash' && typeof d.cx === 'number') {
      src.x = d.cx;
      src.y = d.cy;
    }
  }
  if (FLY.crash) {
    flyCrashTick(dt);
    if (src) {
      FLY.x += (src.x - FLY.x) * Math.min(1, dt * 4);
      FLY.y += (src.y - FLY.y) * Math.min(1, dt * 4);
    }
    return;
  }
  if (src) {
    if (src.st === 5 && FLY.fade === 0) {
      FLY.fade = 0.001;
      return;
    }
    if (src.st === 4) {
      FLY.x = src.x;
      FLY.y = src.y;
      flyStartCrash();
      FLY.crash.A0 = Math.max(0.3, src.A);
      return;
    }
    const far = Math.hypot(src.x - FLY.x, src.y - FLY.y) > 20,
      k = far ? 1 : Math.min(1, dt * 8);
    FLY.x += (src.x - FLY.x) * k;
    FLY.y += (src.y - FLY.y) * k;
    FLY.A += (src.A - FLY.A) * k;
    let df = src.hd - FLY.hd;
    df = Math.atan2(Math.sin(df), Math.cos(df));
    FLY.hd += df * k;
    FLY.roll += ((src.roll || 0) - FLY.roll) * k;
    FLY.st = src.st;
    FLY.v = PLANES[FLY.m].speed;
  }
  // Pilot ist zu lange weg: der Autopilot bringt alle zurück
  if (now - FLY.seen > 90 && FLY.fade === 0) {
    toast(`${esc(FLY.pilotName)} ist nicht mehr da. Der Autopilot bringt dich zurück zum Flughafen.`, 6000);
    FLY.fade = 0.001;
  }
}

// Für die Anwesenheit: Lage des eigenen Flugzeugs
function flyPresence(p) {
  if (!FLY.on) return;
  if (FLY.role === 'pax') {
    p.fp = FLY.pilot;
    return;
  }
  p.fl = [
    +FLY.x.toFixed(2),
    +FLY.y.toFixed(2),
    +FLY.A.toFixed(2),
    +FLY.hd.toFixed(2),
    FLY.m,
    FLY.st,
    +FLY.roll.toFixed(2),
    FLY.id,
  ];
}

function flyParsePresence(o, pr, p) {
  o.uid = typeof p.user === 'string' ? p.user : '';
  o.fp = typeof pr.fp === 'string' ? pr.fp.slice(0, 64) : '';
  const f = pr.fl;
  if (Array.isArray(f) && f.length >= 8 && PLANES[f[4]] && typeof f[7] === 'string') {
    const n = (v, a, b) => (typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : 0);
    o.fl = {
      x: n(f[0], SKY.x0 - 50, SKY.x1 + 50),
      y: n(f[1], SKY.y0 - 50, SKY.y1 + 50),
      A: n(f[2], 0, 6),
      hd: n(f[3], -4, 4),
      m: f[4] | 0,
      st: n(f[5], 0, 5) | 0,
      roll: n(f[6], -2, 2),
      id: f[7].slice(0, 24),
    };
  } else o.fl = null;
}

// Punkt im Modell -> Versatz in der Welt (wie planeXform, nur für einen Punkt)
function flyPt(mi, mx, my, mz) {
  const sp = PLANES[mi],
    zc = sp.gear + sp.R * sp.H,
    a = FLY.hd,
    ca = Math.cos(a),
    sa = Math.sin(a),
    cr = Math.cos(FLY.roll),
    sr = Math.sin(FLY.roll),
    cp = Math.cos(FLY.pitch),
    spi = Math.sin(FLY.pitch),
    z0 = mz - zc,
    y1 = my * cr - z0 * sr,
    z1 = my * sr + z0 * cr + zc,
    x2 = mx * cp - z1 * spi,
    z2 = mx * spi + z1 * cp;
  return [ca * x2 - sa * y1, sa * x2 + ca * y1, z2];
}

// ================= Zeichnen =================
// Dorf und Insel werden stückweise (16 x 16 Kacheln) in voller Auflösung vorgezeichnet und
// beim Fliegen verkleinert gezeigt: so bleibt alles scharf und erkennbar.
const FCH = 16;
const FCHUNK = new Map();
let fchBudget = 0;

function flyVillageStatics(c) {
  const D = [];
  HOUSES.forEach((h) => D.push([h.y + h.h, () => drawHouse(c, h, h.n)]));
  V2H.forEach((h) =>
    D.push([
      h.y + h.h,
      () => {
        drawHouse(c, h, 0);
        if (h.tailor) drawTailorSign(c);
      },
    ]),
  );
  D.push(
    [BARN.y + BARN.h, () => drawBarn(c)],
    [SHOP.y + SHOP.h, () => drawShop(c)],
    [KLO.y + 2, () => drawKlo(c)],
    [WELL.y + 2, () => drawWell(c, WELL)],
    [WELL2.y + 2, () => drawWell(c, WELL2)],
  );
  PSTALLS.forEach((s, i) => D.push([s.y + 1, () => drawStall(c, s, psAwning(i), psGoods(i), psLabel(i))]));
  STALLS2.forEach((s, i) => {
    const seed = i < 3;
    D.push([
      s.y + 1,
      () =>
        drawStall(
          c,
          s,
          i === MYSTALL ? ['#3f8f3a', '#fff8e6'] : sellers2[i].aw,
          i === MYSTALL ? [] : seed ? Object.keys(SEEDSHOP[i].get) : sellers2[i].goods,
          i === MYSTALL ? 'Dein Stand' : seed ? 'Samen' : '',
        ),
    ]);
  });
  TREES.forEach((t) => D.push([t.y + 0.95, () => drawTree(c, t)]));
  for (const n in GARAGES) if (hasGarage(+n)) D.push([GARAGES[n].y + 2, () => drawGarage(c, +n)]);
  ROCKS.forEach((rk) => D.push([rk.y + 0.9, () => drawRock(c, rk)]));
  drawHarborProps(c, D);
  drawGreenhouse(c, D);
  if (!state.bridge) D.push([28, () => drawSite(c)]);
  if (bridgeWood() > 0) {
    D.push([28.02, () => drawRail(c, 28, false)]);
    D.push([29.98, () => drawRail(c, 30, true)]);
  }
  D.sort((a, b) => a[0] - b[0]);
  return D;
}

function flyChunk(land, ci, cj) {
  const nb = Math.round(night() * 3),
    key = land + ':' + ci + ':' + cj + ':' + nb;
  let ch = FCHUNK.get(key);
  if (ch) {
    FCHUNK.delete(key);
    FCHUNK.set(key, ch);
    return ch;
  }
  if (fchBudget <= 0) return null;
  fchBudget--;
  const S = FCH * TILE,
    cvc = document.createElement('canvas');
  cvc.width = cvc.height = S;
  const c = cvc.getContext('2d'),
    x0 = ci * FCH,
    y0 = cj * FCH;
  c.translate(-x0 * TILE, -y0 * TILE);
  const svNow = now;
  try {
    if (land === 'vil') {
      if (GCV) {
        c.imageSmoothingEnabled = true;
        const w = Math.min(FCH, MAP_W - x0),
          h = Math.min(FCH, MAP_H - y0);
        c.drawImage(GCV, x0 * TILE * GSC, y0 * TILE * GSC, w * TILE * GSC, h * TILE * GSC, x0 * TILE, y0 * TILE, w * TILE, h * TILE);
      } else
        for (let j = y0; j < Math.min(MAP_H, y0 + FCH); j++)
          for (let i = x0; i < Math.min(MAP_W, x0 + FCH); i++) tile(c, i, j);
      PLOTS.forEach((p, i) => drawPlot(c, p, state.plots[i]));
      c.imageSmoothingEnabled = false;
      for (const d of flyVillageStatics(c)) d[1]();
    } else {
      islEnsure();
      const m = ISL.map;
      for (let j = Math.max(0, y0 - 1); j < Math.min(ISH, y0 + FCH + 1); j++)
        for (let i = Math.max(0, x0 - 1); i < Math.min(ISW, x0 + FCH + 1); i++) islTile(c, m, i, j);
      const D = [];
      for (const b of ISL.blds)
        if (b.x < x0 + FCH + 1 && b.x + b.w > x0 - 1 && b.y - b.z / TILE < y0 + FCH + 1 && b.y + b.h > y0 - 1)
          D.push([b.y + b.h, () => drawIsBld(c, b)]);
      for (const o of ISL.props)
        if (o.x > x0 - 4 && o.x < x0 + FCH + 4 && o.y > y0 - 2 && o.y < y0 + FCH + 6)
          D.push([o.y + (o.k === 'ferry' ? 9 : 0), () => drawIsProp(c, o)]);
      D.sort((a, b) => a[0] - b[0]);
      for (const d of D) d[1]();
    }
  } catch (e) {}
  now = svNow;
  ch = cvc;
  FCHUNK.set(key, ch);
  while (FCHUNK.size > 70) FCHUNK.delete(FCHUNK.keys().next().value);
  return ch;
}

// Landstück zeichnen: r = Lage in der Flugwelt, P(x,y) -> Bildschirm, gs = Punkte pro Kachel
function flyDrawLand(c, land, r, P, gs, W, H) {
  const [sx0, sy0] = P(r.x, r.y);
  if (sx0 > W || sy0 > H || sx0 + r.w * gs < 0 || sy0 + r.h * gs < 0) return;
  const i0 = Math.max(0, Math.floor((-sx0 / gs) / FCH)),
    j0 = Math.max(0, Math.floor((-sy0 / gs) / FCH)),
    i1 = Math.min(Math.ceil(r.w / FCH) - 1, Math.floor(((W - sx0) / gs) / FCH)),
    j1 = Math.min(Math.ceil(r.h / FCH) - 1, Math.floor(((H - sy0) / gs) / FCH));
  c.imageSmoothingEnabled = true;
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const ch = flyChunk(land, i, j),
        X = sx0 + i * FCH * gs,
        Y = sy0 + j * FCH * gs,
        w = Math.min(FCH, r.w - i * FCH),
        h = Math.min(FCH, r.h - j * FCH);
      if (ch) c.drawImage(ch, 0, 0, w * TILE, h * TILE, X, Y, w * gs + 0.6, h * gs + 0.6);
      else {
        c.fillStyle = land === 'vil' ? '#7cc35a' : '#c9c2b0';
        c.fillRect(X, Y, w * gs + 0.6, h * gs + 0.6);
      }
    }
}

function flyDrawAirport(c, P, gs) {
  const r = SKY.ap,
    [X, Y] = P(r.x, r.y),
    k = gs / TILE;
  c.drawImage(airGround(), X, Y, r.w * gs, r.h * gs);
  c.save();
  c.translate(X, Y);
  c.scale(k, k);
  const D = [];
  for (const b of APB) D.push([b.y + b.h, () => drawApBld(c, b)]);
  for (const o of AP.trees || []) D.push([o.ty, () => drawApTree(c, o)]);
  for (const p of AP.planes) {
    if (FLY.role === 'pilot' && p.mi === FLY.m && FLY.st <= 3) continue;
    const img = parkedPlaneImg(p.mi, p.a);
    D.push([34.6, () => c.drawImage(img.cv, (p.x + img.x0) * TILE, (p.y + img.y0) * TILE, img.w * TILE, img.h * TILE)]);
  }
  D.sort((a, b) => a[0] - b[0]);
  for (const d of D) d[1]();
  c.restore();
}

function flyShore(c, r, P, gs, sand) {
  const [X, Y] = P(r.x, r.y),
    w = r.w * gs,
    h = r.h * gs,
    rr = (x, y, ww, hh, rad) => {
      c.beginPath();
      if (c.roundRect) c.roundRect(x, y, ww, hh, rad);
      else c.rect(x, y, ww, hh);
    };
  const sh = 5 * gs;
  c.fillStyle = 'rgba(120,205,230,.55)';
  rr(X - sh, Y - sh, w + sh * 2, h + sh * 2, sh * 1.6);
  c.fill();
  const foam = 1.6 * gs + Math.sin(now * 1.5) * 0.3 * gs;
  c.fillStyle = 'rgba(255,255,255,.55)';
  rr(X - foam, Y - foam, w + foam * 2, h + foam * 2, foam * 1.5);
  c.fill();
  if (sand) {
    const sd = 1.2 * gs;
    c.fillStyle = '#e7d39c';
    rr(X - sd, Y - sd, w + sd * 2, h + sd * 2, sd * 1.4);
    c.fill();
  }
}

// Wolken: fest in der Welt, verschiedene Höhen
const FCLOUDS = (() => {
  const R = rng(321),
    L = [];
  for (let i = 0; i < 110; i++) {
    const puffs = [];
    const n = 4 + ((R() * 5) | 0),
      s = 3 + R() * 7;
    for (let k = 0; k < n; k++) puffs.push([(R() - 0.5) * s * 1.8, (R() - 0.5) * s * 0.8, s * (0.45 + R() * 0.5)]);
    L.push({ x: SKY.x0 + R() * (SKY.x1 - SKY.x0), y: SKY.y0 + R() * (SKY.y1 - SKY.y0), h: 1.4 + R() * 4.6, puffs });
  }
  return L;
})();

function flyGeom() {
  const W = cv.width,
    H = cv.height,
    NS = TILE * SC * DPR,
    sp = PLANES[FLY.m],
    t = Math.max(0, Math.min(1, (FLY.A - 0.3) / 4.7)),
    gs = NS * (0.66 - 0.28 * t),
    Hc = FLY.A + 3;
  return { W, H, NS, gs, Hc, gp: (Math.min(W, H) * (0.17 + 0.0125 * sp.L)) / sp.L };
}

// Wie groß das eigene Flugzeug gezeichnet wird: am Boden so groß wie der Flughafen, in der Luft so,
// dass man darunter die Stadt gut sieht
function flyPlaneScale(G) {
  if (FLY.st <= 1) return G.gs;
  return G.gs + (G.gp - G.gs) * Math.min(1, FLY.A / 1.2);
}

function drawFlight() {
  const c = ctx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (view === 'map') return drawFlightMap(c, cv.width, cv.height, true);
  fchBudget = 3;
  const G = flyGeom(),
    { W, H, gs, Hc, gp } = G,
    sp = PLANES[FLY.m],
    cx = FLY.x,
    cy = FLY.y,
    shk = shakeT > 0 ? (Math.random() - 0.5) * shakeT * 30 * DPR : 0,
    P = (x, y) => [(x - cx) * gs + W / 2 + shk, (y - cy) * gs + H / 2 + shk],
    scH = (h) => (gs * Hc) / Math.max(0.3, Hc - h),
    PH = (x, y, h) => {
      const s = scH(h);
      return [(x - cx) * s + W / 2 + shk, (y - cy) * s + H / 2 + shk, s];
    };
  // Meer
  c.fillStyle = '#2f86b8';
  c.fillRect(0, 0, W, H);
  {
    const cs = Math.max(3, 28 / gs),
      x0 = Math.floor((cx - W / 2 / gs) / cs),
      x1 = Math.ceil((cx + W / 2 / gs) / cs),
      y0 = Math.floor((cy - H / 2 / gs) / cs),
      y1 = Math.ceil((cy + H / 2 / gs) / cs);
    c.lineWidth = Math.max(1, gs * 0.08);
    c.lineCap = 'round';
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        const h = hh(i, j);
        if (h % 3) continue;
        const ph = now * 0.8 + (h % 100) / 16,
          a = 0.18 + 0.14 * Math.sin(ph);
        const wx = (i + (h % 97) / 97) * cs + Math.sin(now * 0.4 + j) * 0.6,
          wy = (j + ((h >> 8) % 89) / 89) * cs;
        const [X, Y] = P(wx, wy),
          L = cs * gs * 0.22;
        c.strokeStyle = `rgba(255,255,255,${a})`;
        c.beginPath();
        c.moveTo(X - L, Y);
        c.quadraticCurveTo(X, Y - L * 0.3, X + L, Y);
        c.stroke();
      }
  }
  // Land
  flyShore(c, SKY.vil, P, gs, true);
  flyShore(c, SKY.ap, P, gs, true);
  flyDrawLand(c, 'vil', SKY.vil, P, gs, W, H);
  flyDrawLand(c, 'isl', SKY.isl, P, gs, W, H);
  flyDrawAirport(c, P, gs);
  // Wolkenschatten
  c.fillStyle = 'rgba(10,30,50,.1)';
  for (const cl of FCLOUDS) {
    const wx = cl.x + ((now * 0.5) % 1) * 0 + cl.h * 2.2,
      wy = cl.y + cl.h * 2.7;
    const [X, Y] = P(wx, wy);
    if (X < -400 || Y < -400 || X > W + 400 || Y > H + 400) continue;
    c.beginPath();
    for (const [px, py, r] of cl.puffs) {
      c.moveTo(X + px * gs + r * gs, Y + py * gs);
      c.arc(X + px * gs, Y + py * gs, r * gs, 0, 7);
    }
    c.fill();
  }
  const drawClouds = (lo, hi) => {
    for (const cl of FCLOUDS) {
      if (cl.h < lo || cl.h >= hi || cl.h > Hc - 0.35) continue;
      const [X, Y, s] = PH(cl.x, cl.y, cl.h);
      const R0 = 12 * s;
      if (X < -R0 || Y < -R0 || X > W + R0 || Y > H + R0) continue;
      const a = Math.min(0.85, (Hc - 0.35 - cl.h) * 0.9) * (cl.h > FLY.A ? 0.7 : 1);
      c.fillStyle = `rgba(255,255,255,${a})`;
      c.beginPath();
      for (const [px, py, r] of cl.puffs) {
        c.moveTo(X + px * s + r * s, Y + py * s);
        c.arc(X + px * s, Y + py * s, r * s, 0, 7);
      }
      c.fill();
      c.fillStyle = `rgba(200,215,230,${a * 0.5})`;
      c.beginPath();
      for (const [px, py, r] of cl.puffs) {
        c.moveTo(X + px * s + r * s * 0.8, Y + py * s + r * s * 0.35);
        c.arc(X + px * s, Y + py * s + r * s * 0.35, r * s * 0.8, 0, Math.PI);
      }
      c.fill();
    }
  };
  drawClouds(0, FLY.A);
  const gpp = flyPlaneScale(G);
  // Kondensstreifen: hinter jedem Triebwerk ein Streifen, der mit dem Boden zurückbleibt
  if (FLY.trail.length > 1 && sp.eng) {
    c.lineCap = 'round';
    const zc = sp.gear + sp.R * sp.H;
    for (const e of sp.eng) {
      const p = flyPt(FLY.m, e.x - e.l, e.y, zc + e.z),
        ex = W / 2 + shk + p[0] * gpp,
        ey = H / 2 + shk + (p[1] - 0.28 * p[2]) * gpp;
      let prev = null;
      const last = FLY.trail[FLY.trail.length - 1],
        pts = last.gap ? FLY.trail : FLY.trail.concat({ x: cx, y: cy, t: 0 });
      for (const t of pts) {
        if (t.gap) {
          prev = null;
          continue;
        }
        const X = ex + (t.x - cx) * gs,
          Y = ey + (t.y - cy) * gs;
        if (prev) {
          c.strokeStyle = `rgba(255,255,255,${0.55 * (1 - t.t / 3.5)})`;
          c.lineWidth = (0.15 + t.t * 0.25) * gpp;
          c.beginPath();
          c.moveTo(prev[0], prev[1]);
          c.lineTo(X, Y);
          c.stroke();
        }
        prev = [X, Y];
      }
    }
  }
  // andere Flugzeuge
  const me = myUid();
  for (const o of others.values()) {
    if (!o.fl || o.fp || o.uid === me || (FLY.role === 'pax' && o.uid === FLY.pilot)) continue;
    const f = o.fl;
    o.fsx = o.fsx === undefined || Math.hypot(f.x - o.fsx, f.y - o.fsy) > 30 ? f.x : o.fsx + (f.x - o.fsx) * 0.2;
    o.fsy = o.fsy === undefined || Math.abs(f.y - o.fsy) > 30 ? f.y : o.fsy + (f.y - o.fsy) * 0.2;
    if (f.A > Hc - 0.4) continue;
    const [X, Y, s] = PH(o.fsx, o.fsy, f.A),
      osp = PLANES[f.m],
      ogp = (Math.min(W, H) * (0.17 + 0.0125 * osp.L)) / osp.L,
      og = f.st <= 1 ? gs : gs + (ogp - gs) * Math.min(1, f.A / 1.2);
    void s;
    if (X < -500 || Y < -500 || X > W + 500 || Y > H + 500) continue;
    const Wo = (o.W3 = planeXform(f.m, 0, 0, 0, f.hd, 0, f.roll, o.W3));
    const [gx, gy] = P(o.fsx + f.A * 2.6, o.fsy + f.A * 3.2);
    drawPlaneShadow(c, f.m, Wo, gx, gy, gs, 0, 0, 0.18, f.st >= 2);
    drawPlane2D(c, f.m, Wo, X, Y, og, 0.28, { noGear: f.st >= 2 && f.A > 0.2, dark: night() * 0.8, seam: 0.5 });
    c.font = `bold ${Math.round(12 * DPR)}px "Nunito", sans-serif`;
    nameTagPx(c, X, Y - osp.L * og * 0.55, `✈ ${o.nm || 'Jemand'}`);
  }
  // eigenes Flugzeug
  if (!(FLY.crash && FLY.crash.hit)) {
    const ground = FLY.st >= 2 ? FLY.A < 0.12 : true,
      Wm = (FLY.W = planeXform(FLY.m, 0, 0, 0, FLY.hd, FLY.pitch, FLY.roll, FLY.W)),
      [gx, gy] = P(cx + FLY.A * 2.6, cy + FLY.A * 3.2),
      noGear = !ground && FLY.st >= 2;
    drawPlaneShadow(c, FLY.m, Wm, gx, gy, FLY.st <= 1 ? gpp : gs * (1 + FLY.A * 0.05), 0, 0, 0.22, noGear);
    const X = W / 2 + shk,
      Y = H / 2 + shk;
    drawPlane2D(c, FLY.m, Wm, X, Y, gpp, 0.28, { noGear, dark: night() * 0.8, seam: 0.5 });
    // Propeller drehen sich
    if (FLY.st >= 1)
      for (const e of sp.eng || [])
        if (e.kind !== 'jet') {
          const zc = sp.gear + sp.R * sp.H,
            p = flyPt(FLY.m, e.x + 0.1, e.y, zc + e.z),
            rr = (e.kind === 'nose' ? 0.8 : 1.05) * gpp,
            px = X + p[0] * gpp,
            py = Y + (p[1] - 0.28 * p[2]) * gpp,
            rx = -Math.sin(FLY.hd),
            ry = Math.cos(FLY.hd);
          c.strokeStyle = 'rgba(40,40,40,.28)';
          c.lineWidth = Math.max(2, gpp * 0.18);
          c.beginPath();
          c.moveTo(px - rx * rr, py - ry * rr);
          c.lineTo(px + rx * rr, py + ry * rr);
          c.stroke();
          const ph = now * 40;
          c.strokeStyle = 'rgba(20,20,20,.55)';
          c.lineWidth = Math.max(1, gpp * 0.06);
          c.beginPath();
          c.moveTo(px - rx * rr * Math.cos(ph), py - ry * rr * Math.cos(ph));
          c.lineTo(px + rx * rr * Math.cos(ph), py + ry * rr * Math.cos(ph));
          c.stroke();
        }
    // Positionslichter
    {
      const zc = sp.gear + sp.R * sp.H,
        t = sp.wing[sp.wing.length - 1],
        tipX = t[0] - t[3] * 0.5,
        L1 = flyPt(FLY.m, tipX, -t[1], zc + t[2]),
        R1 = flyPt(FLY.m, tipX, t[1], zc + t[2]),
        nt = night(),
        blink = Math.sin(now * 5) > 0.85,
        dot = (p, col, r) => {
          const px = X + p[0] * gpp,
            py = Y + (p[1] - 0.28 * p[2]) * gpp;
          c.fillStyle = col;
          c.beginPath();
          c.arc(px, py, r, 0, 7);
          c.fill();
          if (nt > 0.1) {
            const g = c.createRadialGradient(px, py, 0, px, py, r * 6);
            g.addColorStop(0, col.replace('rgb', 'rgba').replace(')', ',.5)'));
            g.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = g;
            c.fillRect(px - r * 6, py - r * 6, r * 12, r * 12);
          }
        };
      dot(L1, 'rgb(255,60,60)', 3 * DPR);
      dot(R1, 'rgb(60,255,110)', 3 * DPR);
      if (blink) {
        dot(L1, 'rgb(255,255,255)', 4 * DPR);
        dot(R1, 'rgb(255,255,255)', 4 * DPR);
      }
    }
    if (FLY.role === 'pilot' && FLY.st === 0) {
      c.font = `bold ${Math.round(13 * DPR)}px "Nunito", sans-serif`;
      const n = flyPaxCount();
      nameTagPx(c, X, Y - sp.L * gpp * 0.62, n ? `${n} an Bord · Richtung drücken zum Starten` : 'Richtung drücken zum Starten');
    }
  }
  // Rauch und Feuer
  for (const s of FLY.smoke) {
    if (s.t < 0) continue;
    const [X, Y, sc2] = PH(s.x, s.y, s.h + s.t * 0.4),
      r = (s.r + s.t * 1.2) * sc2 * 0.5,
      a = Math.max(0, 1 - s.t / 3);
    c.fillStyle = s.fire && s.t < 0.8 ? `rgba(255,${140 + ((s.t * 100) | 0)},40,${a})` : `rgba(60,60,60,${a * 0.55})`;
    c.beginPath();
    c.arc(X, Y, r, 0, 7);
    c.fill();
  }
  if (FLY.crash && FLY.crash.hit && FLY.crash.t < 2.3) {
    c.fillStyle = `rgba(255,240,200,${Math.max(0, 0.8 - (FLY.crash.t - 1.9) * 2)})`;
    c.fillRect(0, 0, W, H);
  }
  drawClouds(FLY.A, 99);
  // Nacht
  const n = night();
  if (n > 0) {
    c.fillStyle = `rgba(18,24,64,${n * 0.95})`;
    c.fillRect(0, 0, W, H);
  }
  if (FLY.fade > 0) {
    c.fillStyle = `rgba(255,255,255,${Math.min(1, FLY.fade * 1.2)})`;
    c.fillRect(0, 0, W, H);
  }
  // Wartet auf den Piloten?
  if (FLY.role === 'pax' && now - FLY.seen > 3) {
    c.font = `bold ${Math.round(15 * DPR)}px "Nunito", sans-serif`;
    nameTagPx(c, W / 2, H * 0.25, `Warte auf ${FLY.pilotName} … (Autopilot in ${Math.max(0, Math.ceil(90 - (now - FLY.seen)))} s)`);
  }
}

function nameTagPx(c, x, y, t) {
  c.textAlign = 'center';
  const tw = c.measureText(t).width + 12 * DPR,
    fh = parseInt(c.font.match(/(\d+)px/)[1], 10);
  c.fillStyle = 'rgba(46,34,22,.78)';
  c.fillRect(x - tw / 2, y - fh, tw, fh * 1.45);
  c.fillStyle = '#fff8e6';
  c.fillText(t, x, y + fh * 0.15);
}

// Übersichtskarte der Flugwelt (klein im Cockpit, groß mit V)
function drawFlightMap(c, W, H, big) {
  const pad = big ? 30 * DPR : 4,
    bw = SKY.x1 - SKY.x0,
    bh = SKY.y1 - SKY.y0,
    s = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh),
    ox = (W - bw * s) / 2,
    oy = (H - bh * s) / 2,
    P = (x, y) => [ox + (x - SKY.x0) * s, oy + (y - SKY.y0) * s];
  c.fillStyle = big ? '#173c57' : 'rgba(23,60,87,.9)';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#2f86b8';
  c.fillRect(ox, oy, bw * s, bh * s);
  let [X, Y] = P(SKY.vil.x, SKY.vil.y);
  c.fillStyle = '#7cc35a';
  c.fillRect(X, Y, SKY.vil.w * s, SKY.vil.h * s);
  if (ISL.mini || ISL.map) {
    if (!ISL.mini) islBuildMini();
    [X, Y] = P(SKY.isl.x, SKY.isl.y);
    c.imageSmoothingEnabled = true;
    c.drawImage(ISL.mini, X, Y, SKY.isl.w * s, SKY.isl.h * s);
  }
  [X, Y] = P(SKY.ap.x, SKY.ap.y);
  c.drawImage(airGround(), X, Y, SKY.ap.w * s, SKY.ap.h * s);
  if (big) {
    c.font = `bold ${Math.round(14 * DPR)}px "Nunito", sans-serif`;
    c.textAlign = 'center';
    c.fillStyle = '#fff8e6';
    const lab = (r, t) => {
      const [x, y] = P(r.x + r.w / 2, r.y - 4);
      c.fillText(t, x, y);
    };
    lab(SKY.vil, 'Heimatdorf');
    lab(SKY.isl, 'Glücksinsel');
    lab(SKY.ap, 'Geheimer Flughafen');
  }
  const plane = (x, y, a, col, r) => {
    const [px, py] = P(x, y);
    c.save();
    c.translate(px, py);
    c.rotate(a);
    c.fillStyle = col;
    c.strokeStyle = '#fff';
    c.lineWidth = Math.max(1, r * 0.25);
    c.beginPath();
    c.moveTo(r * 1.4, 0);
    c.lineTo(-r, r * 0.9);
    c.lineTo(-r * 0.5, 0);
    c.lineTo(-r, -r * 0.9);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  };
  const me = myUid();
  for (const o of others.values())
    if (o.fl && !o.fp && o.uid !== me && o.fsx !== undefined) plane(o.fsx, o.fsy, o.fl.hd, '#3d6fb0', big ? 7 * DPR : 4);
  plane(FLY.x, FLY.y, FLY.hd, '#e5484d', big ? 9 * DPR : 5);
}

// ---------- Anzeigen im Cockpit ----------
function flyHudStatic() {
  const sp = PLANES[FLY.m],
    pilot = FLY.role === 'pilot';
  $('fhModel').textContent = sp.n;
  $('fhRole').textContent = pilot ? 'Du bist der Pilot' : `Pilot: ${FLY.pilotName}`;
  for (const id of ['fhUp', 'fhDown', 'fhCrash', 'fhHome']) $(id).hidden = !pilot;
}

function flyHudTick(dt) {
  FLY.hudT -= dt;
  if (FLY.hudT > 0) return;
  FLY.hudT = 0.15;
  {
    const top = Math.round($('stat').getBoundingClientRect().bottom + 10) + 'px',
      el = document.querySelector('#flyhud .fh-info');
    if (el.style.top !== top) el.style.top = top;
  }
  const sp = PLANES[FLY.m],
    alt = Math.round(FLY.A * 600 * (sp.maxA >= 5 ? 2 : 1)),
    spd = Math.round(FLY.v * (sp.speed > 25 ? 70 : 28));
  $('fhAlt').textContent = alt.toLocaleString('de-DE') + ' m';
  $('fhSpd').textContent = spd.toLocaleString('de-DE') + ' km/h';
  const deg = Math.round((((FLY.hd * 180) / Math.PI + 90) % 360 + 360) % 360);
  $('fhHdg').textContent = String(deg).padStart(3, '0') + '°';
  const pl = flyPlace(FLY.x, FLY.y);
  $('fhWhere').textContent =
    pl.k === 'vil' ? 'über dem Heimatdorf' : pl.k === 'isl' ? 'über der Glücksinsel' : pl.k === 'ap' ? 'über dem Flughafen' : 'über dem Meer';
  $('fhPax').textContent =
    FLY.role === 'pilot'
      ? `Mitflieger: ${flyPaxCount()}/${sp.seats}`
      : FLY.st === 0
        ? 'Warten auf den Start …'
        : 'Du fliegst mit';
  $('fhState').textContent = ['Am Boden', 'Rollt zur Startbahn', 'Startlauf', 'In der Luft', 'Absturz!', 'Landung'][FLY.st] || '';
  const mc = $('fhMini'),
    w = mc.width,
    h = mc.height;
  drawFlightMap(mc.getContext('2d'), w, h, false);
}

(() => {
  const hold = (id, k) => {
    const el = $(id);
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      FLY[k] = true;
    });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(ev, () => (FLY[k] = false));
  };
  hold('fhUp', 'btnUp');
  hold('fhDown', 'btnDown');
  $('fhCrash').addEventListener('click', () => flyCrash());
  $('fhHome').addEventListener('click', () => flyReturn());
})();
