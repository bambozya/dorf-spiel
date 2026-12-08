// ================= Gebiete in der Spezialwelt =================
// Jeder Spieler bekommt dort ein eigenes Gebiet (gemeinsam gespeichert in der Sammlung
// „splots“) und kann im Bauplan-Laden Attraktionen kaufen, bauen und damit fahren.

const SPLOTS = [
  [2, 2],
  [8, 2],
  [14, 2],
  [1, 12],
  [7, 12],
  [2, 28],
  [8, 28],
  [2, 36],
  [9, 36],
  [18, 41],
  [24, 41],
  [30, 41],
].map(([x, y], i) => ({ i, x, y, w: 5, h: 5 }));

const BP = {
  trampolin: { n: 'Trampolin', p: 800, d: 'Spring so hoch, wie du kannst.' },
  brunnen: { n: 'Springbrunnen', p: 1000, d: 'Wirf eine Münze hinein und wünsch dir was.' },
  rutsche: { n: 'Rutsche', p: 1500, d: 'Die Leiter hoch und ab die Rutsche runter.' },
  huepfburg: { n: 'Hüpfburg', p: 2000, d: 'Eine bunte Burg zum Herumhüpfen.' },
  karussell: { n: 'Karussell', p: 3000, d: 'Dreh dich auf bunten Pferdchen im Kreis.' },
  riesenrad: { n: 'Riesenrad', p: 5000, d: 'Ganz nach oben und wieder runter.' },
};

const BPSHOP = { x: 36, y: 41, w: 6, h: 3 };

let PLDB = null,
  PL = {},
  plReady = false,
  plClaiming = false;

const PL_HOLDER = 'p' + Math.random().toString(36).slice(2);

const plOf = (i) => PL['p' + i] || null;

function plMine() {
  if (!MYID) return -1;
  for (const p of SPLOTS) {
    const d = plOf(p.i);
    if (d && d.owner === MYID) return p.i;
  }
  return -1;
}

(async () => {
  try {
    if (!(window.claude && typeof window.claude.use === 'function')) return;
    const db = await window.claude.use('db');
    if (!db) return;
    const col = db.collection('splots');
    PLDB = col;
    col.onSnapshot(
      (qs) => {
        const N = {};
        qs.docs.forEach((d) => {
          if (d.exists) {
            const v = d.data();
            if (v && v.owner) N[d.id] = v;
          }
        });
        PL = N;
        plReady = true;
        plApplySolid();
        if (scene && scene.special) plAutoClaim();
      },
      () => {
        PLDB = null;
      },
    );
  } catch (e) {}
})();

async function plEdit(i, fn) {
  const ref = PLDB.doc('p' + i);
  for (let t = 0; t < 8; t++) {
    const a = await ref.acquire({ holder: PL_HOLDER, ttlMs: 3000 });
    if (a.acquired) {
      const g = await ref.get();
      const d = g.exists ? JSON.parse(JSON.stringify(g.data())) : null;
      const r = fn(d);
      if (!r) return null;
      if (r === 'delete') {
        await ref.delete();
        delete PL['p' + i];
        plApplySolid();
        return 'deleted';
      }
      await ref.set(r);
      PL['p' + i] = r;
      plApplySolid();
      return r;
    }
    await new Promise((r) => setTimeout(r, 300 + Math.random() * 400));
  }
  throw new Error('busy');
}

async function plAutoClaim() {
  if (!PLDB || !plReady || !MYID || plClaiming || plMine() >= 0) return;
  plClaiming = true;
  try {
    for (const p of SPLOTS) {
      if (plOf(p.i)) continue;
      const r = await plEdit(p.i, (cur) =>
        cur && cur.owner
          ? null
          : { owner: MYID, by: (state.name || 'Jemand').slice(0, 14), a: null, at: Date.now() },
      );
      if (r) {
        toast(
          `<b>Du hast ein eigenes Gebiet bekommen!</b> Es ist gelb umrandet (Gebiet ${p.i + 1}). Im Bauplan-Laden unten rechts kannst du Attraktionen kaufen und hier bauen.`,
          7000,
        );
        moment('plot1', 'Ein eigenes Gebiet in der Spezialwelt bekommen!', 'house');
        return;
      }
    }
    toast('Gerade sind alle Gebiete in der Spezialwelt vergeben.', 4000);
  } catch (e) {
  } finally {
    plClaiming = false;
  }
}

function plApplySolid() {
  if (!(scene && scene.special)) return;
  const m = scene.map;
  for (const p of SPLOTS)
    for (let j = p.y + 1; j < p.y + 4; j++)
      for (let i = p.x + 1; i < p.x + 4; i++) {
        m.S[j * m.w + i] = 0;
      }
  for (const p of SPLOTS) {
    const d = plOf(p.i);
    if (d && d.a)
      for (let j = p.y + 1; j < p.y + 4; j++) for (let i = p.x + 1; i < p.x + 4; i++) m.S[j * m.w + i] = 1;
  }
}

function plMarkGround(m) {
  for (const p of SPLOTS)
    for (let j = p.y; j < p.y + p.h; j++)
      for (let i = p.x; i < p.x + p.w; i++) if (m.T[j * m.w + i] === 9) m.T[j * m.w + i] = 11;
  for (let j = BPSHOP.y; j < BPSHOP.y + BPSHOP.h; j++)
    for (let i = BPSHOP.x; i < BPSHOP.x + BPSHOP.w; i++) m.T[j * m.w + i] = 0;
  m.objs.push({
    k: 'bpshop',
    x: BPSHOP.x,
    y: BPSHOP.y,
    w: BPSHOP.w,
    h: BPSHOP.h,
    solid: false,
    ix: BPSHOP.x + 3,
    iy: BPSHOP.y + BPSHOP.h + 0.7,
    r: 1.5,
    txt: 'Bauplan-Laden',
    act: openBlueprintShop,
  });
}

function openBlueprintShop() {
  state.bp = state.bp || {};
  const mine = plMine();
  openModal(`<h2>Bauplan-Laden</h2><p>Hier kaufst du Baupläne für Attraktionen. Gebaut wird auf deinem eigenen Gebiet. Alle Online-Spieler können deine Attraktion sehen und benutzen.</p>
  <div class="bplist">${Object.entries(BP)
    .map(
      ([k, b]) =>
        `<div class="bprow"><canvas width="84" height="84" data-k="${k}"></canvas><div><b>${b.n}</b><br><span>${b.d}</span>${state.bp[k] ? `<br><i>Du hast ${state.bp[k]} Bauplan${state.bp[k] > 1 ? 'e' : ''}</i>` : ''}</div><button class="${state.coins >= b.p ? 'go' : ''}" data-k="${k}">${b.p} 🪙</button></div>`,
    )
    .join('')}</div>
  <p class="keys">${PLDB ? (mine >= 0 ? `Dein Gebiet: Nr. ${mine + 1} (gelb umrandet). Bauen: dort an deinem Schild E drücken.` : 'Du bekommst automatisch ein Gebiet, sobald eins frei ist.') : 'Gebiete und Bauen gibt es nur im Online-Spiel.'} Du hast ${state.coins} Glücksmünzen.</p><div class="actions"><button id="cls">Fertig</button></div>`);
  $('cls').onclick = closeModal;
  sheet.querySelectorAll('.bprow canvas').forEach((cv) => {
    const c = cv.getContext('2d');
    c.fillStyle = '#8e8e8e';
    c.fillRect(0, 0, 84, 84);
    c.save();
    c.translate(42, cv.dataset.k === 'riesenrad' ? 62 : 42);
    c.scale(0.8, 0.8);
    drawAttraction(c, cv.dataset.k, 0, 0, null);
    c.restore();
  });
  sheet.querySelectorAll('.bprow button').forEach(
    (b) =>
      (b.onclick = () => {
        const k = b.dataset.k,
          bp = BP[k];
        if (state.coins < bp.p)
          return toast(`Der Bauplan ${bp.n} kostet ${bp.p} Glücksmünzen. Du hast ${state.coins}.`);
        state.coins -= bp.p;
        state.bp[k] = (state.bp[k] || 0) + 1;
        changed();
        toast(`<b>Bauplan ${bp.n} gekauft!</b> Geh zu deinem Gebiet und bau ihn dort.`, 4000);
        chips(player.x, player.y - 1, 12, ['#ffd23f', '#fff1a8'], 14);
        openBlueprintShop();
      }),
  );
}

function openBuildMenu(pi) {
  const d = plOf(pi);
  if (!d || d.owner !== MYID) return;
  state.bp = state.bp || {};
  const own = Object.keys(BP).filter((k) => state.bp[k] > 0);
  openModal(`<h2>Dein Gebiet (Nr. ${pi + 1})</h2><p>${d.a ? `Hier steht: <b>${BP[d.a].n}</b>.` : 'Hier steht noch nichts.'}</p>
   ${own.length ? `<p>Deine Baupläne:</p><div class="opts">${own.map((k) => `<button class="go bpb" data-k="${k}">${BP[k].n} bauen (${state.bp[k]})</button>`).join('')}</div>${d.a ? '<p class="keys">Wenn du etwas Neues baust, wird die alte Attraktion abgerissen.</p>' : ''}` : '<p>Du hast noch keine Baupläne. Die gibt es im <b>Bauplan-Laden</b> unten rechts.</p>'}
   <div class="actions">${d.a ? '<button id="plrm">Abreißen</button>' : ''}<button id="cls">Fertig</button></div>`);
  $('cls').onclick = closeModal;
  sheet.querySelectorAll('.bpb').forEach(
    (b) =>
      (b.onclick = async () => {
        const k = b.dataset.k;
        if (!(state.bp[k] > 0)) return;
        b.disabled = true;
        if (plBlocked(pi)) return toast('Geh kurz aus deinem Gebiet heraus, damit du nicht eingebaut wirst.');
        try {
          const r = await plEdit(pi, (cur) =>
            cur && cur.owner === MYID ? Object.assign(cur, { a: k, at: Date.now() }) : null,
          );
          if (!r) return toast('Das hat nicht geklappt.');
          state.bp[k]--;
          changed();
          closeModal();
          const p = SPLOTS[pi];
          chips(p.x + 2.5, p.y + 2.5, 30, ['#ffd23f', '#ffffff', '#3fa7d6', '#e5484d'], 30);
          toast(`<b>${BP[k].n} gebaut!</b> Alle Spieler in der Spezialwelt können sie jetzt benutzen.`, 4500);
          moment('build_' + k, `${BP[k].n} in der Spezialwelt gebaut!`, 'house');
        } catch (e) {
          toast('Gerade ist viel los. Versuch es gleich nochmal.');
          b.disabled = false;
        }
      }),
  );
  const rm = $('plrm');
  if (rm)
    rm.onclick = async () => {
      try {
        await plEdit(pi, (cur) => (cur && cur.owner === MYID ? Object.assign(cur, { a: null }) : null));
        closeModal();
        toast('Abgerissen. Der Platz ist wieder leer.');
      } catch (e) {
        toast('Das hat nicht geklappt.');
      }
    };
}

function plBlocked(pi) {
  const p = SPLOTS[pi];
  return player.x > p.x + 1 && player.x < p.x + 4 && player.y > p.y + 1 && player.y < p.y + 4.3;
}

async function plReset(pi) {
  if (!isAdmin || !PLDB) return;
  try {
    await plEdit(pi, () => 'delete');
    toast('Das Gebiet ist wieder frei.');
  } catch (e) {
    toast('Das hat nicht geklappt.');
  }
}

let RIDE = null;

function startRide(pi) {
  const p = SPLOTS[pi],
    d = plOf(pi);
  if (!d || !d.a) return;
  if (RIDE || player.jz > 0) return;
  const k = d.a;
  if (k === 'brunnen') {
    if (state.coins < 1) return toast('Du hast keine Münze zum Hineinwerfen.');
    state.coins--;
    changed();
    chips(p.x + 2.5, p.y + 2.3, 16, ['#ffd23f', '#9fd8ff', '#ffffff'], 20);
    return toast(
      pick(
        [
          'Platsch! Du wünschst dir etwas. Vielleicht geht es ja in Erfüllung …',
          'Die Münze glitzert im Wasser. Viel Glück!',
          'Ein Wunsch ist frei. Verrat ihn niemandem!',
        ],
        Math.random,
      ),
      3500,
    );
  }
  const dur = { trampolin: 4.5, huepfburg: 5, rutsche: 2.8, karussell: 8, riesenrad: 10 }[k];
  RIDE = { k, pi, t: 0, dur, hx: p.x + 2.5, hy: p.y + 2.5, ex: p.x + 2.5, ey: p.y + 4.6, hop: [] };
  closeModal();
  float(player.x, player.y - 1.6, BP[k].n + '!', '#ffd23f');
}

function rideTick(dt) {
  if (!RIDE) return;
  if (!(scene && scene.special)) {
    RIDE = null;
    return;
  }
  const R = RIDE;
  R.t += dt;
  keys.clear();
  const f = R.t / R.dur;
  let x = R.hx,
    y = R.hy,
    z = 0;
  if (R.k === 'trampolin') {
    z = Math.abs(Math.sin(R.t * Math.PI * 1.3)) * (40 + 40 * Math.min(1, R.t / 1.5));
    y = R.hy + 0.2;
  } else if (R.k === 'huepfburg') {
    const n = Math.floor(R.t * 2.2),
      q = rng(n * 7 + 3);
    if (!R.hop[n]) R.hop[n] = [R.hx - 0.8 + q() * 1.6, R.hy - 0.6 + q() * 1.4];
    const a = R.hop[n],
      b = R.hop[n - 1] || a,
      u = R.t * 2.2 - n;
    x = b[0] + (a[0] - b[0]) * u;
    y = b[1] + (a[1] - b[1]) * u;
    z = Math.sin(u * Math.PI) * 30;
  } else if (R.k === 'rutsche') {
    const sx = R.hx - 1,
      sy = R.hy - 1,
      ex = R.hx + 1.1,
      ey = R.hy + 1.2;
    if (f < 0.35) {
      x = sx;
      y = sy + 0.3;
      z = (f / 0.35) * 48;
    } else {
      const u = (f - 0.35) / 0.65;
      x = sx + (ex - sx) * u;
      y = sy + (ey - sy) * u * u;
      z = 48 * (1 - u);
    }
  } else if (R.k === 'karussell') {
    const a = R.t * 1.6;
    x = R.hx + Math.cos(a) * 1.05;
    y = R.hy + Math.sin(a) * 0.8;
    z = 6 + Math.sin(R.t * 5) * 3;
    player.ang = player.rang = a + Math.PI / 2;
  } else if (R.k === 'riesenrad') {
    const a = f * Math.PI * 2;
    x = R.hx + Math.sin(a) * 1.5;
    y = R.hy + 1.1;
    z = (1 - Math.cos(a)) * 62 + 8;
  }
  player.x = x;
  player.y = y;
  player.jz = z;
  player.jv = 0;
  if (R.t >= R.dur) {
    RIDE = null;
    player.jz = 0;
    player.x = R.ex;
    player.y = R.ey;
    player.face = 'down';
    toast(pick(['Das war super!', 'Nochmal!', 'Juhuu!'], Math.random), 1800);
  }
}

function plotInteractions(L) {
  if (RIDE) return;
  for (const p of SPLOTS) {
    const d = plOf(p.i);
    if (d && d.a)
      L.push({
        x: p.x + 2.5,
        y: p.y + 4.5,
        r: 1.2,
        text: `${{ brunnen: 'Münze in den Brunnen werfen', trampolin: 'Auf dem Trampolin springen', rutsche: 'Rutschen', huepfburg: 'In der Hüpfburg hüpfen', karussell: 'Karussell fahren', riesenrad: 'Riesenrad fahren' }[d.a]} (${gen(d.by)} Gebiet)`,
        act: () => startRide(p.i),
      });
    if (d && d.owner === MYID)
      L.push({
        x: p.x + 0.6,
        y: p.y + 4.6,
        r: 1,
        text: 'Auf deinem Gebiet bauen',
        act: () => openBuildMenu(p.i),
      });
    else if (d && isAdmin)
      L.push({
        x: p.x + 0.6,
        y: p.y + 4.6,
        r: 1,
        text: `Gebiet ${p.i + 1} freigeben (Admin)`,
        act: () => plReset(p.i),
      });
    else if (!d)
      L.push({
        x: p.x + 0.6,
        y: p.y + 4.6,
        r: 1,
        text: PLDB ? 'Freies Gebiet' : 'Gebiete gibt es nur im Online-Spiel',
        act: () =>
          toast(
            PLDB
              ? plMine() >= 0
                ? 'Du hast schon ein Gebiet. Jeder bekommt genau eins.'
                : 'Einen Moment, du bekommst gleich ein Gebiet.'
              : 'Eigene Gebiete gibt es nur im <b>Online-Spiel</b>.',
          ),
      });
  }
}

function drawPlots(c, D) {
  for (const p of SPLOTS) {
    const d = plOf(p.i),
      X = p.x * TILE,
      Y = p.y * TILE,
      mine = d && d.owner === MYID;
    c.strokeStyle = mine ? '#ffd23f' : d ? '#d8d8d8' : '#b0b0b0';
    c.lineWidth = mine ? 3 : 2;
    c.setLineDash([8, 6]);
    c.strokeRect(X + 3, Y + 3, p.w * TILE - 6, p.h * TILE - 6);
    c.setLineDash([]);
    D.push([
      p.y + 4.6,
      () => {
        const sx = X + 10,
          sy = Y + 4 * TILE + 14;
        c.fillStyle = '#5a5a5a';
        c.fillRect(sx + 12, sy - 4, 3, 20);
        c.fillStyle = mine ? '#ffd23f' : '#e8e8e8';
        c.fillRect(sx - 4, sy - 16, 36, 14);
        c.strokeStyle = '#3a3a3a';
        c.lineWidth = 1;
        c.strokeRect(sx - 4, sy - 16, 36, 14);
        c.fillStyle = '#2b2b2b';
        c.font = 'bold 7px "Nunito", sans-serif';
        c.textAlign = 'center';
        c.fillText(d ? (d.by || '?').slice(0, 10) : 'Frei', sx + 14, sy - 6.5);
      },
    ]);
    if (d && d.a) D.push([p.y + 1, () => drawAttraction(c, d.a, X + 2.5 * TILE, Y + 2.5 * TILE, p)]);
  }
}

function drawAttraction(c, k, cx, cy, p) {
  const t = now;
  c.save();
  const sh = (w, h, oy) => {
    c.fillStyle = 'rgba(0,0,0,.22)';
    c.beginPath();
    c.ellipse(cx, cy + (oy || 0), w, h, 0, 0, 7);
    c.fill();
  };
  if (k === 'trampolin') {
    sh(44, 40, 4);
    c.fillStyle = '#2f3a8f';
    c.beginPath();
    c.arc(cx, cy, 42, 0, 7);
    c.fill();
    c.fillStyle = '#ffd23f';
    for (let a = 0; a < 12; a++) {
      c.beginPath();
      c.arc(cx, cy, 42, (a / 12) * Math.PI * 2, ((a + 0.5) / 12) * Math.PI * 2);
      c.arc(cx, cy, 34, ((a + 0.5) / 12) * Math.PI * 2, (a / 12) * Math.PI * 2, true);
      c.fill();
    }
    c.fillStyle = '#1d1d1d';
    c.beginPath();
    c.arc(cx, cy, 33, 0, 7);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.12)';
    c.lineWidth = 1;
    for (let r = 8; r < 33; r += 8) {
      c.beginPath();
      c.arc(cx, cy, r, 0, 7);
      c.stroke();
    }
  } else if (k === 'brunnen') {
    sh(46, 42, 4);
    c.fillStyle = '#b9b2a3';
    c.beginPath();
    c.arc(cx, cy, 44, 0, 7);
    c.fill();
    c.fillStyle = '#d8d2c4';
    c.beginPath();
    c.arc(cx, cy, 40, 0, 7);
    c.fill();
    c.fillStyle = '#3d8fc4';
    c.beginPath();
    c.arc(cx, cy, 35, 0, 7);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.4)';
    c.lineWidth = 1.5;
    for (let q = 0; q < 3; q++) {
      const r = (t * 14 + q * 12) % 34;
      c.globalAlpha = 1 - r / 34;
      c.beginPath();
      c.arc(cx, cy, r, 0, 7);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.fillStyle = '#d8d2c4';
    c.beginPath();
    c.arc(cx, cy, 8, 0, 7);
    c.fill();
    c.fillStyle = 'rgba(220,245,255,.9)';
    for (let q = 0; q < 10; q++) {
      const a = (q / 10) * Math.PI * 2 + t,
        r = 6 + ((t * 30 + q * 7) % 22);
      c.beginPath();
      c.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r - 8 + ((t * 30 + q * 7) % 22) * 0.4, 2, 0, 7);
      c.fill();
    }
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.ellipse(cx, cy - 16, 5, 14, 0, 0, 7);
    c.fill();
    c.fillStyle = '#ffd23f';
    c.fillRect(cx + 14, cy + 10, 3, 2);
    c.fillRect(cx - 18, cy + 4, 3, 2);
  } else if (k === 'rutsche') {
    sh(46, 40, 4);
    const tx = cx - 30,
      ty = cy - 30;
    c.fillStyle = '#e5484d';
    c.beginPath();
    c.moveTo(tx + 8, ty + 8);
    c.bezierCurveTo(cx + 10, ty + 4, cx - 14, cy + 20, cx + 34, cy + 36);
    c.lineTo(cx + 36, cy + 24);
    c.bezierCurveTo(cx - 2, cy + 8, cx + 20, ty - 8, tx + 8, ty - 6);
    c.closePath();
    c.fill();
    c.fillStyle = '#ff7a7e';
    c.beginPath();
    c.moveTo(tx + 8, ty + 1);
    c.bezierCurveTo(cx + 14, ty - 2, cx - 8, cy + 14, cx + 35, cy + 30);
    c.lineTo(cx + 35, cy + 27);
    c.bezierCurveTo(cx - 4, cy + 10, cx + 16, ty - 5, tx + 8, ty - 2);
    c.fill();
    c.fillStyle = '#3fa7d6';
    c.fillRect(tx - 10, ty - 10, 22, 22);
    c.fillStyle = '#2b7fa8';
    c.fillRect(tx - 10, ty + 8, 22, 4);
    c.strokeStyle = '#ffd23f';
    c.lineWidth = 2;
    for (let q = 0; q < 4; q++) {
      c.beginPath();
      c.moveTo(tx - 8, ty + 16 + q * 6);
      c.lineTo(tx + 10, ty + 16 + q * 6);
      c.stroke();
    }
    c.fillRect(tx - 9, ty + 14, 2, 24);
    c.fillRect(tx + 9, ty + 14, 2, 24);
    c.fillStyle = '#ffd23f';
    c.fillRect(tx - 12, ty - 14, 26, 4);
  } else if (k === 'huepfburg') {
    sh(48, 44, 4);
    const b = Math.sin(t * 3) * 1.5;
    c.fillStyle = '#e5484d';
    c.beginPath();
    c.roundRect ? c.roundRect(cx - 42, cy - 40, 84, 80, 10) : c.rect(cx - 42, cy - 40, 84, 80);
    c.fill();
    c.fillStyle = '#ffd23f';
    c.beginPath();
    c.roundRect ? c.roundRect(cx - 34, cy - 32 + b, 68, 64, 8) : c.rect(cx - 34, cy - 32, 68, 64);
    c.fill();
    c.strokeStyle = 'rgba(200,150,0,.5)';
    c.lineWidth = 1.5;
    for (let q = -24; q <= 24; q += 12) {
      c.beginPath();
      c.moveTo(cx + q, cy - 30 + b);
      c.lineTo(cx + q, cy + 30 + b);
      c.stroke();
    }
    for (const [dx, dy, col] of [
      [-38, -36, '#3fa7d6'],
      [38, -36, '#3f9a3a'],
      [-38, 34, '#3f9a3a'],
      [38, 34, '#3fa7d6'],
    ]) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(cx + dx, cy + dy, 10, 0, 7);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(cx + dx - 3, cy + dy - 3, 3, 0, 7);
      c.fill();
      c.fillStyle = '#e5484d';
      c.beginPath();
      c.moveTo(cx + dx, cy + dy - 22);
      c.lineTo(cx + dx + 9, cy + dy - 17);
      c.lineTo(cx + dx, cy + dy - 12);
      c.fill();
      c.fillStyle = '#5a5a5a';
      c.fillRect(cx + dx - 1, cy + dy - 22, 1.5, 12);
    }
  } else if (k === 'karussell') {
    sh(46, 44, 4);
    const a0 = t * 1.6;
    c.fillStyle = '#8a5cd6';
    c.beginPath();
    c.arc(cx, cy, 44, 0, 7);
    c.fill();
    c.fillStyle = '#f2e6c9';
    c.beginPath();
    c.arc(cx, cy, 38, 0, 7);
    c.fill();
    const HC = ['#e5484d', '#3fa7d6', '#ffd23f', '#3f9a3a', '#f26b1d', '#d94f7a'];
    for (let q = 0; q < 6; q++) {
      const a = a0 + (q / 6) * Math.PI * 2,
        hx = cx + Math.cos(a) * 28,
        hy = cy + Math.sin(a) * 28,
        bob = Math.sin(t * 5 + q) * 2;
      c.save();
      c.translate(hx, hy - bob);
      c.rotate(a + Math.PI / 2);
      c.fillStyle = HC[q];
      c.beginPath();
      c.ellipse(0, 0, 4, 9, 0, 0, 7);
      c.fill();
      c.beginPath();
      c.arc(0, -9, 3.5, 0, 7);
      c.fill();
      c.restore();
      c.fillStyle = '#d4af37';
      c.fillRect(hx - 1, hy - 14 - bob, 2, 10);
    }
    c.fillStyle = '#e5484d';
    c.beginPath();
    for (let q = 0; q < 16; q++) {
      const a = a0 * 0.3 + (q / 16) * Math.PI * 2;
      c.lineTo(cx + Math.cos(a) * (q % 2 ? 14 : 16), cy - 6 + Math.sin(a) * (q % 2 ? 14 : 16));
    }
    c.fill();
    c.fillStyle = '#ffffff';
    for (let q = 0; q < 8; q++) {
      const a = a0 * 0.3 + (q / 8) * Math.PI * 2;
      c.beginPath();
      c.moveTo(cx, cy - 6);
      c.arc(cx, cy - 6, 15, a, a + 0.35);
      c.fill();
    }
    c.fillStyle = '#d4af37';
    c.beginPath();
    c.arc(cx, cy - 6, 3, 0, 7);
    c.fill();
  } else if (k === 'riesenrad') {
    sh(46, 12, 40);
    const hy = cy - 28,
      R = 58,
      a0 = t * 0.35;
    c.strokeStyle = '#5a5a5a';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(cx - 32, cy + 42);
    c.lineTo(cx, hy);
    c.lineTo(cx + 32, cy + 42);
    c.stroke();
    c.strokeStyle = '#3fa7d6';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(cx, hy, R, 0, 7);
    c.stroke();
    c.lineWidth = 1.2;
    c.strokeStyle = 'rgba(63,167,214,.7)';
    for (let q = 0; q < 12; q++) {
      const a = a0 + (q / 12) * Math.PI * 2;
      c.beginPath();
      c.moveTo(cx, hy);
      c.lineTo(cx + Math.cos(a) * R, hy + Math.sin(a) * R);
      c.stroke();
    }
    const GC = ['#e5484d', '#ffd23f', '#3f9a3a', '#8a5cd6', '#f26b1d', '#d94f7a'];
    for (let q = 0; q < 6; q++) {
      const a = a0 + (q / 6) * Math.PI * 2,
        gx = cx + Math.cos(a) * R,
        gy = hy + Math.sin(a) * R;
      c.fillStyle = '#5a5a5a';
      c.fillRect(gx - 0.6, gy, 1.2, 4);
      c.fillStyle = GC[q];
      c.beginPath();
      c.roundRect ? c.roundRect(gx - 8, gy + 3, 16, 12, 3) : c.rect(gx - 8, gy + 3, 16, 12);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)';
      c.fillRect(gx - 6, gy + 5, 12, 4);
    }
    c.fillStyle = '#d4af37';
    c.beginPath();
    c.arc(cx, hy, 6, 0, 7);
    c.fill();
  }
  c.restore();
}

function drawBpShop(c, o) {
  const X = o.x * TILE,
    Y = o.y * TILE,
    w = o.w * TILE,
    h = o.h * TILE;
  c.fillStyle = '#6e6e6e';
  c.fillRect(X, Y + h - 50, w, 50);
  c.fillStyle = '#4f4f4f';
  c.fillRect(X, Y + h - 8, w, 8);
  c.fillStyle = '#e5484d';
  for (let q = 0; q < 12; q++) {
    c.fillStyle = q % 2 ? '#f7f7f2' : '#e5484d';
    c.fillRect(X + (q * w) / 12, Y + h - 58, w / 12 + 0.5, 12);
  }
  c.fillStyle = '#2b2b2b';
  c.fillRect(X + w / 2 - 14, Y + h - 38, 28, 30);
  c.fillStyle = '#ffd23f';
  c.fillRect(X + w / 2 + 8, Y + h - 24, 2, 2);
  for (const wx of [X + 14, X + w - 58]) {
    c.fillStyle = '#bfe3f2';
    c.fillRect(wx, Y + h - 38, 44, 20);
    c.fillStyle = 'rgba(255,255,255,.5)';
    c.fillRect(wx + 4, Y + h - 36, 10, 16);
  }
  c.fillStyle = '#2b2b2b';
  c.fillRect(X + w / 2 - 56, Y + h - 86, 112, 22);
  c.fillStyle = '#ffd23f';
  c.font = 'bold 13px "Pixelify Sans", monospace';
  c.textAlign = 'center';
  c.fillText('BAUPLÄNE', X + w / 2, Y + h - 70);
}

function sprAttr3D(k) {
  const S = {
    trampolin: [90, 40],
    brunnen: [90, 60],
    rutsche: [96, 70],
    huepfburg: [96, 70],
    karussell: [96, 80],
    riesenrad: [110, 140],
  }[k];
  return mkSpr(
    'attr3d' + k,
    S[0],
    S[1],
    (c) => {
      const w = S[0],
        h = S[1],
        m = w / 2;
      if (k === 'trampolin') {
        c.fillStyle = '#555';
        for (const x of [12, m - 6, m + 6, w - 12]) c.fillRect(x - 1.5, h - 18, 3, 18);
        c.fillStyle = '#2f3a8f';
        c.beginPath();
        c.ellipse(m, h - 20, m - 4, 8, 0, 0, 7);
        c.fill();
        c.fillStyle = '#1d1d1d';
        c.beginPath();
        c.ellipse(m, h - 21, m - 12, 5, 0, 0, 7);
        c.fill();
      } else if (k === 'brunnen') {
        c.fillStyle = '#b9b2a3';
        c.fillRect(6, h - 22, w - 12, 22);
        c.fillStyle = '#3d8fc4';
        c.fillRect(10, h - 24, w - 20, 4);
        c.fillStyle = '#d8d2c4';
        c.fillRect(m - 4, h - 44, 8, 22);
        c.fillStyle = 'rgba(220,245,255,.9)';
        c.beginPath();
        c.ellipse(m, h - 50, 6, 12, 0, 0, 7);
        c.fill();
        for (const s of [-1, 1]) {
          c.beginPath();
          c.ellipse(m + s * 14, h - 36, 3, 8, s * 0.6, 0, 7);
          c.fill();
        }
      } else if (k === 'rutsche') {
        c.fillStyle = '#3fa7d6';
        c.fillRect(6, h - 64, 22, 64);
        c.fillStyle = '#ffd23f';
        for (let q = 0; q < 6; q++) c.fillRect(8, h - 56 + q * 9, 18, 2);
        c.fillStyle = '#e5484d';
        c.beginPath();
        c.moveTo(26, h - 62);
        c.quadraticCurveTo(w - 30, h - 60, w - 6, h - 4);
        c.lineTo(w - 14, h - 2);
        c.quadraticCurveTo(w - 36, h - 50, 26, h - 52);
        c.closePath();
        c.fill();
      } else if (k === 'huepfburg') {
        c.fillStyle = '#e5484d';
        c.fillRect(8, h - 40, w - 16, 40);
        c.fillStyle = '#ffd23f';
        c.fillRect(16, h - 34, w - 32, 28);
        for (const x of [10, w - 10]) {
          c.fillStyle = '#3fa7d6';
          c.fillRect(x - 8, h - 62, 16, 62);
          c.fillStyle = '#e5484d';
          c.beginPath();
          c.moveTo(x - 9, h - 62);
          c.lineTo(x, h - 70);
          c.lineTo(x + 9, h - 62);
          c.fill();
        }
        c.fillStyle = '#3f9a3a';
        c.beginPath();
        c.arc(m, h - 40, 12, Math.PI, 0);
        c.fill();
      } else if (k === 'karussell') {
        c.fillStyle = '#8a5cd6';
        c.fillRect(4, h - 12, w - 8, 12);
        c.fillStyle = '#d4af37';
        c.fillRect(m - 2, h - 62, 4, 52);
        for (const x of [16, 36, 60, 80]) {
          c.fillRect(x - 1, h - 56, 2, 44);
        }
        const HC = ['#e5484d', '#3fa7d6', '#ffd23f', '#3f9a3a'];
        [16, 36, 60, 80].forEach((x, q) => {
          c.fillStyle = HC[q];
          c.fillRect(x - 7, h - 30 + (q % 2) * 5, 14, 7);
          c.fillRect(x + 4, h - 36 + (q % 2) * 5, 4, 8);
        });
        for (let q = 0; q < 8; q++) {
          c.fillStyle = q % 2 ? '#ffffff' : '#e5484d';
          c.beginPath();
          c.moveTo(m, h - 80);
          c.lineTo(4 + (q * (w - 8)) / 8, h - 58);
          c.lineTo(4 + ((q + 1) * (w - 8)) / 8, h - 58);
          c.fill();
        }
      } else if (k === 'riesenrad') {
        const cy = 58,
          R = 52;
        c.strokeStyle = '#5a5a5a';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(m - 34, h);
        c.lineTo(m, cy);
        c.lineTo(m + 34, h);
        c.stroke();
        c.strokeStyle = '#3fa7d6';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(m, cy, R, 0, 7);
        c.stroke();
        c.lineWidth = 1;
        for (let q = 0; q < 12; q++) {
          const a = (q / 12) * Math.PI * 2;
          c.beginPath();
          c.moveTo(m, cy);
          c.lineTo(m + Math.cos(a) * R, cy + Math.sin(a) * R);
          c.stroke();
        }
        const GC = ['#e5484d', '#ffd23f', '#3f9a3a', '#8a5cd6', '#f26b1d', '#d94f7a'];
        for (let q = 0; q < 6; q++) {
          const a = (q / 6) * Math.PI * 2,
            gx = m + Math.cos(a) * R,
            gy = cy + Math.sin(a) * R;
          c.fillStyle = GC[q];
          c.fillRect(gx - 7, gy + 2, 14, 11);
        }
        c.fillStyle = '#d4af37';
        c.beginPath();
        c.arc(m, cy, 5, 0, 7);
        c.fill();
      }
    },
    3,
    S[1],
  );
}

function addPlotSprites3D(add) {
  for (const p of SPLOTS) {
    const d = plOf(p.i);
    if (d && d.a) add(p.x + 2.5, p.y + 2.6, sprAttr3D(d.a), d.a === 'riesenrad' ? 1.6 : 1.15);
    add(
      p.x + 0.6,
      p.y + 4.6,
      mkSpr(
        'plsign' + (d ? (d.owner === MYID ? 'Y' : '') + (d.by || '') : 'free'),
        40,
        30,
        (c) => {
          c.fillStyle = '#5a5a5a';
          c.fillRect(18, 10, 3, 20);
          c.fillStyle = d && d.owner === MYID ? '#ffd23f' : '#e8e8e8';
          c.fillRect(1, 1, 38, 13);
          c.fillStyle = '#2b2b2b';
          c.font = 'bold 7px sans-serif';
          c.textAlign = 'center';
          c.fillText(d ? (d.by || '?').slice(0, 10) : 'Frei', 20, 10.5);
        },
        3,
        30,
      ),
      0.7,
    );
  }
  add(
    BPSHOP.x + 3,
    BPSHOP.y + BPSHOP.h + 0.15,
    mkSpr(
      'bpsign',
      70,
      20,
      (c) => {
        c.fillStyle = '#2b2b2b';
        c.fillRect(0, 0, 70, 16);
        c.fillStyle = '#ffd23f';
        c.font = 'bold 10px monospace';
        c.textAlign = 'center';
        c.fillText('BAUPLÄNE', 35, 12);
      },
      3,
      34,
    ),
    1,
  );
}
