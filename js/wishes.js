// ================= Umfrage: Was soll noch ins Spiel? =================
// Ein Schild in der Spezialwelt (hinter dem Portal), rechts neben dem Rennstrecken-Schild. Wer es
// anklickt, kann einen Wunsch oder Kommentar abschicken. Gespeichert wird nur auf dem Server
// (_server/wishes): jeder sieht seine eigenen Wünsche, der Besitzer des Dorfs alle.

const WISHSIGN = { x: 39, y: 11 };

function wishSignObj() {
  return {
    k: 'wishsign',
    x: WISHSIGN.x,
    y: WISHSIGN.y,
    w: 2,
    h: 1,
    solid: false,
    ix: WISHSIGN.x + 1,
    iy: WISHSIGN.y + 1.4,
    r: 1.4,
    txt: 'Umfrage: Was soll noch ins Spiel?',
    act: openWishes,
    draw: drawWishSign,
  };
}

let wishBusy = false;

async function openWishes() {
  if (!(window.dorfServer && window.dorfServer.wish))
    return toast('Die Umfrage geht nur, wenn das Spiel mit dem Dorf-Server verbunden ist.');
  openModal(
    `<h2>💡 Umfrage</h2><p>Was soll als Nächstes ins Spiel? Schreib deinen Wunsch oder Kommentar auf. Der Besitzer des Dorfs liest alle Wünsche.</p><textarea id="wishtext" maxlength="400" rows="4" placeholder="Ich wünsche mir …"></textarea><div class="actions"><button class="go" id="wishok">Abschicken</button><button id="cls">Schließen</button></div><div id="wishlist" class="wishlist"><p class="keys">Lade …</p></div>`,
  );
  $('cls').onclick = closeModal;
  const ta = $('wishtext');
  setTimeout(() => {
    try {
      ta.focus();
    } catch (e) {}
  }, 30);
  $('wishok').onclick = async () => {
    if (wishBusy) return;
    const text = ta.value.trim();
    if (text.length < 3) return toast('Schreib bitte ein bisschen mehr.');
    wishBusy = true;
    let r = null;
    try {
      r = await window.dorfServer.wish('add', { text });
    } catch (e) {}
    wishBusy = false;
    if (!r || !r.ok) return toast(esc((r && r.error) || 'Das hat nicht geklappt.'), 3500);
    ta.value = '';
    moment('wish1', 'Einen Wunsch für das Spiel abgegeben!', 'house');
    toast('<b>Danke für deinen Wunsch!</b> Er ist angekommen.', 3500);
    wishLoad();
  };
  wishLoad();
}

async function wishLoad() {
  const box = $('wishlist');
  if (!box) return;
  let r = null;
  try {
    r = await window.dorfServer.wish('list');
  } catch (e) {}
  if (!$('wishlist')) return;
  if (!r || !r.ok) {
    box.innerHTML = '<p class="keys">Die Wünsche konnten nicht geladen werden.</p>';
    return;
  }
  const L = (r.list || []).slice().reverse();
  const when = (t) =>
    new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  if (!L.length) {
    box.innerHTML = r.owner
      ? '<h3>Alle Wünsche</h3><p class="keys">Noch keine Wünsche.</p>'
      : '<p class="keys">Du hast noch keinen Wunsch abgegeben.</p>';
    return;
  }
  box.innerHTML =
    `<h3>${r.owner ? `Alle Wünsche (${L.length})` : 'Deine Wünsche'}</h3>` +
    L.map(
      (w) =>
        `<div class="wish"><span class="keys">${r.owner ? `<b>${esc(w.n)}</b> · ` : ''}${when(w.at)}</span>${r.owner ? ` <button class="wishdel" data-del="${esc(w.id)}" aria-label="Wunsch löschen">✕</button>` : ''}<br>${esc(w.text)}</div>`,
    ).join('');
  box.querySelectorAll('[data-del]').forEach(
    (bt) =>
      (bt.onclick = async () => {
        try {
          await window.dorfServer.wish('del', { id: bt.dataset.del });
        } catch (e) {}
        wishLoad();
      }),
  );
}

function drawWishSign(c, o) {
  const X = o.x * TILE,
    Y = o.y * TILE;
  c.fillStyle = 'rgba(0,0,0,.25)';
  c.beginPath();
  c.ellipse(X + 32, Y + 29, 26, 4, 0, 0, 7);
  c.fill();
  c.fillStyle = '#6b4a2f';
  c.fillRect(X + 10, Y - 2, 4, 30);
  c.fillRect(X + 50, Y - 2, 4, 30);
  c.fillStyle = '#ffd23f';
  c.fillRect(X - 2, Y - 26, 68, 30);
  c.strokeStyle = '#2e2216';
  c.lineWidth = 2;
  c.strokeRect(X - 2, Y - 26, 68, 30);
  c.fillStyle = '#2e2216';
  c.font = 'bold 9px "Pixelify Sans", monospace';
  c.textAlign = 'center';
  c.fillText('UMFRAGE', X + 32, Y - 14);
  c.font = 'bold 7px "Pixelify Sans", monospace';
  c.fillText('Was fehlt noch?', X + 32, Y - 4);
  // kleine Glühbirne, die blinkt
  const p = 0.5 + 0.5 * Math.sin(now * 3);
  c.fillStyle = `rgba(255,240,150,${0.35 * p})`;
  c.beginPath();
  c.arc(X + 64, Y - 26, 8, 0, 7);
  c.fill();
  c.fillStyle = '#fff3a8';
  c.beginPath();
  c.arc(X + 64, Y - 26, 4, 0, 7);
  c.fill();
}
