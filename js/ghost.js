// ================= Nerviger Geist =================
// Befehl „nerviger geist“: unsichtbar, durch Wände schweben, mit dem Geisterschwert (N)
// andere Spieler zu ihrem Haus zurückschicken.

let GHOST = false,
  GHOSTSW = -1,
  GHOSTSEQ = 0,
  GHOSTLAST = null,
  GHOSTT = 0;

function toggleGhost(quiet) {
  if (!GHOST && (FLY.on || ISL.drive || VCAR.drive))
    return toast(FLY.on ? 'Im Flugzeug kannst du kein Geist werden.' : 'Steig zuerst aus dem Auto aus.');
  GHOST = !GHOST;
  if (GHOST) {
    if (player.mount) dismount();
    player.sit = null;
    if (player.sleep) wake();
    toast(
      '<b>Buuuh!</b> Du bist jetzt ein <b>nerviger Geist</b>. Niemand kann dich sehen, und du schwebst durch Wände und Häuser. Mit <b>N</b> schlägst du mit dem Geisterschwert zu: ein Schlag, und der Spieler landet bei seinem Haus.',
      6500,
    );
  } else {
    if (blocked(player.x, player.y)) {
      outer: for (let r = 0.3; r < 8; r += 0.3)
        for (let a = 0; a < 6.28; a += 0.3) {
          const nx = player.x + Math.cos(a) * r,
            ny = player.y + Math.sin(a) * r;
          if (!blocked(nx, ny)) {
            player.x = nx;
            player.y = ny;
            break outer;
          }
        }
    }
    if (!quiet) toast('Du bist wieder ein Mensch.');
  }
}

function ghostSwing() {
  if (GHOSTSW >= 0) return;
  GHOSTSW = 0;
  const sid = sceneId(),
    fa = player.rang;
  let best = null,
    bd = 9;
  for (const [k, o] of others) {
    if (o.sc !== sid) continue;
    const dx = o.x - player.x,
      dy = o.y - player.y,
      d = Math.hypot(dx, dy);
    if (d > 2.1) continue;
    if (d > 0.3 && (dx * Math.cos(fa) + dy * Math.sin(fa)) / d < 0.1) continue;
    if (d < bd) {
      bd = d;
      best = [k, o];
    }
  }
  if (!best) return;
  GHOSTSEQ++;
  GHOSTLAST = [GHOSTSEQ, best[0]];
  GHOSTT = now;
  float(best[1].x, best[1].y - 1.6, 'Buuuh! Erwischt!', '#d9f0ff');
  chips(best[1].x, best[1].y - 0.6, 14, ['#ffffff', '#d9f0ff', '#b8c4ff'], 20);
}

function ghostTick(dt) {
  if (GHOSTSW >= 0) {
    GHOSTSW += dt;
    if (GHOSTSW > 0.35) GHOSTSW = -1;
  }
}

function ghostIncoming(o, pr) {
  const g = pr.gk;
  const ok = Array.isArray(g) && g.length === 2 && typeof g[0] === 'number';
  // Beim ersten Blick auf einen Spieler keinen alten Treffer nachholen; ohne Treffer zählt 0,
  // damit sein allererster Treffer (Nummer 1) bei uns ankommt.
  if (o._gk === undefined) {
    o._gk = ok ? g[0] : 0;
    return;
  }
  if (!ok || g[0] === o._gk) return;
  o._gk = g[0];
  if (!MYPEER || g[1] !== MYPEER) return;
  ghostKilled();
}

function ghostKilled(by) {
  if (FIGHT.on) return;
  if (RACE.car >= 0 && RACE.state !== 'idle') {
    RACE.state = 'done';
    RACE.t = 0.1;
  }
  if (player.sleep) wake();
  player.sit = null;
  player.work = null;
  if (player.mount) dismount();
  cmdLeave();
  const h = myHomeHouse();
  if (h) {
    player.x = h.x + 3;
    player.y = h.y + h.h + 0.6;
  } else {
    player.x = WELL.x + 1;
    player.y = WELL.y + 2.6;
  }
  player.face = 'down';
  player.ang = player.rang = Math.PI / 2;
  toast(
    `<b>Buuuh!</b> Ein unsichtbarer Geist hat dich erwischt. Du bist zurück ${h ? 'bei deinem Haus' : 'am Brunnen'}.`,
    5000,
  );
}

function drawGhost(c, x, y, ang, sw) {
  c.save();
  c.globalAlpha = 0.4;
  drawGhost0(c, x, y, ang, sw);
  c.restore();
}

function drawGhost0(c, x, y, ang, sw) {
  const bob = Math.sin(now * 3 + x * 0.01) * 4,
    Y = y - 10 - bob,
    dx = Math.cos(ang) * 3,
    dy = Math.sin(ang) * 1.5;
  c.fillStyle = 'rgba(0,0,0,.12)';
  c.beginPath();
  c.ellipse(x, y + 2, 10, 4, 0, 0, 7);
  c.fill();
  const side = Math.cos(ang) >= 0 ? 1 : -1;
  if (Math.sin(ang) < -0.3) drawGhostSword(c, x + side * 12, Y - 10, side, sw);
  c.save();
  c.globalAlpha *= 0.82;
  const g = c.createLinearGradient(x, Y - 34, x, Y + 4);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#d6e4ff');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - 13, Y);
  c.lineTo(x - 13, Y - 20);
  c.arc(x, Y - 20, 13, Math.PI, 0);
  c.lineTo(x + 13, Y);
  for (let k = 0; k < 4; k++) {
    const xx = x + 13 - k * 6.5,
      w = Math.sin(now * 6 + k) * 2;
    c.quadraticCurveTo(xx - 3.25, Y + 6 + w, xx - 6.5, Y);
  }
  c.closePath();
  c.fill();
  c.globalAlpha /= 0.82;
  c.fillStyle = '#1d1d2b';
  c.beginPath();
  c.ellipse(x - 4.5 + dx, Y - 22 + dy, 2.4, 3.4, 0, 0, 7);
  c.ellipse(x + 4.5 + dx, Y - 22 + dy, 2.4, 3.4, 0, 0, 7);
  c.fill();
  c.beginPath();
  c.ellipse(x + dx, Y - 13 + dy, 3, 3.6 + Math.sin(now * 4) * 0.8, 0, 0, 7);
  c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(x - 5 + dx, Y - 23.5 + dy, 0.9, 0, 7);
  c.arc(x + 4 + dx, Y - 23.5 + dy, 0.9, 0, 7);
  c.fill();
  c.restore();
  if (!(Math.sin(ang) < -0.3)) drawGhostSword(c, x + side * 12, Y - 10, side, sw);
}

function drawGhostSword(c, x, y, side, sw) {
  c.save();
  c.translate(x, y);
  c.scale(side, 1);
  c.rotate(sw ? -1.1 + Math.min(1, (GHOSTSW >= 0 ? GHOSTSW : 0) / 0.2) * 2.2 : -0.5);
  c.fillStyle = '#d9e6f2';
  c.beginPath();
  c.moveTo(-1.6, -2);
  c.lineTo(-1.6, -24);
  c.lineTo(0, -28);
  c.lineTo(1.6, -24);
  c.lineTo(1.6, -2);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(120,160,255,.5)';
  c.fillRect(-0.5, -24, 1, 22);
  c.fillStyle = '#8a5cd6';
  c.fillRect(-6, -2, 12, 3);
  c.fillStyle = '#3b2a4a';
  c.fillRect(-1.3, 1, 2.6, 6);
  c.restore();
}

function sprGhost3D(sw) {
  return mkSpr(
    'ghost3d' + (sw ? 1 : 0),
    44,
    60,
    (c) => {
      const sv = now;
      now = 0;
      drawGhost(c, 22, 56, Math.PI / 2, sw);
      now = sv;
    },
    3,
    58,
  );
}
