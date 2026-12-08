// ================= Autorennen in der Spezialwelt =================
// Zwei Autos auf der Strecke, Rennen gegen andere Spieler, Wettautomat, Farben und Tuning.

const PLOT3 = rgb('#8c8c8c'),
  ASPH3 = rgb('#4b4b4f'),
  GREY3 = rgb('#9a9a9a'),
  r2g = 154;

const TRACK = { cx: 33.5, cy: 5.6, rx: 7.6, ry: 3.4, half: 1.35 },
  LAPS = 3,
  CAR_DEFAULT = ['#e5484d', '#3fa7d6'],
  CAR_LANE = [-0.55, 0.55];

const CAR_COLORS = [
  ['#e5484d', 'Rot', 80],
  ['#3fa7d6', 'Blau', 80],
  ['#ffd23f', 'Gelb', 80],
  ['#3f9a3a', 'Grün', 80],
  ['#8a5cd6', 'Lila', 80],
  ['#f26b1d', 'Orange', 80],
  ['#141414', 'Schwarz', 120],
  ['#f7f7f2', 'Weiß', 120],
  ['#d4af37', 'Gold', 300],
];

const CAR_UPG = [150, 300, 500, 800, 1200];

const TLUT = (() => {
  const N = 720,
    pts = [];
  let L = 0,
    px = 0,
    py = 0;
  for (let k = 0; k <= N; k++) {
    const th = Math.PI / 2 + (k / N) * Math.PI * 2,
      x = TRACK.cx + Math.cos(th) * TRACK.rx,
      y = TRACK.cy + Math.sin(th) * TRACK.ry;
    if (k) L += Math.hypot(x - px, y - py);
    pts.push([th, L]);
    px = x;
    py = y;
  }
  return { pts, len: L };
})();

function carPos(slot, dist) {
  const d = ((dist % TLUT.len) + TLUT.len) % TLUT.len,
    P2 = TLUT.pts;
  let lo = 0,
    hi = P2.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (P2[mid][1] < d) lo = mid;
    else hi = mid;
  }
  const f = (d - P2[lo][1]) / (P2[hi][1] - P2[lo][1] || 1),
    th = P2[lo][0] + (P2[hi][0] - P2[lo][0]) * f,
    ln = CAR_LANE[slot];
  const x = TRACK.cx + Math.cos(th) * (TRACK.rx + ln),
    y = TRACK.cy + Math.sin(th) * (TRACK.ry + ln),
    hx = -Math.sin(th) * TRACK.rx,
    hy = Math.cos(th) * TRACK.ry;
  return { x, y, ang: Math.atan2(hy, hx) };
}

function onTrack(x, y) {
  const dx = (x - TRACK.cx) / TRACK.rx,
    dy = (y - TRACK.cy) / TRACK.ry,
    r = Math.hypot(dx, dy);
  if (r < 0.05) return false;
  const ex = TRACK.cx + (dx / r) * TRACK.rx,
    ey = TRACK.cy + (dy / r) * TRACK.ry;
  return Math.hypot(x - ex, y - ey) < TRACK.half;
}

let RACE = {
  car: -1,
  state: 'idle',
  dist: 0,
  v: 0,
  taps: [],
  bet: 0,
  ready: false,
  opp: null,
  bot: null,
  unlocked: false,
  t: 0,
};

const myCarColor = () =>
  RACE.unlocked && state.carColor ? state.carColor : CAR_DEFAULT[Math.max(0, RACE.car)];

const myCarLvl = () => (RACE.unlocked ? state.carLvl || 0 : 0);

function raceFoe() {
  for (const [k, o] of others) if (o.sc === sceneId() && o.car >= 0 && o.car !== RACE.car) return [k, o];
  return null;
}

function carTaken(i) {
  if (RACE.car === i) return 'me';
  if (RACE.opp === 'bot' && RACE.car === 1 - i) return 'bot';
  for (const o of others.values()) if (o.sc === sceneId() && o.car === i) return 'other';
  return null;
}

function enterCar(i) {
  if (RACE.car >= 0) return;
  if (carTaken(i)) return toast('In diesem Auto sitzt schon jemand.');
  RACE = Object.assign(RACE, {
    car: i,
    state: 'idle',
    dist: 0,
    v: 0,
    taps: [],
    ready: false,
    opp: null,
    bot: null,
    unlocked: false,
  });
  const p = carPos(i, 0);
  player.x = p.x;
  player.y = p.y;
  player.ang = player.rang = p.ang;
  openCarMenu();
}

function exitCar() {
  if (RACE.state === 'race' || RACE.state === 'count')
    return toast('Mitten im Rennen kannst du nicht aussteigen!');
  const p = carPos(RACE.car, 0);
  RACE.car = -1;
  RACE.opp = null;
  RACE.bot = null;
  RACE.ready = false;
  closeModal();
  player.x = p.x;
  player.y = Math.min(SPH - 2, p.y + 1.6);
  $('racebar').hidden = true;
}

function raceTap() {
  if (RACE.state !== 'race') return;
  RACE.taps.push(now);
  if (Math.random() < 0.4)
    chips(
      player.x - Math.cos(player.ang) * 0.6,
      player.y - Math.sin(player.ang) * 0.6,
      2,
      ['#cfcfcf', '#ffffff'],
      4,
    );
}

function startRaceCountdown(opp) {
  RACE.opp = opp;
  RACE.lost = 0;
  RACE.lastOpp = 0;
  RACE.state = 'count';
  RACE.t = 3.2;
  RACE.dist = 0;
  RACE.v = 0;
  RACE.taps = [];
  if (opp === 'bot') RACE.bot = { dist: 0, v: 0, rate: 6.3, lvl: 1 };
  closeModal();
  $('racebar').hidden = false;
}

function openCarMenu() {
  if (RACE.car < 0) return;
  const foe = raceFoe(),
    col = myCarColor();
  let h = `<h2>Rennauto ${RACE.car + 1}</h2>`;
  if (!RACE.unlocked) {
    h += state.carCodeH
      ? `<p>Gib deinen <b>Auto-Code</b> ein. Dann fährt das Auto mit deinen Upgrades und deiner Farbe.</p>`
      : `<p>Leg deinen eigenen <b>Auto-Code</b> fest (mindestens 3 Zeichen). Nur mit diesem Code kannst du Upgrades und Farben freischalten und benutzen.</p>`;
    h += `<div class="codebox"><input id="hcode" type="password" autocomplete="off" maxlength="12" placeholder="Auto-Code"><button class="go" id="hok">${state.carCodeH ? 'Freischalten' : 'Code festlegen'}</button></div><p class="keys">Ohne Code fährst du das normale Auto ohne Upgrades.</p>`;
  } else {
    const lv = state.carLvl || 0;
    state.carColors = state.carColors || {};
    h += `<p><b>Motor:</b> Stufe ${lv} von 5 (+${lv * 12}% Tempo)</p>${lv < 5 ? `<div class="actions"><button id="upg">Motor verbessern: ${CAR_UPG[lv]} 🪙</button></div>` : '<p class="keys">Der Motor ist voll ausgebaut.</p>'}`;
    h += `<p><b>Farbe</b></p><div class="opts">${CAR_COLORS.map(([c2, n, p]) => `<button class="carcol${(state.carColor || CAR_DEFAULT[RACE.car]) === c2 ? ' on' : ''}" data-c="${c2}" style="background:${c2};color:${c2 === '#141414' ? '#fff' : '#2e2216'}">${n}${state.carColors[c2] ? '' : ' · ' + p + ' 🪙'}</button>`).join('')}</div>`;
  }
  h += `<p>Dein Einsatz: <b>${RACE.bet} Münzen</b>${RACE.bet ? '' : ' (am Wettautomaten setzen)'}</p>`;
  if (foe) {
    const [, o] = foe;
    h += `<p><b>${esc(o.nm || 'Ein Spieler')}</b> sitzt im anderen Auto${o.rr ? ' und ist bereit' : ''}. Einsatz: ${o.bet || 0} Münzen.</p><div class="actions"><button class="go" id="rdy">${RACE.ready ? 'Warte auf Gegner …' : 'Bereit!'}</button><button id="out">Aussteigen</button></div>`;
  } else
    h += `<div class="actions"><button class="go" id="bot">Rennen gegen den Bot</button><button id="out">Aussteigen</button></div><p class="keys">Setzt du Münzen, setzt der Bot gleich viel (höchstens 100).</p>`;
  h += `<p class="keys">Im Rennen: <b>Leertaste</b> so schnell wie möglich drücken. ${LAPS} Runden.</p>`;
  openModal(h);
  const ci = $('hcode');
  if (ci) {
    const go = () => {
      const v = ci.value.trim();
      if (v.length < 3) return toast('Der Code braucht mindestens 3 Zeichen.');
      const hv = codeHash('car:' + v);
      if (!state.carCodeH) {
        state.carCodeH = hv;
        changed();
        toast('Dein Auto-Code ist gespeichert. Merk ihn dir gut!');
      } else if (hv !== state.carCodeH) {
        ci.value = '';
        return toast('Falscher Auto-Code.');
      }
      RACE.unlocked = true;
      openCarMenu();
    };
    $('hok').onclick = go;
    ci.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        go();
      }
    };
  }
  const up = $('upg');
  if (up)
    up.onclick = () => {
      const lv = state.carLvl || 0,
        c2 = CAR_UPG[lv];
      if (state.coins < c2) return toast(`Dafür brauchst du ${c2} Glücksmünzen.`);
      state.coins -= c2;
      state.carLvl = lv + 1;
      changed();
      toast(`<b>Motor Stufe ${lv + 1}!</b> Dein Auto ist jetzt schneller.`);
      openCarMenu();
    };
  sheet.querySelectorAll('.carcol').forEach(
    (b) =>
      (b.onclick = () => {
        const c2 = b.dataset.c,
          e2 = CAR_COLORS.find((x) => x[0] === c2);
        state.carColors = state.carColors || {};
        if (!state.carColors[c2]) {
          if (state.coins < e2[2]) return toast(`Die Farbe ${e2[1]} kostet ${e2[2]} Glücksmünzen.`);
          state.coins -= e2[2];
          state.carColors[c2] = 1;
          toast(`Farbe <b>${e2[1]}</b> freigeschaltet!`);
        }
        state.carColor = c2;
        changed();
        openCarMenu();
      }),
  );
  const bb = $('bot');
  if (bb) bb.onclick = () => startRaceCountdown('bot');
  const rd = $('rdy');
  if (rd)
    rd.onclick = () => {
      RACE.ready = !RACE.ready;
      openCarMenu();
    };
  $('out').onclick = exitCar;
}

function openBetMachine() {
  if (RACE.state !== 'idle') return toast('Gerade läuft ein Rennen.');
  openModal(`<h2>Wettautomat</h2><p>Setz Münzen auf dein nächstes Rennen. Gewinnst du, bekommst du deinen Einsatz und den deines Gegners, und das Ganze <b>verdoppelt</b>. Verlierst du, ist dein Einsatz weg.</p><p>Schon gesetzt: <b>${RACE.bet} Münzen</b> · Du hast ${state.coins}.</p>
    <div class="codebox"><input id="betv" type="number" min="1" max="1000" value="20"><button class="go" id="betok">Setzen</button>${RACE.bet ? '<button id="betback">Einsatz zurück</button>' : ''}<button id="cls">Fertig</button></div>`);
  $('cls').onclick = closeModal;
  $('betok').onclick = () => {
    const v = Math.floor(+$('betv').value || 0);
    if (v < 1) return;
    if (v > state.coins) return toast('So viele Münzen hast du nicht.');
    if (RACE.bet + v > 1000) return toast('Höchstens 1000 Münzen pro Rennen.');
    state.coins -= v;
    RACE.bet += v;
    changed();
    chips(player.x, player.y - 1, 8, ['#ffd23f', '#fff1a8'], 12);
    openBetMachine();
  };
  const bk = $('betback');
  if (bk)
    bk.onclick = () => {
      state.coins += RACE.bet;
      RACE.bet = 0;
      changed();
      openBetMachine();
    };
}

function raceFinish(win) {
  const foe = RACE.opp === 'bot' ? null : others.get(RACE.opp),
    oppBet = RACE.opp === 'bot' ? Math.min(RACE.bet, 100) : (foe && foe.bet) || 0;
  RACE.state = 'done';
  RACE.t = 2.6;
  if (win) {
    const gain = (RACE.bet + oppBet) * 2;
    state.coins += gain;
    changed();
    moment('race1', 'Das erste Autorennen gewonnen!', 'coin');
    toast(
      gain
        ? `<b>Gewonnen!</b> Du bekommst ${gain} Glücksmünzen.`
        : '<b>Gewonnen!</b> Nächstes Mal kannst du am Wettautomaten Münzen setzen.',
      5000,
    );
    float(player.x, player.y - 1.6, 'Sieg!', '#ffd23f');
    chips(player.x, player.y - 1, 20, ['#ffd23f', '#ffffff', '#e5484d'], 30);
  } else toast(`<b>Verloren!</b> ${RACE.bet ? 'Dein Einsatz ist weg. ' : ''}Versuch es nochmal!`, 4500);
  RACE.bet = 0;
}

function raceTick(dt) {
  if (RACE.car < 0) {
    if (RACE.bet && !(scene && scene.special)) {
      state.coins += RACE.bet;
      RACE.bet = 0;
      changed();
    }
    return;
  }
  if (!(scene && scene.special)) {
    if (RACE.bet) {
      state.coins += RACE.bet;
      RACE.bet = 0;
      changed();
    }
    RACE.car = -1;
    RACE.state = 'idle';
    $('racebar').hidden = true;
    return;
  }
  keys.clear();
  const total = LAPS * TLUT.len;
  if (RACE.state === 'idle') {
    const foe = raceFoe();
    if (foe && RACE.ready && foe[1].rr) startRaceCountdown(foe[0]);
  } else if (RACE.state === 'count') {
    RACE.t -= dt;
    if (RACE.t <= 0) {
      RACE.state = 'race';
      RACE.t = 0;
    }
  } else if (RACE.state === 'race') {
    RACE.t += dt;
    RACE.taps = RACE.taps.filter((t) => now - t < 1);
    const rate = Math.min(13, RACE.taps.length),
      target = rate ? (1 + 0.8 * rate) * (1 + 0.12 * myCarLvl()) : 0;
    RACE.v += (target - RACE.v) * Math.min(1, dt * (target > RACE.v ? 2.2 : 1.4));
    RACE.dist += RACE.v * dt;
    let oppDist = 0;
    if (RACE.opp === 'bot') {
      const b = RACE.bot;
      b.rate = Math.max(5, Math.min(8, b.rate + (Math.random() - 0.5) * dt * 3));
      const bt = (1 + 0.8 * b.rate) * (1 + 0.12 * b.lvl);
      b.v += (bt - b.v) * Math.min(1, dt * 2);
      b.dist += b.v * dt;
      oppDist = b.dist;
    } else {
      const o = others.get(RACE.opp),
        gone = !o || o.sc !== sceneId() || o.car < 0;
      if (gone) RACE.lost = (RACE.lost || 0) + dt;
      else {
        RACE.lost = 0;
        RACE.lastOpp = o.rp || 0;
      }
      if (gone && RACE.lost < 4) oppDist = RACE.lastOpp || 0;
      else if (gone) {
        RACE.state = 'done';
        RACE.t = 2;
        state.coins += RACE.bet;
        RACE.bet = 0;
        changed();
        toast('Dein Gegner ist ausgestiegen. Du bekommst deinen Einsatz zurück.');
      } else oppDist = o.rp || 0;
    }
    if (RACE.state === 'race') {
      if (RACE.dist >= total) raceFinish(!(oppDist >= total));
      else if (oppDist >= total) raceFinish(false);
    }
  } else if (RACE.state === 'done') {
    RACE.t -= dt;
    if (RACE.t <= 0) {
      RACE.state = 'idle';
      RACE.dist = 0;
      RACE.v = 0;
      RACE.ready = false;
      RACE.opp = null;
      RACE.bot = null;
      $('racebar').hidden = true;
      toast('Die Autos stehen wieder am Start.', 2500);
    }
  }
  const p = carPos(RACE.car, Math.min(RACE.dist, total));
  player.x = p.x;
  player.y = p.y;
  player.ang = player.rang = p.ang;
  player.moving = RACE.v > 0.3;
  if (RACE.state !== 'idle') {
    const lap = Math.min(LAPS, Math.floor(RACE.dist / TLUT.len) + 1),
      od = RACE.opp === 'bot' ? RACE.bot.dist : (others.get(RACE.opp) || {}).rp || 0;
    $('racebar').innerHTML =
      RACE.state === 'count'
        ? `<div class="rbig">${Math.ceil(RACE.t) > 3 ? 'Achtung' : Math.max(1, Math.ceil(RACE.t))}</div><div class="fhint">Gleich geht's los! Leertaste so schnell du kannst!</div>`
        : `<div class="fside"><b>Runde ${lap}/${LAPS}</b><div class="hpb"><i style="width:${Math.min(100, (RACE.dist / total) * 100)}%"></i></div></div><div class="vs">🏁</div><div class="fside"><b>${RACE.opp === 'bot' ? 'Bot' : 'Gegner'}</b><div class="hpb foe"><i style="width:${Math.min(100, (od / total) * 100)}%"></i></div></div><div class="fhint">${Math.round(RACE.v * 18)} km/h · Leertaste drücken!</div>`;
  }
}

function drawRaceTrack(c) {
  const T2 = TRACK,
    el = (off, lw, col, dash) => {
      c.strokeStyle = col;
      c.lineWidth = lw;
      c.setLineDash(dash || []);
      c.beginPath();
      c.ellipse(T2.cx * TILE, T2.cy * TILE, (T2.rx + off) * TILE, (T2.ry + off) * TILE, 0, 0, 7);
      c.stroke();
    };
  el(0, T2.half * 2 * TILE, '#4b4b4f');
  el(-T2.half, 5, '#e5484d', [10, 10]);
  el(-T2.half, 5, '#f7f7f2', [0, 10, 10, 0]);
  el(T2.half, 5, '#e5484d', [10, 10]);
  el(T2.half, 5, '#f7f7f2', [0, 10, 10, 0]);
  el(0, 2, 'rgba(255,255,255,.55)', [14, 12]);
  c.setLineDash([]);
  const sx = T2.cx * TILE,
    y0 = (T2.cy + T2.ry - T2.half) * TILE,
    y1 = (T2.cy + T2.ry + T2.half) * TILE;
  for (let y = y0, k = 0; y < y1; y += 6, k++)
    for (let q = 0; q < 2; q++) {
      c.fillStyle = (k + q) % 2 ? '#141414' : '#f7f7f2';
      c.fillRect(sx - 6 + q * 6, y, 6, 6);
    }
}

function drawRaceCar(c, x, y, ang, col, helmet) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.fillStyle = 'rgba(0,0,0,.3)';
  c.beginPath();
  c.ellipse(2, 3, 22, 10, 0, 0, 7);
  c.fill();
  c.fillStyle = '#141414';
  for (const [wx, wy] of [
    [-12, -9],
    [-12, 9],
    [11, -9],
    [11, 9],
  ])
    c.fillRect(wx - 4, wy - 3, 8, 6);
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(-20, -6);
  c.lineTo(10, -6);
  c.quadraticCurveTo(22, -3, 24, 0);
  c.quadraticCurveTo(22, 3, 10, 6);
  c.lineTo(-20, 6);
  c.closePath();
  c.fill();
  c.fillStyle = shade(col, -30);
  c.fillRect(-22, -9, 5, 18);
  c.fillRect(19, -8, 4, 16);
  c.fillStyle = 'rgba(255,255,255,.85)';
  c.fillRect(-16, -1.2, 34, 2.4);
  c.fillStyle = '#22262b';
  c.beginPath();
  c.ellipse(-2, 0, 6, 4.2, 0, 0, 7);
  c.fill();
  c.fillStyle = helmet || '#ffd23f';
  c.beginPath();
  c.arc(-3, 0, 3.2, 0, 7);
  c.fill();
  c.fillStyle = 'rgba(0,0,0,.45)';
  c.fillRect(-1.2, -1.8, 2.6, 3.6);
  c.restore();
}

function sprCar3D(col) {
  return mkSpr(
    'car3d' + col,
    60,
    26,
    (c) => {
      c.fillStyle = '#141414';
      c.beginPath();
      c.arc(14, 20, 5.5, 0, 7);
      c.arc(46, 20, 5.5, 0, 7);
      c.fill();
      c.fillStyle = '#9aa3ab';
      c.beginPath();
      c.arc(14, 20, 2.2, 0, 7);
      c.arc(46, 20, 2.2, 0, 7);
      c.fill();
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(2, 18);
      c.lineTo(4, 12);
      c.lineTo(22, 10);
      c.lineTo(28, 4);
      c.lineTo(36, 4);
      c.lineTo(40, 10);
      c.lineTo(58, 13);
      c.lineTo(58, 18);
      c.closePath();
      c.fill();
      c.fillStyle = shade(col, -30);
      c.fillRect(0, 6, 5, 8);
      c.fillStyle = '#22262b';
      c.fillRect(28, 5, 8, 5);
      c.fillStyle = 'rgba(255,255,255,.8)';
      c.fillRect(6, 14, 48, 1.6);
    },
    3,
    26,
  );
}

function addRaceSprites3D(add) {
  for (let i = 0; i < 2; i++) {
    const tk = carTaken(i);
    if (tk === 'me' || tk === 'other') continue;
    const p = carPos(i, tk === 'bot' ? RACE.bot.dist : 0);
    add(p.x, p.y, sprCar3D(CAR_DEFAULT[i]), 0.9);
  }
  for (const o of others.values())
    if (o.sc === sceneId() && o.car >= 0) add(o.x, o.y, sprCar3D(o.cc || CAR_DEFAULT[o.car]), 0.9);
}

function raceInteractions(L) {
  if (RACE.car >= 0) return;
  for (let i = 0; i < 2; i++) {
    if (carTaken(i)) continue;
    const p = carPos(i, 0);
    L.push({ x: p.x, y: p.y + 0.3, r: 1.2, text: `In Rennauto ${i + 1} einsteigen`, act: () => enterCar(i) });
  }
}

function drawRaceObj(c, o) {
  const X = o.x * TILE,
    Y = o.y * TILE;
  if (o.k === 'betmachine') {
    c.fillStyle = 'rgba(0,0,0,.3)';
    c.beginPath();
    c.ellipse(X + 16, Y + 30, 14, 4, 0, 0, 7);
    c.fill();
    c.fillStyle = '#c92a2a';
    c.fillRect(X + 5, Y - 14, 22, 42);
    c.fillStyle = '#8a1d1d';
    c.fillRect(X + 5, Y + 18, 22, 10);
    c.fillStyle = '#1d2226';
    c.fillRect(X + 8, Y - 10, 16, 12);
    c.fillStyle = `rgba(255,210,63,${0.6 + 0.4 * Math.sin(now * 5)})`;
    c.font = 'bold 7px "Pixelify Sans", monospace';
    c.textAlign = 'center';
    c.fillText('WETTE', X + 16, Y - 1.5);
    c.fillStyle = '#ffd23f';
    c.beginPath();
    c.arc(X + 16, Y + 9, 4, 0, 7);
    c.fill();
    c.fillStyle = '#2b2b2b';
    c.fillRect(X + 10, Y + 20, 12, 2);
  } else if (o.k === 'racesign') {
    c.fillStyle = '#3a3a3a';
    c.fillRect(X + 8, Y + 2, 3, 26);
    c.fillRect(X + 53, Y + 2, 3, 26);
    c.fillStyle = '#f7f7f2';
    c.fillRect(X, Y - 10, 64, 16);
    for (let k = 0; k < 8; k++) {
      c.fillStyle = k % 2 ? '#141414' : '#f7f7f2';
      c.fillRect(X + k * 8, Y - 14, 8, 4);
    }
    c.fillStyle = '#c92a2a';
    c.font = 'bold 9px "Pixelify Sans", monospace';
    c.textAlign = 'center';
    c.fillText('RENNSTRECKE', X + 32, Y + 1.5);
  }
}
