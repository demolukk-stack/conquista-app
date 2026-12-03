/* ===================== CONFIGURACIÓN =====================
   Dejá SUPABASE_URL vacío para jugar en MODO DEMO (todo queda en el celular,
   con un rival simulado). Con URL y clave, juega online en el Supabase de Linkshop. */
window.CUADRAS_CONFIG = {
  SUPABASE_URL: 'https://imuifiorbfyhbgziclqh.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_kKwL2IqzF68-LL1yW4s1eA_f9EmS5mT',
  SHOP_URL: 'https://www.linkshop.com.ar',
  APK_URL: 'https://github.com/demolukk-stack/conquista-app/releases/latest/download/conquista.apk', // descarga de la app (GitHub Releases)
  WEB_URL: 'https://www.linkshop.com.ar/conquista',
  PRODUCT_URL: 'https://www.linkshop.com.ar/', // link de cada producto; podés usar {store} y {id}, ej: '/{store}?p={id}'
  AD_STORES: ['urbanvibe', 'padel'],           // tiendas que se publicitan en el juego
  AD_CATEGORIES: { urbanvibe: ['deportivo'] }, // filtro opcional de categorías por tienda
  DEFAULT_CENTER: [-27.4514, -58.9867],        // donde abre el mapa si no hay GPS
  COUPON_COINS: 100,   // monedas para un 10 % de descuento (25 km como mínimo)
  CLAIM_COVER: 0.7,    // % de la cuadra que hay que recorrer para conquistarla
  MAX_SPEED_KMH: 15,   // más rápido que esto no cuenta (bici, auto, colectivo)
  ALLOW_SIM: false     // en modo online, permitir "simular caminata" (solo para pruebas)
};

/* Diagnóstico: si algo falla, se muestra en pantalla y queda en el registro (Perfil → Diagnóstico) */
window.__CQ_LOG = [];
(function () {
  var imgShown = false;
  function log(m) { window.__CQ_LOG.push(new Date().toLocaleTimeString('es-AR') + ' ' + m); if (window.__CQ_LOG.length > 80) window.__CQ_LOG.shift(); }
  function show(m) { log(m); var el = document.getElementById('st'); if (el) { el.hidden = false; el.textContent = '⚠ ' + m; } }
  window.__CQ_LOGF = log;
  window.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t !== window && (t.tagName === 'IMG' || t.tagName === 'SCRIPT' || t.tagName === 'LINK')) {
      var src = t.src || t.href || '?';
      if (t.tagName === 'IMG') { log('No cargó imagen: ' + src); if (!imgShown && /tile|basemaps/.test(src)) { imgShown = true; show('No cargan los mapas (' + src.split('/')[2] + ')'); } }
      else show('No cargó ' + src.split('/').pop());
      return;
    }
    show('Error: ' + (e.message || '?') + (e.filename ? ' (' + e.filename.split('/').pop() + ':' + e.lineno + ')' : ''));
  }, true);
  window.addEventListener('unhandledrejection', function (e) { var r = e.reason; show('Falla: ' + ((r && r.message) || r)); });
})();
