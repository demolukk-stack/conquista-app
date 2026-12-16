/* Página pública del torneo — linkshop.com.ar/torneo  (?id=<torneo> para uno puntual, ?tv=1 para pantalla grande) */
(function () {
  'use strict';
  var jug = function (n) { return n + (n === 1 ? ' jugado' : ' jugados'); };
  var $ = function (id) { return document.getElementById(id); };
  var esc = PE.esc, fmt = PE.fmt, hhmm = PE.hhmm;
  var params = new URLSearchParams(location.search);
  var ID = params.get('id');
  var TV = params.get('tv') === '1';
  if (TV) document.body.classList.add('tv');
  if (ID && !/^[0-9a-f-]{36}$/i.test(ID)) ID = null;

  var R = null, D = null, skew = 0, lastVersion = -1, tab = 'juego', tvTimer = null;
  var STATUS = { live: 'En juego', finished: 'Finalizado' };
  var tname = function (id) { return PE.tname(D, id); };
  var tnum = function (id) { return PE.tnum(D, id); };
  var now = function () { return Date.now() + skew; };

  function show(t) {
    tab = t;
    ['juego', 'tabla', 'hist'].forEach(function (v) { $('v-' + v).hidden = !D || v !== t; });
    document.querySelectorAll('#tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === t); });
  }
  $('tabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]'); if (!b) return;
    if (tvTimer) { clearInterval(tvTimer); tvTimer = null; }
    show(b.dataset.tab);
  });

  function load() {
    return PAPI.rpc('get_padel_public', ID ? { p_id: ID } : {}).then(function (r) {
      if (!r) { R = D = null; renderNone(); return; }
      if (r.server_now) skew = new Date(r.server_now).getTime() - Date.now();
      R = r; D = Object.assign(PE.freshData(), r.data || {});
      if (r.version !== lastVersion) { lastVersion = r.version; render(); }
      $('updated').textContent = 'Actualizado ' + new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }).catch(function () {
      $('updated').textContent = 'Sin conexión, reintentando…';
    });
  }

  function renderNone() {
    $('none').hidden = false; $('tabs').hidden = true; $('clock').hidden = true;
    ['juego', 'tabla', 'hist'].forEach(function (v) { $('v-' + v).hidden = true; });
    $('title').textContent = 'Torneo de Pádel'; $('subtitle').textContent = 'Linkshop';
  }

  function render() {
    $('none').hidden = true; $('tabs').hidden = false;
    $('title').textContent = R.name || 'Torneo de Pádel';
    var nT = D.teams.filter(function (t) { return !t.out; }).length;
    $('subtitle').innerHTML = (R.status === 'live' ? '<span class="live-dot"></span>En vivo' : 'Finalizado') + ' · ' + D.nCourts + ' canchas · ' + nT + ' parejas';
    if (R.status === 'finished' && tab === 'juego' && !tvTimer) tab = 'tabla';
    renderLive(); renderTable(); renderHist(); show(tab); tick();
  }

  function sidePub(c, s) {
    var slot = c[s], w = PE.winnerOf(c), sc = c['s' + s];
    return '<div class="side pub ' + (w === s ? 'win' : '') + '"><div class="nm"><span class="num">' + tnum(slot.id) + '</span><span>' + esc(tname(slot.id)) +
      '<small>partido ' + (PE.playedCount(D, slot.id) + 1) + ' en el torneo</small></span></div>' +
      '<div class="sc">' + (sc == null ? '' : sc) + '</div></div>';
  }
  function renderLive() {
    var fin = R.status === 'finished';
    $('courts').innerHTML = fin ? '<div class="card empty" style="grid-column:1/-1">El torneo terminó. Mirá la tabla final en “Posiciones”.</div>' :
      D.courts.map(function (c, ci) {
        if (!c.a && !c.b) return '<div class="court"><div class="court-h"><b>Cancha ' + (ci + 1) + '</b></div><div class="court-empty">Libre</div></div>';
        if (!c.b) return '<div class="court"><div class="court-h"><b>Cancha ' + (ci + 1) + '</b></div><div class="court-b"><div class="side pub"><div class="nm"><span class="num">' + tnum(c.a.id) + '</span><span>' + esc(tname(c.a.id)) + '<small>esperando rival</small></span></div></div></div></div>';
        var tie = PE.isTie(c) && c.ta != null && c.tb != null;
        return '<div class="court"><div class="court-h"><b>Cancha ' + (ci + 1) + '</b><span class="t" data-since="' + c.since + '">' + fmt(now() - c.since) + '</span></div><div class="court-b">' +
          sidePub(c, 'a') + '<div class="vs">VS</div>' + sidePub(c, 'b') +
          (tie ? '<div class="tbrow">Tiebreak ' + c.ta + ' – ' + c.tb + '</div>' : '') +
          '<div class="rule">' + esc(PE.ruleText(D, c)) + '</div></div></div>';
      }).join('');
    $('qCount').textContent = fin ? 0 : D.queue.length;
    $('queue').innerHTML = !fin && D.queue.length ? D.queue.map(function (id, i) {
      return '<div class="qitem ' + (i === 0 ? 'next' : '') + '"><span class="num">' + tnum(id) + '</span><div class="nm">' + esc(tname(id)) +
        '<small>' + jug(PE.playedCount(D, id)) + (i === 0 ? ' · próxima en entrar' : '') + '</small></div></div>';
    }).join('') : '<div class="muted">' + (fin ? 'Torneo finalizado.' : 'No hay parejas esperando.') + '</div>';
    var n = D.matches.length;
    $('liveInfo').textContent = n + ' partido' + (n === 1 ? '' : 's') + ' jugado' + (n === 1 ? '' : 's');
  }
  function renderTable() {
    var st = PE.standings(D, 'pct');
    $('standings').innerHTML = '<tr><th>#</th><th>Pareja</th><th>% Vict.</th><th>Pts</th><th>PJ</th><th class="hide-sm">G</th><th class="hide-sm">P</th><th>Dif</th><th class="hide-sm">GF</th><th class="hide-sm">GC</th></tr>' +
      st.map(function (t, i) {
        return '<tr' + (t.out ? ' style="opacity:.5"' : '') + '><td><span class="pos ' + (i < 3 && t.pj ? 'p' + (i + 1) : '') + '">' + (i + 1) + '</span></td><td><b>' + esc(t.name) + '</b></td>' +
          '<td class="main">' + PE.pctTxt(t) + (t.pj ? '<div class="bar"><div style="width:' + (t.pct * 100) + '%"></div></div>' : '') + '</td>' +
          '<td>' + t.pts + '</td><td>' + t.pj + '</td><td class="hide-sm">' + t.g + '</td><td class="hide-sm">' + t.p + '</td>' +
          '<td>' + (t.dif > 0 ? '+' : '') + t.dif + '</td><td class="hide-sm">' + t.gf + '</td><td class="hide-sm">' + t.gc + '</td></tr>';
      }).join('');
  }
  function renderHist() {
    $('hCount').textContent = D.matches.length;
    $('hist').innerHTML = D.matches.length ? D.matches.slice().reverse().map(function (m) {
      var w = PE.winnerOf(m);
      return '<div class="hrow"><span class="muted meta">' + hhmm(m.end) + '</span><span class="muted meta">Cancha ' + m.court + '</span>' +
        '<span class="r ' + (w === 'a' ? 'w' : '') + '">' + esc(tname(m.a)) + '</span><span class="res">' + PE.resultText(m) + '</span><span class="' + (w === 'b' ? 'w' : '') + '">' + esc(tname(m.b)) + '</span></div>';
    }).join('') : '<div class="muted">Todavía no terminó ningún partido.</div>';
  }
  function tick() {
    if (!D || !D.startTime) { $('clock').hidden = true; return; }
    $('clock').hidden = false;
    var end = R.status === 'finished' && D.endTime ? D.endTime : now();
    var el = end - D.startTime;
    if (D.hours && R.status === 'live') {
      var left = D.hours * 3600000 - el;
      $('clockMain').textContent = left > 0 ? fmt(left) : '+' + fmt(-left);
      $('clockSub').textContent = left > 0 ? 'para terminar' : 'tiempo cumplido';
    } else { $('clockMain').textContent = fmt(el); $('clockSub').textContent = R.status === 'finished' ? 'duración total' : 'desde las ' + hhmm(D.startTime); }
    if (R.status === 'live') document.querySelectorAll('[data-since]').forEach(function (x) { x.textContent = fmt(now() - +x.dataset.since); });
  }

  setInterval(tick, 1000);
  setInterval(function () { if (!document.hidden) load(); }, 10000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
  // Modo TV: alterna entre canchas y tabla cada 20 segundos
  if (TV) tvTimer = setInterval(function () { show(tab === 'juego' ? 'tabla' : 'juego'); }, 20000);
  load();
})();
