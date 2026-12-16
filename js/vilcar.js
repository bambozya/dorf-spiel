// ================= Geheimer Garagen-Bug: mit dem Inselauto ins Heimatdorf =================
// Wer auf der Glücksinsel mit dem eigenen Auto langsam gegen ein Tor der Autowerkstatt fährt, landet in
// der dunklen Garage. Mit dem richtigen Code (7555) "glitcht" das Auto samt Fahrer ins Heimatdorf.
// Dort steht es als state.vcar und kann überall gefahren werden, wo man auch laufen kann.
// Zurück auf die Insel kommt es über das Autohaus ("Aus dem Heimatdorf zurückholen").

const VCAR_HASH = 435663043;
const VCAR = { drive: null, t: 0, bugT: -99, help: false };

const vcarOk = (c) => c && typeof c === 'object' && ICARS[c.m] && ICAR_SHOP.includes(c.m);
function vcar() {
  if (state.vcar && !vcarOk(state.vcar)) state.vcar = null;
  return state.vcar || null;
}

// --- Auf der Insel: gegen das Garagentor fahren ---
function islGarageBug(car, M, stuck) {
  if (!stuck || !modal.hidden || now - VCAR.bugT < 4) return;
  const b = ISL.blds.find((q) => q.garage);
  if (!b || Math.sin(car.a) > -0.6) return;
  const hl = M.L / TILE / 2,
    fx = car.x + Math.cos(car.a) * hl,
    fy = car.y + Math.sin(car.a) * hl,
    gy = b.y + b.h;
  if (fy < gy - 0.4 || fy > gy + 0.7) return;
  const lx = fx - b.x;
  if (!((lx > -0.1 && lx < 2.1) || (lx > b.w - 2.1 && lx < b.w + 0.1))) return;
  VCAR.bugT = now;
  vcarAskCode(car);
}

function vcarAskCode(car) {
  const M = ICARS[car.m];
  openModal(
    `<h2>🔧 Die Werkstatt-Garage</h2><p>Das Tor rattert hoch, du rollst mit deinem ${M.n} hinein. Hinter dir geht es wieder zu. Drinnen ist es dunkel, nur ein kleines Zahlenschloss an der Rückwand leuchtet grün.</p><div class="codebox"><input id="hcode" type="password" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="Code"><button class="go" id="hok">Eingeben</button><button id="cls">Wieder rausfahren</button></div>`,
  );
  bindCode((code, ci) => {
    if (!code) return;
    if (codeHash(code) !== VCAR_HASH) {
      ci.value = '';
      return toast('Das Schloss piept nur. Nichts passiert.', 2500);
    }
    modalClosable = true;
    closeModal();
    vcarGlitch(car);
  });
}

function vcarGlitch(car) {
  const s = islS(),
    i = s.cars.indexOf(car);
  if (i < 0 || !ISL.drive || s.cars[ISL.drive.i] !== car) return;
  if (CRIME.lvl)
    return toast('Die Polizei sucht dich. Das Schloss bleibt rot, bis sie dich in Ruhe lässt.', 3500);
  if (ISL.job) islJobEnd('Dein Auto ist plötzlich woanders. Der Auftrag ist abgebrochen.');
  ISL.drive = null;
  s.cars.splice(i, 1);
  leaveHouse();
  const g = vcarSpot(car.m);
  state.vcar = { m: car.m, col: car.col, x: g[0], y: g[1], a: g[2] };
  VCAR.drive = { v: 0 };
  vcarSync();
  if (view === '3d') setView('normal');
  shakeT = 0.4;
  chips(g[0], g[1] - 0.4, 30, ['#7dffb0', '#bfe8ff', '#ffffff', car.col], 26);
  float(g[0], g[1] - 1.4, '*bzzzt*', '#7dffb0');
  moment('vcar1', 'Mit dem Inselauto durch den Garagen-Bug ins Heimatdorf!', 'house');
  toast(
    `<b>Bzzzt… Flimmern… und plötzlich stehst du mit deinem ${ICARS[car.m].n} im Heimatdorf!</b> Hier kannst du überall fahren, wo man auch laufen kann. Leertaste hupt, E steigt aus. Zurück auf die Insel holst du es im Autohaus.`,
    8000,
  );
  changed();
}

// Freier Platz fürs Auto im Dorf: vor der eigenen Garage, sonst vor der Scheune
function vcarSpot(m) {
  const M = ICARS[m],
    st = [];
  for (const n in GARAGES) if (hasGarage(+n)) st.push([GARAGES[n].x + 1.5, GARAGES[n].y + 3.4]);
  st.push([34.5, 10.6], [40, 27], [player.x, player.y]);
  for (const [x0, y0] of st)
    for (let r = 0; r < 8; r += 0.5)
      for (let k = 0; k < Math.max(1, r * 8); k++) {
        const t = (k / Math.max(1, r * 8)) * Math.PI * 2,
          x = x0 + Math.cos(t) * r,
          y = y0 + Math.sin(t) * r;
        for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) if (vcarFits(x, y, a, M)) return [x, y, a];
      }
  return [player.x, player.y, 0];
}

function vcarFits(x, y, a, M) {
  return islCarPts(x, y, a, M, 0.04).every(
    ([px, py]) => px > 0.4 && py > 0.6 && px < MAP_W - 0.4 && py < MAP_H - 0.3 && !solidAt(OUT, px, py),
  );
}

// --- Im Dorf ---
const vcarOn = () => !scene && !!vcar();

function vcarEnter() {
  const c = vcar();
  if (!c || player.mount || player.work) return;
  VCAR.drive = { v: 0 };
  vcarSync();
  if (view === '3d') setView('normal');
  if (!VCAR.help) {
    VCAR.help = true;
    toast(
      `<b>Du sitzt in deinem ${ICARS[c.m].n}.</b> W/A/S/D lenkt in die Richtung, in die du fahren willst. Leertaste hupt, E steigt aus.`,
      5000,
    );
  }
}

function vcarExit() {
  const d = VCAR.drive,
    c = vcar();
  if (!d || !c) return (VCAR.drive = null);
  if (Math.abs(d.v) > 1.5) return toast('Halt zuerst an, dann kannst du aussteigen.');
  const a = c.a;
  for (const [ux, uy, r] of [
    [Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2), 0.95],
    [Math.cos(a - Math.PI / 2), Math.sin(a - Math.PI / 2), 0.95],
    [Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2), 1.5],
    [Math.cos(a - Math.PI / 2), Math.sin(a - Math.PI / 2), 1.5],
    [Math.cos(a), Math.sin(a), 1.5],
    [-Math.cos(a), -Math.sin(a), 1.5],
  ]) {
    const nx = c.x + ux * r,
      ny = c.y + uy * r;
    if (!blocked(nx, ny, OUT)) {
      VCAR.drive = null;
      player.x = nx;
      player.y = ny;
      player.moving = false;
      changed();
      return;
    }
  }
  toast('Hier ist kein Platz zum Aussteigen.');
}

function vcarHorn() {
  ISL.honk = 0.4;
  float(player.x, player.y - 1.2, 'HUP HUP!', '#ffe08a');
  for (const v of villagers)
    if (Math.hypot(v.x - player.x, v.y - player.y) < 4) {
      v.pause = Math.max(v.pause || 0, 0.6);
      float(v.x, v.y - 1.4, '!', '#fff8e6');
    }
}

function vcarSync() {
  const c = vcar();
  if (!c) return;
  player.x = c.x;
  player.y = c.y;
  player.ang = player.rang = c.a;
  player.jz = 0;
}

function vcarTick(dt) {
  if (ISL.honk > 0 && !islOn()) ISL.honk -= dt;
  const d = VCAR.drive;
  if (!d) return;
  const c = vcar();
  if (!c || scene || player.mount) {
    VCAR.drive = null;
    return;
  }
  const M = ICARS[c.m];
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
  // Im Dorf gibt es keine Straßen: etwas gemütlicher als auf der Insel
  const vmax = M.v * 0.75,
    mag = Math.min(1, Math.hypot(mx, my));
  let na = c.a;
  if (mag > 0.15) {
    const ta = Math.atan2(my, mx);
    let df = Math.atan2(Math.sin(ta - c.a), Math.cos(ta - c.a));
    if (Math.abs(df) > 2.4) {
      if (d.v > 0.3) d.v = Math.max(0, d.v - M.acc * 2.2 * dt);
      else d.v = Math.max(-3, d.v - M.acc * 0.6 * dt);
    } else if (d.v < -0.3) d.v = Math.min(0, d.v + M.acc * 2.2 * dt);
    else {
      const turn = 2.8 * Math.min(1, 0.4 + Math.abs(d.v) / 5);
      na = c.a + Math.max(-turn * dt, Math.min(turn * dt, df));
      const want = vmax * mag * (Math.abs(df) > 1.1 ? 0.45 : 1);
      if (d.v < want) d.v = Math.min(want, d.v + M.acc * dt);
      else d.v = Math.max(want, d.v - M.acc * 1.5 * dt);
    }
  } else d.v -= Math.sign(d.v) * Math.min(Math.abs(d.v), 6 * dt);
  const free = !vcarFits(c.x, c.y, c.a, M),
    ok = (x, y, a) => free || vcarFits(x, y, a, M);
  if (na !== c.a) {
    const ca = Math.cos(c.a),
      sa = Math.sin(c.a);
    for (const b of [0, 0.08, 0.16, 0.24])
      if (ok(c.x - ca * b, c.y - sa * b, na)) {
        c.x -= ca * b;
        c.y -= sa * b;
        c.a = na;
        break;
      }
  }
  const step = d.v * dt;
  if (step) {
    const nx = c.x + Math.cos(c.a) * step,
      ny = c.y + Math.sin(c.a) * step;
    if (ok(nx, ny, c.a)) {
      c.x = nx;
      c.y = ny;
    } else if (Math.abs(nx - c.x) > 0.002 && ok(nx, c.y, c.a)) {
      c.x = nx;
      d.v *= 0.92;
    } else if (Math.abs(ny - c.y) > 0.002 && ok(c.x, ny, c.a)) {
      c.y = ny;
      d.v *= 0.92;
    } else {
      // Im Heimatdorf geht nichts kaputt, das Auto prallt nur ab
      if (Math.abs(d.v) > 4) {
        float(c.x, c.y - 1.2, 'Bonk!', '#fff8e6');
        shakeT = 0.15;
      }
      d.v = -d.v * 0.2;
    }
  }
  // Dorfbewohner gehen zur Seite
  if (Math.abs(d.v) > 1)
    for (const v of villagers) {
      const fx = c.x + Math.cos(c.a) * 0.8,
        fy = c.y + Math.sin(c.a) * 0.8;
      if (Math.hypot(v.x - fx, v.y - fy) < 0.8 && !(v.pause > 0)) {
        v.pause = 1;
        float(v.x, v.y - 1.4, 'Huch!', '#fff8e6');
      }
    }
  vcarSync();
  player.moving = Math.abs(d.v) > 0.2;
  const ca = Math.cos(c.a),
    sa = Math.sin(c.a);
  player.face = Math.abs(ca) > Math.abs(sa) ? (ca < 0 ? 'left' : 'right') : sa < 0 ? 'up' : 'down';
  VCAR.t += dt;
  if (VCAR.t > 2) {
    VCAR.t = 0;
    changed();
  }
}

// Zusatz für interactions() im Dorf: null = nichts zu tun
function vcarInteractions(L) {
  if (VCAR.drive) {
    L.push({
      x: player.x,
      y: player.y,
      r: 99,
      text: Math.abs(VCAR.drive.v) > 1.5 ? 'Anhalten zum Aussteigen' : 'Aussteigen',
      act: vcarExit,
    });
    return true;
  }
  const c = vcar();
  if (c && Math.abs(c.x - player.x) < 5 && Math.abs(c.y - player.y) < 5)
    L.push({ x: c.x, y: c.y, r: 1.6, text: `In deinen ${ICARS[c.m].n} einsteigen`, act: vcarEnter });
  return false;
}

// Zeichnen im Dorf (in world())
function vcarDraw(c, D, vis) {
  const v = vcar();
  if (!v || !vis(v.x, v.y)) return;
  D.push([
    v.y,
    () => {
      drawIsCar(c, v.x * TILE, v.y * TILE, v.a, v.m, v.col, VCAR.drive ? state.look.hair : null);
      if (VCAR.drive) nameTag(c, v.x * TILE, v.y * TILE - 26, state.name);
    },
  ]);
}

// Andere Spieler, die mit ihrem Auto im Dorf herumfahren
function vcarDrawOther(c, o) {
  drawIsCar(c, o.x * TILE, o.y * TILE, o.a || 0, o.ic, o.icc || '#e5484d', o.lk && o.lk.hair);
  nameTag(c, o.x * TILE, o.y * TILE - 26, o.nm || '');
}

function vcarPresence(p) {
  if (!VCAR.drive || scene) return;
  const c = vcar();
  if (!c) return;
  p.ic = c.m;
  p.icc = c.col;
}

// Im Autohaus: das Auto aus dem Heimatdorf zurückholen
function vcarAutohausHtml() {
  const c = vcar();
  if (!c) return '';
  return `<div class="iscar vback"><span class="isdot" style="background:${c.col}"></span> <b>Dein ${ICARS[c.m].n} steht im Heimatdorf.</b><br><span class="keys">Ein Abschleppwagen bringt ihn auf den Parkplatz vor dem Autohaus.</span><br><button class="go" data-vback="1">Auto aus dem Heimatdorf zurückholen</button></div>`;
}

function vcarFetchBack() {
  const c = vcar();
  if (!c) return;
  const s = islS();
  if (s.cars.length >= IMAXCARS) return toast(`Auf dem Parkplatz ist kein Platz mehr (höchstens ${IMAXCARS} Autos).`);
  const sp = islFreeSpot();
  if (!sp) return toast('Auf dem Parkplatz ist gerade kein Platz frei.');
  VCAR.drive = null;
  state.vcar = null;
  s.cars.push({ m: c.m, col: c.col, x: sp[0], y: sp[1], a: sp[2] });
  toast(`Ein Abschleppwagen bringt deinen ${ICARS[c.m].n} zurück auf den Parkplatz.`, 4000);
  changed();
}
