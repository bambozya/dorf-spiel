// ================= Geheimer Raum und Spezialwelt =================
// Wer sechsmal schnell hintereinander aus dem Brunnen trinkt, wird in einen geheimen Raum
// gezogen. Dort öffnet ein Code das Portal in die graue Spezialwelt mit Rennstrecke und Gebieten.

const SPECIAL_CODE_HASH = 3265318270;

let wellStreak = 0,
  wellLast = 0;

function countWellDrink() {
  const t = Date.now();
  if (t - wellLast > 25000) wellStreak = 0;
  wellLast = t;
  wellStreak++;
  if (wellStreak >= 3 && wellStreak < 6)
    chips(WELL.x + 1, WELL.y + 1, 6 + wellStreak * 2, ['#bfe8ff', '#d9b3ff', '#ffffff'], 14);
  if (wellStreak >= 6) {
    wellStreak = 0;
    setTimeout(() => {
      if (scene) return;
      chips(WELL.x + 1, WELL.y + 0.8, 30, ['#bfe8ff', '#d9b3ff', '#ffffff', '#8fd0ff'], 40);
      float(WELL.x + 1, WELL.y - 0.6, '✨', '#d9b3ff');
      toast('<b>Das Brunnenwasser beginnt zu leuchten…</b> Du wirst hinuntergezogen!', 3500);
      setTimeout(enterPortalRoom, 1100);
    }, 300);
  }
}

function buildPortalRoom() {
  const m = {
    w: IW,
    h: IH,
    S: new Uint8Array(IW * IH),
    T: new Uint8Array(IW * IH).fill(7),
    objs: [],
    labels: [[1.15, 12.55, 'Geheimer Raum']],
    cave: 1,
    portal: 1,
  };
  for (let j = 0; j < IH; j++)
    for (let i = 0; i < IW; i++) {
      const dx = (i - 10) / 8,
        dy = (j - 6.5) / 5.2;
      if (i < 1 || j < 1 || i > IW - 2 || j > IH - 2 || dx * dx + dy * dy > 1) m.T[j * IW + i] = 0;
    }
  const O = (o) => {
    o.solid = o.solid !== false;
    m.objs.push(o);
    return o;
  };
  O({
    k: 'portalring',
    x: 9,
    y: 3,
    w: 3,
    h: 2,
    ix: 10.5,
    iy: 5.6,
    r: 1.6,
    txt: 'Das Portal: Code eingeben',
    act: askPortalCode,
  });
  O({
    k: 'codepad',
    x: 14,
    y: 5,
    w: 1,
    h: 1,
    ix: 14.5,
    iy: 6.5,
    r: 1.2,
    txt: 'Code eingeben',
    act: askPortalCode,
  });
  O({
    k: 'cexit',
    x: 10,
    y: 11,
    w: 1,
    h: 1,
    solid: false,
    ix: 10.5,
    iy: 11.2,
    r: 1.2,
    txt: 'Hinauf zum Brunnen',
    act: leaveHouse,
  });
  for (let i = 0; i < m.S.length; i++) if (m.T[i] === 0) m.S[i] = 1;
  for (const o of m.objs)
    if (o.solid)
      for (let j = o.y; j < o.y + o.h; j++) for (let i = o.x; i < o.x + o.w; i++) m.S[j * IW + i] = 1;
  return m;
}

function enterPortalRoom() {
  if (scene) return;
  player.work = null;
  scene = {
    shop: true,
    label: 'Geheimer Raum',
    house: { n: 0 },
    floor: 'pr',
    map: buildPortalRoom(),
    outX: WELL.x + 1,
    outY: WELL.y + 2.6,
    nomap: 1,
  };
  player.x = 10.5;
  player.y = 10.3;
  player.face = 'up';
  player.ang = player.rang = -Math.PI / 2;
  moment('portal1', 'Den geheimen Raum unter dem Brunnen gefunden!', 'drop');
  toast(
    '<b>Ein geheimer Raum!</b> In der Mitte schimmert ein Portal. Es öffnet sich nur mit dem richtigen Code.',
    5000,
  );
}

function askPortalCode() {
  openModal(
    `<h2>Das Portal</h2><p>Gib den geheimen Code ein, um das Portal zu öffnen.</p><div class="codebox"><input id="hcode" type="password" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="Code"><button class="go" id="hok">Öffnen</button><button id="cls">Abbrechen</button></div>`,
  );
  bindCode((c, ci) => {
    if (codeHash(c) === SPECIAL_CODE_HASH) {
      closeModal();
      chips(10.5, 4, 30, ['#d9b3ff', '#8fd0ff', '#ffffff'], 40);
      toast('<b>Das Portal öffnet sich!</b>', 2500);
      setTimeout(enterSpecial, 700);
    } else {
      ci.value = '';
      toast('Falscher Code. Das Portal bleibt dunkel.');
    }
  });
}

const SPW = 44,
  SPH = 48;

function buildSpecialWorld() {
  const m = {
    w: SPW,
    h: SPH,
    S: new Uint8Array(SPW * SPH),
    T: new Uint8Array(SPW * SPH).fill(9),
    objs: [],
    labels: [[1.15, SPH - 1.45, '???']],
    special: 1,
  };
  const wall = (x, y, w, h) => {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < SPW && j < SPH) m.T[j * SPW + i] = 0;
  };
  wall(0, 0, SPW, 1);
  wall(0, SPH - 1, SPW, 1);
  wall(0, 0, 1, SPH);
  wall(SPW - 1, 0, 1, SPH);
  for (const h of HOUSES) wall(h.x, h.y, h.w, h.h);
  for (let j = 1; j < SPH - 1; j++)
    for (let i = 1; i < SPW - 1; i++) if (onTrack(i + 0.5, j + 0.5)) m.T[j * SPW + i] = 10;
  wall(WELL.x, WELL.y, 2, 2);
  for (const s of STALLS1) wall(s.x, s.y, 2, 1);
  for (let i = 0; i < m.S.length; i++) if (m.T[i] === 0) m.S[i] = 1;
  m.objs.push({
    k: 'betmachine',
    x: 30,
    y: 11,
    w: 1,
    h: 1,
    solid: true,
    ix: 30.5,
    iy: 12.5,
    r: 1.3,
    txt: 'Wettautomat: Münzen setzen',
    act: openBetMachine,
  });
  m.objs.push({ k: 'racesign', x: 35, y: 11, w: 2, h: 1, solid: false });
  m.objs.push(wishSignObj());
  for (const o of m.objs) if (o.solid) m.S[o.y * SPW + o.x] = 1;
  plMarkGround(m);
  m.objs.push({
    k: 'portalback',
    x: 20,
    y: 21,
    w: 1,
    h: 1,
    solid: false,
    ix: 20.5,
    iy: 21.6,
    r: 1.3,
    txt: 'Zurück durchs Portal',
    act: () => {
      scene = null;
      enterPortalRoom();
    },
  });
  return m;
}

function enterSpecial() {
  scene = {
    shop: true,
    label: '???',
    house: { n: 0 },
    floor: 'sp',
    map: buildSpecialWorld(),
    outX: WELL.x + 1,
    outY: WELL.y + 2.6,
    nomap: 1,
    special: 1,
  };
  plApplySolid();
  setTimeout(plAutoClaim, 1500);
  player.x = 20.5;
  player.y = 23;
  player.face = 'down';
  player.ang = player.rang = Math.PI / 2;
  moment('special1', 'Durch das Portal in die Spezialwelt gereist!', 'drop');
  toast('<b>Die Spezialwelt.</b> Alles ist grau und still… Diese Welt steht auf keiner Karte.', 5000);
}

function drawSpecialTile(c, X, Y, i, j, m) {
  const t = m.T[j * m.w + i];
  if (t === 9 || t === 10 || t === 11) {
    c.fillStyle = t === 11 ? '#8c8c8c' : '#9a9a9a';
    c.fillRect(X, Y, TILE + 0.6, TILE + 0.6);
    c.fillStyle = 'rgba(0,0,0,.06)';
    c.fillRect(X, Y + 31, TILE, 1);
    c.fillRect(X + 31, Y, 1, TILE);
    return;
  }
  const below = j < m.h - 1 && m.T[(j + 1) * m.w + i] !== 0;
  c.fillStyle = '#7d7d7d';
  c.fillRect(X, Y, TILE + 0.6, TILE + 0.6);
  c.fillStyle = 'rgba(255,255,255,.18)';
  c.fillRect(X, Y, TILE, 2);
  if (below) {
    c.fillStyle = '#5f5f5f';
    c.fillRect(X, Y + TILE - 12, TILE + 0.6, 12);
    c.fillStyle = 'rgba(0,0,0,.25)';
    c.fillRect(X, Y + TILE, TILE + 0.6, 5);
  }
  if (i > 0 && m.T[j * m.w + i - 1] !== 0) {
    c.fillStyle = 'rgba(0,0,0,.18)';
    c.fillRect(X, Y, 2, TILE);
  }
  if (i < m.w - 1 && m.T[j * m.w + i + 1] !== 0) {
    c.fillStyle = 'rgba(255,255,255,.12)';
    c.fillRect(X + TILE - 2, Y, 2, TILE);
  }
}

function drawPortalObj(c, o) {
  const X = o.x * TILE,
    Y = o.y * TILE;
  if (o.k === 'portalring' || o.k === 'portalback') {
    const cx = X + (o.w * TILE) / 2,
      cy = Y + (o.k === 'portalring' ? 30 : 16),
      R = o.k === 'portalring' ? 34 : 16,
      sp = now * 1.6;
    if (o.k === 'portalring') {
      c.fillStyle = '#3a3f45';
      c.beginPath();
      c.ellipse(cx, cy + R * 0.75, R + 8, 9, 0, 0, 7);
      c.fill();
    }
    const g = c.createRadialGradient(cx, cy, 2, cx, cy, R);
    g.addColorStop(0, 'rgba(255,255,255,.95)');
    g.addColorStop(0.45, 'rgba(185,140,255,.8)');
    g.addColorStop(1, 'rgba(80,150,255,.15)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(cx, cy, R * 0.7, R, 0, 0, 7);
    c.fill();
    c.strokeStyle = '#5a4a8c';
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(cx, cy, R * 0.72, R * 1.02, 0, 0, 7);
    c.stroke();
    for (let k = 0; k < 8; k++) {
      const a = sp + (k * Math.PI) / 4;
      c.fillStyle = k % 2 ? '#d9b3ff' : '#bfe8ff';
      c.beginPath();
      c.arc(cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * R * 0.8, 2, 0, 7);
      c.fill();
    }
  } else if (o.k === 'codepad') {
    c.fillStyle = '#2f3337';
    c.fillRect(X + 8, Y + 2, 16, 24);
    c.fillStyle = '#1d2226';
    c.fillRect(X + 10, Y + 4, 12, 6);
    c.fillStyle = `rgba(140,255,170,${0.6 + 0.4 * Math.sin(now * 4)})`;
    c.fillRect(X + 11, Y + 5, 10, 4);
    c.fillStyle = '#9aa3ab';
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) c.fillRect(X + 10 + a * 4, Y + 12 + b * 4, 3, 3);
  }
}
