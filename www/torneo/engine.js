/* Motor del torneo de pádel por rotación de canchas — Linkshop
   Reglas:
   - Arrancan las primeras parejas en orden de inscripción (1 vs 2, 3 vs 4...).
   - Cada pareja juega 1 partido y sale: al terminar, las dos van al final de la cola,
     la ganadora primero y la perdedora detrás (prioridad por victoria).
   - A la cancha libre entran las dos primeras de la cola. Si ya se enfrentaron, la primera
     juega con la siguiente de la cola que no haya enfrentado, y la salteada sigue esperando.
   - Dos parejas nunca se enfrentan dos veces.
*/
(function (global) {
  'use strict';

  function freshData() {
    return { nCourts: 4, hours: null, teams: [], nextId: 1, startTime: null, endTime: null, courts: [], queue: [], matches: [], sortBy: 'pct' };
  }

  /* ---------- Resultado de un partido ---------- */
  function winnerOf(m) {
    if (m.sa == null || m.sb == null) return null;
    if (m.sa !== m.sb) return m.sa > m.sb ? 'a' : 'b';
    if (m.ta != null && m.tb != null && m.ta !== m.tb) return m.ta > m.tb ? 'a' : 'b';
    return null;
  }
  function isTie(m) { return m.sa != null && m.sb != null && m.sa === m.sb; }
  function games(m) {
    var w = winnerOf(m);
    return isTie(m) ? [m.sa + (w === 'a' ? 1 : 0), m.sb + (w === 'b' ? 1 : 0)] : [m.sa, m.sb];
  }
  function resultText(m) {
    var g = games(m);
    return isTie(m) ? g[0] + '-' + g[1] + ' (TB ' + m.ta + '-' + m.tb + ')' : g[0] + '-' + g[1];
  }

  /* ---------- Utilidades ---------- */
  function team(D, id) { for (var i = 0; i < D.teams.length; i++) if (D.teams[i].id === id) return D.teams[i]; return null; }
  function tname(D, id) { var t = team(D, id); return t ? t.p1 + ' / ' + t.p2 : '?'; }
  function tnum(D, id) { for (var i = 0; i < D.teams.length; i++) if (D.teams[i].id === id) return i + 1; return 0; }
  function faced(D, x, y) {
    return D.matches.some(function (m) { return (m.a === x && m.b === y) || (m.a === y && m.b === x); });
  }
  function playedCount(D, id) { return D.matches.filter(function (m) { return m.a === id || m.b === id; }).length; }
  function emptyCourt() { return { a: null, b: null, sa: null, sb: null, ta: null, tb: null, since: null }; }
  function startMatch(c) { c.sa = c.sb = c.ta = c.tb = null; c.since = Date.now(); }

  function findFreshPair(D) {
    for (var i = 0; i < D.queue.length; i++)
      for (var j = i + 1; j < D.queue.length; j++)
        if (!faced(D, D.queue[i], D.queue[j])) return [D.queue[i], D.queue[j]];
    return null;
  }

  /* Completa las canchas libres desde la cola. Devuelve avisos para mostrar. */
  function fill(D) {
    var log = [];
    for (var guard = 0; guard < 50; guard++) {
      var changed = false;
      D.courts.forEach(function (c, ci) {
        if (c.a && c.b) return;
        if (!c.a && c.b) { c.a = c.b; c.b = null; }
        if (c.a) {
          var stay = c.a.id;
          var i = D.queue.findIndex(function (q) { return !faced(D, stay, q); });
          if (i >= 0) {
            if (i > 0) log.push(tname(D, D.queue[0]) + ' ya jugó contra ' + tname(D, stay) + ': entra ' + tname(D, D.queue[i]) + ' en la cancha ' + (ci + 1));
            c.b = { id: D.queue.splice(i, 1)[0], stint: 0 };
            startMatch(c); changed = true;
          } else if (findFreshPair(D)) {
            log.push(tname(D, stay) + ' ya enfrentó a todos los de la cola: vuelve a esperar y la cancha ' + (ci + 1) + ' se arma con otras dos');
            D.queue.push(stay); c.a = null; changed = true;
          }
        }
        if (!c.a && !c.b) {
          var p = findFreshPair(D);
          if (p) {
            D.queue = D.queue.filter(function (q) { return q !== p[0] && q !== p[1]; });
            c.a = { id: p[0], stint: 0 }; c.b = { id: p[1], stint: 0 };
            startMatch(c); changed = true;
          }
        }
      });
      if (!changed) break;
    }
    return log;
  }

  function start(D) {
    D.startTime = Date.now(); D.endTime = null; D.matches = [];
    D.courts = []; for (var i = 0; i < D.nCourts; i++) D.courts.push(emptyCourt());
    D.queue = D.teams.filter(function (t) { return !t.out; }).map(function (t) { return t.id; });
    D.courts.forEach(function (c) {
      if (D.queue.length >= 2) { c.a = { id: D.queue.shift(), stint: 0 }; c.b = { id: D.queue.shift(), stint: 0 }; startMatch(c); }
    });
  }

  /* Cierra el partido de la cancha ci y rota. Devuelve {ok, msg} */
  function finish(D, ci) {
    var c = D.courts[ci];
    if (!c || !c.a || !c.b) return { ok: false, msg: 'No hay partido en esa cancha' };
    var w = winnerOf(c);
    if (!w) return { ok: false, msg: isTie(c) ? 'Cargá el tiebreak para definir el ganador' : 'Cargá el resultado del partido' };
    var tie = isTie(c);
    D.matches.push({ court: ci + 1, a: c.a.id, b: c.b.id, sa: c.sa, sb: c.sb, ta: tie ? c.ta : null, tb: tie ? c.tb : null, start: c.since, end: Date.now() });
    var win = w === 'a' ? c.a : c.b, lose = w === 'a' ? c.b : c.a;
    // salen las dos: la ganadora queda por delante de la perdedora en la cola
    D.queue.push(win.id, lose.id);
    D.courts[ci] = emptyCourt();
    var before = D.queue.slice();
    var log = fill(D);
    var nc = D.courts[ci];
    var msg = tname(D, win.id) + ' ganó en la cancha ' + (ci + 1) + '. Las dos parejas van a la cola';
    if (nc.a && nc.b) {
      msg += '. Entran ' + tname(D, nc.a.id) + ' y ' + tname(D, nc.b.id);
      var skipped = before.slice(before.indexOf(nc.a.id) + 1, before.indexOf(nc.b.id));
      if (skipped.length) msg += ' (' + skipped.map(function (id) { return tname(D, id); }).join(', ') + ' ya había jugado contra ' + tname(D, nc.a.id) + ' y sigue esperando)';
    } else msg += '. La cancha ' + (ci + 1) + ' queda libre: no hay dos parejas en la cola que no se hayan enfrentado';
    return { ok: true, msg: msg, long: log.length > 0 };
  }

  /* ---------- Parejas ---------- */
  function splitPair(line) {
    var parts = line.split(/\s*\/\s*|\s+y\s+|\s+-\s+|\s*,\s*|\s*&\s*|\t/i).filter(Boolean);
    return parts.length === 2 ? parts : null;
  }
  function addTeam(D, p1, p2, started) {
    p1 = (p1 || '').trim().slice(0, 40); p2 = (p2 || '').trim().slice(0, 40);
    if (!p1 || !p2) return 'incompleta';
    var names = [];
    D.teams.forEach(function (t) { if (!t.out) { names.push(t.p1.toLowerCase(), t.p2.toLowerCase()); } });
    if (names.indexOf(p1.toLowerCase()) >= 0 || names.indexOf(p2.toLowerCase()) >= 0 || p1.toLowerCase() === p2.toLowerCase()) return 'repetido';
    var t = { id: D.nextId++, p1: p1, p2: p2 };
    D.teams.push(t);
    if (started) { D.queue.push(t.id); fill(D); }
    return 'ok';
  }
  function retireTeam(D, id) {
    var t = team(D, id); if (!t) return;
    t.out = true;
    D.queue = D.queue.filter(function (q) { return q !== id; });
    fill(D);
  }

  /* ---------- Posiciones ---------- */
  function standings(D, sortBy) {
    var T = {};
    D.teams.forEach(function (t) { T[t.id] = { id: t.id, name: t.p1 + ' / ' + t.p2, out: !!t.out, pj: 0, g: 0, p: 0, gf: 0, gc: 0 }; });
    D.matches.forEach(function (m) {
      if (!T[m.a] || !T[m.b]) return;
      var w = winnerOf(m) === 'a' ? m.a : m.b, l = w === m.a ? m.b : m.a;
      var g = games(m);
      T[m.a].pj++; T[m.a].gf += g[0]; T[m.a].gc += g[1];
      T[m.b].pj++; T[m.b].gf += g[1]; T[m.b].gc += g[0];
      T[w].g++; T[l].p++;
    });
    var rows = Object.keys(T).map(function (k) { return T[k]; });
    rows.forEach(function (t) { t.pts = t.g; t.dif = t.gf - t.gc; t.pct = t.pj ? t.g / t.pj : -1; });
    var byPct = function (a, b) { return b.pct - a.pct || b.pj - a.pj || b.dif - a.dif || b.gf - a.gf || a.name.localeCompare(b.name); };
    var byPts = function (a, b) { return b.pts - a.pts || b.pct - a.pct || b.dif - a.dif || b.gf - a.gf || a.name.localeCompare(b.name); };
    return rows.sort(sortBy === 'pts' ? byPts : byPct);
  }
  function pctTxt(t) { return t.pj ? Math.round(t.pct * 100) + '%' : '–'; }

  /* ---------- Formatos ---------- */
  function fmt(ms) {
    var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(x).padStart(2, '0');
  }
  function hhmm(t) { return new Date(t).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function ruleText(D, c) {
    if (!c.a || !c.b) return '';
    return 'Al terminar salen las dos parejas: la ganadora va a la cola delante de la perdedora.';
  }

  global.PE = {
    freshData: freshData, winnerOf: winnerOf, isTie: isTie, games: games, resultText: resultText,
    team: team, tname: tname, tnum: tnum, faced: faced, playedCount: playedCount,
    fill: fill, start: start, finish: finish, splitPair: splitPair, addTeam: addTeam, retireTeam: retireTeam,
    standings: standings, pctTxt: pctTxt, fmt: fmt, hhmm: hhmm, esc: esc, ruleText: ruleText
  };
})(typeof window !== 'undefined' ? window : globalThis);
