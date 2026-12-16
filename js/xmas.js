// ================= Weihnachten: großer Baum auf dem Marktplatz =================
// Ab dem 24. Dezember steht unten in der Mitte des Marktplatzes ein großer Weihnachtsbaum. Darunter liegt
// für jeden Spieler, der je online war, ein Geschenk mit 10.000 Glücksmünzen. Öffnen kann jeder nur sein
// eigenes. Der Server entscheidet, ob Weihnachten ist und wer seins schon aufgemacht hat (server/index.js).
// Nach dem 6. Januar ist der Baum weg, ein ungeöffnetes Geschenk liegt aber weiter auf dem Marktplatz.

const XMAS = { year: 0, tree: false, gifts: [], mine: false, coins: 10000, t: 3, busy: false, told: false };
const XTREE = { x: 20, y: 31.5 }; // Fuß des Baums (unter dem Brunnen, zwischen den unteren Ständen)
const XTREE_SOLID = [
  [19, 30],
  [20, 30],
  [19, 31],
  [20, 31],
];

async function xmasFetch() {
  if (!(window.dorfServer && window.dorfServer.xmas)) return;
  let r = null;
  try {
    r = await window.dorfServer.xmas('info');
  } catch (e) {}
  if (!r || !r.ok) return;
  const was = XMAS.tree;
  XMAS.year = r.year || 0;
  XMAS.tree = !!r.tree;
  XMAS.gifts = Array.isArray(r.gifts) ? r.gifts : [];
  XMAS.mine = !!r.mine;
  XMAS.coins = r.coins || 10000;
  if (was !== XMAS.tree) xmasApplySolid();
  if (XMAS.mine && !XMAS.told) {
    XMAS.told = true;
    toast(
      XMAS.tree
        ? '🎄 <b>Frohe Weihnachten!</b> Unter dem großen Weihnachtsbaum auf dem Marktplatz liegt ein Geschenk für dich.'
        : '🎁 <b>Da wartet noch etwas auf dich:</b> Dein Weihnachtsgeschenk liegt auf dem Marktplatz unter dem Brunnen.',
      7000,
    );
  }
}

function xmasApplySolid() {
  for (const [i, j] of XTREE_SOLID) solid[tileIndex(i, j)] = XMAS.tree ? 1 : 0;
  if (XMAS.tree && !scene && blocked(player.x, player.y, OUT)) {
    player.x = XTREE.x;
    player.y = XTREE.y + 1.1;
  }
  try {
    build3D();
  } catch (e) {}
}

function xmasTick(dt) {
  XMAS.t -= dt;
  if (XMAS.t > 0) return;
  // Auf dem Marktplatz öfter nachsehen, damit man sieht, wer seins schon aufgemacht hat
  const near = !scene && Math.abs(player.x - XTREE.x) < 12 && Math.abs(player.y - XTREE.y) < 10;
  XMAS.t = near ? 20 : 120;
  xmasFetch();
}

function xmasInteractions(L) {
  if (!XMAS.year || (!XMAS.tree && !XMAS.mine)) return;
  if (Math.abs(player.x - XTREE.x) > 5 || Math.abs(player.y - XTREE.y) > 5) return;
  L.push({
    x: XTREE.x,
    y: XTREE.y + 0.9,
    r: 1.8,
    text: XMAS.mine ? 'Dein Weihnachtsgeschenk öffnen' : 'Geschenke unterm Weihnachtsbaum ansehen',
    act: XMAS.mine ? xmasOpen : xmasList,
  });
}

async function xmasOpen() {
  if (XMAS.busy || !XMAS.mine) return;
  XMAS.busy = true;
  let r = null;
  try {
    r = await window.dorfServer.xmas('open');
  } catch (e) {}
  XMAS.busy = false;
  if (!r || !r.ok) {
    toast(esc((r && r.error) || 'Das Geschenk klemmt. Versuch es gleich nochmal.'), 3500);
    XMAS.t = 0;
    return;
  }
  XMAS.mine = false;
  const g = XMAS.gifts.find((x) => x.me);
  if (g) g.open = true;
  state.coins += r.coins;
  chips(XTREE.x, XTREE.y - 0.3, 40, ['#ffd23f', '#e5484d', '#3f9a3a', '#ffffff', '#3fa7d6'], 34);
  float(XTREE.x, XTREE.y - 1.6, '+' + r.coins.toLocaleString('de-DE'), '#ffd23f');
  moment('xmas' + XMAS.year, `Weihnachten ${XMAS.year}: ${r.coins.toLocaleString('de-DE')} Glücksmünzen geschenkt bekommen!`, 'coin');
  changed();
  openModal(
    `<h2>🎁 Frohe Weihnachten!</h2><p>Du ziehst an der Schleife, das Papier raschelt… und drin liegen <b>${r.coins.toLocaleString('de-DE')} Glücksmünzen</b>!</p><p class="keys">Die Münzen sind schon in deinem Geldbeutel.</p><div class="actions"><button class="go" id="cls">Danke!</button></div>`,
  );
  $('cls').onclick = closeModal;
}

function xmasList() {
  const L = XMAS.gifts;
  const open = L.filter((g) => g.open).length;
  const rows = L.map(
    (g) =>
      `<li>${g.open ? '📭' : '🎁'} <b>${esc(g.n)}</b>${g.me ? ' (du)' : ''}: ${g.open ? 'schon ausgepackt' : g.me ? 'noch zu' : `noch zu, nur ${esc(g.n)} kann es öffnen`}</li>`,
  ).join('');
  openModal(
    `<h2>🎄 Unterm Weihnachtsbaum</h2><p>Für jeden aus dem Dorf liegt hier ein Geschenk. ${open} von ${L.length} sind schon ausgepackt.</p><ul class="xmaslist">${rows}</ul><div class="actions"><button class="go" id="cls">Schließen</button></div>`,
  );
  $('cls').onclick = closeModal;
}

// ---------- Zeichnen ----------
function xmasDraw(c, D, vis) {
  if (!XMAS.year || !vis(XTREE.x, XTREE.y - 2)) return;
  if (XMAS.tree) D.push([XTREE.y, () => drawBigXmasTree(c)]);
  else if (XMAS.mine) {
    const g = XMAS.gifts.find((x) => x.me) || { n: state.name || '', me: true };
    D.push([XTREE.y, () => drawGiftBox(c, XTREE.x * TILE, (XTREE.y - 0.2) * TILE, 1.25, g, true)]);
  }
}

// Wo die Geschenke liegen: drei Ringe um den Stamm, das eigene ganz vorn in der Mitte
function xmasGiftSpots(n) {
  const out = [],
    caps = [9, 13, 17];
  let i = 0;
  for (let ring = 0; ring < caps.length && i < n; ring++) {
    const m = Math.min(caps[ring], n - i);
    for (let k = 0; k < m; k++, i++) {
      // vorn zuerst, dann abwechselnd links und rechts weiter nach hinten
      const step = (Math.PI * 2) / caps[ring],
        a = Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step + ring * 0.21;
      out.push([Math.cos(a) * (34 + ring * 19), Math.sin(a) * (11 + ring * 7)]);
    }
  }
  return out;
}

function drawBigXmasTree(c) {
  const X = XTREE.x * TILE,
    Y = XTREE.y * TILE,
    gifts = XMAS.gifts.length ? XMAS.gifts : [{ n: state.name || '', me: true, open: !XMAS.mine }],
    spots = xmasGiftSpots(gifts.length);
  // Schatten und Schnee am Fuß
  c.fillStyle = 'rgba(70,90,110,.25)';
  c.beginPath();
  c.ellipse(X + 8, Y + 2, 96, 30, 0, 0, 7);
  c.fill();
  // hintere Geschenke
  spots.forEach(([dx, dy], i) => dy < 0 && drawGiftBox(c, X + dx, Y + dy, 1, gifts[i], false));
  // Baum: das normale Winterbäumchen, doppelt so groß
  c.save();
  c.translate(X, Y - 4);
  c.scale(2.15, 2.15);
  drawXmasTree(c, { x: -16 / TILE, y: -28 / TILE, id: 1 }, Math.sin(now * 0.7) * 0.4);
  c.restore();
  // zusätzliche Lichterkette rund um den großen Baum
  const H = 150;
  for (let k = 0; k < 34; k++) {
    const f = k / 34,
      ly = Y - 26 - f * (H - 34),
      lx = X + Math.sin(f * 19 + now * 0.2) * (50 * (1 - f) + 6),
      on = Math.sin(now * 2.6 + k * 1.7) > -0.3;
    c.fillStyle = on ? ['#fff3a8', '#ff8fa3', '#9fdcff', '#b8ffb0'][k % 4] : 'rgba(110,110,90,.6)';
    c.beginPath();
    c.arc(lx, ly, 2.3, 0, 7);
    c.fill();
    if (on && night() > 0.2) {
      c.fillStyle = 'rgba(255,240,170,.22)';
      c.beginPath();
      c.arc(lx, ly, 7, 0, 7);
      c.fill();
    }
  }
  // vordere Geschenke
  spots.forEach(([dx, dy], i) => dy >= 0 && drawGiftBox(c, X + dx, Y + dy, 1, gifts[i], false));
  if (gifts.length > spots.length) {
    c.font = 'bold 11px "Nunito", sans-serif';
    c.textAlign = 'center';
    c.fillStyle = 'rgba(46,34,22,.75)';
    c.fillText(`+${gifts.length - spots.length} weitere`, X, Y + 46);
  }
}

const GIFT_COLS = [
  ['#e5484d', '#ffd23f'],
  ['#3f9a3a', '#e5484d'],
  ['#3fa7d6', '#fff8e6'],
  ['#8e5bd6', '#ffd23f'],
  ['#f2b134', '#c92a2a'],
  ['#d94f7a', '#fff8e6'],
  ['#2f7a5a', '#ffd23f'],
];

function drawGiftBox(c, x, y, k, g, alone) {
  const h0 = [...(g.n || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7),
    [col, rib] = GIFT_COLS[h0 % GIFT_COLS.length],
    w = (g.me ? 20 : 13 + (h0 % 5)) * k,
    h = (g.me ? 16 : 10 + ((h0 >> 3) % 5)) * k;
  c.fillStyle = 'rgba(0,0,0,.22)';
  c.beginPath();
  c.ellipse(x + 2, y, w * 0.65, w * 0.22, 0, 0, 7);
  c.fill();
  // Kiste
  c.fillStyle = col;
  c.fillRect(x - w / 2, y - h, w, h);
  c.fillStyle = 'rgba(0,0,0,.16)';
  c.fillRect(x + w * 0.18, y - h, w * 0.32, h);
  c.fillStyle = rib;
  c.fillRect(x - w * 0.09, y - h, w * 0.18, h);
  if (g.open) {
    // ausgepackt: innen dunkel, Deckel liegt daneben
    c.fillStyle = 'rgba(40,25,15,.75)';
    c.fillRect(x - w / 2 + 2, y - h, w - 4, 3 * k);
    c.save();
    c.translate(x + w * 0.62, y - 2);
    c.rotate(0.35);
    c.fillStyle = col;
    c.fillRect(-w * 0.35, -4 * k, w * 0.7, 4 * k);
    c.fillStyle = rib;
    c.fillRect(-w * 0.06, -4 * k, w * 0.12, 4 * k);
    c.restore();
    return;
  }
  // Deckel und Schleife
  c.fillStyle = col;
  c.fillRect(x - w / 2 - 1.5, y - h - 4 * k, w + 3, 4.5 * k);
  c.fillStyle = 'rgba(255,255,255,.18)';
  c.fillRect(x - w / 2 - 1.5, y - h - 4 * k, w + 3, 1.5);
  c.fillStyle = rib;
  c.fillRect(x - w * 0.09, y - h - 4 * k, w * 0.18, 4.5 * k);
  const by = y - h - 4 * k,
    bs = (g.me ? 6 : 4) * k;
  c.beginPath();
  c.ellipse(x - bs * 0.8, by - bs * 0.35, bs, bs * 0.55, -0.5, 0, 7);
  c.ellipse(x + bs * 0.8, by - bs * 0.35, bs, bs * 0.55, 0.5, 0, 7);
  c.fill();
  // eigenes Geschenk: leuchtender Anhänger
  if (g.me) {
    const p = 0.6 + 0.4 * Math.sin(now * 4);
    c.fillStyle = `rgba(255,220,90,${0.35 * p})`;
    c.beginPath();
    c.arc(x, y - h / 2, w * 0.95, 0, 7);
    c.fill();
    c.font = 'bold 11px "Nunito", sans-serif';
    c.textAlign = 'center';
    const tag = alone ? 'Dein Weihnachtsgeschenk' : 'Für dich!',
      tw = c.measureText(tag).width + 10,
      ty = by - bs - 10 - Math.sin(now * 3) * 2;
    c.fillStyle = '#fff3c4';
    c.fillRect(x - tw / 2, ty - 11, tw, 15);
    c.strokeStyle = '#c99a1f';
    c.lineWidth = 1.5;
    c.strokeRect(x - tw / 2, ty - 11, tw, 15);
    c.fillStyle = '#7a4a12';
    c.fillText(tag, x, ty);
  }
}
