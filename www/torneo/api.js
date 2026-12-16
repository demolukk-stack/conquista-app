/* Conexión con Supabase de Linkshop (misma base y clave pública que usa la tienda) */
(function (global) {
  'use strict';
  var URL = 'https://imuifiorbfyhbgziclqh.supabase.co';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImltdWlmaW9yYmZ5aGJnemljbHFoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY1MDA2MjksImV4cCI6MjEwMjA3NjYyOX0.-9siIB4-XqDRW0ec5OqrnHm3Gcq9ADRFG_4lNnM6eAA';

  function rpc(name, params) {
    return fetch(URL + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: { 'apikey': ANON, 'Authorization': 'Bearer ' + ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify(params || {})
    }).then(function (r) {
      return r.text().then(function (txt) {
        var body = null;
        try { body = txt ? JSON.parse(txt) : null; } catch (e) { body = txt; }
        if (!r.ok) {
          var msg = (body && body.message) || ('Error ' + r.status);
          var err = new Error(msg);
          err.conflict = /CONFLICTO/.test(msg);
          err.auth = /Clave de admin/.test(msg);
          err.missing = r.status === 404 || /Could not find the function/.test(msg);
          throw err;
        }
        return body;
      });
    }, function () {
      var err = new Error('Sin conexión. Revisá internet y probá de nuevo.');
      err.offline = true;
      throw err;
    });
  }
  global.PAPI = { rpc: rpc };
})(window);
