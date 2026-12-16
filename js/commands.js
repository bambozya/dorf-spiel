// ================= Befehle =================
// Der Knopf „Befehle“ öffnet ein Eingabefeld für Abkürzungen wie #Geheimraum, #Polarwelt, #Insel,
// .bet, *markierung und %Markt(Name). #disconnect hebt alle Befehle wieder auf.
// Die Liste der Befehle sieht nur der Admin.

let MARKALL = false;
// Wo man vor dem ersten Befehl war, der einen woandershin bringt (für #disconnect).
// Wird gelöscht, sobald man wieder draußen im Dorf ist (siehe update in logic.js).
let CMDBACK = null;

function cmdRemember() {
  if (CMDBACK) return;
  CMDBACK = scene ? { x: scene.outX, y: scene.outY } : { x: player.x, y: player.y };
}

// #disconnect: Geist aus, Markierung aus, Fenster zu und zurück dorthin,
// wo man vor #Geheimraum, #Polarwelt oder .bet war.
function cmdDisconnect() {
  if (FIGHT.on) return toast('Mitten im Kampf geht das nicht.');
  const done = [];
  if (scene && CMDBACK) {
    if (player.sleep) wake();
    if (RIDE) RIDE = null;
    const b = CMDBACK;
    cmdLeave();
    player.x = b.x;
    player.y = b.y;
    player.face = 'down';
    player.ang = player.rang = Math.PI / 2;
    done.push('zurück an deinem alten Platz');
  }
  CMDBACK = null;
  if (MARKALL) {
    MARKALL = false;
    setView('normal');
    done.push('Markierung aus');
  }
  if (GHOST) {
    toggleGhost(true);
    done.push('kein Geist mehr');
  }
  closeModal();
  toast(
    done.length ? `<b>Alle Befehle aufgehoben:</b> ${done.join(', ')}.` : 'Es ist gerade kein Befehl aktiv.',
    4000,
  );
}

function cmdFree() {
  if (FIGHT.on) return 'Mitten im Kampf geht das nicht.';
  if (typeof RIDE !== 'undefined' && RIDE) return 'Warte, bis die Fahrt vorbei ist.';
  if (RACE.car >= 0 && RACE.state !== 'idle') return 'Mitten im Rennen geht das nicht.';
  if (player.sleep) return 'Du schläfst gerade.';
  if (player.mount) return 'Steig erst vom Pferd ab.';
  if (player.carry) return 'Leg erst ab, was du trägst.';
  return null;
}

function cmdLeave() {
  if (RACE.car >= 0) {
    RACE.car = -1;
    RACE.ready = false;
    RACE.opp = null;
    $('racebar').hidden = true;
  }
  if (scene) {
    if (carry) cancelCarry();
    setBuild(false);
    closeTV();
  }
  player.sit = null;
  player.work = null;
  scene = null;
  closeModal();
}

function myHomeHouse() {
  if (!LOCKDB) return HOUSES.find((h) => h.n === state.homeHouse) || HOUSES[0];
  const mine = myHouses().filter((n) => hasHouseKey(n));
  return mine.length
    ? HOUSES.find((h) => h.n === (mine.includes(state.homeHouse) ? state.homeHouse : mine[0]))
    : null;
}

function cmdBed() {
  const h = myHomeHouse();
  if (!h) return toast('Du hast noch kein eigenes Haus. Such dir zuerst ein freies Haus aus.', 4000);
  cmdLeave();
  enterHouse(h);
  const m = buildInterior(h, 1);
  scene.floor = 1;
  scene.map = m;
  const bed = m.objs.find((o) => o.k === 'bed');
  if (bed) {
    player.x = bed.ix;
    player.y = bed.iy;
  } else {
    player.x = 10.5;
    player.y = 7;
  }
  player.face = 'left';
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  if (bed && state.t >= 13 / 24) goSleep(bed);
  else
    toast(
      `Du stehst an deinem Bett in <b>Haus ${h.n}</b>.${bed ? ' Ab 19 Uhr kannst du dich hinlegen.' : ''}`,
      3500,
    );
}

function cmdPortal() {
  cmdLeave();
  enterPortalRoom();
  const pad = scene && scene.map.objs.find((o) => o.k === 'codepad');
  if (pad) {
    player.x = pad.ix;
    player.y = pad.iy;
  }
  askPortalCode();
}

function cmdMark() {
  if (scene && scene.nomap) return toast('Hier gibt es keine Karte.');
  MARKALL = true;
  setView('map');
  const n = others.size,
    away = [...others.values()]
      .filter((o) => o.sc !== 'out' && !/^h[1-9]\d*f/.test(o.sc || ''))
      .map((o) => esc((o.nm || 'Jemand').slice(0, 14)));
  toast(
    n
      ? `<b>${n} ${n === 1 ? 'Spieler ist' : 'Spieler sind'} online</b> und auf der Karte markiert.${away.length ? ' Nicht auf der Karte: ' + away.join(', ') + ' (an einem Ort ohne Karte).' : ''}`
      : 'Gerade ist niemand sonst online.',
    5000,
  );
}

function cmdMarket(name) {
  if (!PSDB) return toast('Die Stände gibt es nur im Online-Spiel.');
  if (!psReady) return toast('Einen Moment, die Stände werden noch geladen …');
  if (!name) {
    let i = psMine(0);
    if (i < 0) i = psMine(1);
    if (i < 0)
      return toast(
        'Du hast noch keinen eigenen Stand. Übernimm zuerst einen freien Stand auf dem Dorfplatz oder im Marktdorf.',
        4500,
      );
    closeModal();
    return psAct(i);
  }
  const q = name
      .toLowerCase()
      .replace(/[’']s?\s*stand$/, '')
      .replace(/\s*stand$/, '')
      .trim(),
    L = [];
  for (let i = 0; i < PSTALLS.length; i++) {
    const d = psOf(i);
    if (d && d.by) L.push([i, d.by.toLowerCase()]);
  }
  const hit =
    L.find((x) => x[1] === q) || L.find((x) => x[1].startsWith(q)) || L.find((x) => x[1].includes(q));
  if (!hit) return toast(`Keinen Stand von „${esc(name)}“ gefunden.`);
  closeModal();
  psAct(hit[0]);
}

function runCommand(raw) {
  const t = (raw || '').trim();
  let l = t.toLowerCase().replace(/\s+/g, ' ');
  if (l === '#nerviger geist' || l === '# nerviger geist') l = 'nerviger geist';
  if (!t) return;
  if (l === '#disconnect') return cmdDisconnect();
  const busy = l.startsWith('*markierung') || l === 'nerviger geist' ? null : cmdFree();
  if (busy) return toast(busy);
  if (l === '#geheimraum') return (closeModal(), cmdRemember(), cmdPortal());
  if (l === 'nerviger geist') return (closeModal(), toggleGhost());
  if (l === '#polarwelt') return (closeModal(), cmdRemember(), cmdLeave(), enterPolar());
  if (l === '#insel') return (closeModal(), cmdRemember(), cmdLeave(), enterIsland());
  if (l === '.bet' || l === '.bett') return (closeModal(), cmdRemember(), cmdBed());
  if (l === '*markierung') return (closeModal(), cmdMark());
  const m = t.match(/^%\s*markt\s*(?:\(\s*(.*?)\s*\)|\s+(.+))?\s*$/i);
  if (m) return cmdMarket((m[1] || m[2] || '').trim());
  toast(`Den Befehl „${esc(t)}“ gibt es nicht.`);
}

function openCommands() {
  const names = [];
  for (let i = 0; i < PSTALLS.length; i++) {
    const d = psOf && PSDB ? psOf(i) : null;
    if (d && d.by && !names.includes(d.by)) names.push(d.by);
  }
  openModal(`<h2>Befehle</h2><div class="codebox"><input id="cmdin" autocomplete="off" maxlength="40" placeholder="Befehl eingeben"><button class="go" id="cmdok">Los</button><button id="cls">Schließen</button></div>
  ${isAdmin ? `<dl class="cmdl"><dt>#Geheimraum</dt><dd>Direkt zum Portal, dann nur noch den Code eingeben.</dd><dt>#Polarwelt</dt><dd>Direkt in die Polarwelt.</dd><dt>#Insel</dt><dd>Direkt auf die Glücksinsel (sonst: fünfmal in 10 Sekunden in die Scheune und wieder raus).</dd><dt>.bet</dt><dd>Direkt an dein Bett in deinem Haus.</dd><dt>*markierung</dt><dd>Karte öffnen, alle Online-Spieler groß mit Namen markiert.</dd><dt>%Markt</dt><dd>Deinen eigenen Stand öffnen und Angebote auslegen.</dd><dt>%Markt(Name)</dt><dd>Den Stand dieser Person besuchen und tauschen.${names.length ? ' Stände: ' + names.map((n) => '<b>' + esc(n) + '</b>').join(', ') + '.' : ''}</dd><dt>#nerviger Geist</dt><dd>Unsichtbar werden und durch Wände schweben. Mit N schlägst du mit dem Geisterschwert zu. Nochmal eingeben, dann bist du wieder sichtbar.</dd><dt>#disconnect</dt><dd>Alle Befehle aufheben: kein Geist mehr, Markierung aus und zurück dorthin, wo du vor dem Befehl warst.</dd></dl>` : ''}`);
  const ci = $('cmdin');
  setTimeout(() => {
    try {
      ci.focus();
    } catch (e) {}
  }, 30);
  $('cls').onclick = closeModal;
  $('cmdok').onclick = () => runCommand(ci.value);
  ci.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      runCommand(ci.value);
    } else if (e.key === 'Escape') closeModal();
  };
  sheet.querySelectorAll('.cmdl dt').forEach((dt) => {
    dt.onclick = () => {
      ci.value = dt.textContent.replace('(Name)', '()');
      ci.focus();
      if (!ci.value.endsWith('()')) return;
      ci.setSelectionRange(ci.value.length - 1, ci.value.length - 1);
    };
  });
}
