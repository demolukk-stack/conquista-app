{
const CFG = Object.assign({
  SUPABASE_URL:'', SUPABASE_ANON_KEY:'', DEFAULT_CENTER:[-27.4514,-58.9867],
  FETCH_RADIUS_M:700, SNAP_M:22, CLAIM_COVER:0.7, MIN_SEG_M:25, BIN_M:12,
  WALK_MAX_KMH:7.5, RUN_MAX_KMH:20, NOSENSOR_MAX_KMH:12, MIN_RUN_CADENCE:110, VEHICLE_KMH:22, MAX_ACC_M:35, MAX_GAP_S:20, STRIDE_M:0.75, PLACE_R:30,
  ALLOW_SIM:false, SIM_SPEED_MS:3.5, COUPON_COINS:100, WEB_PLAY:false
}, window.CUADRAS_CONFIG || {});
const DEMO = !CFG.SUPABASE_URL;
const CAP = window.Capacitor;
const NATIVE = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());   // dentro de la app de Android
const VIEW = !NATIVE && !CFG.WEB_PLAY;                                       // en la web: solo mirar
const BG = NATIVE ? CAP.registerPlugin('BackgroundGeolocation') : null;
const LN = NATIVE ? CAP.registerPlugin('LocalNotifications') : null;
const APP = NATIVE ? CAP.registerPlugin('App') : null;
const STEPS = NATIVE ? CAP.registerPlugin('Steps') : null;   // contador de pasos del celular (distingue trote de moto/auto)
const CHTTP = NATIVE ? CAP.registerPlugin('CapacitorHttp') : null;   // HTTP nativo: sigue andando con la app en segundo plano
const LOGF = m => { try{ window.__CQ_LOGF && window.__CQ_LOGF(m); }catch(e){} };
// Entrenamiento (iframe, mismo origen) programa acá el aviso de fin de descanso:
// es una notificación nativa, sale con el celular bloqueado y GloryFit u otra app del reloj la reenvía.
const ENT_NID = 7101;
let entChan = null;
window.__entRest = async (at, body) => {
  if(!LN) return false;
  try{
    let p = await LN.checkPermissions();
    if(p.display !== 'granted') p = await LN.requestPermissions();
    if(p.display !== 'granted') return false;
    entChan = entChan || LN.createChannel({id:'ent-rest', name:'Fin del descanso', description:'Avisa cuando termina el descanso entre series (también al reloj)', importance:5, visibility:1, vibration:true}).catch(()=>{});
    await entChan;
    try{ await LN.cancel({notifications:[{id:ENT_NID}]}); }catch(e){}
    await LN.schedule({notifications:[{id:ENT_NID, title:'¡DALE! 💪', body:String(body||'Terminó el descanso').slice(0,120), channelId:'ent-rest', autoCancel:true, schedule:{at:new Date(Math.max(Date.now()+1000, +at)), allowWhileIdle:true}}]});
    return true;
  }catch(e){ return false; }
};
window.__entRestCancel = () => { try{ LN && LN.cancel({notifications:[{id:ENT_NID}]}); }catch(e){} };
const APK_URL = CFG.APK_URL || '/conquista/conquista.apk';
const WEB_VERSION = '2026-12-16c';
const WEB_URL = CFG.WEB_URL || 'https://www.linkshop.com.ar/conquista';
const COLORS = ['#e6261f','#0a5cff','#ff8a00','#9b30ff','#00a3a3','#ff2d87','#2e7d32','#795548'];
const OVERPASS = ['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass.kumi.systems/api/interpreter'];
const HIGHWAYS = 'trunk|primary|secondary|tertiary|unclassified|residential|living_street|pedestrian';
const CHEST_NAMES = ['Cofre del Caminante','Fuente de Energía','Tótem del Barrio','Bandera Dorada','Estación Linkshop','Cofre del Corredor','Piedra del Esfuerzo','Baúl de la Vereda'];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtKm = m => (m/1000).toLocaleString('es-AR',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtN = n => Math.round(n).toLocaleString('es-AR');
const fmtS = n => n >= 10000 ? Math.round(n/1000).toLocaleString('es-AR') + 'k' : fmtN(n);
const safeColor = c => /^#[0-9a-f]{6}$/i.test(c||'') ? c : '#888888';
const today = () => new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}).format(new Date());

/* ---------- niveles y avatar ---------- */
const TITLES = ['Caminante','Paseador','Explorador','Andariego','Corredor urbano','Rastreador','Conquistador','Capitán del barrio','Señor de las cuadras','Leyenda'];
const CLASSES = {
  guerrero:{name:'Guerrero', tag:'Fuerza y escudo', aura:'#ffc400', skill:'Ejército fuerte: sus soldados tienen 2 niveles más',
    items:[null,'Vincha','Botas de cuero','Túnica','Escudo de madera','Espada','Casco','Armadura','Capa','Corona y escudo dorado']},
  mago:{name:'Mago', tag:'Magia y saber', aura:'#9b6bff', skill:'Revivir: una vez por día revive un soldado caído. Visión: ve el nivel de los defensores enemigos',
    items:[null,'Cinturón dorado','Botas','Túnica','Varita con estrella','Libro de hechizos','Sombrero de mago','Bastón con cristal','Capa estrellada','Aura mágica']},
  curador:{name:'Curador', tag:'Vida y naturaleza', aura:'#5fbf7a', skill:'Curar: sus soldados tienen una vida extra',
    items:[null,'Amuleto','Sandalias','Túnica blanca','Bolso de hierbas','Poción','Capucha','Bastón de hojas','Capa de hojas','Halo de luz']}
};
const levelOf = xp => Math.floor(Math.sqrt(Math.max(0, xp)/50)) + 1;
const xpFor = L => 50*(L-1)**2;
const titleOf = L => L <= 10 ? TITLES[L-1] : 'Leyenda nivel ' + L;
const itemsOf = av => (CLASSES[av && av.cls] || CLASSES.guerrero).items;
const itemAt = (av, L) => (av && CLASSES[av.cls] && L >= 2 && L <= 10) ? CLASSES[av.cls].items[L-1] : null;
const SKINS = ['#f2c9a0','#d9a273','#a86b45','#6b4329'];
const HAIRS = ['Corto','Largo','Rulos','Pelado','Rodete'];
function avatarSVG(av, color, L){
  // Avatar por capas (Bloque 3, rediseño). Lienzo -50 -20 100 144; piso en y≈118.
  av = av || {}; L = L || 1;
  const cls = CLASSES[av.cls] ? av.cls : null, has = n => !!cls && L >= n;
  const G = cls === 'guerrero', M = cls === 'mago', C = cls === 'curador';
  const c = safeColor(color), sk = SKINS[av.skin|0] || SKINS[0], hc = '#2a1d14', h = av.hair|0;
  const DK = o => `fill="#000" opacity="${o}"`;
  const helmet = G && has(7), hat = M && has(7), hood = C && has(7);
  const robe = M && has(4), tunicW = C && has(4), tunicG = G && has(4), armor = G && has(8);
  const SHIRT = 'M-15 47H15Q20 47 21.5 51.5L24.5 62H18V84H-18V62H-24.5L-21.5 51.5Q-20 47 -15 47Z';
  let s = `<svg viewBox="-50 -20 100 144" aria-hidden="true">`;
  // 1. auras de nivel 10
  if(has(10) && G) s += `<circle cx="0" cy="62" r="46" fill="#ffc400" opacity=".16"/><circle cx="0" cy="62" r="36" fill="#ffe27a" opacity=".22"/>`;
  if(has(10) && M) s += `<circle cx="0" cy="50" r="48" fill="#7a45c9" opacity=".22"/><circle cx="0" cy="50" r="37" fill="#8f5ae0" opacity=".25"/>`;
  if(has(10) && C) s += `<circle cx="0" cy="27" r="25" fill="#5fbf7a" opacity=".28"/><circle cx="0" cy="27" r="25" fill="none" stroke="#9be6a8" stroke-width="2" opacity=".5"/>`;
  s += `<ellipse cx="0" cy="119" rx="26" ry="4.2" fill="#000" opacity=".3"/>`;
  // 2. capas (detrás)
  if(G && has(9)) s += `<path d="M-16 47H16L29 113Q0 107 -29 113Z" fill="${c}"/><path d="M-16 47H16L29 113Q0 107 -29 113Z" ${DK(.3)}/>`;
  if(M && has(9)) s += `<path d="M-17 46H17L31 112H-31Z" fill="#2a2466"/><g fill="#8f7ae6"><circle cx="-24" cy="96" r="1"/><circle cx="25" cy="88" r="1"/><circle cx="-21" cy="76" r=".8"/><circle cx="22" cy="104" r=".9"/><circle cx="-27" cy="106" r=".8"/><path d="M-22 86l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8z"/><path d="M26 74l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z"/></g>`;
  if(C && has(9)) s += `<path d="M-17 46H17L29 106H-29Z" fill="#3f7a3a"/><g fill="#5a9a48">${[-26,-18,-10,-2,6,14,22].map(x => `<path d="M${x} 104q3 6 6 0q-3-2.5-6 0z"/>`).join('')}</g>`;
  // 3. pelo de atrás
  const noHair = helmet || hood;
  if(!noHair && h === 1) s += `<path d="M-17 26Q-18 9 0 9Q18 9 17 26V50Q12 52 9 46H-9Q-12 52 -17 50Z" fill="${hc}"/>`;
  if(!noHair && !hat && h === 2) s += [[-15,31],[-17,23],[-14,15],[-8,9.5],[0,7.5],[8,9.5],[14,15],[17,23],[15,31]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="5.6" fill="${hc}"/>`).join('');
  if(hood) s += `<path d="M-19.5 34Q-21.5 7 0 7Q21.5 7 19.5 34Q17.5 45 8 48L0 51L-8 48Q-17.5 45 -19.5 34Z" fill="#efe6c8"/><path d="M-14 36Q-15 18 0 17Q15 18 14 36Z" fill="#5a4436"/>`;
  // 4. bastones largos (detrás de la mano)
  const staffX = 24.5;
  if(M && has(8)) s += `<path d="M${staffX} 118V46" stroke="#a9d6ff" stroke-width="3" stroke-linecap="round"/><path d="M${staffX-0.7} 116V48" stroke="#e3f2ff" stroke-width=".8"/>`;
  if(C && has(8)) s += `<path d="M${staffX} 118Q22 100 25 86Q28 72 24 60Q21.5 50 27 41" fill="none" stroke="#7a5232" stroke-width="3.2" stroke-linecap="round"/><path d="M27 42q1-7 6-9q0 6-6 9zM26 46q-6-1-8-6q6 0 8 6zM28.5 50q5-3 9-1q-3 4-9 1z" fill="#5fae5a"/><path d="M27 42q1-7 6-9" fill="none" stroke="#4d8f48" stroke-width=".5"/>`;
  // 5. piernas y calzado
  const pants = robe ? c : tunicW ? c : '#45474d';
  s += `<rect x="-11" y="82" width="9.6" height="32" rx="2" fill="${pants}"/><rect x="1.4" y="82" width="9.6" height="32" rx="2" fill="${pants}"/><rect x="-11" y="80" width="22" height="9" fill="${pants}"/>`;
  if(robe || tunicW) s += `<rect x="-11" y="80" width="22" height="34" ${DK(.25)}/>`;
  if(C && has(3)){
    s += `<rect x="-13" y="111" width="11.5" height="5.5" rx="2.6" fill="${sk}"/><rect x="1.5" y="111" width="11.5" height="5.5" rx="2.6" fill="${sk}"/><path d="M-12.5 117H-2M2 117H12.5" stroke="#6e6e72" stroke-width="1.6" stroke-linecap="round"/><path d="M-10 111.5L-5 115.5M-4 111.5L-8 116M4 111.5L9 115.5M10 111.5L6 116" stroke="#7d7d82" stroke-width="1.3" stroke-linecap="round"/>`;
  }else if((G || M) && has(3)){
    const b = G ? '#7a4a2b' : '#9a7418', b2 = G ? '#8f5a35' : '#b08a22';
    s += `<path d="M-11.8 100H-1V117.5H-14Q-15 117.5 -14.6 115.6L-12.4 113Z" fill="${b}"/><path d="M1 100H11.8V113L14.6 115.6Q15 117.5 14 117.5H1Z" fill="${b}"/><rect x="-12.2" y="99" width="11.6" height="3" rx="1" fill="${b2}"/><rect x=".6" y="99" width="11.6" height="3" rx="1" fill="${b2}"/><path d="M-6 100V117.5M6 100V117.5" ${DK(0)}/>`;
  }else{
    s += `<rect x="-13" y="111.6" width="11.6" height="5.6" rx="2.6" fill="#2c2d31"/><rect x="1.4" y="111.6" width="11.6" height="5.6" rx="2.6" fill="#2c2d31"/>`;
  }
  // 6. torso
  if(robe){
    s += `<path d="M-15 47H15Q20 47 21.5 51.5L24.5 62H18L22 105H-22L-18 62H-24.5L-21.5 51.5Q-20 47 -15 47Z" fill="${c}"/><path d="M6 47H15Q20 47 21.5 51.5L24.5 62H18L22 105H9Z" ${DK(.12)}/><rect x="-1.8" y="48" width="3.6" height="57" fill="#f2b632"/><rect x="-22" y="101" width="44" height="4" fill="#f2b632"/><rect x="9" y="101" width="13" height="4" ${DK(.15)}/>`;
  }else{
    const shirt = tunicG ? c : tunicW ? '#f3f1ea' : '#8e9095';
    s += `<path d="${SHIRT}" fill="${shirt}"/><path d="M7 47H15Q20 47 21.5 51.5L24.5 62H18V84H5Q12 66 7 47Z" ${DK(.1)}/>`;
    if(!cls || L < 4) s += `<rect x="-6" y="58" width="12" height="8" fill="${c}"/>`;
    if(tunicG) s += `<path d="M-15 78H15L16 92H-16Z" fill="${c}"/><path d="M5 78H15L16 92H6Z" ${DK(.12)}/><rect x="-15.5" y="74" width="31" height="4.2" fill="#6b4226"/><rect x="-2.2" y="73.4" width="4.4" height="5.4" rx=".8" fill="none" stroke="#e0a21a" stroke-width="1.2"/>`;
    if(tunicW) s += `<path d="M-12.5 77H12.5L14 101H-14Z" fill="${c}"/><path d="M4 77H12.5L14 101H5Z" ${DK(.14)}/><rect x="-3" y="77" width="6" height="14" fill="#f3f1ea"/><rect x="-15" y="73.6" width="30" height="3.4" fill="#6b4226"/>`;
  }
  if(armor) s += `<path d="M-14 48H14Q16.5 60 12.5 73H-12.5Q-16.5 60 -14 48Z" fill="#aab2bb"/><path d="M-14 48H-4Q-6 60 -4 73H-12.5Q-16.5 60 -14 48Z" fill="#c3cad1"/><path d="M0 49V72M-12 60H12" stroke="#8a929c" stroke-width="1.2"/><circle cx="-6" cy="56" r="1" fill="#e0a21a"/><circle cx="6" cy="56" r="1" fill="#e0a21a"/>`;
  if(M && has(2)) s += `<rect x="-${robe ? 18.6 : 15.5}" y="72" width="${robe ? 37.2 : 31}" height="4.6" fill="#f6cf1c"/><rect x="6" y="72" width="${robe ? 12.6 : 9.5}" height="4.6" ${DK(.12)}/>`;
  if(C && has(2)) s += `<path d="M-5.5 47.5Q0 60 5.5 47.5" fill="none" stroke="#3b2a2a" stroke-width=".9"/><path d="M0 56.5L1.8 60.5Q0 62.5 -1.8 60.5Z" fill="#8b5a2b"/>`;
  if(C && has(5)) s += `<path d="M11 48L-13 75" stroke="#6f4a2c" stroke-width="2.4"/><rect x="-23" y="72" width="13.5" height="11.5" rx="3" fill="#8b6340"/><path d="M-23 75.5Q-16.3 79 -9.5 75.5V73.5Q-9.5 72 -11 72H-21.5Q-23 72 -23 73.5Z" fill="#74502f"/><rect x="-17.2" y="75" width="1.8" height="3" rx=".5" fill="#5a3a20"/>`;
  if(C && has(6)) s += `<rect x="12.6" y="72.4" width="2.8" height="3.4" fill="#cfe3ec"/><rect x="12.2" y="70.8" width="3.6" height="2" rx=".5" fill="#8b5a2b"/><circle cx="14" cy="80" r="4.8" fill="#d9ebf2" stroke="#8aa3b0" stroke-width=".6"/><path d="M9.3 80.6A4.8 4.8 0 0 0 18.7 80.6Z" fill="#5a8fb8"/><circle cx="12.4" cy="78" r=".9" fill="#fff"/>`;
  // 7. brazos
  const sleeve = robe ? c : tunicW ? '#e4e2da' : null;
  for(const x of [-24, 18]){
    if(sleeve) s += `<rect x="${x}" y="57" width="6.4" height="25" rx="3" fill="${sleeve}"/>` + (x > 0 ? `<rect x="${x}" y="57" width="6.4" height="25" rx="3" ${DK(.12)}/>` : '');
    else s += `<rect x="${x + .3}" y="60" width="5.8" height="23" rx="2.8" fill="${sk}"/>`;
  }
  if(armor) s += `<rect x="-26" y="46.5" width="12.5" height="10" rx="4.5" fill="#9aa3ad"/><rect x="13.5" y="46.5" width="12.5" height="10" rx="4.5" fill="#9aa3ad"/><circle cx="-22" cy="51" r=".9" fill="#d6dce2"/><circle cx="22" cy="51" r=".9" fill="#d6dce2"/>`;
  if(M && has(9)) s += `<path d="M-17.5 46.5Q0 58 17.5 46.5L20 52Q0 64 -20 52Z" fill="#2a2466"/><g fill="#8f7ae6"><circle cx="-10" cy="53" r=".8"/><circle cx="9" cy="54" r=".8"/><circle cx="1" cy="57.5" r=".7"/></g>`;
  if(C && has(9)) s += `<g>${[[-21,51,'#4f8f44'],[-15,48,'#6aa84f'],[-8,51,'#5a9a48'],[8,51,'#5a9a48'],[15,48,'#6aa84f'],[21,51,'#4f8f44'],[-19,56,'#6aa84f'],[19,56,'#6aa84f']].map(([x,y,f]) => `<path d="M${x-4} ${y}q4-7 8 0q-4 4-8 0z" fill="${f}"/>`).join('')}</g>`;
  // 8. objetos en la mano
  if(G && has(6)) s += `<path d="M23.6 80L34.2 43.6L36.6 41.2L37 44.6L26.6 81Z" fill="#e3e8ee"/><path d="M25.1 80.5L35.4 42.4L37 44.6L26.6 81Z" fill="#b9c1ca"/><path d="M20.4 78.6L30.6 82.4" stroke="#e0a21a" stroke-width="3.2" stroke-linecap="round"/><path d="M25.2 82L23.8 88" stroke="#6b4226" stroke-width="2.6"/><circle cx="23.5" cy="89.4" r="1.7" fill="#e0a21a"/>`;
  if(M && has(5) && !has(8)) s += `<path d="M21.4 84L28.6 58" stroke="#6b4226" stroke-width="2.2" stroke-linecap="round"/><path d="M29.4 50.4l1.6 3.4 3.7.5-2.7 2.6.7 3.7-3.3-1.8-3.3 1.8.7-3.7-2.7-2.6 3.7-.5z" fill="#ffd34d" stroke="#d9a400" stroke-width=".5"/>`;
  if(M && has(8)) s += `<path d="M${staffX} 30L${staffX+5.4} 39L${staffX} 49L${staffX-5.4} 39Z" fill="#4fd8ec" stroke="#2aa8c8" stroke-width=".8"/><path d="M${staffX} 34L${staffX+2.6} 39L${staffX} 44L${staffX-2.6} 39Z" fill="#a8f4ff"/>`;
  s += `<circle cx="-20.8" cy="85" r="3.7" fill="${sk}"/><circle cx="21" cy="85" r="3.7" fill="${sk}"/>`;
  if(M && has(6)) s += `<path d="M-37 74L-26 77.5L-15 74V88L-26 91.5L-37 88Z" fill="#23252e"/><path d="M-35.6 74.4L-26 77V89.6L-35.6 87Z" fill="#ece3cf"/><path d="M-26 77L-16.4 74.4V87L-26 89.6Z" fill="#f7f0e1"/><path d="M-33.5 79.5L-28 81M-33.5 82.5L-28 84M-23.8 81L-18.6 79.4M-23.8 84L-18.6 82.4" stroke="#8a7a60" stroke-width=".7"/><circle cx="-20.8" cy="87.5" r="3.4" fill="${sk}"/>`;
  if(G && has(10)) s += `<path d="M-38.5 61H-15.5V73.5Q-15.5 86 -27 92.5Q-38.5 86 -38.5 73.5Z" fill="#f2b632" stroke="#8a5a00" stroke-width="1.3"/><path d="M-27 64V88M-35.5 72.5H-18.5" stroke="${c}" stroke-width="3.2"/><path d="M-36 63H-29V67H-36Z" fill="#fff" opacity=".25"/>`;
  else if(G && has(5)) s += `<circle cx="-27" cy="74" r="12.5" fill="#e0a21a" stroke="#6b4510" stroke-width="1"/><circle cx="-27" cy="74" r="10" fill="#8b5a2b"/><path d="M-31.5 65V83M-27 64V84M-22.5 65V83" stroke="#6f4420" stroke-width=".9"/><circle cx="-27" cy="74" r="3.2" fill="#c8ccd2" stroke="#e0a21a" stroke-width="1.2"/>`;
  // 9. cabeza
  s += `<rect x="-4" y="38" width="8" height="11" fill="${sk}"/><rect x="-4" y="38" width="8" height="5" ${DK(.12)}/><path d="M-5 47Q0 52.5 5 47Z" fill="${sk}"/>`;
  s += `<circle cx="-15" cy="29" r="3.3" fill="${sk}"/><circle cx="15" cy="29" r="3.3" fill="${sk}"/><circle cx="0" cy="27" r="15" fill="${sk}"/>`;
  s += `<circle cx="-5.4" cy="28.4" r="1.9" fill="#2e211d"/><circle cx="5.4" cy="28.4" r="1.9" fill="#2e211d"/><ellipse cx="0" cy="32" rx="1.2" ry=".9" ${DK(.15)}/><path d="M-4.3 34.8Q0 38 4.3 34.8" fill="none" stroke="#4a2c22" stroke-width="1.5" stroke-linecap="round"/>`;
  // 10. pelo de adelante y tocados
  if(!noHair && !hat){
    if(h === 0) s += `<path d="M-15.6 25Q-16.5 10 0 10Q16.5 10 15.6 25L13.4 25.4L12.2 19L9.8 23.2L7.6 18.2L4.8 22Q-5 20.2 -11.4 21.4L-12.6 25.4Z" fill="${hc}"/>`;
    if(h === 1) s += `<path d="M-15.8 28Q-16.2 10 0 10Q16.2 10 15.8 28Q11.6 24.6 8.6 15.8Q2 23.4 -15.8 28Z" fill="${hc}"/>`;
    if(h === 2) s += [[-10,15.5],[-4,13],[3,13],[9.5,15.5]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="4.3" fill="${hc}"/>`).join('');
    if(h === 3) s += `<path d="M6 14.5Q11 16 12.2 21" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".35"/>`;
    if(h === 4) s += `<circle cx="0" cy="8" r="6.4" fill="${hc}"/><path d="M-15.6 26Q-16 10 0 10Q16 10 15.6 26Q11 22.4 8 15.4Q2 21.4 -15.6 26Z" fill="${hc}"/>`;
  }
  if(G && has(2) && !helmet) s += `<rect x="-15.6" y="17.4" width="31.2" height="3.8" rx="1.6" fill="${c}"/><path d="M14.5 19.3L19 23.5M14.5 19.3L19.5 18.5" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`;
  if(helmet) s += `<path d="M-16.6 27Q-16.6 10 0 10Q16.6 10 16.6 27V37Q13.4 39.4 11.2 36V25H-11.2V36Q-13.4 39.4 -16.6 37Z" fill="#9aa3ad"/><path d="M-16.6 27Q-16.6 10 0 10V25H-11.2V36Q-13.4 39.4 -16.6 37Z" fill="#fff" opacity=".12"/><rect x="-16.6" y="21.6" width="33.2" height="3.4" fill="#808891"/><rect x="-1.7" y="17" width="3.4" height="16" rx="1.5" fill="#808891"/><path d="M-2.6 11.6Q-3.4 1.6 2.4 .6Q4.4 6 2.6 11.6Z" fill="${c}"/>`;
  if(G && has(10)) s += `<path d="M-10 12L-8 1.4L-3.6 7.4L0 -.6L3.6 7.4L8 1.4L10 12Z" fill="#ffc400" stroke="#b37f00" stroke-width=".9" stroke-linejoin="round"/><circle cx="0" cy="8" r="1.4" fill="${c}"/>`;
  if(hat) s += `<path d="M-30 20.5Q0 11 30 20.5Q0 27 -30 20.5Z" fill="#3a2366"/><path d="M-15 18.6L-1 -18L15.6 17.6Q0 12.6 -15 18.6Z" fill="#55358f"/><path d="M-1 -18L4.6 15.6L15.6 17.6Z" fill="#43287a"/>` + (has(10) ? `<path d="M3 1.4l1.4 3 3.2.4-2.4 2.2.6 3.2-2.8-1.6-2.8 1.6.6-3.2-2.4-2.2 3.2-.4z" fill="#ffd34d"/>` : '');
  if(hood) s += `<path d="M-15.4 32Q-17 11.5 0 11.5Q17 11.5 15.4 32Q15 15.5 0 15Q-15 15.5 -15.4 32Z" fill="#efe6c8"/><path d="M-19.5 34Q-17 45 -8 48L0 51L8 48Q17 45 19.5 34Q14 44 0 46Q-14 44 -19.5 34Z" fill="#e3d8b6"/>`;
  return s + `</svg>`;
}

/* ---------- geometría ---------- */
const RE = 6371000, rad = d => d*Math.PI/180;
function dist(a,b){const dLa=rad(b[0]-a[0]),dLo=rad(b[1]-a[1]);const h=Math.sin(dLa/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dLo/2)**2;return 2*RE*Math.asin(Math.sqrt(h));}
const toXY = (p,ref) => [(p[1]-ref[1])*Math.cos(rad(ref[0]))*111320, (p[0]-ref[0])*110574];
const lerp = (a,b,t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t];
function makeSeg(id, coords, name){
  const ref = coords[0], xy = coords.map(c => toXY(c,ref));
  let len = 0; for(let i=1;i<xy.length;i++) len += Math.hypot(xy[i][0]-xy[i-1][0], xy[i][1]-xy[i-1][1]);
  const lats = coords.map(c=>c[0]), lons = coords.map(c=>c[1]);
  const s = {id, coords, name:name||'', xy, len, nb:Math.max(3, Math.round(len/CFG.BIN_M)),
    bb:[Math.min(...lats),Math.min(...lons),Math.max(...lats),Math.max(...lons)]};
  s.mid = pointAt(s, len/2);
  return s;
}
function pointAt(s, d){
  let acc = 0;
  for(let i=1;i<s.xy.length;i++){
    const L = Math.hypot(s.xy[i][0]-s.xy[i-1][0], s.xy[i][1]-s.xy[i-1][1]);
    if(acc+L >= d) return lerp(s.coords[i-1], s.coords[i], L ? (d-acc)/L : 0);
    acc += L;
  }
  return s.coords[s.coords.length-1];
}
function project(p, s){
  const P = toXY(p, s.coords[0]); let best = {d:Infinity, along:0}, acc = 0;
  for(let i=0;i<s.xy.length-1;i++){
    const A=s.xy[i], B=s.xy[i+1], dx=B[0]-A[0], dy=B[1]-A[1], L2=dx*dx+dy*dy, L=Math.sqrt(L2);
    const t = L2 ? Math.max(0, Math.min(1, ((P[0]-A[0])*dx+(P[1]-A[1])*dy)/L2)) : 0;
    const d = Math.hypot(A[0]+t*dx-P[0], A[1]+t*dy-P[1]);
    if(d < best.d) best = {d, along:acc+t*L};
    acc += L;
  }
  return best;
}

/* ---------- calles reales (OpenStreetMap): cada tramo entre esquinas = una cuadra ---------- */
// Pide a dos servidores de Overpass: arranca con uno y, si en 4 s no respondió, larga el otro; gana el primero.
function overpass(q){
  return new Promise((resolve, reject) => {
    let done = false, fails = 0, started = 0;
    const go = url => {
      started++;
      const ctl = window.AbortController ? new AbortController() : null;
      const kill = setTimeout(() => ctl && ctl.abort(), 30000);
      fetch(url, {method:'POST', body:'data=' + encodeURIComponent(q), headers:{'Content-Type':'application/x-www-form-urlencoded'}, signal:ctl && ctl.signal})
        .then(r => { if(!r.ok) throw new Error('Overpass ' + r.status); return r.json(); })
        .then(d => { clearTimeout(kill); if(!done){ done = true; resolve(d); } })
        .catch(e => { clearTimeout(kill); fails++; LOGF('overpass ' + url.split('/')[2] + ': ' + e.message); if(!done && fails >= OVERPASS.length) reject(e); else if(!done && started < OVERPASS.length) go(OVERPASS[started]); });
    };
    go(OVERPASS[0]);
    setTimeout(() => { if(!done && started < OVERPASS.length) go(OVERPASS[started]); }, 4000);
  });
}
// Calles por zona (cuadrados de 0,01°): primero el celular, después nuestro servidor (Supabase), y recién si falla, OpenStreetMap directo.
const TILE = 0.01, TILES_KEY = 'cq_tiles_v1';
function tileKeys(c){
  const R = CFG.FETCH_RADIUS_M, dLat = R/111320, dLon = R/(111320*Math.cos(c[0]*Math.PI/180)), out = [];
  for(let i = Math.floor((c[0]-dLat)/TILE); i <= Math.floor((c[0]+dLat)/TILE); i++)
    for(let j = Math.floor((c[1]-dLon)/TILE); j <= Math.floor((c[1]+dLon)/TILE); j++) out.push(i + '_' + j);
  return out;
}
function tileCache(){ try{ return JSON.parse(localStorage.getItem(TILES_KEY) || '{}'); }catch(e){ return {}; } }
function saveTiles(add){
  try{
    const all = Object.assign(tileCache(), add);
    const keys = Object.keys(all).sort((x, y) => all[y].t - all[x].t).slice(0, 40);
    const keep = {}; for(const k of keys) keep[k] = all[k];
    localStorage.setItem(TILES_KEY, JSON.stringify(keep));
  }catch(e){ LOGF('caché de calles: ' + e.message); }
}
async function serverTiles(keys){
  const url = CFG.SUPABASE_URL + '/functions/v1/conquista-calles?tiles=' + keys.join(',');
  let d;
  if(CHTTP){
    const r = await CHTTP.request({method:'GET', url, headers:{apikey:CFG.SUPABASE_ANON_KEY, Accept:'application/json'}, connectTimeout:15000, readTimeout:90000});
    d = r.data; if(typeof d === 'string') d = JSON.parse(d);
    if(r.status >= 400) throw new Error('HTTP ' + r.status);
  }else{
    const ctl = window.AbortController ? new AbortController() : null, kill = setTimeout(() => ctl && ctl.abort(), 90000);
    try{ const r = await fetch(url, {headers:{apikey:CFG.SUPABASE_ANON_KEY}, signal:ctl && ctl.signal}); if(!r.ok) throw new Error('HTTP ' + r.status); d = await r.json(); }
    finally{ clearTimeout(kill); }
  }
  if(d.error) LOGF('servidor de calles: ' + d.error);
  return d.tiles || {};
}
async function getStreets(c){
  const t0 = Date.now(), keys = tileKeys(c), cache = tileCache(), fresh = 30*86400000;
  const got = {}, need = [];
  for(const k of keys){ if(cache[k] && Date.now() - cache[k].t < fresh) got[k] = cache[k].s; else need.push(k); }
  let src = 'celular';
  if(need.length){
    try{
      const t = await serverTiles(need), add = {};
      for(const k of need) if(t[k]){ got[k] = t[k]; add[k] = {t:Date.now(), s:t[k]}; }
      saveTiles(add); src = 'servidor';
    }catch(e){ LOGF('servidor de calles: ' + (e.message || e)); }
    if(need.some(k => !got[k])){
      for(const k of need) if(!got[k] && cache[k]) got[k] = cache[k].s;      // viejas antes que nada
      if(need.some(k => !got[k])){
        const segs = await fetchStreets(c);
        LOGF(`calles: ${segs.length} desde OpenStreetMap (${((Date.now() - t0)/1000).toFixed(1)} s)`);
        return segs;
      }
    }
  }
  const out = [], seen = new Set();
  for(const k of keys) for(const [id, name, coords] of (got[k] || [])){
    if(seen.has(id)) continue; seen.add(id);
    const sg = makeSeg(id, coords, name || undefined); if(sg.len >= CFG.MIN_SEG_M) out.push(sg);
  }
  LOGF(`calles: ${out.length} desde ${src} (${Date.now() - t0} ms)`);
  return out;
}
async function fetchStreets(c){
  const R = CFG.FETCH_RADIUS_M;
  const q = `[out:json][timeout:25];way["highway"~"^(${HIGHWAYS})$"](around:${R},${c[0]},${c[1]});out body geom;`;
  const data = await overpass(q);
  const ways = data.elements.filter(e => e.type==='way' && e.geometry && e.nodes);
  const count = new Map();
  for(const w of ways) for(const n of new Set(w.nodes)) count.set(n, (count.get(n)||0)+1);
  const out = [];
  for(const w of ways){
    let start = 0;
    for(let i=1;i<w.nodes.length;i++){
      if(i === w.nodes.length-1 || count.get(w.nodes[i]) > 1){
        const coords = w.geometry.slice(start, i+1).map(g => [g.lat, g.lon]);
        if(coords.every(p => dist(p,c) < R*0.85)){
          const s = makeSeg(`${w.id}_${w.nodes[start]}_${w.nodes[i]}`, coords, w.tags && w.tags.name);
          if(s.len >= CFG.MIN_SEG_M) out.push(s);
        }
        start = i;
      }
    }
  }
  return out;
}

/* ---------- cofres diarios: misma regla que el servidor (sha256 de "cuadra:fecha") ---------- */
async function dailyHash(segId, day){
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(segId + ':' + day));
  return new DataView(buf).getUint32(0);
}

/* ---------- almacenamiento: demo local ---------- */
class LocalStore{
  constructor(){
    this.k = 'cuadras_demo_v2';
    try{ this.d = JSON.parse(localStorage.getItem(this.k)); }catch(e){}
    if(!this.d) this.d = {me:{id:'yo',name:'Vos',color:'#e6261f',avatar:{skin:0,hair:0},m:0,steps:0,xp:0,coins:0}, blocks:{}, checks:{},
      players:{rival:{id:'rival',name:'Rival (demo)',color:'#0a5cff',avatar:{skin:2,hair:2},m:5400,steps:7200,xp:900}}};
  }
  save(){ try{ localStorage.setItem(this.k, JSON.stringify(this.d)); }catch(e){} }
  who(id){ return id===this.d.me.id ? this.d.me : this.d.players[id]; }
  own(id, uid){ const p = this.who(uid); return {id, owner:uid, name:p.name, color:p.color}; }
  mine(){ return Object.values(this.d.blocks).filter(b => b===this.d.me.id).length; }
  state(extra){ const m = this.d.me; return Object.assign({id:m.id, name:m.name, color:m.color, avatar:m.avatar, xp:m.xp, coins:m.coins,
    level:levelOf(m.xp), blocks_owned:this.mine(), total_m:m.m, total_steps:m.steps}, extra||{}); }
  async init(){ return this.state(); }
  async me(){ return this.state(); }
  async updateMe(p){ Object.assign(this.d.me, p); this.save(); return this.state(); }
  async loadBlocks(segs){
    const out = [];
    for(const s of segs){
      if(!(s.id in this.d.blocks)) this.d.blocks[s.id] = Math.random() < 0.15 ? 'rival' : 0;
      const o = this.d.blocks[s.id];
      if(o) out.push(this.own(s.id, o));
    }
    this.save(); return out;
  }
  async conquer(s){ const prev = this.d.blocks[s.id]; this.d.blocks[s.id] = this.d.me.id; this.d.me.xp += prev ? 15 : 10; this.save(); return this.state({ok:true}); }
  async addWalk(m, steps){ this.d.me.m += m; this.d.me.steps += steps; this.d.me.xp += m/50; this.save(); return this.state({ok:true}); }
  async checkin(pl){
    const t = today(); const c = this.d.checks[t] || (this.d.checks = {[t]:[]}, this.d.checks[t]);
    if(c.includes(pl.key)) return {ok:false, reason:'Ya lo abriste hoy'};
    c.push(pl.key); this.d.me.coins += pl.coins; this.d.me.xp += 25; this.save();
    return this.state({ok:true, gained_coins:pl.coins, gained_xp:25});
  }
  async places(){ return []; }
  async redeemInfo(){ return {coins_per:100, points_per:1500}; }
  async buy(){ throw new Error('El ejército funciona solo jugando online'); }
  async plant(){ throw new Error('El ejército funciona solo jugando online'); }
  async revive(){ throw new Error('El ejército funciona solo jugando online'); }
  async myArmy(){ return {can_revive:false, soldiers:[]}; }
  async defendersIn(){ return []; }
  async redeem(){ throw new Error('El canje funciona solo jugando online'); }
  async myRedemptions(){ return []; }
  async myRecord(by){ return {by, rows:[]}; }
  async setSocial(ig, pub){ return {instagram:ig || null, ig_public:pub}; }
  async clanInfo(){ return {clan:null, requests:[]}; }
  async duelsList(){ return {active:[], done:[], sent_today:0, wins:0, losses:0}; }
  async war(){ return {rewards:[]}; }
  async warMvps(){ return []; }
  async duelTargets(){ return []; }
  async duelChallenge(){ throw new Error('Los duelos funcionan solo jugando online'); }
  async clansList(){ return []; }
  async clanCreate(){ throw new Error('Los clanes funcionan solo jugando online'); }
  async clanJoin(){ throw new Error('Los clanes funcionan solo jugando online'); }
  async clanRequest(){ throw new Error('Los clanes funcionan solo jugando online'); }
  async uploadPhoto(){ throw new Error('En el modo demo no se guardan fotos'); }
  async removePhoto(){ return {photo:null}; }
  async myCheckins(){ return (this.d.checks || {})[today()] || []; }
  async products(){ return []; }
  async ranking(){
    const cnt = {}; for(const o of Object.values(this.d.blocks)) if(o) cnt[o] = (cnt[o]||0)+1;
    return [this.d.me, ...Object.values(this.d.players)].map(p => ({id:p.id, name:p.name, color:p.color, avatar:p.avatar, m:p.m, xp:p.xp, level:levelOf(p.xp), blocks:cnt[p.id]||0}));
  }
  subscribe(cb){
    setInterval(() => {
      const mine = Object.keys(this.d.blocks).filter(k => this.d.blocks[k]===this.d.me.id);
      if(!mine.length || Math.random() > 0.35) return;
      const id = mine[Math.floor(Math.random()*mine.length)];
      this.d.blocks[id] = 'rival'; this.save();
      cb(this.own(id, 'rival'));
    }, 45000);
  }
}

/* ---------- almacenamiento: Supabase de Linkshop ---------- */
// Sin login: cada celular tiene una clave secreta de jugador. Todo lo que da premios lo calcula el servidor.
class SupaStore{
  constructor(){ this.sb = supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {auth:{persistSession:false}}); this.cache = new Map(); }
  async me(){
    try{ this.t = localStorage.getItem('conquista_token'); }catch(e){}
    if(!this.t) return null;
    try{ return await this.rpc('conquista_me', {p_token:this.t}); }catch(e){ return null; }
  }
  token(){
    let t; try{ t = localStorage.getItem('conquista_token'); }catch(e){}
    if(!t || t.length < 32){ t = (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g,''); try{ localStorage.setItem('conquista_token', t); }catch(e){} }
    return t;
  }
  async rpc(fn, args){
    if(CHTTP){
      let r;
      try{
        r = await CHTTP.request({method:'POST', url:CFG.SUPABASE_URL + '/rest/v1/rpc/' + fn,
          headers:{apikey:CFG.SUPABASE_ANON_KEY, 'Content-Type':'application/json', Accept:'application/json'},
          data:args || {}, connectTimeout:15000, readTimeout:15000});
      }catch(e){ LOGF('rpc ' + fn + ': ' + (e.message || e)); throw new Error('Sin conexión con el servidor'); }
      let d = r.data; if(typeof d === 'string'){ try{ d = JSON.parse(d); }catch(e){} }
      if(r.status >= 400){ LOGF('rpc ' + fn + ' HTTP ' + r.status + ': ' + JSON.stringify(d).slice(0,160)); throw new Error((d && d.message) || ('Error del servidor (' + r.status + ')')); }
      return d;
    }
    const {data, error} = await this.sb.rpc(fn, args); if(error) throw new Error(error.message); return data;
  }
  async init(){
    this.t = this.token();
    return this.rpc('conquista_join', {p_token:this.t, p_name:'Caminante ' + Math.floor(1000 + Math.random()*9000), p_color:COLORS[Math.floor(Math.random()*COLORS.length)]});
  }
  async updateMe(p){ return this.rpc('conquista_update_me', {p_token:this.t, p_name:p.name, p_color:p.color, p_avatar:p.avatar}); }
  async player(uid){
    if(!this.cache.has(uid)){ const r = await this.rpc('conquista_players_public', {p_ids:[uid]}); this.cache.set(uid, r[0] || {name:'?', color:'#888888'}); }
    return this.cache.get(uid);
  }
  async loadBlocks(segs, bb){
    const ids = new Set(segs.map(s => s.id));
    const rows = await this.rpc('conquista_blocks_in', {p_min_lat:bb[0], p_min_lon:bb[1], p_max_lat:bb[2], p_max_lon:bb[3]});
    return rows.filter(b => ids.has(b.id)).map(b => ({id:b.id, owner:b.owner, name:b.name, color:b.color, clan:b.clan, emblem:b.clan_emblem, clanColor:b.clan_color, clanName:b.clan_name}));
  }
  async conquer(s, pos){
    return this.rpc('conquista_conquer', {p_token:this.t, p_id:s.id, p_name:s.name || null, p_path:s.coords, p_len:s.len,
      p_min_lat:s.bb[0], p_min_lon:s.bb[1], p_max_lat:s.bb[2], p_max_lon:s.bb[3], p_lat:pos[0], p_lon:pos[1]});
  }
  async addWalk(m, steps, pos){ return this.rpc('conquista_add_walk', {p_token:this.t, p_m:m, p_steps:steps, p_lat:pos[0], p_lon:pos[1]}); }
  async checkin(pl, pos){ return this.rpc('conquista_checkin', {p_token:this.t, p_key:pl.key, p_lat:pos[0], p_lon:pos[1]}); }
  async places(){ return this.rpc('conquista_places_active', {}); }
  async myCheckins(){ return this.rpc('conquista_my_checkins', {p_token:this.t}); }
  async ranking(by){ const r = await this.rpc('conquista_ranking', {p_by:by}); return r.map(p => ({id:p.id, name:p.name, color:p.color, avatar:p.avatar, m:Number(p.m)||0, xp:Number(p.xp)||0, level:p.level, blocks:p.blocks, photo:p.photo, instagram:p.instagram})); }
  subscribe(cb){
    this.sb.channel('conquista').on('postgres_changes', {event:'*', schema:'public', table:'conquista_blocks'}, async ({new:b}) => {
      if(!b || !b.id) return;
      const p = b.owner ? await this.player(b.owner) : null;
      cb({id:b.id, owner:b.owner, name:p && p.name, color:p && p.color, clan:p && p.clan, emblem:p && p.clan_emblem, clanColor:p && p.clan_color, clanName:p && p.clan_name});
    }).subscribe();
  }
  async products(){
    const {data, error} = await this.sb.from('products').select('id,store,category,name,price,images,stock').eq('stock', true).in('store', CFG.AD_STORES || []).limit(200);
    if(error) throw error;
    const cats = CFG.AD_CATEGORIES || {};
    return (data || []).filter(p => !cats[p.store] || cats[p.store].includes(p.category)).filter(p => Array.isArray(p.images) && p.images.length);
  }
  async redeemInfo(){ return this.rpc('conquista_redeem_info', {}); }
  async buy(kind){ return this.rpc('conquista_buy', {p_token:this.t, p_kind:kind}); }
  async plant(id, block){ return this.rpc('conquista_plant', {p_token:this.t, p_soldier:id, p_block:block}); }
  async revive(id){ return this.rpc('conquista_revive', {p_token:this.t, p_soldier:id}); }
  async myArmy(){ return this.rpc('conquista_my_army', {p_token:this.t}); }
  async defendersIn(bb){ return this.rpc('conquista_defenders_in', {p_token:this.t || null, p_min_lat:bb[0], p_min_lon:bb[1], p_max_lat:bb[2], p_max_lon:bb[3]}); }
  async redeem(phone, name, coins){ return this.rpc('conquista_redeem', {p_token:this.t, p_phone:phone, p_name:name, p_coins:coins}); }
  async myRedemptions(){ return this.rpc('conquista_my_redemptions', {p_token:this.t}); }
  async myRecord(by){ return this.rpc('conquista_history', {p_token:this.t, p_by:by}); }
  async setSocial(ig, pub){ return this.rpc('conquista_set_social', {p_token:this.t, p_instagram:ig, p_ig_public:pub}); }
  async clanInfo(){ return this.rpc('conquista_clan_info', {p_token:this.t}); }
  async duelsList(){ return this.rpc('conquista_duels_list', {p_token:this.t}); }
  async war(){ return this.rpc('conquista_war', {p_token:this.t}); }
  async warClaim(){ return this.rpc('conquista_war_claim', {p_token:this.t}); }
  async warMvps(){ return this.rpc('conquista_war_mvps', {}); }
  async duelTargets(){ return this.rpc('conquista_duel_targets', {p_token:this.t}); }
  async duelChallenge(rival, ids){ return this.rpc('conquista_duel_challenge', {p_token:this.t, p_rival:rival, p_soldiers:ids}); }
  async duelDefend(id, ids){ return this.rpc('conquista_duel_defend', {p_token:this.t, p_duel:id, p_soldiers:ids}); }
  async duelSeen(id){ return this.rpc('conquista_duel_seen', {p_token:this.t, p_duel:id}); }
  async clansList(q){ return this.rpc('conquista_clans_list', {p_q:q || null}); }
  async clanCreate(name, color, emblem){ return this.rpc('conquista_clan_create', {p_token:this.t, p_name:name, p_color:color, p_emblem:emblem}); }
  async clanJoin(code){ return this.rpc('conquista_clan_join', {p_token:this.t, p_code:code}); }
  async clanRequest(id){ return this.rpc('conquista_clan_request', {p_token:this.t, p_clan:id}); }
  async clanCancelReq(id){ return this.rpc('conquista_clan_cancel_request', {p_token:this.t, p_clan:id}); }
  async clanAnswer(pid, ok){ return this.rpc('conquista_clan_answer', {p_token:this.t, p_player:pid, p_accept:ok}); }
  async clanLeave(){ return this.rpc('conquista_clan_leave', {p_token:this.t}); }
  async clanManage(pid, action){ return this.rpc('conquista_clan_manage', {p_token:this.t, p_player:pid, p_action:action}); }
  async clanSettings(o){ return this.rpc('conquista_clan_settings', {p_token:this.t, p_open:o.open ?? null, p_color:o.color || null, p_emblem:o.emblem || null, p_new_code:!!o.newCode}); }
  async clanMsgs(after){ return this.rpc('conquista_clan_msgs', {p_token:this.t, p_after:after || 0}); }
  async clanSend(body){ return this.rpc('conquista_clan_send', {p_token:this.t, p_body:body}); }
  async clanReport(id){ return this.rpc('conquista_clan_report', {p_token:this.t, p_msg:id}); }
  async fn(name, body){
    const url = CFG.SUPABASE_URL + '/functions/v1/' + name;
    let st, d;
    if(CHTTP){
      const r = await CHTTP.request({method:'POST', url, headers:{apikey:CFG.SUPABASE_ANON_KEY, 'Content-Type':'application/json'}, data:body, connectTimeout:15000, readTimeout:30000});
      st = r.status; d = r.data; if(typeof d === 'string'){ try{ d = JSON.parse(d); }catch(e){} }
    }else{
      const r = await fetch(url, {method:'POST', headers:{apikey:CFG.SUPABASE_ANON_KEY, 'Content-Type':'application/json'}, body:JSON.stringify(body)});
      st = r.status; d = await r.json().catch(() => ({}));
    }
    if(st >= 400 || (d && d.error)) throw new Error((d && d.error) || ('Error del servidor (' + st + ')'));
    return d;
  }
  async uploadPhoto(dataUrl){ return this.fn('conquista-foto', {token:this.t, img:dataUrl}); }
  async removePhoto(){ return this.fn('conquista-foto', {token:this.t, remove:true}); }
  playerCode(){ return this.t; }
  async useCode(c){
    c = (c || '').trim(); if(c.length < 32) throw new Error('Ese código no es válido');
    try{ await this.rpc('conquista_me', {p_token:c}); }catch(e){ throw new Error('No encontramos un jugador con ese código'); }
    localStorage.setItem('conquista_token', c); location.reload();
  }
  forget(){ try{ localStorage.removeItem('conquista_token'); }catch(e){} location.reload(); }
}

/* ---------- Entrenamiento (misma cuenta, misma app) ----------
   En la app se abre como una capa sobre el mapa: Conquista sigue andando por debajo (caminata, GPS)
   y Entrenamiento usa la misma cuenta porque comparte el almacenamiento de la app. En la web es un link normal. */
const PANELS = {
  ent: { src: '/entrenamiento/index.html', title: '💪 Entrenamiento', bg: '#f4f3ef' },
  tor: { src: '/torneo/index.html', title: '🎾 Torneo', bg: '#15171c' }
};
function openPanel(kind){
  const P = PANELS[kind]; if(!P) return;
  if(!NATIVE){ location.href = P.src.replace('index.html',''); return; }
  try{ closeSheet(); }catch(e){}
  closeEnt();
  const id = kind === 'ent' ? 'entOverlay' : kind + 'Overlay';
  let o = document.getElementById(id);
  if(!o){
    o = document.createElement('div'); o.id = id; o.className = 'appPanel';
    o.style.cssText = 'position:fixed;inset:0;z-index:3000;display:flex;flex-direction:column;background:var(--asph)';
    o.innerHTML = '<div style="display:flex;align-items:center;gap:12px;padding:calc(env(safe-area-inset-top) + 8px) 10px 8px;background:var(--asph);border-bottom:2px solid var(--sign)">'
      + '<button data-panel-home style="min-height:40px;padding:0 14px;border-radius:10px;border:0;background:var(--sign);color:var(--asph);font:700 15px Barlow,system-ui,sans-serif">⌂ Inicio</button>'
      + '<b style="font:800 20px \'Barlow Condensed\',Barlow,sans-serif;color:var(--chalk)">' + P.title + '</b></div>'
      + '<iframe src="' + P.src + '" title="' + P.title.replace(/^\S+\s/, '') + '" allow="autoplay" style="flex:1;width:100%;border:0;background:' + P.bg + '"></iframe>';
    document.body.appendChild(o);
    o.querySelector('[data-panel-home]').onclick = () => { closeEnt(); showHome(); };
    if(kind === 'ent') o.querySelector('iframe').id = 'entFrame';
    if(kind === 'tor'){
      // los links de la página del torneo ("/" o "/padel") van a la tienda, en el navegador
      const f = o.querySelector('iframe');
      f.addEventListener('load', () => { try{
        f.contentDocument.addEventListener('click', e => {
          const a = e.target.closest && e.target.closest('a[href]'); if(!a) return;
          const u = new URL(a.getAttribute('href'), f.contentWindow.location.href);
          if(u.origin === location.origin && u.pathname.startsWith('/torneo') && !a.target) return;
          e.preventDefault();
          window.open(u.origin === location.origin ? 'https://www.linkshop.com.ar' + u.pathname + u.search : u.href, '_blank');
        }, true);
      }catch(_){} });
    }
  }
  o.style.display = 'flex';
}
function openEnt(){ openPanel('ent'); }
function closeEnt(){ document.querySelectorAll('.appPanel').forEach(o => o.style.display = 'none'); }
function entOpen(){ return [...document.querySelectorAll('.appPanel')].some(o => o.style.display !== 'none'); }
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('#pent'); if(a && NATIVE){ e.preventDefault(); openEnt(); } });

/* ---------- Inicio de la app: Entrenamiento, Conquista y la tienda ---------- */
function showHome(){
  if(!NATIVE) return;
  let h = document.getElementById('appHome');
  if(!h){
    h = document.createElement('div'); h.id = 'appHome';
    h.style.cssText = 'position:fixed;inset:0;z-index:3500;display:flex;flex-direction:column;justify-content:center;gap:14px;padding:calc(env(safe-area-inset-top) + 24px) 20px calc(env(safe-area-inset-bottom) + 24px);background:radial-gradient(120% 80% at 50% 0%,#23262e 0%,var(--asph) 60%);overflow-y:auto';
    const card = (go, em, t, sub, extra) => `<${go==='shop'?'a href="https://www.linkshop.com.ar" target="_blank" rel="noopener"':'button'} data-go="${go}" style="display:flex;align-items:center;gap:16px;width:100%;box-sizing:border-box;min-height:96px;padding:16px 18px;border-radius:18px;border:2px solid ${extra||'var(--asph2)'};background:var(--asph2);color:var(--chalk);text-align:left;text-decoration:none;font:inherit;cursor:pointer">`
      + `<span style="font-size:40px;line-height:1;flex:none">${em}</span><span style="display:grid;gap:4px"><b style="font:800 26px 'Barlow Condensed',sans-serif;letter-spacing:.02em">${t}</b><span style="font:400 15px Barlow,system-ui,sans-serif;color:var(--mute)">${sub}</span></span></${go==='shop'?'a':'button'}>`;
    h.innerHTML = '<div style="display:grid;justify-items:center;gap:10px;margin-bottom:10px"><img src="linkshop-logo.png" alt="" width="96" height="96" style="border-radius:22px;box-shadow:0 8px 24px #0006">'
      + '<b style="font:800 30px \'Barlow Condensed\',sans-serif;color:var(--chalk);letter-spacing:.03em">LINKSHOP</b>'
      + '<span style="font:400 16px Barlow,system-ui,sans-serif;color:var(--mute)">¿A dónde vamos hoy?</span></div>'
      + card('ent','💪','ENTRENAMIENTO','Tu rutina, tus series y tu progreso','#d7262e')
      + card('cq','🗺️','CONQUISTA','Caminá y conquistá las cuadras de tu ciudad','var(--sign)')
      + card('tor','🎾','TORNEO','Torneos de pádel de Linkshop','#2fb36a')
      + card('shop','🛍️','TIENDA','Linkshop: ropa deportiva y más · se abre en el navegador','#1f8fe0');
    document.body.appendChild(h);
    h.addEventListener('click', e => {
      const b = e.target.closest('[data-go]'); if(!b) return;
      if(b.dataset.go === 'ent'){ hideHome(); openEnt(); }
      else if(b.dataset.go === 'cq'){ hideHome(); }
      else if(b.dataset.go === 'tor'){ hideHome(); openPanel('tor'); }
    });
  }
  h.style.display = 'flex';
  homeLive();
}
// ¿hay un torneo en vivo? (mismo dato que usa el botón de la tienda)
function homeLive(){
  fetch(CFG.SUPABASE_URL + '/rest/v1/rpc/get_padel_public', { method:'POST', headers:{ apikey: CFG.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + CFG.SUPABASE_ANON_KEY, 'Content-Type':'application/json' }, body:'{}' })
    .then(r => r.ok ? r.json() : null).then(t => {
      const sub = document.querySelector('#appHome [data-go="tor"] span span'); if(!sub) return;
      const live = t && t.status === 'live';
      sub.innerHTML = live ? '<b style="color:#ff5a4f">● En vivo:</b> Americano' : 'Torneos de pádel de Linkshop';
    }).catch(() => {});
}
function hideHome(){ const h = document.getElementById('appHome'); if(h) h.style.display = 'none'; }
function homeOpen(){ const h = document.getElementById('appHome'); return !!(h && h.style.display !== 'none'); }
document.addEventListener('click', e => { if(e.target.closest && e.target.closest('[data-home]')){ e.preventDefault(); closeSheet(); closeEnt(); showHome(); } });
if(NATIVE) showHome();   // al abrir la app

/* ---------- publicidad de Linkshop ---------- */
const SHOP = (CFG.SHOP_URL || 'https://www.linkshop.com.ar').replace(/\/$/, '');
let PRODUCTS = [];
const imgUrl = u => !u ? '' : /^https?:/.test(u) ? u : SHOP + (u[0] === '/' ? '' : '/') + u;
const prodUrl = p => { const u = (CFG.PRODUCT_URL || SHOP).replace('{id}', encodeURIComponent(p.id)).replace('{store}', encodeURIComponent(p.store)); return /^https?:/.test(u) ? u : SHOP + u; };
const money = n => '$' + Math.round(Number(n)).toLocaleString('es-AR');
function pick(n){ const a = PRODUCTS.slice(); for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a.slice(0, n); }
function adCards(title, n){
  if(!PRODUCTS.length) return '';
  return `<section class="ads"><h3>${esc(title)}<small>publicidad</small></h3><div class="adrow">${pick(n||2).map(p => `<a class="ad" href="${esc(prodUrl(p))}" target="_blank" rel="noopener"><img src="${esc(imgUrl(p.images[0]))}" alt="${esc(p.name)}" loading="lazy"><span>${esc(p.name)}</span><b>${money(p.price)}</b></a>`).join('')}</div><a class="shop" href="${esc(SHOP)}" target="_blank" rel="noopener">Ver toda la tienda →</a></section>`;
}

/* ---------- estado ---------- */
const store = DEMO ? new LocalStore() : new SupaStore();
const S = {me:null, segs:new Map(), owners:new Map(), cover:new Map(), places:new Map(), opened:new Set(), pos:null, last:null, walking:false,
  fetching:false, fetchCenter:null, nextFetch:0, pend:{m:0,steps:0}, session:{m:0, steps:0, blocks:0, coins:0, xp0:0}, cur:null, sim:false, simTarget:null, followed:false, wake:null,
  day:today(), lvQueue:[], rate:1500, defs:new Map(), planting:null};
S.ready = new Promise(res => { S.readyRes = res; });
const T0 = Date.now();

/* ---------- mapa ---------- */
const map = L.map('map', {zoomControl:false, preferCanvas:true}).setView(CFG.DEFAULT_CENTER, 16);
// Mapa propio: el juego dibuja las calles (OpenStreetMap vía Overpass) sin depender de un proveedor de mapas.
// Si algún día se quiere un fondo (ej. MapTiler con clave), poner TILE_URL en config.js.
if(CFG.TILE_URL) L.tileLayer(CFG.TILE_URL, {maxZoom:20, attribution:CFG.TILE_ATTR || '© OpenStreetMap'}).addTo(map);
map.attributionControl.addAttribution('Calles © OpenStreetMap');
// Capa que solo pone en pantalla los marcadores cercanos a lo que se ve (el resto queda guardado, fuera del DOM)
const CullGroup = L.LayerGroup.extend({
  initialize(){ L.LayerGroup.prototype.initialize.call(this); this._all = new Set(); },
  addLayer(l){ this._all.add(l); if(this._map && this._b && this._b.contains(l.getLatLng())) L.LayerGroup.prototype.addLayer.call(this, l); return this; },
  removeLayer(l){ this._all.delete(l); return L.LayerGroup.prototype.removeLayer.call(this, l); },
  clearLayers(){ this._all.clear(); return L.LayerGroup.prototype.clearLayers.call(this); },
  hasLayer(l){ return this._all.has(l); },
  onAdd(map){ L.LayerGroup.prototype.onAdd.call(this, map); map.on('moveend', this._cull, this); this._cull(); },
  onRemove(map){ map.off('moveend', this._cull, this); L.LayerGroup.prototype.onRemove.call(this, map); this._b = null; },
  _cull(){
    if(!this._map) return;
    const b = this._b = this._map.getBounds().pad(0.35), add = L.LayerGroup.prototype.addLayer, del = L.LayerGroup.prototype.removeLayer;
    for(const l of this._all){ const on = !!this._layers[L.stamp(l)], v = b.contains(l.getLatLng()); if(v && !on) add.call(this, l); else if(!v && on) del.call(this, l); }
  }
});
const labels = new CullGroup(), town = new CullGroup(), lines = L.layerGroup().addTo(map), flags = new CullGroup().addTo(map), chests = new CullGroup().addTo(map);
const svgUrl = sv => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sv.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
const meDot = L.circleMarker(CFG.DEFAULT_CENTER, {radius:9, color:'#fff', weight:3, fillOpacity:1, fillColor:'#e6261f'});
const accCircle = L.circle(CFG.DEFAULT_CENTER, {radius:10, weight:1, color:'#fff', opacity:.5, fillOpacity:.08, interactive:false});
/* ---------- gráficas del mapa (Bloque 1, rediseño) ---------- */
// El color del jugador entra como parámetro; luces y sombras van como capas semitransparentes encima.
const GFX = {
  flag: (c, emb, ec) => `<svg width="20" height="24" viewBox="0 0 20 24"><path d="M4 23V3.2" stroke="#0d0f14" stroke-width="2.6" stroke-linecap="round"/><path d="M4 22.6V3.4" stroke="#a5814f" stroke-width="1.1" stroke-linecap="round"/><path d="M4.35 22.6V3.4" stroke="#6e5232" stroke-width=".45"/><path d="M4 .7Q5.6 1.9 5.2 3.2Q4.6 3.9 4 3.9Q3.4 3.9 2.8 3.2Q2.4 1.9 4 .7Z" fill="#c9c6c0" stroke="#0d0f14" stroke-width=".7"/><path d="M4 1.2Q5.1 2.1 4.8 3.1Q4.4 3.5 4 3.5Z" fill="#9b8a6a"/><rect x="2.7" y="3.9" width="2.6" height="1.1" rx=".5" fill="${ec || '#f2b632'}" stroke="#0d0f14" stroke-width=".5"/><path d="M4.9 4.9L19.2 10.6L4.9 16.3Z" fill="${c}" stroke="#0d0f14" stroke-width="1.2" stroke-linejoin="round"/><path d="M4.9 10.6L19.2 10.6L4.9 16.3Z" fill="#000" opacity=".2"/><path d="M5.9 6.5L14.6 10" stroke="#fff" stroke-width=".7" stroke-linecap="round" opacity=".35"/>${emb && EMBLEMS[emb] ? `<g transform="translate(6.6 8.2) scale(.48)"><path d="${EMBLEMS[emb]}" fill-rule="evenodd" fill="${lightColor(c) ? '#15171c' : '#fff'}" stroke="#0d0f14" stroke-width=".8" paint-order="stroke"/></g>` : ''}</svg>`,
  chest: () => `<svg viewBox="0 0 30 27" width="30" height="27"><rect x="2.5" y="11.6" width="25" height="12.4" rx="1.3" fill="#f9b21d" stroke="#5c3b0c" stroke-width="1"/><rect x="4.7" y="13.9" width="20.6" height="8" rx=".6" fill="#93461c" stroke="#5c3b0c" stroke-width=".5"/><rect x="4.95" y="19.3" width="20.1" height="2.4" fill="#b35f27"/><rect x="4.95" y="14.15" width="20.1" height="1" fill="#7a3716"/><path d="M3.4 12.6H26.6" stroke="#ffd862" stroke-width=".6"/><path d="M2 12.3V9.6Q2 3.1 8.2 3H21.8Q28 3.1 28 9.6V12.3Z" fill="#b05e28" stroke="#5c3b0c" stroke-width="1"/><path d="M7.6 4.1H22.4Q24.6 4.4 25.4 6.4H4.6Q5.4 4.4 7.6 4.1Z" fill="#c98049"/><path d="M2 12.3V9.6Q2 3.1 7.6 3H9.4Q5.3 5.3 5 12.3Z" fill="#f9b21d" stroke="#5c3b0c" stroke-width=".8" stroke-linejoin="round"/><path d="M28 12.3V9.6Q28 3.1 22.4 3H20.6Q24.7 5.3 25 12.3Z" fill="#f9b21d" stroke="#5c3b0c" stroke-width=".8" stroke-linejoin="round"/><path d="M3.3 11.4Q3.4 5.5 7.4 3.9M26.7 11.4Q26.6 5.5 22.6 3.9" fill="none" stroke="#ffd862" stroke-width=".5"/><rect x="2" y="10.9" width="26" height="1.7" rx=".4" fill="#f9b21d" stroke="#5c3b0c" stroke-width=".8"/><g fill="#5c3b0c"><circle cx="3.6" cy="9.3" r=".45"/><circle cx="26.4" cy="9.3" r=".45"/><circle cx="3.7" cy="13.3" r=".45"/><circle cx="26.3" cy="13.3" r=".45"/><circle cx="3.7" cy="22.7" r=".45"/><circle cx="26.3" cy="22.7" r=".45"/></g><rect x="12.4" y="8.4" width="5.2" height="3.8" rx=".9" fill="#43444c" stroke="#15161a" stroke-width=".7"/><rect x="13.7" y="9.6" width="2.6" height="4.8" fill="#2d2e34" stroke="#15161a" stroke-width=".5"/><path d="M12.5 14.1H17.5V16.6Q17.5 19 15 19Q12.5 19 12.5 16.6Z" fill="#3a3b42" stroke="#15161a" stroke-width=".7"/><path d="M13.1 14.6H16.9" stroke="#6a6b74" stroke-width=".5"/><circle cx="15" cy="16" r=".65" fill="#0b0b0e"/><path d="M14.65 16.3L14.45 17.7H15.55L15.35 16.3Z" fill="#0b0b0e"/></svg>`,
  chestOpen: () => `<svg viewBox="0 0 30 27" width="30" height="27"><path d="M4.6 2.4H25.4Q27.1 2.5 27.7 4.6L24.6 11.2H5.4L2.3 4.6Q2.9 2.5 4.6 2.4Z" fill="#5a5f66" stroke="#3e2c20" stroke-width=".9" stroke-linejoin="round"/><path d="M5.3 4.6H24.7L22.8 9.9H7.2Z" fill="#14161a"/><path d="M6.2 2.9H23.8Q25.4 3.1 25.9 4.1H4.1Q4.6 3.1 6.2 2.9Z" fill="#7d6253"/><path d="M2.5 12.6L5.4 10.8H24.6L27.5 12.6Z" fill="#857b76" stroke="#3e2c20" stroke-width=".8" stroke-linejoin="round"/><path d="M5.6 12.1L6.4 11.5H23.6L24.4 12.1Z" fill="#0f1013"/><rect x="2.5" y="12.6" width="25" height="11.4" rx="1.2" fill="#5a5f66" stroke="#3e2c20" stroke-width="1"/><rect x="4.6" y="14.4" width="20.8" height="7.8" rx=".7" fill="#7d6253" stroke="#3e2c20" stroke-width=".6"/><g fill="#3e2c20"><circle cx="3.7" cy="13.9" r=".42"/><circle cx="26.3" cy="13.9" r=".42"/><circle cx="3.7" cy="22.8" r=".42"/><circle cx="26.3" cy="22.8" r=".42"/></g><path d="M13.1 12.6H16.9V15.8Q16.9 17.3 15 17.3Q13.1 17.3 13.1 15.8Z" fill="#544a45" stroke="#3e2c20" stroke-width=".6"/><path d="M14.6 15.4L15.9 19.3" stroke="#3e2c20" stroke-width="1.6" stroke-linecap="round"/><path d="M14.6 15.4L15.9 19.3" stroke="#5e5550" stroke-width=".8" stroke-linecap="round"/></svg>`,
  chestSpecial: () => `<svg viewBox="0 0 30 27" width="38" height="34"><g fill="#f3c46a"><path d="M3.4 2.2L4 4.1L5.9 4.7L4 5.3L3.4 7.2L2.8 5.3L.9 4.7L2.8 4.1Z"/><path d="M26.6 1.2L27.1 2.6L28.5 3.1L27.1 3.6L26.6 5L26.1 3.6L24.7 3.1L26.1 2.6Z"/><path d="M27.6 13.4L28 14.4L29 14.8L28 15.2L27.6 16.2L27.2 15.2L26.2 14.8L27.2 14.4Z"/></g><rect x="3.2" y="12.4" width="23.6" height="11.6" rx="1.3" fill="#fbb317" stroke="#6b4510" stroke-width="1"/><path d="M3.7 17.5Q14 21.5 26.3 15.2V22.8Q26.3 23.5 25.6 23.5H4.4Q3.7 23.5 3.7 22.8Z" fill="#f2911b"/><path d="M3.2 12.6V10.2Q3.2 4.1 9 4H21Q26.8 4.1 26.8 10.2V12.6Z" fill="#ffd23a" stroke="#6b4510" stroke-width="1"/><path d="M7.4 5.6H14.2" stroke="#fff3b8" stroke-width=".9" stroke-linecap="round"/><path d="M3.2 12.6V10.2Q3.2 4.1 8.2 4H9.8Q6.2 6 5.9 12.6Z" fill="#f7a31d" stroke="#6b4510" stroke-width=".7" stroke-linejoin="round"/><path d="M26.8 12.6V10.2Q26.8 4.1 21.8 4H20.2Q23.8 6 24.1 12.6Z" fill="#f7a31d" stroke="#6b4510" stroke-width=".7" stroke-linejoin="round"/><rect x="3.2" y="11.6" width="23.6" height="1.7" rx=".4" fill="#ffc62a" stroke="#6b4510" stroke-width=".7"/><rect x="14.1" y="4" width="1.8" height="8" fill="#ffbf1f" stroke="#6b4510" stroke-width=".6"/><g fill="#ffc62a" stroke="#6b4510" stroke-width=".6"><path d="M3.2 20.6Q6 20.6 6.2 23.5H4.5Q3.2 23.5 3.2 22.2Z"/><path d="M26.8 20.6Q24 20.6 23.8 23.5H25.5Q26.8 23.5 26.8 22.2Z"/><path d="M3.2 13.3H6.1Q6.1 16 3.2 16.2Z"/><path d="M26.8 13.3H23.9Q23.9 16 26.8 16.2Z"/></g><g fill="#6b4510"><circle cx="4.1" cy="14.2" r=".38"/><circle cx="25.9" cy="14.2" r=".38"/><circle cx="4.1" cy="22.6" r=".38"/><circle cx="25.9" cy="22.6" r=".38"/></g><path d="M15 9.6L17.5 11.1V14.3L15 15.8L12.5 14.3V11.1Z" fill="#e7a52b" stroke="#6b4510" stroke-width=".7" stroke-linejoin="round"/><path d="M15 10.6L16.6 11.6V13.8L15 14.8L13.4 13.8V11.6Z" fill="#c8173f"/><path d="M15 10.6L16.6 11.6V12.6L15 12Z" fill="#ff6f8e"/><path d="M15 12V14.8L13.4 13.8V12.6Z" fill="#8e0f2c" opacity=".7"/></svg>`,
  shield: c => `<svg viewBox="0 0 30 34" width="30" height="34"><path d="M15 1.6L27.6 7.1V16Q27.6 27.6 15 32.6Q2.4 27.6 2.4 16V7.1Z" fill="${c}" stroke="#0b0809" stroke-width="1.3" stroke-linejoin="round"/><path d="M15 1.6L27.6 7.1V16Q27.6 27.6 15 32.6Q2.4 27.6 2.4 16V7.1Z" fill="#000" opacity=".55"/><path d="M15 4.3L25 8.7V16Q25 25.7 15 30Q5 25.7 5 16V8.7Z" fill="${c}"/><path d="M15 4.3L25 8.7V16Q25 25.7 15 30Z" fill="#000" opacity=".13"/><path d="M15 9.4V25.2M10 14.8H20" stroke="#ece3cc" stroke-width="3.1" stroke-linecap="round"/></svg>`
};
const flagIcons = {};
const flagIcon = (c, emb, ec) => { const k = c + (emb || '') + (ec || ''); return flagIcons[k] || (flagIcons[k] = L.icon({className:'mimg', iconSize:[20,24], iconAnchor:[4,23],
  iconUrl:svgUrl(GFX.flag(safeColor(c), emb, ec && safeColor(ec)))})); };
const chestIcons = {};
const chestIcon = (open, big) => { const k = (open ? 'o' : 'c') + (big ? 'b' : ''); return chestIcons[k] || (chestIcons[k] = L.icon({className:'cimg' + (open ? ' opened' : ''), iconSize:big?[38,34]:[30,27], iconAnchor:big?[19,30]:[15,24],
  iconUrl:svgUrl((big ? GFX.chestSpecial() : open ? GFX.chestOpen() : GFX.chest()).replace(/(<svg[^>]*>)/, '$1<ellipse cx="15" cy="25.4" rx="12.5" ry="1.6" fill="#000" opacity=".35"/>'))})); };

/* ---------- aldea medieval: edificios de fantasía en el centro de las manzanas ---------- */
const SH = '<ellipse cx="20" cy="34.4" rx="15" ry="2.6" fill="#000" opacity=".28"/>';
// Edificios (Bloque 2, rediseño): lienzo 40×40, piso en y≈34, sin el rojo de jugador
const BLD = {
  casa: SH + '<path d="M7.8 21.3L14.6 11L21.2 21.3V34H7.8Z" fill="#7a5a3b"/><rect x="7.8" y="21.3" width="13.4" height="1.3" fill="#5f452f"/><rect x="21" y="21.3" width="11.8" height="12.7" fill="#a17a4b"/><rect x="21" y="21.3" width="11.8" height="1.3" fill="#7e5f3c"/><rect x="26.4" y="8.4" width="2.4" height="3.2" fill="#b98757"/><rect x="26.4" y="8.4" width="1" height="3.2" fill="#a3502f"/><path d="M14.6 10.7H27.2L33.8 21.4H20.9Z" fill="#c9653f"/><path d="M7.3 21.4L14.6 10.7L21.6 21.4" fill="none" stroke="#a3462a" stroke-width="1.3" stroke-linejoin="round"/><path d="M17.8 13.4h1.5M17.3 14.2h1.5M24.6 13.8h1.5M24.1 14.6h1.5M27.8 17.6h1.5" stroke="#a9492b" stroke-width=".6"/><rect x="13.3" y="15.2" width="2.6" height="2.6" fill="#3f2a2c" stroke="#6b4a2a" stroke-width=".5"/><g fill="#b48b58" stroke="#5e3d22" stroke-width=".6"><rect x="10.9" y="25.2" width="3.9" height="3.9"/><rect x="27.4" y="25.2" width="3.9" height="3.9"/></g><path d="M12.85 25.2V29.1M10.9 27.15H14.8M29.35 25.2V29.1M27.4 27.15H31.3" stroke="#5e3d22" stroke-width=".5"/><rect x="22.4" y="25.2" width="3.6" height="8.8" fill="#5c3a1e"/><rect x="25.4" y="25.2" width=".7" height="8.8" fill="#3d2420"/><rect x="22.4" y="25.2" width="3.7" height=".7" fill="#3d2420"/>',
  casas: SH + '<path d="M6.4 21.6L12 24.2V34L6.4 31.5Z" fill="#8a5b30"/><path d="M12 22.4L18.3 15.6L24.6 22.4V34H12Z" fill="#b47840"/><path d="M4.2 21.4L10.6 13.6L18.3 14.6L12.4 22.8Z" fill="#9c5536"/><path d="M11.5 22.6L18.3 14.4L25.1 22.6L24 23.5L18.3 16.9L12.6 23.5Z" fill="#bf6c4c"/><rect x="15.4" y="26.4" width="3.8" height="7.6" fill="#613620"/><rect x="18.5" y="26.4" width=".7" height="7.6" fill="#4b2a18"/><path d="M24.6 24.2L27.6 25.7V34L24.6 32.6Z" fill="#7e5229"/><path d="M27.6 24.6L32.6 18.7L37.6 24.6V34H27.6Z" fill="#b47840"/><path d="M24.6 23.4L29.6 17.6L32.6 18L28.1 25Z" fill="#844429"/><path d="M27.1 24.8L32.6 18.2L38.3 24.8L37.3 25.6L32.6 20.1L28 25.6Z" fill="#a85836"/><rect x="30.9" y="27.8" width="3.3" height="6.2" fill="#613620"/>',
  bosque: '<ellipse cx="10" cy="33.4" rx="5" ry="1.3" fill="#000" opacity=".28"/><ellipse cx="31" cy="33.8" rx="5" ry="1.3" fill="#000" opacity=".28"/><ellipse cx="20" cy="35" rx="6.5" ry="1.4" fill="#000" opacity=".3"/><path d="M10 33V25M31 33.6V25" stroke="#6b3f28" stroke-width="2.2" stroke-linecap="round"/><path d="M25.5 32V27" stroke="#5f554e" stroke-width="1.8" stroke-linecap="round"/><circle cx="14" cy="14.7" r="6.5" fill="#6d9a4c"/><circle cx="14" cy="15.5" r="6.5" fill="#557f45"/><circle cx="19" cy="12.2" r="5" fill="#6d9a4c"/><circle cx="19" cy="13" r="5" fill="#557f45"/><circle cx="26.5" cy="11.2" r="7.5" fill="#74a04d"/><circle cx="26.5" cy="12" r="7.5" fill="#5f873f"/><circle cx="31" cy="14.6" r="5.5" fill="#74a04d"/><circle cx="31" cy="15.4" r="5.5" fill="#5f873f"/><circle cx="19" cy="19" r="5" fill="#3f6834"/><circle cx="25" cy="19" r="5" fill="#3f6834"/><circle cx="10" cy="20.7" r="7" fill="#74a04d"/><circle cx="10" cy="21.5" r="7" fill="#5f873f"/><circle cx="31" cy="21.2" r="6.8" fill="#74a04d"/><circle cx="31" cy="22" r="6.8" fill="#5f873f"/><path d="M32.6 17.4Q35.4 18.4 35.8 21.4" fill="none" stroke="#74a04d" stroke-width=".8" stroke-linecap="round"/><path d="M20 34.6V28.2M20 30L17.6 27.4M20 30L22.4 27.4" stroke="#6e625a" stroke-width="1.7" stroke-linecap="round"/><circle cx="15" cy="24.6" r="4.2" fill="#3f6834"/><circle cx="25" cy="24.6" r="4.2" fill="#3f6834"/><circle cx="16.2" cy="21.8" r="4.3" fill="#6a9a4a"/><circle cx="16.2" cy="22.6" r="4.3" fill="#527e42"/><circle cx="20" cy="19.4" r="4.8" fill="#6a9a4a"/><circle cx="20" cy="20.2" r="4.8" fill="#527e42"/><circle cx="23.8" cy="21.8" r="4.3" fill="#6a9a4a"/><circle cx="23.8" cy="22.6" r="4.3" fill="#527e42"/><circle cx="20" cy="24.4" r="4.6" fill="#527e42"/>',
  torre: SH.replace('rx="15"', 'rx="10"') + '<rect x="15" y="13.2" width="10" height="20.8" fill="#968d80"/><rect x="15" y="13.2" width="2.8" height="20.8" fill="#aaa294"/><rect x="22.2" y="13.2" width="2.8" height="20.8" fill="#7c7468"/><g fill="#bdb5a6" opacity=".8"><rect x="15.4" y="15" width="1.6" height="1"/><rect x="16.8" y="19.4" width="1.8" height="1.1"/><rect x="15.4" y="24" width="1.6" height="1"/><rect x="16.8" y="28.6" width="1.8" height="1.1"/><rect x="22.6" y="17" width="1.6" height="1"/><rect x="22.6" y="26" width="1.6" height="1"/></g><g fill="#7c7468"><rect x="19" y="18.4" width="2.4" height=".9"/><rect x="18.2" y="23.6" width="2.2" height=".9"/><rect x="20.2" y="28.4" width="2.4" height=".9"/></g><path d="M14.4 12.2H25.6V13.6H14.4Z" fill="#8a8276"/><g fill="#8a8276"><rect x="14.6" y="13.4" width="1" height="1.3"/><rect x="16.6" y="13.4" width="1" height="1.3"/><rect x="18.6" y="13.4" width="1" height="1.3"/><rect x="20.6" y="13.4" width="1" height="1.3"/><rect x="22.6" y="13.4" width="1" height="1.3"/><rect x="24.4" y="13.4" width="1" height="1.3"/></g><path d="M13.2 12.4L20 2.4L26.8 12.4Z" fill="#6c5878"/><path d="M20 2.4L26.8 12.4H22.6Z" fill="#584666"/><path d="M15.6 9.6H24.4M17.3 7H22.7M18.8 4.8H21.2" stroke="#4e3e5a" stroke-width=".4"/><path d="M19.2 18V16.2A.8.8 0 0 1 20.8 16.2V18Z" fill="#3a3530"/><path d="M16.4 23.4V25M23.6 21V22.6M20 27.6V29.2" stroke="#2a2528" stroke-width=".55" stroke-linecap="round"/><path d="M18.9 34V31.8A1.1 1.1 0 0 1 21.1 31.8V34Z" fill="#45332f"/>',
  taberna: SH + '<rect x="11.5" y="26" width="15.4" height="8" fill="#d6aa78"/><rect x="11.5" y="26" width="6" height="8" fill="#b98a5f"/><path d="M11.8 26V34M17.4 26V34M26.6 26V34" stroke="#5c3a1e" stroke-width=".7"/><rect x="20.4" y="27.3" width="3.8" height="6.7" fill="#5c3a1e"/><rect x="21" y="27.9" width="2.6" height="6.1" fill="#1d1d23"/><rect x="13.6" y="28.4" width="2.2" height="2" fill="#1d1d23"/><rect x="13.6" y="28.4" width=".5" height="2" fill="#5c3a1e"/><rect x="10" y="19.2" width="18.2" height="6.9" fill="#ddb282"/><rect x="10" y="19.2" width="7" height="6.9" fill="#c3925f"/><path d="M10.3 19.2V26.1M17 19.2V26.1M21.3 19.2V26.1M24.3 19.2V26.1M27.9 19.2V26.1M10 25.9H28.2M10.6 19.8L13.4 25.6M16.4 19.8L13.6 25.6M17.4 19.8L20.4 25.6M27.4 19.8L24.8 25.6" stroke="#5c3a1e" stroke-width=".7"/><rect x="22.1" y="21.2" width="1.6" height="1.8" fill="#1d1d23"/><path d="M17.2 19.2L22.6 12.6L28 19.2Z" fill="#e0b584"/><path d="M22.6 13V19.2M22.6 16.8L19.6 13.9M22.6 16.8L25.6 13.9M17.6 19.2H28" stroke="#5c3a1e" stroke-width=".7"/><path d="M8.8 19.4L15.2 11.4H23L16.6 19.4Z" fill="#4e2a26"/><path d="M10.4 17.4H18.2M12 15.4H19.8M13.6 13.4H21.4M12 19.4L14.2 17.4M15.6 17.4L17.4 15.4M14.6 15.4L16.4 13.4M18.2 13.4L19.6 11.4" stroke="#331a18" stroke-width=".4"/><path d="M16.4 19.6L22.6 12L29 19.6" fill="none" stroke="#6e3a33" stroke-width="1.1" stroke-linejoin="round"/><path d="M28.2 22.8H32.4" stroke="#5c3a1e" stroke-width=".7" stroke-linecap="round"/><path d="M30 22.8V23.9M31.9 22.8V23.9" stroke="#9a8a80" stroke-width=".35"/><rect x="29.3" y="23.8" width="3.4" height="2.5" rx=".4" fill="#7a4a2a"/><path d="M29.6 24.6H32.3M29.6 25.5H31.6" stroke="#5c3418" stroke-width=".3"/>',
  molino: SH.replace('rx="15"', 'rx="10"') + '<path d="M14.2 34L15.3 27.4H24.7L25.8 34Z" fill="#87817a"/><path d="M21.6 27.4H24.7L25.8 34H22.2Z" fill="#6f6a64"/><path d="M14.2 34L15.3 27.4H17.2L16.8 34Z" fill="#9a958d"/><g fill="#a9a49b"><rect x="15.6" y="28.4" width="1.6" height=".7"/><rect x="18.6" y="29.8" width="1.6" height=".7"/><rect x="22.6" y="28.8" width="1.6" height=".7"/><rect x="16.2" y="31.6" width="1.6" height=".7"/><rect x="22.8" y="31.8" width="1.6" height=".7"/></g><path d="M18.9 34V31.9A1.1 1.1 0 0 1 21.1 31.9V34Z" fill="#241f27"/><path d="M15.3 27.4L16.5 18.6H23.5L24.7 27.4Z" fill="#8d5a32"/><path d="M15.3 27.4L16.5 18.6H18.4L17.8 27.4Z" fill="#a8703f"/><path d="M21.6 18.6H23.5L24.7 27.4H22.4Z" fill="#6f4426"/><rect x="15.2" y="26.7" width="9.6" height=".8" fill="#6a3f22"/><rect x="19.2" y="21.6" width="1.8" height="1.9" fill="#3a2a1e" stroke="#6a4a30" stroke-width=".4"/><path d="M14 18.8L20 12.8L26 18.8Z" fill="#2b2530"/><path d="M20 12.8L26 18.8H22.4Z" fill="#1f1b23"/><g transform="rotate(45 20 15.4)"><rect x="20.5" y="3.4" width="3.6" height="10.4" fill="#f1e6cc" stroke="#9c7748" stroke-width=".45"/><path d="M20.5 5.9H24.1M20.5 8.5H24.1M20.5 11.1H24.1M22.3 3.4V13.8" stroke="#b9956a" stroke-width=".35"/><path d="M20 15.4V3" stroke="#6b4226" stroke-width=".9" stroke-linecap="round"/></g><g transform="rotate(135 20 15.4)"><rect x="20.5" y="3.4" width="3.6" height="10.4" fill="#f1e6cc" stroke="#9c7748" stroke-width=".45"/><path d="M20.5 5.9H24.1M20.5 8.5H24.1M20.5 11.1H24.1M22.3 3.4V13.8" stroke="#b9956a" stroke-width=".35"/><path d="M20 15.4V3" stroke="#6b4226" stroke-width=".9" stroke-linecap="round"/></g><g transform="rotate(225 20 15.4)"><rect x="20.5" y="3.4" width="3.6" height="10.4" fill="#f1e6cc" stroke="#9c7748" stroke-width=".45"/><path d="M20.5 5.9H24.1M20.5 8.5H24.1M20.5 11.1H24.1M22.3 3.4V13.8" stroke="#b9956a" stroke-width=".35"/><path d="M20 15.4V3" stroke="#6b4226" stroke-width=".9" stroke-linecap="round"/></g><g transform="rotate(315 20 15.4)"><rect x="20.5" y="3.4" width="3.6" height="10.4" fill="#f1e6cc" stroke="#9c7748" stroke-width=".45"/><path d="M20.5 5.9H24.1M20.5 8.5H24.1M20.5 11.1H24.1M22.3 3.4V13.8" stroke="#b9956a" stroke-width=".35"/><path d="M20 15.4V3" stroke="#6b4226" stroke-width=".9" stroke-linecap="round"/></g><circle cx="20" cy="15.4" r="1.4" fill="#a87b54" stroke="#6b4226" stroke-width=".5"/><circle cx="20" cy="15.4" r=".55" fill="#6b4226"/>',
  templo: SH + '<rect x="16.6" y="13.6" width="6.6" height="8.4" fill="#e6dfd0"/><rect x="16.6" y="13.6" width="2.4" height="8.4" fill="#cfc6b4"/><path d="M17.5 17.4V16.2A.7.7 0 0 1 18.9 16.2V17.4ZM20.6 17.4V16.1A.85.85 0 0 1 22.3 16.1V17.4Z" fill="#3a2a20"/><path d="M15.4 13.9L19.9 2.8L24.4 13.9Z" fill="#555b66"/><path d="M15.4 13.9L19.9 2.8L19.2 13.9Z" fill="#454a54"/><path d="M15 13.9H24.8L23.8 12.7H16Z" fill="#5d636e"/><path d="M19.9 3.2V.8M19 1.6H20.8" stroke="#555b66" stroke-width=".6" stroke-linecap="round"/><rect x="10.2" y="24.6" width="6.6" height="9.4" fill="#cfc6b4"/><rect x="10.2" y="24.6" width="6.6" height=".7" fill="#b3a998"/><path d="M11.3 29.4V27.9A.6.6 0 0 1 12.5 27.9V29.4ZM13.9 29.4V27.9A.6.6 0 0 1 15.1 27.9V29.4Z" fill="#3a2a20"/><path d="M9.4 24.8L15.6 17.8H21.4L16.6 24.8Z" fill="#474c56"/><path d="M16.6 24.8L21.6 18.8L26.8 24.8V34H16.6Z" fill="#e6dfd0"/><path d="M16 25.2L21.6 18.6L27.4 25.2" fill="none" stroke="#5d636e" stroke-width="1" stroke-linejoin="round"/><rect x="21" y="21.8" width="1.4" height="1.8" fill="#3a2a20"/><path d="M20.2 34V29.4A1.5 1.5 0 0 1 23.2 29.4V34Z" fill="#3a2a20"/><path d="M22.6 28.1A1.5 1.5 0 0 1 23.2 29.4V34H22.6Z" fill="#5e3e2a"/><g fill="#5e3e2a"><rect x="17.4" y="26.4" width="1.6" height=".6"/><rect x="10.2" y="31" width="1.2" height=".6"/><rect x="25.6" y="31.6" width="1.2" height=".6"/></g>',
  granja: SH + '<rect x="9" y="20.6" width="15.2" height="13.4" fill="#9a4532"/><rect x="9" y="20.6" width="4.4" height="13.4" fill="#873a2a"/><path d="M7.2 20.9L16.6 12.4L26 20.9Z" fill="#7a3226"/><path d="M16.6 12.4L26 20.9H21.6Z" fill="#6a2a20"/><rect x="13.8" y="25.2" width="5.6" height="8.8" fill="#9a4532" stroke="#eadfc8" stroke-width=".9"/><path d="M14.2 25.6L19 33.6M19 25.6L14.2 33.6" stroke="#eadfc8" stroke-width=".8"/><rect x="15.6" y="22" width="2" height="1.6" fill="#3a1d16"/><circle cx="28.7" cy="29.6" r="4.4" fill="#e8b43a" stroke="#c98f24" stroke-width=".5"/><path d="M28.9 29.6A.9.9 0 1 0 28.1 30.6A1.8 1.8 0 1 0 30.4 28.1A2.8 2.8 0 1 0 25.9 30.8" fill="none" stroke="#c98f24" stroke-width=".55" stroke-linecap="round"/>',
  castillo: SH + '<rect x="6" y="13.4" width="8.6" height="20.6" fill="#a89c8c"/><rect x="25.4" y="13.4" width="8.6" height="20.6" fill="#8c8478"/><rect x="14.6" y="21.4" width="10.8" height="12.6" fill="#a69a8a"/><rect x="14.6" y="21.4" width=".8" height="12.6" fill="#8c8278"/><g fill="#a89c8c"><rect x="6" y="11.4" width="2" height="2.2"/><rect x="9.3" y="11.4" width="2" height="2.2"/><rect x="12.6" y="11.4" width="2" height="2.2"/></g><g fill="#8c8478"><rect x="25.4" y="11.4" width="2" height="2.2"/><rect x="28.7" y="11.4" width="2" height="2.2"/><rect x="32" y="11.4" width="2" height="2.2"/></g><g fill="#a69a8a"><rect x="16.2" y="19.4" width="1.8" height="2.2"/><rect x="19.1" y="19.4" width="1.8" height="2.2"/><rect x="22" y="19.4" width="1.8" height="2.2"/></g><rect x="9.1" y="16.4" width="2.2" height="3.2" fill="#2c2a24"/><rect x="28.6" y="16.4" width="2.2" height="3.2" fill="#2c2a24"/><g fill="#85796d"><rect x="6" y="15" width="1.5" height=".8"/><rect x="11.2" y="21.8" width="3.4" height="1"/><rect x="6" y="26.8" width="2.2" height="1"/><rect x="7.2" y="28.8" width="2.4" height="1"/><rect x="16" y="22" width="2.4" height="1"/><rect x="21.6" y="22" width="2.4" height="1"/><rect x="16.2" y="29.6" width="2.4" height="1"/><rect x="25.4" y="26.6" width="3.4" height="1"/><rect x="25.4" y="28.4" width="3.2" height="1"/><rect x="31.8" y="21.8" width="2.2" height="1"/><rect x="32.2" y="30.6" width="1.8" height="1"/></g><path d="M17.6 34V28.6A2.4 2.4 0 0 1 22.4 28.6V34Z" fill="#7b7268"/><path d="M18.5 34V28.8A1.5 1.5 0 0 1 21.5 28.8V34Z" fill="#2c2a24"/>'
};
const BTYPES = [['casa',28],['casas',14],['bosque',18],['torre',8],['taberna',8],['molino',7],['templo',6],['castillo',5],['granja',6]];
function strHash(t){ let h = 2166136261; for(let i=0;i<t.length;i++){ h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function pickType(h){ let r = h % 100; for(const [t, w] of BTYPES){ if(r < w) return t; r -= w; } return 'casa'; }
const bldIcons = {};
const bldIcon = t => bldIcons[t] || (bldIcons[t] = L.icon({className:'mimg', iconSize:[40,40], iconAnchor:[20,32], iconUrl:svgUrl(`<svg viewBox="0 0 40 40" width="40" height="40">${BLD[t]}</svg>`)}));
const bgrid = new Map(), BCELL = 0.0004, BLDS = [];
// Índice espacial de cuadras: cada consulta mira solo las cuadras cercanas, no todas las cargadas
const SGRID = new Map(), GC = 0.002;
function gridKeys(bb, m){ const out = []; for(let i=Math.floor((bb[0]-m)/GC); i<=Math.floor((bb[2]+m)/GC); i++) for(let j=Math.floor((bb[1]-m)/GC); j<=Math.floor((bb[3]+m)/GC); j++) out.push(i+':'+j); return out; }
function gridAdd(sg){ for(const k of gridKeys(sg.bb, 0)){ let c = SGRID.get(k); if(!c) SGRID.set(k, c = new Set()); c.add(sg); } }
function gridDel(sg){ for(const k of gridKeys(sg.bb, 0)){ const c = SGRID.get(k); if(c){ c.delete(sg); if(!c.size) SGRID.delete(k); } } }
function segsNear(p, m){ const seen = new Set(); for(const k of gridKeys([p[0], p[1], p[0], p[1]], m)) for(const sg of (SGRID.get(k) || [])) seen.add(sg); return seen; }
function nearStreet(p, m){
  const mg = m/90000;
  for(const s of segsNear(p, mg*1.2)){
    if(p[0] < s.bb[0]-mg || p[0] > s.bb[2]+mg || p[1] < s.bb[1]-mg*1.2 || p[1] > s.bb[3]+mg*1.2) continue;
    if(project(p, s).d < m) return true;
  }
  return false;
}
function tooClose(p, m){
  const ci = Math.floor(p[0]/BCELL), cj = Math.floor(p[1]/BCELL);
  for(let i=ci-1;i<=ci+1;i++) for(let j=cj-1;j<=cj+1;j++) for(const q of (bgrid.get(i+':'+j) || [])) if(dist(p, q) < m) return true;
  return false;
}
function placeBuildings(segs){
  for(const s of segs){
    if(s.len < 45) continue;
    const a = s.xy[0], b = s.xy[s.xy.length-1], L2 = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1;
    const nx = -(b[1]-a[1])/L2, ny = (b[0]-a[0])/L2, d = Math.max(28, Math.min(52, s.len*0.42));
    for(const sd of [1, -1]){
      const p = [s.mid[0] + ny*d*sd/110574, s.mid[1] + nx*d*sd/(111320*Math.cos(rad(s.mid[0])))];
      if(nearStreet(p, 20) || tooClose(p, 34)) continue;
      const k = Math.floor(p[0]/BCELL) + ':' + Math.floor(p[1]/BCELL);
      bgrid.set(k, (bgrid.get(k) || []).concat([p]));
      const t = pickType(strHash(Math.round(p[0]/0.00025) + ',' + Math.round(p[1]/0.00028)));
      BLDS.push({p, k, m:L.marker(p, {icon:bldIcon(t), interactive:false, keyboard:false, zIndexOffset:-1000}).addTo(town)});
    }
  }
}
function addLabel(s){
  if(!s.name || s.len < 70) return;
  const a = map.latLngToLayerPoint(s.coords[0]), b = map.latLngToLayerPoint(s.coords[s.coords.length-1]);
  let ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
  if(ang > 90) ang -= 180; if(ang < -90) ang += 180;
  s.label = L.marker(s.mid, {interactive:false, keyboard:false, icon:L.divIcon({className:'', iconSize:[0,0],
    html:`<div class="lbl" style="transform:translate(-50%,-50%) rotate(${ang.toFixed(1)}deg)">${esc(s.name)}</div>`})});
  labels.addLayer(s.label);
}
const syncLabels = () => { const on = map.getZoom() >= 16;
  for(const g of [town, labels]){ if(on && !map.hasLayer(g)) g.addTo(map); if(!on && map.hasLayer(g)) map.removeLayer(g); } };
map.on('zoomend', syncLabels); syncLabels();
function styleFor(s){
  const o = S.owners.get(s.id);
  if(!o) return {color:'#b59a6a', weight:6, opacity:.95};
  const mine = S.me && o.owner === S.me.id;
  return {color:safeColor(o.color), weight:mine ? 8 : 6, opacity:mine ? .95 : .8};
}
const hearts = (hp, max) => '♥'.repeat(Math.max(0, hp|0)) + '♡'.repeat(Math.max(0, (max|0) - (hp|0)));
const heartsFor = lvl => lvl <= 3 ? 3 : lvl <= 6 ? 4 : lvl <= 9 ? 5 : 6;
function defIcon(d){
  const c = safeColor(d.color), lv = d.level ? 'Nv ' + d.level : 'Nv ?';
  return L.divIcon({className:'', iconSize:[44,52], iconAnchor:[22,44], html:`<div class="sold">${GFX.shield(c)}<i>${esc(hearts(d.hp, d.max_hp))}</i><b>${esc(lv)}</b></div>`});
}
function paint(s){
  s.line.setStyle(styleFor(s));
  const o = S.owners.get(s.id), d = S.defs.get(s.id);
  const icon = d ? defIcon(d) : o ? flagIcon(o.color, o.emblem, o.clanColor) : null;
  if(icon){ if(s.flag) s.flag.setIcon(icon); else s.flag = L.marker(s.mid, {icon, interactive:false, keyboard:false}).addTo(flags); s.flag.setZIndexOffset(d ? 500 : 0); }
  else if(s.flag){ flags.removeLayer(s.flag); s.flag = null; }
}
async function loadDefenders(){
  if(!S.segs.size) return;
  const all = [...S.segs.values()];
  const bb = [Math.min(...all.map(s=>s.bb[0])), Math.min(...all.map(s=>s.bb[1])), Math.max(...all.map(s=>s.bb[2])), Math.max(...all.map(s=>s.bb[3]))];
  let rows;
  try{ rows = await store.defendersIn(bb); }catch(e){ LOGF('defensores: ' + e.message); return; }
  const old = S.defs; S.defs = new Map((rows || []).map(r => [r.block_id, r]));
  for(const id of new Set([...old.keys(), ...S.defs.keys()])){ const s = S.segs.get(id); if(s) paint(s); }
}
setInterval(() => { if(!document.hidden) loadDefenders(); }, 60000);
function setOwner(o, notify){
  const prev = S.owners.get(o.id);
  if(o.owner) S.owners.set(o.id, o); else S.owners.delete(o.id);
  const s = S.segs.get(o.id);
  if(s) paint(s);
  const wasMine = prev && prev.owner === S.me.id, isMine = o.owner === S.me.id;
  if(notify && wasMine && !isMine){
    S.me.blocks = Math.max(0, S.me.blocks-1);
    toast(`¡${o.name || 'Alguien'} te ganó ${s && s.name ? s.name : 'una cuadra'}! Caminala de nuevo para recuperarla.`, 'lose');
    if(navigator.vibrate) navigator.vibrate([80,60,80]);
  }
  if(notify && !wasMine && isMine) S.me.blocks++;
  if(!isMine){ const c = S.cover.get(o.id); if(c){ c.fill(0); c.claimed = 0; } }
  hud();
}

/* ---------- lugares y cofres ---------- */
function addPlace(pl){
  if(S.places.has(pl.key)) return;
  pl.marker = L.marker([pl.lat, pl.lon], {icon:chestIcon(S.opened.has(pl.key), pl.fixed), keyboard:false}).addTo(chests);
  pl.marker.on('click', () => { if(!S.sim) toast(`${pl.name} · ${S.opened.has(pl.key) ? 'ya lo abriste hoy, volvé mañana' : `+${pl.coins} monedas al pasar caminando`}`); });
  S.places.set(pl.key, pl);
}
async function addDailyChests(segs){
  const day = S.day;
  for(const s of segs){
    const h = await dailyHash(s.id, day);
    if(day !== S.day) return;
    if(h % 25 === 0) addPlace({key:'d:'+s.id, name:CHEST_NAMES[(h>>>5) % CHEST_NAMES.length], lat:s.mid[0], lon:s.mid[1], r:CFG.PLACE_R, coins:2 + (Math.floor(h/25) % 3)*2});
  }
}
async function loadFixedPlaces(){
  try{ for(const p of await store.places()) addPlace({key:'p:'+p.id, name:p.name, lat:p.lat, lon:p.lon, r:p.radius_m, coins:p.coins, fixed:true}); }catch(e){ console.warn('lugares', e); }
}
async function loadOpened(){ try{ S.opened = new Set(await store.myCheckins()); for(const pl of S.places.values()) pl.marker.setIcon(chestIcon(S.opened.has(pl.key), pl.fixed)); }catch(e){} }
async function checkPlaces(p){
  for(const pl of S.places.values()){
    if(S.opened.has(pl.key) || pl.busy || (pl.retry && Date.now() < pl.retry)) continue;
    if(dist(p, [pl.lat, pl.lon]) > pl.r) continue;
    pl.busy = true;
    try{
      const r = await store.checkin(pl, p);
      if(r.ok){
        S.opened.add(pl.key); pl.marker.setIcon(chestIcon(true, pl.fixed));
        const cr = r.credited_coins ?? r.gained_coins, lk = (r.gained_coins||0) - (cr||0);
        S.session.coins += r.gained_coins || 0;
        toast(`¡${pl.name}! +${r.gained_coins} monedas${lk > 0 ? ` (${lk} en camino: se acreditan mientras caminás)` : ''} · +${r.gained_xp} XP`, 'win');
        if(navigator.vibrate) navigator.vibrate([60,40,120]);
        applyState(r);
      }else if(/abriste/.test(r.reason)){ S.opened.add(pl.key); pl.marker.setIcon(chestIcon(true, pl.fixed)); }
      else { pl.retry = Date.now() + 20000; status(r.reason); }
    }catch(e){ pl.retry = Date.now() + 20000; console.warn(e); }
    pl.busy = false;
  }
}
setInterval(() => {   // a medianoche cambian los cofres
  if(today() === S.day) return;
  S.day = today();
  for(const [k, pl] of S.places) if(k.startsWith('d:')){ chests.removeLayer(pl.marker); S.places.delete(k); }
  S.opened.clear(); addDailyChests([...S.segs.values()]); loadOpened();
}, 60000);

/* ---------- carga de calles alrededor ---------- */
// Saca del mapa lo que quedó lejos (por ejemplo, andando en auto o moto): el celular no se pone lento
const KEEP_M = 2500;
function prune(p){
  let n = 0;
  for(const sg of [...S.segs.values()]){
    if(dist(sg.mid, p) < KEEP_M || sg === (S.cur && S.cur.s)) continue;
    lines.removeLayer(sg.line); if(sg.label) labels.removeLayer(sg.label); if(sg.flag){ flags.removeLayer(sg.flag); sg.flag = null; }
    gridDel(sg); S.segs.delete(sg.id); S.cover.delete(sg.id); n++;
  }
  for(let i = BLDS.length-1; i >= 0; i--){
    const b = BLDS[i]; if(dist(b.p, p) < KEEP_M) continue;
    town.removeLayer(b.m); const c = bgrid.get(b.k); if(c){ const r = c.filter(q => q !== b.p); if(r.length) bgrid.set(b.k, r); else bgrid.delete(b.k); }
    BLDS.splice(i, 1);
  }
  for(const [k, pl] of [...S.places]) if(k.startsWith('d:') && dist([pl.lat, pl.lon], p) > KEEP_M){ chests.removeLayer(pl.marker); S.places.delete(k); }
  if(n) LOGF(`mapa: saqué ${n} cuadras lejanas`);
}
async function maybeFetch(p){
  if(S.fetching || Date.now() < S.nextFetch) return;
  if(S.fetchCenter && dist(S.fetchCenter, p) < CFG.FETCH_RADIUS_M*0.45) return;
  S.fetching = true; status('Cargando las cuadras de la zona…');
  try{
    const segs = await getStreets(p);
    S.fetchCenter = p;
    const fresh = segs.filter(s => !S.segs.has(s.id));
    for(const s of fresh){
      S.segs.set(s.id, s); gridAdd(s);
      s.line = L.polyline(s.coords, styleFor(s)).addTo(lines);
      s.line.on('click', () => { if(!S.sim) info(s); });
      addLabel(s);
    }
    if(fresh.length){
      const bb = [Math.min(...fresh.map(s=>s.bb[0])), Math.min(...fresh.map(s=>s.bb[1])), Math.max(...fresh.map(s=>s.bb[2])), Math.max(...fresh.map(s=>s.bb[3]))];
      await S.ready;
      for(const o of await store.loadBlocks(fresh, bb)) setOwner(o, false);
      loadDefenders();
      addDailyChests(fresh);
      placeBuildings(fresh);
    }
    prune(p);
    status(`${S.segs.size} cuadras en juego a tu alrededor`);
  }catch(e){
    console.error(e); S.nextFetch = Date.now() + 15000;
    status('No pude cargar las calles; reintento en unos segundos');
  }finally{ S.fetching = false; }
}

/* ---------- caminar, trotar o ir en vehículo ---------- */
// Velocidad promedio de los últimos ~10 s (evita saltos del GPS) + pasos reales del sensor del celular.
// Un auto o una moto pueden ir lento, pero no dan pasos: sin pasos de trote, lo rápido no cuenta.
const G = {trk:[], log:[], sensor:null, vehUntil:0, mode:'', base:null, pool:0, allow:0};
async function stepsStart(){
  if(!STEPS || G.sensor !== null) return;
  try{ const r = await STEPS.start(); G.sensor = !!r.available; LOGF('contador de pasos: ' + (r.available ? 'activo' : (r.reason || 'no disponible'))); }
  catch(e){ G.sensor = false; LOGF('contador de pasos: ' + (e.message || e)); }
}
async function stepsPoll(){
  if(!G.sensor) return;
  try{
    const r = await STEPS.get(); if(!(r.steps >= 0)) return;
    const now = Date.now(); G.log.push({t:now, s:r.steps}); while(G.log.length && now - G.log[0].t > 120000) G.log.shift();
    if(G.base === null) G.base = r.steps;
    if(r.steps > G.base){ G.pool += r.steps - G.base; G.base = r.steps; }
  }catch(e){}
}
function cadence(){   // pasos por minuto en los últimos ~45 s (null si todavía no hay datos)
  if(!G.sensor || G.log.length < 2) return null;
  const last = G.log[G.log.length-1], now = Date.now();
  let ref = null; for(const e of G.log) if(now - e.t <= 60000 && last.t - e.t >= 15000){ ref = e; break; }
  if(!ref) return null;
  return (last.s - ref.s) / ((now - ref.t) / 60000);
}
function avgKmh(p, ts){
  G.trk.push({p, t:ts}); while(G.trk.length > 2 && ts - G.trk[0].t > 12000) G.trk.shift();
  const a = G.trk[0]; if(ts - a.t < 6000) return null;
  let d = 0; for(let i=1;i<G.trk.length;i++) d += dist(G.trk[i-1].p, G.trk[i].p);
  return d / ((ts - a.t)/1000) * 3.6;
}
function gait(kmh, avg){
  const now = Date.now(), v = avg === null ? kmh : avg;
  if(avg !== null && avg > CFG.VEHICLE_KMH) G.vehUntil = now + 120000;
  if(now < G.vehUntil) return {ok:false, mode:'veh', msg:`🚗 Parece que vas en vehículo: no cuenta. Bajate y caminá o trotá`};
  if(kmh > 45) return {ok:false, mode:'', msg:'Salto del GPS, lo ignoro'};
  if(v <= CFG.WALK_MAX_KMH) return {ok:true, mode:'walk'};
  if(v > CFG.RUN_MAX_KMH) return {ok:false, mode:'veh', msg:`A ${Math.round(v)} km/h no cuenta: solo caminando o trotando`};
  if(!G.sensor){
    if(v <= CFG.NOSENSOR_MAX_KMH) return {ok:true, mode:'run'};
    return {ok:false, mode:'veh', msg:`A ${Math.round(v)} km/h no cuenta. Para trotar más rápido, dale permiso de "Actividad física" a Conquista`};
  }
  const c = cadence();
  if(c === null) return {ok:false, mode:'chk', msg:'🏃 Verificando que estés trotando…'};
  if(c >= CFG.MIN_RUN_CADENCE) return {ok:true, mode:'run'};
  return {ok:false, mode:'veh', msg:`No detecto pasos de trote a ${Math.round(v)} km/h: en bici, moto o auto no cuenta`};
}
const MODE_TXT = {walk:'🚶 Caminando: cuenta', run:'🏃 Trotando: ¡cuenta igual que caminar!'};

/* ---------- GPS y conquista ---------- */
function onFix(lat, lon, acc, ts){
  const p = [lat, lon];
  if(!S.firstFix){ S.firstFix = true; LOGF(`GPS: primera ubicación a los ${((Date.now() - T0)/1000).toFixed(1)} s (±${Math.round(acc)} m)`); }
  if(acc > CFG.MAX_ACC_M){
    if(acc < 3000){ if(!S.followed){ map.setView(p, 16); S.followed = true; } maybeFetch(p); }
    status(`GPS impreciso (±${Math.round(acc)} m), esperando mejor señal…`); return;
  }
  S.pos = p; S.fixAt = Date.now();
  if(Date.now() - (S.savedPosAt || 0) > 30000){ S.savedPosAt = Date.now(); try{ localStorage.setItem('cq_lastpos', JSON.stringify(p)); }catch(e){} }
  meDot.setLatLng(p); accCircle.setLatLng(p).setRadius(acc);
  if(!map.hasLayer(meDot)){ accCircle.addTo(map); meDot.addTo(map); }
  if(!S.followed || !S.preciseOnce){ map.setView(p, 17); S.followed = true; S.preciseOnce = true; }
  else if(S.walking && Date.now() > S.freeUntil && !map.getBounds().pad(-0.25).contains(p)) map.panTo(p);
  maybeFetch(p);
  if(!S.walking){ S.last = null; return; }
  if(S.last){
    const d = dist(S.last.p, p), dt = (ts - S.last.t)/1000;
    if(dt > CFG.MAX_GAP_S){ S.last = {p, t:ts}; return; }
    if(d < 4) return;
    const kmh = dt > 0 ? d/dt*3.6 : 999;
    stepsPoll();
    const g = S.sim ? {ok:true, mode:'walk'} : gait(kmh, avgKmh(p, ts));
    if(!g.ok){ S.last = {p, t:ts}; G.pool = 0; G.allow = 0; if(g.mode !== G.mode || Date.now() - (G.msgAt||0) > 15000){ status(g.msg); G.msgAt = Date.now(); } G.mode = g.mode; return; }
    if(g.mode !== G.mode){ status(MODE_TXT[g.mode]); G.mode = g.mode; }
    addDistance(d);
    if(S.pend.m >= 150 && Date.now() - (S.lastFlush||0) > 25000) flush();
    const n = Math.ceil(d/8);
    for(let i=1;i<=n;i++) sample(lerp(S.last.p, p, i/n));
  }else sample(p);
  S.last = {p, t:ts};
  checkPlaces(p);
  hud();
}
function addDistance(d){
  let st = d / CFG.STRIDE_M;
  if(G.sensor && G.log.length){ G.allow += d / 0.35; st = Math.min(G.pool, G.allow); G.pool -= st; G.allow -= st; }   // pasos reales del sensor (llegan en tandas)
  S.session.steps = (S.session.steps || 0) + st;
  S.me.m += d; S.me.steps += st; S.pend.m += d; S.pend.steps += st; S.session.m += d;
}
function sample(p){
  const mLat = 0.0004, mLon = 0.0005; let best = null;
  for(const s of segsNear(p, mLon)){
    if(p[0] < s.bb[0]-mLat || p[0] > s.bb[2]+mLat || p[1] < s.bb[1]-mLon || p[1] > s.bb[3]+mLon) continue;
    const r = project(p, s);
    if(r.d < CFG.SNAP_M && (!best || r.d < best.r.d)) best = {s, r};
  }
  if(!best) return;
  const s = best.s;
  let c = S.cover.get(s.id);
  if(!c){ c = new Uint8Array(s.nb); S.cover.set(s.id, c); }
  c[Math.min(s.nb-1, Math.floor(best.r.along / s.len * s.nb))] = 1;
  const frac = c.reduce((a,b) => a+b, 0) / s.nb;
  S.cur = {s, frac};
  const o = S.owners.get(s.id);
  if(o && o.owner === S.me.id) c.claimed = 1;
  if(frac >= CFG.CLAIM_COVER && !c.claimed){ c.claimed = 1; conquer(s, p); }
}
async function conquer(s, p){
  const prev = S.owners.get(s.id);
  setOwner({id:s.id, owner:S.me.id, name:S.me.name, color:S.me.color, clan:S.me.clan && S.me.clan.id, emblem:S.me.clan && S.me.clan.emblem, clanColor:S.me.clan && S.me.clan.color, clanName:S.me.clan && S.me.clan.name}, false);
  S.me.blocks++; S.session.blocks++;
  const undo = msg => {
    if(prev) setOwner(prev, false); else setOwner({id:s.id, owner:null}, false);
    S.me.blocks = Math.max(0, S.me.blocks-1); S.session.blocks = Math.max(0, S.session.blocks-1);
    const c = S.cover.get(s.id); if(c) c.claimed = 0;
    toast('No se pudo conquistar: ' + msg, 'lose'); hud();
  };
  try{
    const r = await store.conquer(s, p);
    if(r.ok === false) return undo(r.reason || 'rechazado');
    const nm = s.name ? s.name : 'la cuadra';
    if(r.ally){
      if(prev) setOwner(prev, false); else setOwner({id:s.id, owner:null}, false);
      S.me.blocks = Math.max(0, S.me.blocks-1); S.session.blocks = Math.max(0, S.session.blocks-1);
      const c = S.cover.get(s.id); if(c){ c.fill(0); c.claimed = 1; }
      toast(`🤝 ${nm} es de ${r.owner_name || 'un compañero'}, de tu clan: entre compañeros no se roban cuadras`);
      applyState(r); hud();
      return;
    }
    if(r.protected){
      if(prev) setOwner(prev, false); else setOwner({id:s.id, owner:null}, false);
      S.me.blocks = Math.max(0, S.me.blocks-1); S.session.blocks = Math.max(0, S.session.blocks-1);
      const c = S.cover.get(s.id); if(c){ c.fill(0); c.claimed = 0; }
      toast(`🛡 ${r.owner_name || 'Otro jugador'} acaba de conquistar ${nm}: queda protegida ${Math.max(1, Math.ceil((r.seconds_left || 120)/60))} min más. Volvé a pasar después.`, 'lose');
      applyState(r); hud();
      return;
    }
    if(r.defended){
      if(prev) setOwner(prev, false); else setOwner({id:s.id, owner:null}, false);
      S.me.blocks = Math.max(0, S.me.blocks-1); S.session.blocks = Math.max(0, S.session.blocks-1);
      const c = S.cover.get(s.id); if(c){ c.fill(0); c.claimed = 0; }
      const who = r.owner_name || 'un rival';
      const msg = {
        hit: `⚔ Golpeaste al defensor de ${who}: le quedan ${r.hp} de ${r.max_hp} corazones. +5 XP`,
        cooldown: `Ya golpeaste a este defensor. Podés volver a golpearlo en 10 minutos.`,
        healed: `¡El curador ${who} sanó a su defensor! Vuelve a tener todos sus corazones.`,
        trade: `Tu atacante (Nv ${r.atk_level}) y el defensor (Nv ${r.def_level}) cayeron. Pasá de nuevo para conquistar.`
      }[r.event] || `${nm} está defendida.`;
      toast(msg, r.event === 'hit' || r.event === 'trade' ? 'win' : 'lose');
      if(navigator.vibrate) navigator.vibrate(r.event === 'hit' ? [60,40,60] : 200);
      if(S.defs.has(s.id) && r.hp !== undefined){ S.defs.get(s.id).hp = r.hp; paint(s); }
      applyState(r); loadDefenders(); hud();
      return;
    }
    if(r.event === 'killed' || r.event === 'attacker_won'){
      S.defs.delete(s.id); paint(s);
      toast(r.event === 'killed' ? `💥 ¡Derribaste al defensor y conquistaste ${nm}!` : `⚔ ¡Tu atacante venció al defensor y conquistaste ${nm}!`, 'win');
    }else toast(prev ? `¡Le ganaste ${nm} a ${prev.name}! +15 XP` : `¡Conquistaste ${nm}! +10 XP`, 'win');
    if(navigator.vibrate) navigator.vibrate(120);
    applyState(r);
  }catch(e){ console.error(e); undo(e.message || 'error de conexión'); }
}
async function flush(){
  if(S.pend.m < 1 || !S.pos) return;
  S.lastFlush = Date.now();
  const m = Math.min(S.pend.m, 3000), st = Math.round(Math.min(S.pend.steps, 5000));
  S.pend.m -= m; S.pend.steps = Math.max(0, S.pend.steps - st);
  try{ applyState(await store.addWalk(m, st, S.pos)); }catch(e){ S.pend.m += m; S.pend.steps += st; }
}
setInterval(() => { if(S.walking) flush(); }, 30000);

/* ---------- estado del jugador y niveles ---------- */
function applyState(r){
  if(!r || r.xp === undefined) return;
  const before = levelOf(S.me.xp);
  S.me.xp = Number(r.xp) || 0; S.me.coins = r.coins|0; S.me.locked = r.coins_locked|0;
  if(r.blocks_owned !== undefined) S.me.blocks = r.blocks_owned;
  if(r.clan !== undefined){ const k = JSON.stringify(r.clan); if(k !== JSON.stringify(S.me.clan || null)){ S.me.clan = r.clan; updateClanBtn(); } }
  if(r.total_m !== undefined){ S.me.m = Number(r.total_m) + S.pend.m; S.me.steps = Number(r.total_steps) + S.pend.steps; }
  const after = levelOf(S.me.xp);
  for(let L = before+1; L <= after; L++) levelUp(L);
  hud();
}
function levelUp(L){
  const item = itemAt(S.me.avatar, L);
  if(navigator.vibrate) navigator.vibrate([100,50,100,50,200]);
  if(S.walking){ S.lvQueue.push(L); toast(`¡Subiste a nivel ${L}! ${item ? 'Desbloqueaste: ' + item : ''}`, 'win'); return; }
  openSheet(`<h2>¡Nivel ${L}!</h2>${lvBlock(L)}${adCards('Equipate como tu avatar', 2)}<button class="close" data-close>¡Seguir conquistando!</button>`);
}
const lvBlock = L => `<div class="lvup">${avatarSVG(S.me.avatar, S.me.color, L)}<div><b>Nivel ${L} · ${esc(titleOf(L))}</b>${itemAt(S.me.avatar, L) ? 'Desbloqueaste: ' + esc(itemAt(S.me.avatar, L)) : 'Tu leyenda sigue creciendo'}</div></div>`;

async function toggleWalk(){
  if(!S.walking && !(S.me && S.me.id)){ toast('Conectando… esperá un segundo y tocá de nuevo'); return; }
  S.walking = !S.walking;
  if(S.walking){
    S.cover.clear(); S.last = null; S.cur = null; S.session = {m:0, steps:0, blocks:0, coins:0, xp0:S.me.xp}; S.lvQueue = [];
    G.trk = []; G.vehUntil = 0; G.mode = ''; G.base = null; G.pool = 0; G.allow = 0;
    if(NATIVE){
      try{ await LN.requestPermissions(); }catch(e){}
      await stepsStart(); stepsPoll();
      await startNativeGPS(true);
      status('Caminando o trotando: podés bloquear el celular y guardarlo');
    }else{
      try{ if('wakeLock' in navigator) S.wake = await navigator.wakeLock.request('screen'); }catch(e){}
      status('Caminando: mirá el camino y dejá la pantalla encendida');
    }
    if(S.pos) map.setView(S.pos, 17);
  }else{
    await flush();
    if(NATIVE) startNativeGPS(false);
    try{ S.wake && S.wake.release(); }catch(e){} S.wake = null;
    const gx = Math.round(S.me.xp - S.session.xp0);
    openSheet(`<h2>${S.session.blocks ? '¡Buena caminata, conquistador!' : 'Caminata terminada'}</h2>
      ${S.lvQueue.length ? lvBlock(S.lvQueue[S.lvQueue.length-1]) : ''}
      <div class="big"><div><b>${fmtKm(S.session.m)}</b><span>km</span></div><div><b>${fmtN(S.session.steps || 0)}</b><span>pasos</span></div><div><b>${S.session.blocks}</b><span>cuadras</span></div><div><b>+${S.session.coins}</b><span>monedas</span></div></div>
      <p class="note">Ganaste ${gx} XP. Tus banderas quedan plantadas hasta que alguien camine esas cuadras: volvé a salir para defenderlas.</p>
      ${adCards(S.lvQueue.length ? 'Equipate como tu avatar' : 'Equipate para la próxima salida', 2)}
      <button class="close" data-close>Volver al mapa</button>`);
    S.lvQueue = [];
    status('Listo. Tocá “Empezar” cuando salgas de nuevo');
  }
  hud();
}
document.addEventListener('visibilitychange', async () => {
  if(document.visibilityState === 'visible' && S.walking && 'wakeLock' in navigator){ try{ S.wake = await navigator.wakeLock.request('screen'); }catch(e){} }
  if(document.visibilityState === 'hidden') flush();
});

let bgId = null;
async function startNativeGPS(background){
  if(bgId){ try{ await BG.removeWatcher({id:bgId}); }catch(e){} bgId = null; }
  const opts = {requestPermissions:true, stale:false, distanceFilter:5};
  if(background){ opts.backgroundTitle = 'Conquista está registrando tu caminata'; opts.backgroundMessage = 'Guardá el celular y seguí caminando. Tocá para volver al juego.'; }
  bgId = await BG.addWatcher(opts, (loc, err) => {
    if(err){
      if(err.code === 'NOT_AUTHORIZED'){
        openSheet(`<h2>Necesitamos tu ubicación</h2><p class="note" style="margin-top:0">Conquista usa el GPS para saber qué cuadras caminaste. Activá el permiso de ubicación para la app.</p><button class="close" id="gset">Abrir configuración</button><button data-close style="width:100%;margin-top:8px;background:none;color:var(--mute)">Ahora no</button>`);
        $('#gset').onclick = () => BG.openSettings();
      }else status('Sin señal de GPS');
      return;
    }
    if(loc) onFix(loc.latitude, loc.longitude, Math.min(loc.accuracy || 10, 999), loc.time || Date.now());
  });
}
function startGPS(){
  if(NATIVE) return startNativeGPS(false);
  if(VIEW){
    if(!('geolocation' in navigator)){ maybeFetch(CFG.DEFAULT_CENTER); return; }
    navigator.geolocation.getCurrentPosition(p => onFix(p.coords.latitude, p.coords.longitude, Math.min(p.coords.accuracy, 20), Date.now()),
      () => maybeFetch(CFG.DEFAULT_CENTER), {enableHighAccuracy:false, timeout:10000, maximumAge:600000});
    return;
  }
  if(!('geolocation' in navigator)){ status('Este navegador no tiene GPS'); maybeFetch(CFG.DEFAULT_CENTER); return; }
  navigator.geolocation.watchPosition(
    pos => { if(!S.sim) onFix(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, pos.timestamp); },
    err => { if(S.pos && Date.now() - (S.fixAt||0) < 15000) return; status(err.code === 1 ? 'Activá el permiso de ubicación para jugar' : 'Sin señal de GPS'); if(!S.pos) maybeFetch(CFG.DEFAULT_CENTER); },
    {enableHighAccuracy:true, maximumAge:0, timeout:20000});
}

/* ---------- simulación (pruebas) ---------- */
map.on('click', e => { if(S.sim) S.simTarget = [e.latlng.lat, e.latlng.lng]; });
map.on('moveend', () => { if(VIEW){ const c = map.getCenter(); maybeFetch([c.lat, c.lng]); } });
setInterval(() => {
  if(!S.sim || !S.simTarget) return;
  const mc = map.getCenter(), cur = S.pos || [mc.lat, mc.lng];
  const d = dist(cur, S.simTarget), stp = CFG.SIM_SPEED_MS;
  const np = d <= stp ? S.simTarget : lerp(cur, S.simTarget, stp/d);
  if(d <= stp) S.simTarget = null;
  onFix(np[0], np[1], 5, Date.now());
}, 1000);

/* ---------- interfaz ---------- */
async function loadProducts(){ try{ PRODUCTS = await store.products(); }catch(e){ console.warn('productos', e); } }
function hud(){
  if(!S.me) return;
  $('#hb').textContent = fmtS(S.me.blocks);
  $('#hk').textContent = fmtKm(S.me.m);
  $('#hp').textContent = fmtS(S.me.steps);
  $('#hc').textContent = fmtS(S.me.coins);
  const L = levelOf(S.me.xp);
  if(S.avKey !== L + S.me.color + JSON.stringify(S.me.avatar)){ S.avKey = L + S.me.color + JSON.stringify(S.me.avatar); $('#meAv').innerHTML = avatarSVG(S.me.avatar, S.me.color, L); }
  $('#meLv').textContent = L;
  meDot.setStyle({fillColor:safeColor(S.me.color)});
  const go = $('#bGo'); go.textContent = VIEW ? 'DESCARGAR LA APP' : S.walking ? 'TERMINAR' : 'EMPEZAR A CAMINAR'; go.classList.toggle('on', S.walking);
  if(VIEW && S.visitor){ $('#cn').textContent = 'Se juega con la app de Android. Acá ves el mapa y el ranking.'; $('#cp').textContent = ''; $('#cf').style.width = '0'; return; }
  if(S.walking && S.cur){
    const o = S.owners.get(S.cur.s.id), mine = o && o.owner === S.me.id;
    $('#cn').textContent = (S.cur.s.name || 'Cuadra sin nombre') + (mine ? ' · tuya' : o ? ` · de ${o.name}` : ' · libre');
    const pc = Math.min(100, Math.round(S.cur.frac / CFG.CLAIM_COVER * 100));
    $('#cp').textContent = mine ? 'TUYA' : pc + '%';
    $('#cf').style.width = (mine ? 100 : pc) + '%';
  }else if(S.walking){
    $('#cn').textContent = `Sesión: ${fmtKm(S.session.m)} km · ${S.session.blocks} cuadras. Buscá una calle…`; $('#cp').textContent = ''; $('#cf').style.width = '0';
  }else{
    const nx = xpFor(L+1), cu = xpFor(L);
    $('#cn').textContent = `Nivel ${L} · ${titleOf(L)} — ${fmtN(nx - S.me.xp)} XP para el próximo`;
    $('#cp').textContent = ''; $('#cf').style.width = Math.round((S.me.xp - cu)/(nx - cu)*100) + '%';
  }
}
let stT; function status(t){ const el = $('#st'); el.textContent = t; el.hidden = false; clearTimeout(stT); stT = setTimeout(() => el.hidden = true, 6000); }
let tT; function toast(t, kind){ const el = $('#toast'); el.textContent = t; el.className = 'toast show ' + (kind||''); clearTimeout(tT); tT = setTimeout(() => el.className = 'toast', 4200); }
function info(s){
  const o = S.owners.get(s.id), d = S.defs.get(s.id), mine = o && S.me && o.owner === S.me.id, nm = s.name || 'Cuadra sin nombre';
  if(S.planting && !VIEW){
    const ally = o && S.me.clan && o.clan === S.me.clan.id;
    if(!mine && !ally){ toast('Elegí una cuadra tuya o de tu clan para plantar el defensor', 'lose'); return; }
    if(d){ toast('Esa cuadra ya tiene un defensor', 'lose'); return; }
    const id = S.planting; S.planting = null;
    store.plant(id, s.id).then(r => { toast(`🛡 Defensor plantado en ${nm}: ${r.hp} corazones durante 7 días`, 'win'); loadDefenders(); })
      .catch(e => toast(e.message, 'lose'));
    return;
  }
  if(d){
    const lv = d.level ? `nivel ${d.level}` : 'nivel ? (solo un mago lo ve)';
    toast(`${nm} · defensor de ${d.name} (${CLASSES[d.cls] ? CLASSES[d.cls].name.toLowerCase() : 'jugador'}), ${lv}: ${hearts(d.hp, d.max_hp)}`, mine ? 'win' : '');
    return;
  }
  toast(`${nm} · ${Math.round(s.len)} m · ${o ? (mine ? 'tuya' + (VIEW ? '' : ': podés plantarle un defensor desde el Ejército') : 'bandera de ' + o.name + (o.clanName ? ` (clan ${o.clanName})` : '')) : 'libre, ¡caminala!'}`);
}
function openSheet(html){ $('#panel').innerHTML = html; $('#sheet').classList.add('open'); $('#panel').scrollTop = 0; }
function closeSheet(){ $('#sheet').classList.remove('open'); }
$('#sheet').addEventListener('click', e => { if(S.lockSheet) return; if(e.target.id === 'sheet' || e.target.closest('[data-close]')) closeSheet(); });

// Foto del jugador (si subió una) o su avatar
function faceOf(p){
  return p.photo ? `<img class="face" src="${esc(p.photo)}" alt="" loading="lazy" style="border-color:${esc(p.color || '#888')}">` : avatarSVG(p.avatar, p.color, p.level|0 || 1);
}
// Recorta la foto en cuadrado de 320 px y la achica a JPG liviano
function photoToJpeg(file){
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const S2 = 320, c = document.createElement('canvas'); c.width = c.height = S2;
      const side = Math.min(im.naturalWidth, im.naturalHeight);
      c.getContext('2d').drawImage(im, (im.naturalWidth-side)/2, (im.naturalHeight-side)/2, side, side, 0, 0, S2, S2);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.82));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No se pudo leer la imagen')); };
    im.src = url;
  });
}
async function showRanking(by){
  openSheet('<h2>Ranking</h2><p class="note">Cargando…</p>');
  let list;
  try{ [list] = await Promise.all([store.ranking(by), loadMvps()]); }catch(e){ openSheet(`<h2>Ranking</h2><p class="note">No se pudo cargar: ${esc(e.message)}</p><button class="close" data-close>Cerrar</button>`); return; }
  list.sort((a,b) => by==='km' ? b.m-a.m : by==='xp' ? b.xp-a.xp : b.blocks-a.blocks);
  const val = p => by==='km' ? fmtKm(p.m)+' km' : by==='xp' ? 'Nv ' + p.level : fmtN(p.blocks)+' cuadras';
  openSheet(`<h2>Ranking del barrio</h2>
    <div class="tabs"><button data-by="blocks" class="${by==='blocks'?'sel':''}">Cuadras</button><button data-by="km" class="${by==='km'?'sel':''}">Km</button><button data-by="xp" class="${by==='xp'?'sel':''}">Nivel</button></div>
    <ol class="rank">${list.length ? list.map((p,i) => `<li class="${p.id===S.me.id?'me':''}"><em>${i+1}</em>${faceOf(p)}<span>${esc(p.name)}${p.id===S.me.id?' (vos)':''}${MVPS.has(p.id) ? ' ' + mvpSVG(18) : ''}<small>Nivel ${p.level|0 || 1} · ${esc(titleOf(p.level|0 || 1))}</small>${p.instagram ? `<small><a href="https://instagram.com/${encodeURIComponent(p.instagram)}" target="_blank" rel="noopener">@${esc(p.instagram)}</a></small>` : ''}</span><b>${val(p)}</b></li>`).join('') : '<li><span>Todavía no hay jugadores. ¡Sé el primero!</span></li>'}</ol>
    ${adCards('Equipate en Linkshop', 2)}
    <button class="close" data-close>Volver al mapa</button>`);
  $('#panel').querySelectorAll('[data-by]').forEach(b => b.onclick = () => showRanking(b.dataset.by));
}

function showProfile(){
  if(!S.me) return toast('Conectando… esperá un segundo');
  const simOk = DEMO || CFG.ALLOW_SIM, L = levelOf(S.me.xp), nx = xpFor(L+1), cu = xpFor(L);
  let av = Object.assign({skin:0, hair:0}, S.me.avatar), color = S.me.color;   // incluye cls
  const draw = () => {
    $('#pav').innerHTML = avatarSVG(av, color, L);
    $('#panel').querySelectorAll('[data-skin]').forEach(b => b.classList.toggle('sel', +b.dataset.skin === av.skin));
    $('#panel').querySelectorAll('[data-hair]').forEach(b => { b.classList.toggle('sel', +b.dataset.hair === av.hair); b.innerHTML = avatarSVG(Object.assign({}, av, {hair:+b.dataset.hair}), color, 1); });
    $('#panel').querySelectorAll('[data-c]').forEach(b => b.classList.toggle('sel', b.dataset.c === color));
  };
  openSheet(`<div class="hero"><div id="pav"></div><div><div class="t">${esc(S.me.name)}</div><div class="s">Nivel ${L} · ${esc(titleOf(L))}</div>
      <div class="xpbar"><i style="width:${Math.round((S.me.xp-cu)/(nx-cu)*100)}%"></i></div><div class="s">${fmtN(S.me.xp)} / ${fmtN(nx)} XP</div></div></div>
    <div class="lvup" style="display:block"><b>${fmtN(S.me.coins)} monedas${S.me.locked ? ` <small style="font:400 13px Barlow,system-ui,sans-serif;color:var(--mute)">+${fmtN(S.me.locked)} en camino</small>` : ''}</b>
      <div class="xpbar"><i style="width:${Math.min(100, Math.round(S.me.coins % CFG.COUPON_COINS / CFG.COUPON_COINS*100))}%"></i></div>
      <div class="s" style="margin-top:6px">${S.me.coins >= CFG.COUPON_COINS ? `¡Podés pasar ${fmtN(Math.floor(S.me.coins/CFG.COUPON_COINS)*S.rate)} puntos a tu cuenta de Linkshop!` : `Te faltan ${fmtN(CFG.COUPON_COINS - S.me.coins)} monedas para ganar ${fmtN(S.rate)} puntos Linkshop ($${fmtN(S.rate)} para gastar en la tienda)`}</div>
      ${S.me.coins >= CFG.COUPON_COINS ? '<button class="close" id="predeem" style="margin-top:10px">Pasar monedas a puntos Linkshop</button>' : ''}
      <button id="phist" style="min-height:40px;background:none;color:var(--sign);font-size:14px;padding:0;margin-top:6px">Ver mis canjes</button></div>
    <button id="prec" class="close" style="margin-top:10px;background:var(--asph2);color:var(--chalk)">📅 Mi registro: pasos y km por día, mes y año</button>
    <a class="close" id="pent" href="/entrenamiento/" style="display:block;box-sizing:border-box;margin-top:10px;text-align:center;text-decoration:none;background:var(--asph2);color:var(--chalk)">💪 Entrenamiento: mi rutina del gym</a>${NATIVE?'\n    <button class="close" data-home style="margin-top:10px;background:var(--asph2);color:var(--chalk)">⌂ Volver al inicio</button>':''}
    <div class="unl">${itemsOf(S.me.avatar).slice(1).map((it,i) => `<span class="${L >= i+2 ? 'on' : ''}">Nv ${i+2}: ${esc(it)}</span>`).join('')}</div>
    <p class="note">Sumás XP conquistando cuadras (+10, o +15 si se la ganás a otro), caminando (+20 por km) y abriendo cofres (+25).</p>
    <div class="lvup" style="margin-top:12px"><div style="flex:1"><b>${esc((CLASSES[S.me.avatar && S.me.avatar.cls] || {name:'Sin personaje'}).name)}</b>${esc((CLASSES[S.me.avatar && S.me.avatar.cls] || {skill:'Elegí tu personaje'}).skill)}</div><button id="pcls" style="min-height:44px;padding:0 14px">Cambiar</button></div>
    <label>Foto de perfil <small style="color:var(--mute);font-weight:400">(opcional, se ve en el ranking)</small></label>
    <div class="photo"><div id="pph"></div><div style="display:flex;flex-direction:column;gap:8px;flex:1">
      <label class="btnlike" for="pfile">${S.me.photo ? 'Cambiar foto' : 'Subir foto'}</label><input type="file" id="pfile" accept="image/*" hidden>
      ${S.me.photo ? '<button id="pphdel" style="background:none;color:var(--mute);min-height:36px">Sacar foto</button>' : ''}</div></div>
    <label for="pig">Tu Instagram <small style="color:var(--mute);font-weight:400">(opcional)</small></label>
    <div class="code"><span style="align-self:center;color:var(--mute);padding-left:4px">@</span><input type="text" id="pig" maxlength="60" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="tu_usuario" value="${esc(S.me.instagram || '')}"></div>
    <label class="chk"><input type="checkbox" id="pigpub" ${S.me.igPublic ? 'checked' : ''}> Mostrar mi Instagram en el ranking</label>
    <label for="pn">Nombre de jugador</label><input type="text" id="pn" maxlength="24" value="${esc(S.me.name)}">
    <label>Tono de piel</label><div class="sw">${SKINS.map((c,i) => `<button data-skin="${i}" style="background:${c}" aria-label="Tono ${i+1}"></button>`).join('')}</div>
    <label>Peinado</label><div class="hairs">${HAIRS.map((n,i) => `<button data-hair="${i}" aria-label="${n}"></button>`).join('')}</div>
    <label>Color de tu bandera y tu ropa</label><div class="sw">${COLORS.map(c => `<button data-c="${c}" style="background:${c}" aria-label="Color ${c}"></button>`).join('')}</div>
    <label for="pst">Largo de tu paso (cm), para estimar pasos</label><input type="number" id="pst" min="40" max="120" value="${Math.round(CFG.STRIDE_M*100)}">
    ${simOk ? `<label class="chk"><input type="checkbox" id="psim" ${S.sim?'checked':''}> Simular caminata (tocá el mapa para moverte)</label>` : ''}
    ${store.playerCode ? `<label for="pcode">Tu código de jugador (para seguir en otro celular; no lo compartas)</label>
      <div class="code"><input type="text" id="pcode" value="${esc(store.playerCode())}" readonly><button id="pcopy">Copiar</button></div>
      <p class="note">Con este código también ves tus estadísticas en ${esc(WEB_URL.replace(/^https?:\/\//,''))}.</p>
      <label for="pnew">¿Ya jugabas en otro celular? Pegá tu código</label>
      <div class="code"><input type="text" id="pnew" placeholder="Código de jugador"><button id="puse">Usar</button></div>` : ''}
    <p class="note">Monedas: 1 cada 2 km caminados, y de 2 a 6 por cofre (10 en lugares especiales). Se acreditan hasta 4 por km caminado; las de más quedan en camino hasta que sigas caminando. Cada 100 monedas se pasan a ${fmtN(S.rate)} puntos Linkshop. ${DEMO ? 'Modo demo: tus datos quedan en este celular.' : ''}</p>
    <button class="close" id="psave">Guardar</button>
    <button id="pdiag" style="width:100%;margin-top:8px;background:none;color:var(--mute);font-size:14px">Diagnóstico</button>`);
  $('#pdiag').onclick = showDiag;
  $('#pph').innerHTML = S.me.photo ? `<img class="face big" src="${esc(S.me.photo)}" alt="Tu foto">` : '<div class="face big empty">Sin foto</div>';
  $('#pfile').onchange = async e => {
    const f = e.target.files && e.target.files[0]; if(!f) return;
    $('#pph').innerHTML = '<div class="face big empty">Subiendo…</div>';
    try{ const jpg = await photoToJpeg(f); const r = await store.uploadPhoto(jpg); S.me.photo = r.photo; toast('¡Foto actualizada!'); }
    catch(err){ toast('No se pudo subir: ' + err.message, 'lose'); }
    showProfile();
  };
  if($('#pphdel')) $('#pphdel').onclick = async () => { try{ await store.removePhoto(); S.me.photo = null; }catch(err){ toast(err.message, 'lose'); } showProfile(); };
  $('#pcls').onclick = () => showClassPicker(false);
  $('#panel').querySelectorAll('[data-skin]').forEach(b => b.onclick = () => { av.skin = +b.dataset.skin; draw(); });
  $('#panel').querySelectorAll('[data-hair]').forEach(b => b.onclick = () => { av.hair = +b.dataset.hair; draw(); });
  $('#panel').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { color = b.dataset.c; draw(); });
  draw();
  if($('#predeem')) $('#predeem').onclick = showRedeem;
  $('#phist').onclick = showHistory;
  $('#prec').onclick = () => showRecord('dia', 'km');
  if($('#pcopy')) $('#pcopy').onclick = async () => { try{ await navigator.clipboard.writeText(store.playerCode()); toast('Código copiado'); }catch(e){ $('#pcode').select(); } };
  if($('#puse')) $('#puse').onclick = async () => { try{ await store.useCode($('#pnew').value); }catch(e){ toast(e.message, 'lose'); } };
  $('#psave').onclick = async () => {
    const name = $('#pn').value.trim().slice(0,24) || S.me.name;
    const stride = Number($('#pst').value); if(stride >= 40 && stride <= 120){ CFG.STRIDE_M = stride/100; try{ localStorage.setItem('cuadras_stride', CFG.STRIDE_M); }catch(e){} }
    if($('#psim')){ S.sim = $('#psim').checked; if(S.sim && !S.pos){ const c = map.getCenter(); onFix(c.lat, c.lng, 5, Date.now()); } $('#demo').hidden = !(DEMO || S.sim); $('#demo').textContent = S.sim ? 'SIMULANDO · tocá el mapa' : 'MODO DEMO'; }
    try{
      const ig = $('#pig').value.trim(), pub = $('#pigpub').checked;
      if(ig !== (S.me.instagram || '') || pub !== S.me.igPublic){ const r = await store.setSocial(ig, pub); S.me.instagram = r.instagram || ''; S.me.igPublic = r.ig_public !== false; }
      await store.updateMe({name, color, avatar:av});
      S.me.name = name; S.me.color = color; S.me.avatar = av;
      for(const [id,o] of S.owners) if(o.owner === S.me.id){ o.name = name; o.color = color; const s = S.segs.get(id); if(s) paint(s); }
      closeSheet(); hud();
    }catch(e){ toast('No se pudo guardar: ' + e.message, 'lose'); }
  };
}

/* ---------- soldados, cuartel e íconos (Fase 2) ---------- */
// Soldado 60×80: Recluta (Nv 1-3), Veterano (4-6), Élite (7+). El color del jugador va en túnica y escudo.
function soldierSVG(kind, level, color){
  const c = safeColor(color), t = level <= 3 ? 0 : level <= 6 ? 1 : 2, sk = '#f2c9a0', DK = '#1b1410';
  const def = kind === 'def';
  let s = `<svg viewBox="0 0 60 80" aria-hidden="true"><ellipse cx="30" cy="76.5" rx="17" ry="2.6" fill="#000" opacity=".3"/>`;
  if(def) s += `<path d="M13 76V12" stroke="#6b4226" stroke-width="1.8" stroke-linecap="round"/><path d="M13 3.5L15.2 11.5H10.8Z" fill="#cfd5dc" stroke="#7d858f" stroke-width=".5"/>` + (t === 2 ? `<path d="M13 13.5Q16 15 14.5 19.5" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>` : '');
  // piernas y botas
  const leg = t === 0 ? sk : t === 1 ? '#2c2f36' : '#a7afb8';
  s += `<rect x="23.6" y="55" width="5" height="14" fill="${leg}"/><rect x="31.4" y="55" width="5" height="14" fill="${leg}"/>`;
  s += t === 2 ? `<rect x="23" y="63" width="6.2" height="7" rx="1.5" fill="#8f98a2"/><rect x="30.8" y="63" width="6.2" height="7" rx="1.5" fill="#8f98a2"/><path d="M22 70H29.6V75H21Q20.6 75 21 73Z M30.4 70H38V73Q38.4 75 38 75H30.4Z" fill="#7a828c"/>`
                 : `<path d="M22.6 66H29V75H21Q20.4 75 20.9 73.2L22.6 71Z M31 66H37.4V71L39.1 73.2Q39.6 75 39 75H31Z" fill="#6e4123"/>`;
  // torso
  s += `<path d="M21.5 33H38.5L40 56.5H20Z" fill="${c}"/><path d="M33 33H38.5L40 56.5H34Z" fill="#000" opacity=".14"/><rect x="20.6" y="47" width="18.8" height="2.6" fill="#5e3a1f"/>`;
  if(t === 2) s += `<path d="M22 33H38Q39.5 41 37.5 47H22.5Q20.5 41 22 33Z" fill="#b3bbc4"/><path d="M22 33H28Q27 41 28 47H22.5Q20.5 41 22 33Z" fill="#cdd3d9"/><path d="M30 34V46M25 39H35" stroke="#8f98a2" stroke-width=".8"/><path d="M20.4 50H39.6L40 56H20Z" fill="#8f98a2"/><rect x="22" y="50.5" width="16" height="5" fill="${c}" opacity=".9"/>`;
  // brazos
  const arm = t === 0 ? sk : t === 1 ? '#8e959e' : '#a7afb8';
  s += `<rect x="16.6" y="34" width="5" height="16" rx="2.4" fill="${arm}"/><rect x="38.4" y="34" width="5" height="16" rx="2.4" fill="${arm}"/>`;
  if(t === 1) s += `<g fill="#6c737c">${[37,41,45].map(y => `<circle cx="18.2" cy="${y}" r=".5"/><circle cx="20.2" cy="${y+1.5}" r=".5"/><circle cx="40" cy="${y}" r=".5"/><circle cx="42" cy="${y+1.5}" r=".5"/>`).join('')}</g>`;
  if(t === 2) s += `<ellipse cx="19.5" cy="35" rx="5.4" ry="3.6" fill="#9aa3ad"/><ellipse cx="40.5" cy="35" rx="5.4" ry="3.6" fill="#9aa3ad"/>`;
  // cabeza
  s += `<rect x="27.6" y="27" width="4.8" height="7" fill="${sk}"/>`;
  if(t === 1) s += `<path d="M20.8 22Q20.8 11 30 11Q39.2 11 39.2 22V31Q34 35 30 35Q26 35 20.8 31Z" fill="#7d848c"/><g fill="#5f666e">${[14,18,22,26,30].map(y => `<circle cx="22.4" cy="${y}" r=".55"/><circle cx="37.6" cy="${y}" r=".55"/>`).join('')}</g>`;
  s += `<circle cx="30" cy="22" r="7.6" fill="${sk}"/><circle cx="27.3" cy="22.6" r="1" fill="${DK}"/><circle cx="32.7" cy="22.6" r="1" fill="${DK}"/>`;
  if(t === 0) s += `<path d="M21.6 22Q21.6 12.4 30 12.4Q38.4 12.4 38.4 22V27.5H35.4V20H24.6V27.5H21.6Z" fill="#8a5530"/><path d="M21.6 19.4H38.4V21H21.6Z" fill="#6d3f22"/><rect x="29" y="18.6" width="2" height="6.6" rx=".8" fill="#6d3f22"/>`;
  if(t === 1) s += `<path d="M22 21Q22 11.6 30 11.6Q38 11.6 38 21Z" fill="#b5bcc4"/><rect x="21.6" y="19.2" width="16.8" height="2.4" fill="#8f98a2"/><rect x="29.1" y="18" width="1.8" height="7.2" rx=".8" fill="#8f98a2"/><path d="M29 12Q28.4 5.6 34 4.8Q32 8 31.4 12Z" fill="${c}"/>`;
  if(t === 2) s += `<path d="M21.4 23Q21.4 11 30 11Q38.6 11 38.6 23V29.6H21.4Z" fill="#b5bcc4"/><path d="M21.4 23Q21.4 11 30 11V29.6H21.4Z" fill="#fff" opacity=".18"/><rect x="23.6" y="20.6" width="12.8" height="1.6" fill="#2b2f35"/><g fill="#2b2f35">${[25,27,29,31,33,35].map(x => `<rect x="${x-.4}" y="23.4" width=".9" height="3.6"/>`).join('')}</g><path d="M29.4 11.6Q27 2.4 35.6 1.6Q34.4 4 36.8 5.2Q32.4 6 31.4 11.6Z" fill="${c}"/>`;
  // mano izquierda (lanza) y derecha
  s += `<circle cx="19.1" cy="50.6" r="2.7" fill="${t === 2 ? '#8f98a2' : sk}"/>`;
  if(def){
    s += t === 0 ? `<path d="M37.5 41H50.5V48.5Q50.5 56 44 59Q37.5 56 37.5 48.5Z" fill="#8a5a2c" stroke="#5a3a1c" stroke-width="1"/><path d="M41 41.6V57M44 41.6V58.6M47 41.6V57" stroke="#6f4420" stroke-width=".7"/><circle cx="44" cy="49" r="1.8" fill="#b9a58c"/>`
      : t === 1 ? `<path d="M36.6 39.5H51.4V48.5Q51.4 57.4 44 61Q36.6 57.4 36.6 48.5Z" fill="#8a5a2c" stroke="#9aa3ad" stroke-width="1.6"/><path d="M41 40.6V58.6M44 40.6V60M47 40.6V58.6" stroke="#6f4420" stroke-width=".7"/><circle cx="44" cy="49" r="2.6" fill="#c3cad1" stroke="#7d858f" stroke-width=".6"/>`
      : `<path d="M36 39H52V48.5Q52 58 44 62Q36 58 36 48.5Z" fill="${c}" stroke="#9aa3ad" stroke-width="1.6"/><path d="M44 41.5V59.5M38.6 49H49.4" stroke="#f4f1ea" stroke-width="1.6"/><path d="M41 44l6 10M47 44l-6 10" stroke="#f4f1ea" stroke-width=".8" opacity=".7"/><circle cx="44" cy="49" r="2.4" fill="#c3cad1" stroke="#7d858f" stroke-width=".6"/>`;
  }else{
    s += `<path d="M42.2 49.6L52.4 20.6L54.6 18.8L54.6 21.6L44.4 50.4Z" fill="#dde3e9"/><path d="M43.3 50L53.5 19.7L54.6 21.6L44.4 50.4Z" fill="#b4bcc5"/><path d="M38.8 49.2L47.6 52.2" stroke="#7a4a22" stroke-width="2" stroke-linecap="round"/><path d="M42.6 51.6L41.6 56" stroke="#5e3a1f" stroke-width="1.8" stroke-linecap="round"/><circle cx="41.3" cy="57" r="1.2" fill="#7a4a22"/>`;
    s += `<circle cx="41" cy="51" r="2.7" fill="${t === 2 ? '#8f98a2' : sk}"/>`;
  }
  return s + `</svg>`;
}
const RANKS = ['Recluta', 'Veterano', 'Élite'];
const rankOf = lv => RANKS[lv <= 3 ? 0 : lv <= 6 ? 1 : 2];
function cuartelSVG(size){
  return `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true"><ellipse cx="20" cy="34.6" rx="16" ry="2.4" fill="#000" opacity=".3"/>
    <path d="M6 14L12 8.6H28L34 14V20H6Z" fill="#454a54"/><path d="M8 13H32" stroke="#383c45" stroke-width=".6"/><path d="M9.6 11H30.4" stroke="#383c45" stroke-width=".6"/>
    <rect x="7" y="19.6" width="26" height="6" fill="#d9d5cc"/><path d="M7 19.6H33M7 25.6H33M11 19.6V25.6M16 19.6V25.6M24 19.6V25.6M29 19.6V25.6M11 19.6L16 25.6M29 19.6L24 25.6" stroke="#6b4226" stroke-width=".7"/>
    <path d="M12.8 21.2V23.6M27.2 21.2V23.6" stroke="#2f5fae" stroke-width="1.4"/>
    <rect x="7" y="25.6" width="26" height="8.6" fill="#9a958d"/><path d="M7 25.6H33V26.6H7Z" fill="#7a756e"/>
    <g fill="#b4afa6"><rect x="8.4" y="28" width="2.4" height=".9"/><rect x="11.6" y="31.4" width="2.4" height=".9"/><rect x="26" y="28.6" width="2.4" height=".9"/><rect x="29" y="31.6" width="2.4" height=".9"/></g>
    <rect x="13.6" y="22.6" width="12.8" height="3.4" fill="#a9a49b"/><g fill="#a9a49b"><rect x="13.6" y="21.4" width="2" height="1.4"/><rect x="17.2" y="21.4" width="2" height="1.4"/><rect x="20.8" y="21.4" width="2" height="1.4"/><rect x="24.4" y="21.4" width="2" height="1.4"/></g>
    <path d="M16.6 34.2V30.2A3.4 3.4 0 0 1 23.4 30.2V34.2Z" fill="#7a756e"/><path d="M17.6 34.2V30.4A2.4 2.4 0 0 1 22.4 30.4V34.2Z" fill="#3a2a1e"/><path d="M18.8 28.4V34.2M20 28V34.2M21.2 28.4V34.2" stroke="#5a3f28" stroke-width=".5"/>
    <path d="M11 27V33.4L12.4 32.2L13.8 33.4V27Z" fill="#2f6fd0"/><path d="M26.2 27V33.4L27.6 32.2L29 33.4V27Z" fill="#2f6fd0"/></svg>`;
}
const ICO = {
  duelo:'<path d="M5 3l3.2.8L19 14.6M19 3l-3.2.8L5 14.6M4 20l3.4-3.4M3 17l4 4M20 20l-3.4-3.4M21 17l-4 4"/>',
  poder:'<path d="M13 2L5.5 13H11L10 22L18.5 10.5H13Z"/>',
  trofeo:'<path d="M8 3H16V9A4 4 0 0 1 8 9ZM8 5H4.5Q4.5 10 8.5 10.5M16 5H19.5Q19.5 10 15.5 10.5M12 13V17M8.5 21H15.5L14.6 17H9.4Z"/>',
  reloj:'<circle cx="12" cy="12" r="9"/><path d="M12 7V12L15.5 14"/>'
};
const ico = (k, s) => `<svg viewBox="0 0 24 24" width="${s || 18}" height="${s || 18}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k] || ICO3[k]}</svg>`;

/* ---------- efectos de combate (64×64) ---------- */
const FX = {
  guerrero:`<svg viewBox="0 0 64 64"><g stroke="#ffd34d" stroke-width="2.4" stroke-linecap="round"><path d="M32 6V18M32 46V58M6 32H18M46 32H58M13 13L21 21M43 43L51 51M51 13L43 21M21 43L13 51"/></g><path d="M32 18L36 28L46 32L36 36L32 46L28 36L18 32L28 28Z" fill="#fff4c2" stroke="#ffc400" stroke-width="1.6"/></svg>`,
  mago:`<svg viewBox="0 0 64 64"><defs><radialGradient id="fxm"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#d6b8ff"/><stop offset="1" stop-color="#7a45c9" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="16" fill="url(#fxm)"/><g fill="none" stroke="#c9a2ff" stroke-width="2" stroke-linejoin="round"><path d="M32 22L26 14L30 12L22 4"/><path d="M40 28L50 24L48 20L60 16"/><path d="M38 40L46 48L42 50L52 60"/><path d="M24 38L14 44L16 48L4 54"/></g></svg>`,
  curador:`<svg viewBox="0 0 64 64">${[[32,40,9],[18,30,6],[46,28,6],[26,16,4.5],[40,12,4]].map(([x,y,r]) => `<path d="M${x} ${y+r*.9}C${x-r*1.6} ${y-r*.1} ${x-r*.9} ${y-r*1.3} ${x} ${y-r*.45}C${x+r*.9} ${y-r*1.3} ${x+r*1.6} ${y-r*.1} ${x} ${y+r*.9}Z" fill="#5fbf6a" stroke="#3e8e4a" stroke-width="1"/>`).join('')}</svg>`,
  escudo:`<svg viewBox="0 0 64 64"><path d="M26 12L40 16V30Q40 42 26 48Q12 42 12 30V16Z" fill="#efe2c4" stroke="#b8945a" stroke-width="2"/><path d="M44 22L47 31L56 34L47 37L44 46L41 37L32 34L41 31Z" fill="#fff4c2" stroke="#ffc400" stroke-width="1.4"/></svg>`,
  humo:`<svg viewBox="0 0 64 64"><g fill="#b9bcc2">${[[20,46,9],[32,42,11],[45,46,9],[27,36,7],[38,34,7]].map(([x,y,r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g><g fill="#e3e5e8">${[[24,44,5],[34,40,6],[44,44,4]].map(([x,y,r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g></svg>`
};
/* ---------- fondo del campo de batalla ---------- */
const BATTLEFIELD = `<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="360" height="640" fill="#2f3b26"/><rect width="360" height="250" fill="#f1efe2"/>
  <g fill="#cfc6b4"><rect x="18" y="104" width="22" height="42"/><rect x="18" y="98" width="5" height="7"/><rect x="26.5" y="98" width="5" height="7"/><rect x="35" y="98" width="5" height="7"/><rect x="62" y="118" width="16" height="30"/><rect x="62" y="113" width="4" height="6"/><rect x="68" y="113" width="4" height="6"/><rect x="74" y="113" width="4" height="6"/>
    <rect x="252" y="112" width="18" height="36"/><rect x="270" y="124" width="56" height="24"/><rect x="296" y="98" width="18" height="50"/><rect x="326" y="114" width="18" height="34"/><path d="M294 98L305 82L316 98Z" fill="#b5654a"/></g>
  <path d="M0 160Q60 120 130 150T260 140T360 150V250H0Z" fill="#a9c98a"/><path d="M0 190Q80 150 170 185T360 175V250H0Z" fill="#8fb874"/><path d="M0 220Q100 190 200 215T360 205V260H0Z" fill="#76a35f"/>
  <path d="M150 250Q170 240 190 250Z" fill="#76a35f"/>
  <g fill="#5d8a49"><circle cx="40" cy="198" r="10"/><circle cx="54" cy="194" r="12"/><circle cx="312" cy="190" r="11"/><circle cx="326" cy="196" r="9"/></g>
  <path d="M160 250Q190 320 170 400T200 640H240Q205 520 215 420T200 250Z" fill="#b59a6a"/><path d="M160 250Q190 320 170 400T200 640H208Q180 520 190 420T172 250Z" fill="#9c8257"/>
  <g stroke="#3d4d31" stroke-width="2" stroke-linecap="round">${[[30,300],[90,340],[60,420],[120,480],[40,560],[280,310],[330,370],[260,450],[310,520],[250,590]].map(([x,y]) => `<path d="M${x} ${y}l-3-7M${x} ${y}l0-8M${x} ${y}l3-7"/>`).join('')}</g></svg>`;

/* ---------- duelos ---------- */
const CLS_DUEL = {guerrero:'Guerrero: sus soldados nacen con +2 niveles', mago:'Mago: le baja 10 % al poder del rival', curador:'Curador: si pierde, sus soldados no mueren'};
const BEATS = {guerrero:'mago', mago:'curador', curador:'guerrero'};
const fmtLeft = t => { const ms = new Date(t) - Date.now(); if(ms <= 0) return 'resolviendo…'; const h = Math.floor(ms/3600e3), m = Math.floor(ms%3600e3/60e3); return h ? `${h} h ${m} min` : `${m} min`; };
let duelData = null;
async function showDuels(){
  openSheet(`<div class="clanhd">${cuartelSVG(54)}<div><div class="t">Duelos</div><div class="s">Cargando…</div></div></div>`);
  try{ duelData = await store.duelsList(); }catch(e){ openSheet(`<h2>Duelos</h2><p class="note">${esc(e.message)}</p><button class="close" data-close>Cerrar</button>`); return; }
  const d = duelData, me = S.me.id;
  const card = x => {
    const mine = x.mine === 'a' ? x.pa : x.pd, riv = x.mine === 'a' ? x.pd : x.pa, rv = x.mine === 'a' ? x.d : x.a;
    const mx = Math.max(+mine.total, +riv.total, 1);
    const fin = x.state === 'terminado';
    return `<li class="duelc" data-duel="${x.id}"><div class="dtop">${faceOf(rv)}<span><b>${x.mine === 'a' ? 'Retaste a' : 'Te retó'} ${esc(rv.name)}</b><small>Nv ${rv.level} · ${fin ? new Date(x.result.at).toLocaleDateString('es-AR', {day:'numeric', month:'short'}) : ico('reloj', 13) + ' ' + fmtLeft(x.ends_at)}</small></span>
      ${fin ? `<em class="${x.won ? 'win' : 'lose'}">${x.won ? 'Victoria' : 'Derrota'}</em>` : (x.mine === 'd' && !x.defense_ready ? '<em class="warn">Elegí defensa</em>' : '')}</div>
      <div class="pbar"><i style="width:${Math.round(mine.total/mx*100)}%;background:${esc(safeColor(S.me.color))}"></i><span>Vos ${fmtN(Math.round(mine.total))}</span></div>
      <div class="pbar"><i style="width:${Math.round(riv.total/mx*100)}%;background:${esc(safeColor(rv.color))}"></i><span>${esc(rv.name)} ${fmtN(Math.round(riv.total))}</span></div></li>`;
  };
  openSheet(`<div class="clanhd">${cuartelSVG(54)}<div><div class="t">Duelos</div><div class="s">${d.wins} victorias · ${d.losses} derrotas</div></div></div>
    <button class="close" id="dnew" ${d.sent_today >= 3 ? 'disabled' : ''}>${ico('duelo', 18)} Retar a un rival${d.sent_today >= 3 ? ' (ya hiciste 3 hoy)' : ` (${3 - d.sent_today} de 3 hoy)`}</button>
    <p class="note">Gana siempre el que tiene más poder, sin suerte. El duelo dura 24 h y cada km que caminás en ese tiempo te suma 5 % (hasta 50 %).</p>
    <h3 class="sub">En curso</h3><ol class="rank duels">${d.active.map(card).join('') || '<li style="grid-template-columns:1fr"><span>No tenés duelos en curso.</span></li>'}</ol>
    ${d.done.length ? `<h3 class="sub">Terminados</h3><ol class="rank duels">${d.done.map(card).join('')}</ol>` : ''}
    <button id="dback" style="width:100%;margin-top:10px;background:none;color:var(--mute)">Volver al ejército</button>`);
  $('#dnew').onclick = showTargets;
  $('#dback').onclick = showArmy;
  $('#panel').querySelectorAll('[data-duel]').forEach(li => li.onclick = () => {
    const x = d.active.concat(d.done).find(y => y.id == li.dataset.duel);
    if(x.state === 'activo' && x.mine === 'd' && !x.defense_ready) return pickSoldiers({duel:x});
    showDuel(x);
  });
}
async function showTargets(){
  openSheet('<h2>Elegí a tu rival</h2><p class="note">Cargando…</p>');
  let list = [];
  try{ list = await store.duelTargets(); }catch(e){ toast(e.message, 'lose'); return showDuels(); }
  openSheet(`<h2>Elegí a tu rival</h2><p class="note" style="margin-top:0">Jugadores de hasta 3 niveles de diferencia, que no sean de tu clan. Los nuevos están protegidos sus primeros 7 días.</p>
    <ol class="rank">${list.map(p => `<li data-riv="${p.id}" style="grid-template-columns:auto minmax(0,1fr) auto;cursor:pointer">${faceOf(p)}<span>${esc(p.name)}${p.clan ? ` <small style="display:inline;color:${esc(safeColor(p.clan.color))}">[${esc(p.clan.name)}]</small>` : ''}<small>Nv ${p.level} · ${CLASSES[p.avatar && p.avatar.cls] ? CLASSES[p.avatar.cls].name : 'sin personaje'} · ${p.army} soldados en cuartel</small></span><b>${ico('duelo', 20)}</b></li>`).join('') || '<li style="grid-template-columns:1fr"><span>Por ahora no hay rivales disponibles de tu nivel.</span></li>'}</ol>
    <button id="tback" style="width:100%;margin-top:10px;background:none;color:var(--mute)">Volver</button>`);
  $('#tback').onclick = showDuels;
  $('#panel').querySelectorAll('[data-riv]').forEach(li => li.onclick = () => pickSoldiers({rival:list.find(p => p.id === li.dataset.riv)}));
}
async function pickSoldiers(o){
  let a; try{ a = await store.myArmy(); }catch(e){ toast(e.message, 'lose'); return; }
  const bag = (a.soldiers || []).filter(x => x.state === 'mochila').sort((x, y) => y.level - x.level);
  const sel = new Set(bag.slice(0, 5).map(x => x.id));
  const rv = o.rival || (o.duel && o.duel.a), L = levelOf(S.me.xp), myCls = S.me.avatar && S.me.avatar.cls, rCls = rv.avatar && rv.avatar.cls;
  const draw = () => {
    const sol = bag.filter(x => sel.has(x.id)).reduce((t, x) => t + 5 + 3*x.level, 0);
    let base = (10*L + sol) * (BEATS[myCls] === rCls ? 1.15 : 1) * (rCls === 'mago' ? .9 : 1);
    openSheet(`<h2>${o.duel ? 'Tu defensa' : 'Retar a ' + esc(rv.name)}</h2>
      <p class="note" style="margin-top:0">Elegí hasta 5 soldados del cuartel. Los que mandes quedan en el duelo 24 h${myCls === 'curador' ? '' : ' y, si perdés, caen'}.${o.duel ? ' Si no elegís, defendés automáticamente con tus 5 mejores.' : ''}</p>
      <div class="lvup" style="display:block"><b>${ico('poder', 16)} Poder base: ${fmtN(Math.round(base))}</b>Héroe ${10*L} + soldados ${sol}${BEATS[myCls] === rCls ? ' · +15 % por ventaja de clase' : ''}${rCls === 'mago' ? ' · −10 % por el mago rival' : ''}. Después suman tu forma (km de 7 días) y lo que camines en las 24 h.</div>
      <div class="troop">${bag.map(x => `<button data-sol="${x.id}" class="${sel.has(x.id) ? 'sel' : ''}">${soldierSVG(x.kind, x.level, S.me.color)}<small>${rankOf(x.level)} · Nv ${x.level}</small></button>`).join('') || '<p class="note">Tu cuartel está vacío: vas solo con tu héroe. Podés reclutar soldados en el Ejército.</p>'}</div>
      <button class="close" id="pgo">${ico('duelo', 18)} ${o.duel ? 'Defender con ' : 'Retar con '}${sel.size} soldado${sel.size === 1 ? '' : 's'}</button>
      <button id="pback" style="width:100%;margin-top:8px;background:none;color:var(--mute)">Volver</button>`);
    $('#panel').querySelectorAll('[data-sol]').forEach(b => b.onclick = () => { const id = +b.dataset.sol; if(sel.has(id)) sel.delete(id); else if(sel.size < 5) sel.add(id); else toast('Máximo 5 soldados'); draw(); });
    $('#pback').onclick = o.duel ? showDuels : showTargets;
    $('#pgo').onclick = async () => {
      $('#pgo').disabled = true;
      try{
        if(o.duel){ await store.duelDefend(o.duel.id, [...sel]); toast('🛡 Defensa lista. ¡Ahora salí a caminar para sumar poder!', 'win'); }
        else{ await store.duelChallenge(rv.id, [...sel]); toast(`⚔ Retaste a ${rv.name}. El duelo se define en 24 h: ¡caminá para sumar poder!`, 'win'); }
        showDuels();
      }catch(e){ $('#pgo').disabled = false; toast(e.message, 'lose'); }
    };
  };
  draw();
}
function duelSide(p, who, sols, color, right){
  return `<div class="dside ${right ? 'r' : ''}"><div class="dsol">${sols.slice(0, 5).map((s, i) => `<span style="--i:${i}">${soldierSVG(s.kind, s.level, color)}</span>`).join('')}</div>
    <div class="dhero" id="dh${right ? 'R' : 'L'}">${avatarSVG(who.avatar, who.color, who.level)}</div></div>`;
}
function showDuel(x, play){
  const fin = x.state === 'terminado', A = x.a, D = x.d, pa = x.pa, pd = x.pd, mx = Math.max(+pa.total, +pd.total, 1);
  const iWon = x.won, meA = x.mine === 'a';
  const rows = p => `<tr><td>Héroe (Nv ${p.level})</td><td>${p.hero}</td></tr><tr><td>Soldados (${p.n})</td><td>${p.soldiers}</td></tr>${p.adv ? '<tr><td>Ventaja de clase</td><td>+15 %</td></tr>' : ''}<tr><td>Forma (${fmtN(p.form_km)} km en 7 días)</td><td>+${p.form_pct} %</td></tr><tr><td>Caminata del duelo (${p.walk_km} km)</td><td>+${p.walk_pct} %</td></tr>${p.mago_pct ? '<tr><td>Hechizo del mago rival</td><td>−10 %</td></tr>' : ''}<tr class="tot"><td>Poder</td><td>${fmtN(Math.round(p.total))}</td></tr>`;
  let ov = $('#duelov'); if(!ov){ ov = document.createElement('div'); ov.id = 'duelov'; document.body.appendChild(ov); }
  ov.innerHTML = `<div class="dbg">${BATTLEFIELD}</div>
    <div class="dhead"><div class="dbar l"><b>${esc(A.name)}</b><div><i style="width:${Math.round(pa.total/mx*100)}%;background:${esc(safeColor(A.color))}"></i></div><small>${fmtN(Math.round(pa.total))}</small></div>
      <div class="dbar r"><b>${esc(D.name)}</b><div><i style="width:${Math.round(pd.total/mx*100)}%;background:${esc(safeColor(D.color))}"></i></div><small>${fmtN(Math.round(pd.total))}</small></div></div>
    <div class="dstage">${duelSide(pa, A, x.a_soldiers || [], A.color, false)}<div class="vs"><svg viewBox="0 0 60 70"><path d="M30 2L56 10V30Q56 54 30 68Q4 54 4 30V10Z" fill="#6d6a66" stroke="#3a3836" stroke-width="2.4"/><path d="M30 7L51 13.5V30Q51 50 30 62Z" fill="#000" opacity=".15"/><text x="30" y="41" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="24" fill="#f4f1ea">VS</text></svg></div>${duelSide(pd, D, x.d_soldiers || [], D.color, true)}<div class="dfx" id="dfx"></div><div class="dban" id="dban" hidden></div></div>
    <div class="dinfo">
      <p class="note" style="margin:0 0 6px;text-align:center">${fin ? (x.result.block_name && iWon ? `Ganaste la cuadra ${esc(x.result.block_name)}, +50 XP${x.result.coin ? ' y 1 moneda' : ''}.` : x.result.block_name && !iWon ? `Perdiste la cuadra ${esc(x.result.block_name)}. +10 XP por pelear.` : iWon ? '+50 XP.' : '+10 XP por pelear.') : `${ico('reloj', 13)} Se define en ${fmtLeft(x.ends_at)}. Cada km que camines te suma 5 % (máx. 50 %).`}</p>
      <div class="dtab"><table><tbody>${rows(meA ? pa : pd)}</tbody></table><table><tbody>${rows(meA ? pd : pa)}</tbody></table></div>
      <p class="note" style="font-size:12px;text-align:center">${esc(CLS_DUEL[pa.cls] || '')}${CLS_DUEL[pa.cls] && CLS_DUEL[pd.cls] ? ' · ' : ''}${esc(CLS_DUEL[pd.cls] || '')}. Guerrero vence a Mago, Mago a Curador, Curador a Guerrero.</p>
      <div style="display:flex;gap:8px">${fin ? '<button class="close" id="dreplay" style="flex:1;background:var(--asph2);color:var(--chalk)">Ver de nuevo</button>' : (x.mine === 'd' && !x.defense_ready ? '<button class="close" id="ddef" style="flex:1">Elegir defensa</button>' : '')}<button class="close" id="dclose" style="flex:1">Cerrar</button></div>
    </div>`;
  ov.className = 'open';
  $('#dclose').onclick = () => { ov.className = ''; ov.innerHTML = ''; if($('#sheet').classList.contains('open')) showDuels(); };
  if($('#ddef')) $('#ddef').onclick = () => { ov.className = ''; pickSoldiers({duel:x}); };
  if(fin){
    const run = () => {
      const L = $('#dhL'), R = $('#dhR'), fx = $('#dfx'), ban = $('#dban');
      [L, R].forEach(e => e.className = 'dhero'); ban.hidden = true; fx.innerHTML = '';
      const aWon = x.winner === A.id, win = aWon ? L : R, lose = aWon ? R : L, wCls = aWon ? pa.cls : pd.cls, lCls = aWon ? pd.cls : pa.cls;
      setTimeout(() => { L.classList.add('lungeL'); R.classList.add('lungeR'); }, 200);
      setTimeout(() => { fx.innerHTML = `<span class="pop">${FX[lCls] || FX.escudo}</span>`; }, 600);
      setTimeout(() => { L.classList.remove('lungeL'); R.classList.remove('lungeR'); void L.offsetWidth; L.classList.add('lungeL'); R.classList.add('lungeR'); }, 1300);
      setTimeout(() => { fx.innerHTML = `<span class="pop">${FX[wCls] || FX.guerrero}</span>`; }, 1700);
      setTimeout(() => { lose.classList.add('fall'); win.classList.add('jump'); fx.innerHTML = `<span class="pop slow" style="left:${aWon ? 70 : 30}%">${FX.humo}</span>`; if(navigator.vibrate) navigator.vibrate(iWon ? [60,40,120] : 300); }, 2500);
      setTimeout(() => { ban.className = 'dban ' + (iWon ? 'win' : 'lose'); ban.innerHTML = `<span>${iWon ? '¡VICTORIA!' : 'DERROTA'}</span>`; ban.hidden = false; }, 3000);
    };
    $('#dreplay').onclick = run;
    run();
    if(!x.seen) store.duelSeen(x.id).catch(() => {});
  }
}
// Al abrir el juego: resultados nuevos y retos recibidos
async function checkDuels(){
  if(S.visitor || !store.duelsList) return;
  let d; try{ d = await store.duelsList(); }catch(e){ return; }
  const res = d.done.find(x => !x.seen);
  if(res){ showDuel(res, true); return; }
  const inc = d.active.find(x => x.mine === 'd' && !x.notified);
  if(inc){ toast(`⚔ ${inc.a.name} te retó a duelo. Elegí tu defensa en Ejército → Duelos y caminá para sumar poder.`, 'lose'); store.duelSeen(inc.id).catch(() => {}); }
}

/* ---------- gráficos de la Fase 3: guerra de clanes ---------- */
const OL = '#15171c';
function mixC(c, to, f){
  const h = x => (x.length === 4 ? '#' + x[1]+x[1]+x[2]+x[2]+x[3]+x[3] : x).match(/[0-9a-f]{2}/gi).map(v => parseInt(v, 16));
  const a = h(c), b = h(to);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * f).toString(16).padStart(2, '0')).join('');
}
const isLight = c => { const [r,g,b] = [1,3,5].map(i => parseInt(c.slice(i, i+2), 16)); return r*.299 + g*.587 + b*.114 > 170; };
const SHIELD_P = 'M20 2.5L35 7.4V19Q35 30.6 20 37.4Q5 30.6 5 19V7.4Z';

// Estandarte de clan 60×100: cinta del clan, borde oscuro y escudo con el emblema
function bannerSVG(c, emb, w){
  const dk = mixC(c, '#000', .38), lt = mixC(c, '#fff', .25), fg = isLight(c) ? OL : '#f4f1ea';
  const e = (typeof EMBLEMS !== 'undefined' && EMBLEMS[emb]) || '';
  const zig = [0,1,2,3,4].map(i => `M${16.6+i*5.36} 21.6L${19.28+i*5.36} 18.6L${21.96+i*5.36} 21.6`).join('');
  return `<svg viewBox="0 0 60 100" width="${w || 60}" height="${(w || 60)*100/60}" aria-hidden="true">
  <g stroke="${OL}" stroke-width="1" stroke-linejoin="round">
    <path d="M4.2 2.2V9.4M55.8 2.2V9.4" stroke="#5b3d2a" stroke-width="1.1" fill="none"/>
    <path d="M3.4 5.4Q3 9 4.2 10.6Q5.2 9 4.8 5.4ZM56.6 5.4Q57 9 55.8 10.6Q54.8 9 55.2 5.4Z" fill="#3a2a1e" stroke-width=".6"/>
    <rect x="5" y="3.6" width="50" height="3.4" rx="1.2" fill="#6b4a33"/>
    <path d="M5.2 2.6L.8 5.3L5.2 8ZM54.8 2.6L59.2 5.3L54.8 8Z" fill="#5a4338"/>
    ${[15.4,24,36,44.6].map(x => `<path d="M${x-1.6} 11.4V3.4Q${x-1.6} 2.4 ${x} 2.4Q${x+1.6} 2.4 ${x+1.6} 3.4V11.4" fill="${c}"/>`).join('')}
  </g>
  <path d="M12 11H48V93L30 77L12 93Z" fill="${c}" stroke="${OL}" stroke-width="1.4" stroke-linejoin="round"/>
  <path d="M13.9 12.9V88.77L30 74.46L46.1 88.77V12.9Z" fill="#3a3f4a"/>
  <path d="M15.4 14.4V85.43L30 72.45L44.6 85.43V14.4Z" fill="${dk}"/>
  <path d="M16.6 15.6V82.76L30 70.85L43.4 82.76V15.6Z" fill="#e0b04a"/>
  <path d="M17.3 16.3V81.2L30 69.91L42.7 81.2V16.3Z" fill="${c}"/>
  <rect x="17.3" y="16.3" width="25.4" height="6.6" fill="${mixC(c, '#000', .18)}"/>
  <path d="${zig}" fill="none" stroke="${lt}" stroke-width=".7"/>
  <path d="M17.3 22.9H42.7" stroke="#e0b04a" stroke-width=".8"/><path d="M17.3 23.6H42.7" stroke="${dk}" stroke-width=".7"/>
  <path d="M18.6 25.4H41.4V50Q41.4 60.6 30 62.6Q18.6 60.6 18.6 50Z" fill="${mixC(c, '#000', .1)}" stroke="#e0b04a" stroke-width=".8"/>
  <g transform="translate(19.2 25.6) scale(.54)"><path d="${SHIELD_P}" fill="#3a3f4a" stroke="${OL}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M20 5.6L32.2 9.6V19Q32.2 28.6 20 34.3Q7.8 28.6 7.8 19V9.6Z" fill="${c}"/>
    <path d="M20 5.6L32.2 9.6V11Q26 8.2 20 7.4Q14 8.2 7.8 11V9.6Z" fill="#fff" opacity=".28"/>
    <g transform="translate(9.6 9.2) scale(2.08)"><path d="${e}" fill="${fg}" fill-rule="evenodd"/></g></g>
</svg>`;
}

// Bastión de zona 40×40: libre (c = null, gris) o del clan (c = color)
function bastionSVG(c, size){
  const col = c || '#9aa3ad', dk = mixC(col, '#000', .3);
  const tim = '#6e4a2e', st = '#a9a49b', stD = '#8f8a82', pl = '#d7d2c8', rf = '#3a3d45';
  return `<svg viewBox="0 0 40 40" width="${size || 40}" height="${size || 40}" aria-hidden="true">
  <ellipse cx="20" cy="35" rx="17.5" ry="2.6" fill="#000" opacity=".3"/>
  <g stroke="${OL}" stroke-width=".6" stroke-linejoin="round">
    <rect x="13" y="11" width="14" height="8" fill="${pl}"/>
    <path d="M13 11H27" stroke="${rf}" stroke-width="1.2"/>
    <path d="M17 11V19M23 11V19" stroke="${tim}" stroke-width=".9"/>
    <rect x="18.1" y="13" width="1.8" height="2.6" rx=".9" fill="#2a2a2e" stroke-width=".3"/><rect x="20.1" y="13" width="1.8" height="2.6" rx=".9" fill="#2a2a2e" stroke-width=".3"/>
    <path d="M4.6 12.4L10.6 5.4L16.6 12.4V22.4H4.6Z" fill="${pl}"/>
    <path d="M23.4 12.4L29.4 5.4L35.4 12.4V22.4H23.4Z" fill="${pl}"/>
    <path d="M10.6 5.6V12.4M7.4 12.4L10.6 8.4L13.8 12.4M4.6 12.6H16.6M4.6 17.2H16.6M8.6 12.6V22.4M12.6 12.6V22.4M29.4 5.6V12.4M26.2 12.4L29.4 8.4L32.6 12.4M23.4 12.6H35.4M23.4 17.2H35.4M24.4 17.2L27 22.4M34.4 17.2L31.8 22.4" fill="none" stroke="${tim}" stroke-width=".85"/>
    <path d="M3.4 13.4L10.6 4.6L17.8 13.4" fill="none" stroke="${rf}" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M22.2 13.4L29.4 4.6L36.6 13.4" fill="none" stroke="${rf}" stroke-width="1.5" stroke-linecap="round"/>
    <rect x="5.8" y="13.6" width="1.6" height="2.4" rx=".8" fill="#2a2a2e" stroke-width=".3"/><rect x="9.8" y="13.6" width="1.6" height="2.4" rx=".8" fill="#2a2a2e" stroke-width=".3"/><rect x="13.8" y="13.6" width="1.6" height="2.4" rx=".8" fill="#2a2a2e" stroke-width=".3"/>
    ${c ? `<path d="M29.4 13.8L31.4 14.4V16.4Q31.4 18.4 29.4 19.4Q27.4 18.4 27.4 16.4V14.4Z" fill="${col}" stroke-width=".5"/>` : `<rect x="28.6" y="13.6" width="1.6" height="2.4" rx=".8" fill="#2a2a2e" stroke-width=".3"/>`}
    <rect x="5.4" y="22.4" width="29.2" height="11.8" fill="${st}"/>
    <path d="M12.2 19.4H27.8V23.6H12.2Z" fill="${st}"/>
    <path d="M12.2 19.4V17.8H14.2V19.4M16.4 19.4V17.8H18.4V19.4M20.6 19.4V17.8H22.6V19.4M24.8 19.4V17.8H26.8V19.4" fill="${st}"/>
    <path d="M16.6 34.2V29.2A3.4 3.4 0 0 1 23.4 29.2V34.2Z" fill="${stD}"/>
    <path d="M17.6 34.2V29.4A2.4 2.4 0 0 1 22.4 29.4V34.2Z" fill="#3a2a1e"/>
  </g>
  <path d="M18.8 27.6V34M20 27.2V34M21.2 27.6V34M17.6 30.6H22.4" stroke="#5a3f28" stroke-width=".45"/>
  <g fill="${stD}"><rect x="6.6" y="25" width="2.6" height=".9"/><rect x="8.8" y="30.4" width="2.6" height=".9"/><rect x="28.6" y="25.6" width="2.6" height=".9"/><rect x="30.2" y="31" width="2.6" height=".9"/><rect x="14" y="21.4" width="2.4" height=".8"/><rect x="23.2" y="21.4" width="2.4" height=".8"/></g>
  <g stroke="${OL}" stroke-width=".5" stroke-linejoin="round">
    <path d="M10.6 4.8V.8M29.4 4.8V.8" stroke="#3a2a1e" stroke-width=".7"/>
    <path d="M10.9 .8Q12.8 .2 14.4 1.2Q12.8 1.6 13 2.6Q11.8 2 10.9 2.8Z" fill="${col}"/>
    <path d="M29.7 .8Q31.6 .2 33.2 1.2Q31.6 1.6 31.8 2.6Q30.6 2 29.7 2.8Z" fill="${col}"/>
    <path d="M10.4 22.8V35M14 22.8V35M26 22.8V35M29.6 22.8V35" stroke="#4a3322" stroke-width=".7"/>
    <path d="M9.8 23.4H14.6M25.4 23.4H30.2" stroke="#4a3322" stroke-width=".7"/>
    <path d="M10.8 23.6H13.6V28.6L12.2 30.2L10.8 28.6Z" fill="${col}"/>
    <path d="M26.4 23.6H29.2V28.6L27.8 30.2L26.4 28.6Z" fill="${col}"/>
  </g>
  <path d="M11.4 24V28.4M27 24V28.4" stroke="${mixC(col, '#fff', .45)}" stroke-width=".45"/>
  <path d="M13 24.2V28.4M28.6 24.2V28.4" stroke="${dk}" stroke-width=".5"/>
</svg>`;
}

// Íconos de línea 24×24 (se suman a ICO)
const ICO3 = {
  guerra:'<path d="M4 21L18 5M20 21L6 5"/><path d="M18 5L19.9 9.3L15.3 8.1M6 5L4.1 9.3L8.7 8.1"/>',
  zona:'<path d="M12 22S5 15.6 5 10A7 7 0 0 1 19 10C19 15.6 12 22 12 22Z"/><rect x="8.6" y="6.6" width="6.8" height="6.8" rx="1"/><path d="M12 6.6V13.4M8.6 10H15.4"/>',
  kmsem:'<circle cx="5.5" cy="5.5" r="2.2"/><path d="M8 5.5H16A3.25 3.25 0 0 1 16 12H8A3.25 3.25 0 0 0 8 18.5H18"/><path d="M16 16.3L18.2 18.5L16 20.7"/>',
  semana:'<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M8 3V7M16 3V7M3.5 10H20.5M9 15L11 17L15 13"/>',
  mvp:'<path d="M4.5 18.5L3 8.5L8 12L12 5L16 12L21 8.5L19.5 18.5Z"/><path d="M4.5 21.5H19.5"/><path d="M12 2V2.6M5 4.2L5.6 4.8M19 4.2L18.4 4.8"/>',
  aliado:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20.5C2.5 16.6 5.4 14 9 14S15.5 16.6 15.5 20.5"/><path d="M15.5 4.7A3.5 3.5 0 0 1 15.5 11.3M18 14.6C20 15.5 21.5 17.6 21.5 20.5"/>'
};

// Premios 64×64
function trofeoSVG(s){
  return `<svg viewBox="0 0 64 64" width="${s || 64}" height="${s || 64}" aria-hidden="true"><g stroke="${OL}" stroke-width="1.4" stroke-linejoin="round">
  <ellipse cx="32" cy="60.4" rx="16" ry="2" fill="#000" opacity=".3" stroke="none"/>
  <rect x="19" y="50" width="26" height="10" rx="1.2" fill="#2a2d34"/><rect x="25.4" y="53" width="13.2" height="4" rx=".6" fill="#ffc62a" stroke-width=".8"/>
  <path d="M27 50Q28 45.4 30.6 44H33.4Q36 45.4 37 50Z" fill="#f2a51b"/>
  <path d="M29.6 44V38.8H34.4V44Z" fill="#ffc62a"/>
  <path d="M16.6 15.4Q8 14.4 8.2 22Q8.6 29 18.4 29.6L19 26.6Q12.4 26.2 12 22Q12 18.2 17 19.2Z" fill="#ffc62a"/>
  <path d="M47.4 15.4Q56 14.4 55.8 22Q55.4 29 45.6 29.6L45 26.6Q51.6 26.2 52 22Q52 18.2 47 19.2Z" fill="#ffc62a"/>
  <path d="M16 13H48V20Q48 36.4 32 39Q16 36.4 16 20Z" fill="#ffc62a"/>
  <path d="M32 13H48V20Q48 36.4 32 39Z" fill="#f2a51b" stroke="none"/>
  <path d="M16 13H48V20Q48 36.4 32 39Q16 36.4 16 20Z" fill="none"/>
  <path d="M19.6 16.4V21Q19.6 28.6 24.4 32.6" fill="none" stroke="#fff3b8" stroke-width="1.6" stroke-linecap="round"/>
  <ellipse cx="32" cy="23" rx="3" ry="4" fill="#d8222a" stroke-width="1"/><ellipse cx="31" cy="21.6" rx="1" ry="1.4" fill="#ff8f8f" stroke="none"/>
  <circle cx="24.6" cy="22.6" r="1.6" fill="#d8222a" stroke-width=".8"/><circle cx="39.4" cy="22.6" r="1.6" fill="#d8222a" stroke-width=".8"/>
  <path d="M17 13L16 5.6L21.6 9.4L26.6 3.6L32 8.4L37.4 3.6L42.4 9.4L48 5.6L47 13Z" fill="#ffd23a"/>
  <path d="M17 11H47V13H17Z" fill="#f2a51b" stroke-width=".9"/>
  <g fill="#d8222a" stroke-width=".7"><circle cx="16" cy="5.6" r="1.3"/><circle cx="26.6" cy="3.6" r="1.3"/><circle cx="37.4" cy="3.6" r="1.3"/><circle cx="48" cy="5.6" r="1.3"/><circle cx="32" cy="8.4" r="1.3"/></g>
  </g></svg>`;
}
const MEDAL = {oro:['#ffc62a','#f2a51b','#fff3b8','#d8222a'], plata:['#c9d0d8','#9aa3ad','#f4f6f8','#2f6fd0'], bronce:['#c97a4a','#a05a32','#eab08a','#2e9a4e']};
function medalSVG(t, s){
  const [a, b, h, r] = MEDAL[t];
  return `<svg viewBox="0 0 64 64" width="${s || 64}" height="${s || 64}" aria-hidden="true"><g stroke="${OL}" stroke-width="1.4" stroke-linejoin="round">
  <path d="M20 2H44V19L36.4 28H27.6L20 19Z" fill="${r}"/>
  <path d="M25 2.7H28.6V26.4H25ZM35.4 2.7H39V26.4H35.4Z" fill="#f4f1ea" stroke="none"/>
  <path d="M20 2H44V19L36.4 28H27.6L20 19Z" fill="none"/>
  <rect x="27.4" y="26.4" width="9.2" height="6" rx="2.4" fill="none" stroke="${b}" stroke-width="2.4"/>
  <circle cx="32" cy="45" r="15.6" fill="${a}"/>
  <path d="M32 29.4A15.6 15.6 0 0 1 32 60.6Z" fill="${b}" stroke="none"/>
  <circle cx="32" cy="45" r="15.6" fill="none"/>
  <circle cx="32" cy="45" r="11.4" fill="none" stroke="${b}" stroke-width="1.6"/>
  <path d="M32 36.4L34.6 41.8L40.4 42.6L36.2 46.6L37.2 52.4L32 49.6L26.8 52.4L27.8 46.6L23.6 42.6L29.4 41.8Z" fill="${h}" stroke="${b}" stroke-width="1"/>
  <path d="M21.6 40Q23 35.6 27.4 33.6" fill="none" stroke="${h}" stroke-width="1.6" stroke-linecap="round"/>
  </g></svg>`;
}
function cofreGuerraSVG(s){
  const studs = (y, xs) => xs.map(x => `<circle cx="${x}" cy="${y}" r=".9"/>`).join('');
  return `<svg viewBox="0 0 64 64" width="${s || 64}" height="${s || 64}" aria-hidden="true"><ellipse cx="32" cy="58" rx="26" ry="3" fill="#000" opacity=".35"/>
  <g stroke="${OL}" stroke-width="1.4" stroke-linejoin="round">
  <rect x="7" y="30" width="50" height="26" rx="1.6" fill="#7a4a2a"/>
  <path d="M7 37H57M7 44H57M7 51H57" stroke="#5a3418" stroke-width=".9"/>
  <path d="M7 30V22Q7 9 20 9H44Q57 9 57 22V30Z" fill="#b8202a"/>
  <path d="M14 30V20Q14 12 22 11M50 30V20Q50 12 42 11" fill="none" stroke="#4a4d55" stroke-width="3.2"/>
  <path d="M28.6 9.2H35.4V30H28.6Z" fill="#4a4d55"/>
  <rect x="5.6" y="28" width="52.8" height="4.4" rx="1" fill="#4a4d55"/>
  <rect x="5.6" y="53.6" width="52.8" height="3.6" rx="1" fill="#4a4d55"/>
  <path d="M14 32.4V53.6M50 32.4V53.6" stroke="#4a4d55" stroke-width="3.2"/>
  <path d="M5.6 52Q11 52 11.4 57.2H7Q5.6 57.2 5.6 55.8ZM58.4 52Q53 52 52.6 57.2H57Q58.4 57.2 58.4 55.8Z" fill="#ffc62a" stroke-width="1"/>
  <path d="M25 30.6H39V40Q39 44.6 32 47.4Q25 44.6 25 40Z" fill="#4a4d55"/>
  <path d="M32 33Q36.2 33 36.2 36.8Q36.2 38.8 34.8 39.4V41.2H29.2V39.4Q27.8 38.8 27.8 36.8Q27.8 33 32 33Z" fill="#e4d5b0" stroke-width=".8"/>
  </g>
  <g fill="${OL}"><circle cx="30.3" cy="36.8" r="1.1"/><circle cx="33.7" cy="36.8" r="1.1"/><path d="M31.4 38.9H32.6L32 38Z"/></g>
  <g fill="#ffc62a" stroke="${OL}" stroke-width=".5">${studs(14.6, [10.6, 21, 43, 53.4])}${studs(21, [9, 21.4, 42.6, 55])}${studs(30.2, [9, 18, 23, 41, 46, 55])}${studs(55.4, [9, 18, 23, 41, 46, 55])}</g>
  <g fill="#ffd23a"><circle cx="21.6" cy="17" r="1.3"/><circle cx="42.4" cy="17" r="1.3"/><circle cx="21.6" cy="24" r="1.3"/><circle cx="42.4" cy="24" r="1.3"/></g>
  </svg>`;
}
// Insignia de MVP 48×40: corona sobre laurel
function mvpSVG(s){
  let lv = '';
  for(let i = 0; i < 7; i++){
    const th = (252 - i*15) * Math.PI/180, R = 15, x = 24 + R*Math.cos(th), y = 23 - R*Math.sin(th);
    const tg = Math.atan2(Math.cos(th), Math.sin(th)) * 180/Math.PI, nx = Math.cos(th), ny = -Math.sin(th);
    for(const k of [1, -1]){
      const lx = x + nx*1.9*k, ly = y + ny*1.9*k, ang = tg - 32*k;
      for(const m of [0, 1]){ const X = m ? 48 - lx : lx, A = m ? 180 - ang : ang;
        lv += `<ellipse cx="${X.toFixed(2)}" cy="${ly.toFixed(2)}" rx="3.3" ry="1.5" transform="rotate(${A.toFixed(1)} ${X.toFixed(2)} ${ly.toFixed(2)})" fill="${k > 0 ? '#f2a51b' : '#ffc62a'}"/>`; }
    }
  }
  return `<svg viewBox="0 0 48 44" width="${s || 48}" height="${(s || 48)*44/48}" aria-hidden="true"><g stroke="${OL}" stroke-width=".6" stroke-linejoin="round">
  <path d="M19.4 37.4A15 15 0 0 1 9.2 19M28.6 37.4A15 15 0 0 0 38.8 19M19.4 37.4Q24 38.6 26.6 41.6M28.6 37.4Q24 38.6 21.4 41.6" fill="none" stroke="#f2a51b" stroke-width="1.5" stroke-linecap="round"/>
  ${lv}
  <path d="M15.6 16L14.2 5.4L19.4 9.4L24 2.4L28.6 9.4L33.8 5.4L32.4 16Z" fill="#ffc62a" stroke-width="1"/>
  <path d="M24 2.4L28.6 9.4L33.8 5.4L32.4 16H24Z" fill="#f2a51b" stroke="none"/>
  <path d="M15.6 16L14.2 5.4L19.4 9.4L24 2.4L28.6 9.4L33.8 5.4L32.4 16Z" fill="none" stroke-width="1"/>
  <rect x="15.2" y="15.4" width="17.6" height="3.4" rx=".6" fill="#ffd23a" stroke-width="1"/>
  </g></svg>`;
}
// Cinta para carteles ("GUERRA DECLARADA", "VICTORIA DEL CLAN"): el texto va adentro, en la tipografía del juego
function ribbonSVG(text, w){
  return `<svg viewBox="0 0 320 76" width="${w || 320}" height="${(w || 320)*76/320}" aria-hidden="true"><g stroke="${OL}" stroke-width="2" stroke-linejoin="round">
  <path d="M6 40L26 26H58L56 68H22L32 54Z" fill="#d9d2c2"/><path d="M314 40L294 26H262L264 68H298L288 54Z" fill="#d9d2c2"/>
  <path d="M40 22H72V60H40Z" fill="#c4bba8"/><path d="M280 22H248V60H280Z" fill="#c4bba8"/>
  <path d="M50 12Q160 -2 270 12V52Q160 38 50 52Z" fill="#f4f1ea"/>
  <path d="M50 52L72 60V48ZM270 52L248 60V48Z" fill="#a69d8a"/>
  </g><path d="M56 17Q160 4 264 17" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>
  <defs><path id="rbt" d="M56 39Q160 25 264 39"/></defs>
  <text font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="${Math.min(24, Math.round(330 / Math.max(1, (text || '').length)))}" letter-spacing="1.5" fill="${OL}" text-anchor="middle"><textPath href="#rbt" startOffset="50%" textLength="${Math.min(196, (text || '').length * 12.5)}" lengthAdjust="spacingAndGlyphs">${text || ''}</textPath></text></svg>`;
}

/* ---------- aviso de versión nueva (solo app) ---------- */
async function checkUpdate(){
  if(!NATIVE || typeof CHTTP === 'undefined') return;
  try{
    const r = await CHTTP.request({method:'GET', url:CFG.WEB_URL + '/version.json?t=' + Date.now(), connectTimeout:10000, readTimeout:10000});
    const v = (typeof r.data === 'string' ? JSON.parse(r.data) : r.data || {}).v;
    if(!v || v <= WEB_VERSION || $('#updbar')) return;
    const b = document.createElement('div'); b.id = 'updbar'; b.className = 'updbar';
    b.innerHTML = `<span><b>Hay una versión nueva de Conquista</b>Trae mejoras y arreglos. Descargala e instalala encima: no perdés nada.</span><a href="${esc(APK_URL)}" target="_blank" rel="noopener">Actualizar</a><button aria-label="Cerrar">✕</button>`;
    document.body.appendChild(b);
    b.querySelector('button').onclick = () => b.remove();
  }catch(e){ LOGF('versión: ' + e.message); }
}

/* ---------- guerra de clanes (Fase 3) ---------- */
const MEDAL_NAME = {oro:'Oro', plata:'Plata', bronce:'Bronce'};
const bastions = L.layerGroup().addTo(map);
let WAR = null, warTimer = null, MVPS = new Set();
const fmtLeftD = t => { const ms = new Date(t) - Date.now(); if(ms <= 0) return 'cerrando…'; const d = Math.floor(ms/864e5), h = Math.floor(ms%864e5/36e5), m = Math.floor(ms%36e5/6e4); return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`; };
function drawBastions(){
  bastions.clearLayers();
  if(!WAR || !WAR.war) return;
  const w = WAR.war;
  for(const z of w.score.zones){
    const c = z.leader ? safeColor(w[z.leader].color) : null;
    L.marker([z.lat, z.lon], {keyboard:false, zIndexOffset:300, icon:L.divIcon({className:'', iconSize:[44,44], iconAnchor:[22,36],
      html:`<div class="bast">${bastionSVG(c, 44)}<i>${z.a}<b>·</b>${z.b}</i></div>`})}).on('click', () => showWar()).addTo(bastions);
  }
}
function updateWarBar(){
  let b = $('#warbar');
  const w = WAR && WAR.war;
  if(!w || S.visitor){ if(b) b.hidden = true; return; }
  if(!b){ b = document.createElement('button'); b.id = 'warbar'; b.className = 'warbar'; b.setAttribute('aria-label', 'Guerra de clanes'); document.body.appendChild(b); b.onclick = () => showWar(); }
  const me = w.me, ot = me === 'a' ? 'b' : 'a', sa = w.score[me].total, sb = w.score[ot].total;
  b.hidden = false;
  b.innerHTML = `${clanBadge(w[me], 22)}<b style="color:${sa >= sb ? 'var(--sign)' : 'var(--chalk)'}">${fmtN(sa)}</b><span class="wvs">VS</span><b style="color:${sb > sa ? '#ff6b6b' : 'var(--chalk)'}">${fmtN(sb)}</b>${clanBadge(w[ot], 22)}<small>${fmtLeftD(w.ends_at)}</small>`;
}
async function loadWar(){
  if(S.visitor || !store.war) return null;
  try{ WAR = await store.war(); }catch(e){ return null; }
  updateWarBar(); drawBastions();
  return WAR;
}
function warRow(label, a, b){ return `<tr><td>${a}</td><th>${label}</th><td>${b}</td></tr>`; }
async function showWar(){
  openSheet('<h2>Guerra de clanes</h2><p class="note">Cargando…</p>');
  const d = await loadWar();
  if(!d){ openSheet('<h2>Guerra de clanes</h2><p class="note">No se pudo cargar. Probá de nuevo en un rato.</p><button class="close" data-close>Cerrar</button>'); return; }
  const rules = `<details class="rules"><summary>${ico('trofeo', 16)} Cómo se gana</summary><ul>
    <li>Cada lunes el juego enfrenta a dos clanes de 3 miembros o más, de fuerza parecida. La guerra termina el domingo a las 23:59.</li>
    <li><b>10 puntos por km</b> caminado (cuentan hasta 15 km por día por jugador).</li>
    <li><b>3 puntos</b> por cuadra nueva y <b>8</b> por cada cuadra que le robás al clan rival.</li>
    <li><b>20 puntos</b> por duelo ganado contra alguien del clan rival.</li>
    <li><b>Zonas:</b> el clan con más cuadras en cada barrio se queda con su bastión y suma <b>100 puntos</b>.</li>
    <li>Premios: el clan ganador se lleva la copa. Los que caminaron 5 km o más reciben un cofre de guerra (ganadores: 50 XP y 1 moneda; perdedores: 20 XP). Los 3 que más sumaron de cada clan ganan medalla, y el MVP lleva la corona una semana.</li></ul></details>`;
  const last = d.last ? `<h3 class="sub">Última guerra</h3><div class="lastwar">${clanBadge(d.last.a, 26)}<b>${fmtN(d.last.ta)}</b><span>–</span><b>${fmtN(d.last.tb)}</b>${clanBadge(d.last.b, 26)}
      <small>${!d.last.winner ? 'Empate' : d.last.winner === d.last.me ? 'Ganó tu clan' : 'Ganó ' + esc(d.last[d.last.winner].name)}${d.last.mvp ? ` · MVP: ${esc(d.last.mvp.name)}` : ''}</small></div>` : '';
  if(!d.war){
    const cl = d.clan;
    openSheet(`<div class="clanhd">${trofeoSVG(54)}<div><div class="t">Guerra de clanes</div><div class="s">${cl ? `${esc(cl.name)} · ${fmtN(cl.trophies)} copa${cl.trophies === 1 ? '' : 's'}` : 'Todavía no estás en un clan'}</div></div></div>
      <p class="note">${!cl ? 'Uníte a un clan o armá el tuyo para entrar a la guerra semanal.' : cl.members < 3 ? `Tu clan necesita 3 miembros para entrar a la guerra (tiene ${cl.members}). Invitá a tus amigos con el código del clan.` : `Tu clan no tiene guerra esta semana. La próxima arranca el lunes ${new Date(d.next + 'T12:00').toLocaleDateString('es-AR', {day:'numeric', month:'long'})}.`}</p>
      ${last}${rules}
      ${cl ? '' : '<button class="close" id="wclan">Ver clanes</button>'}
      <button class="close" data-close style="margin-top:10px">Cerrar</button>`);
    if($('#wclan')) $('#wclan').onclick = () => showClan('miembros');
    return;
  }
  const w = d.war, A = w.score.a, B = w.score.b, me = w.me;
  const top = (s, side) => s.members.slice(0, 3).map((m, i) => `<li class="${m.id === S.me.id ? 'me' : ''}"><span class="md">${m.pts > 0 ? medalSVG(['oro','plata','bronce'][i], 24) : ''}</span>${faceOf(m)}<span>${esc(m.name)}${MVPS.has(m.id) ? ' ' + mvpSVG(18) : ''}<small>${fmtKm(m.km*1000)} km</small></span><b>${fmtN(m.pts)}</b></li>`).join('') || '<li><span>Todavía nadie sumó.</span></li>';
  const mine = (me === 'a' ? A : B).members.find(m => m.id === S.me.id);
  openSheet(`<div class="warhd">
      <div>${bannerSVG(safeColor(w.a.color), w.a.emblem, 62)}<b>${esc(w.a.name)}</b><em style="color:${A.total >= B.total ? 'var(--sign)' : 'var(--chalk)'}">${fmtN(A.total)}</em></div>
      <span class="vsb">VS</span>
      <div>${bannerSVG(safeColor(w.b.color), w.b.emblem, 62)}<b>${esc(w.b.name)}</b><em style="color:${B.total > A.total ? 'var(--sign)' : 'var(--chalk)'}">${fmtN(B.total)}</em></div></div>
    <p class="note" style="text-align:center;margin:4px 0 10px">${ico('reloj', 13)} Termina en ${fmtLeftD(w.ends_at)}${mine ? ` · Vos sumaste <b style="color:var(--sign)">${fmtN(mine.pts)}</b> puntos` : ''}</p>
    <table class="wartab"><tbody>
      ${warRow(`${ico('kmsem', 15)} Km`, `${fmtN(A.km_pts)}<small>${A.km} km</small>`, `${fmtN(B.km_pts)}<small>${B.km} km</small>`)}
      ${warRow('Cuadras nuevas', fmtN(A.new*3), fmtN(B.new*3))}
      ${warRow('Robadas al rival', fmtN(A.stolen*8), fmtN(B.stolen*8))}
      ${warRow(`${ico('duelo', 15)} Duelos`, fmtN(A.duels*20), fmtN(B.duels*20))}
      ${warRow(`${ico('zona', 15)} Zonas`, `${fmtN(A.zone_pts)}<small>${A.zones}</small>`, `${fmtN(B.zone_pts)}<small>${B.zones}</small>`)}
      <tr class="tot"><td>${fmtN(A.total)}</td><th>Total</th><td>${fmtN(B.total)}</td></tr></tbody></table>
    <div class="wtops"><div><h3 class="sub">Top 3 · ${esc(w.a.name)}</h3><ol class="rank">${top(A)}</ol></div><div><h3 class="sub">Top 3 · ${esc(w.b.name)}</h3><ol class="rank">${top(B)}</ol></div></div>
    <h3 class="sub">${ico('zona', 16)} Zonas en disputa (${w.score.zones.length})</h3>
    <p class="note" style="margin-top:0">Se definen el domingo: el clan con más cuadras en cada barrio se queda con el bastión (+100).</p>
    <ol class="rank zones">${w.score.zones.map(z => `<li data-z="${z.lat},${z.lon}">${bastionSVG(z.leader ? safeColor(w[z.leader].color) : null, 40)}<span>${esc(z.name || 'Zona')}<small>${z.leader ? 'La tiene ' + esc(w[z.leader].name) : 'Empatada'}</small></span><b>${z.a} · ${z.b}</b></li>`).join('') || '<li><span>Todavía ningún clan tiene cuadras. ¡Salí a conquistar!</span></li>'}</ol>
    ${last}${rules}
    <button class="close" data-close style="margin-top:12px">Volver al mapa</button>`);
  $('#panel').querySelectorAll('[data-z]').forEach(li => li.onclick = () => { const [la, lo] = li.dataset.z.split(',').map(Number); closeSheet(); S.freeUntil = Date.now() + 30000; map.setView([la, lo], 16); });
}
function warOverlay(html, onOk, okText){
  let ov = $('#warov'); if(!ov){ ov = document.createElement('div'); ov.id = 'warov'; document.body.appendChild(ov); }
  ov.innerHTML = `<div class="gframe">${html}<button class="close" id="wok">${okText || 'Seguir'}</button></div>`;
  ov.className = 'open';
  $('#wok').onclick = async () => { $('#wok').disabled = true; try{ if(onOk) await onOk(); }finally{ ov.className = ''; ov.innerHTML = ''; } };
}
function showWarRewards(rw){
  const won = rw.some(r => r.won), draw = rw.every(r => r.draw), xp = rw.reduce((t, r) => t + r.xp, 0), co = rw.reduce((t, r) => t + r.coins, 0);
  const r0 = rw[rw.length - 1], md = rw.filter(r => r.medal), mvp = rw.some(r => r.mvp);
  warOverlay(`${ribbonSVG(draw ? 'EMPATE' : won ? 'VICTORIA DEL CLAN' : 'DERROTA', 300)}
    <p class="wsub">${r0.mine ? esc(r0.mine.name) : 'Tu clan'} vs ${r0.rival ? esc(r0.rival.name) : 'el rival'}</p>
    <div class="wprize">${won ? `<span>${trofeoSVG(72)}<small>Copa para el clan</small></span>` : ''}${xp ? `<span>${cofreGuerraSVG(72)}<small>Cofre de guerra</small></span>` : ''}
      ${md.map(r => `<span>${medalSVG(r.medal, 72)}<small>Medalla de ${MEDAL_NAME[r.medal].toLowerCase()}</small></span>`).join('')}
      ${mvp ? `<span>${mvpSVG(72)}<small>¡Sos el MVP!</small></span>` : ''}</div>
    <p class="wsub">${xp ? `+${xp} XP${co ? ` y ${co} moneda${co > 1 ? 's' : ''}` : ''}` : 'Caminá 5 km en la semana para ganarte el cofre de guerra.'}${mvp ? '<br>Vas a llevar la corona de MVP toda la semana.' : ''}</p>`,
    async () => { try{ const r = await store.warClaim(); if(r && r.state) applyState(r.state); if(xp) toast(`+${xp} XP${co ? ` · +${co} moneda${co > 1 ? 's' : ''}` : ''}`, 'win'); }catch(e){ toast(e.message, 'lose'); } },
    xp ? 'Reclamar' : 'Seguir');
}
function showWarDeclared(w){
  const me = w.me, ot = me === 'a' ? 'b' : 'a';
  warOverlay(`${ribbonSVG('GUERRA DECLARADA', 300)}
    <div class="warhd" style="margin:6px 0">${`<div>${bannerSVG(safeColor(w[me].color), w[me].emblem, 70)}<b>${esc(w[me].name)}</b></div><span class="vsb">VS</span><div>${bannerSVG(safeColor(w[ot].color), w[ot].emblem, 70)}<b>${esc(w[ot].name)}</b></div>`}</div>
    <p class="wsub">Esta semana tu clan pelea contra <b>${esc(w[ot].name)}</b>. Cada km, cada cuadra y cada duelo suman. Termina el domingo a las 23:59.</p>`, null, '¡A caminar!');
}
async function checkWar(){
  const d = await loadWar(); if(!d) return;
  if($('#duelov.open')) return;
  if(d.rewards && d.rewards.length) return showWarRewards(d.rewards);
  let seen = null; try{ seen = localStorage.getItem('cq_war_seen'); }catch(e){}
  if(d.war && String(d.war.id) !== seen){ try{ localStorage.setItem('cq_war_seen', String(d.war.id)); }catch(e){} showWarDeclared(d.war); }
}
async function loadMvps(){ try{ MVPS = new Set(await store.warMvps()); }catch(e){} }

/* ---------- clanes ---------- */
const EMBLEMS = {
  espada:'M5 .5L6.2 2V6.4H7.6V7.4H5.6V9.5H4.4V7.4H2.4V6.4H3.8V2Z',
  escudo:'M5 .6L9 2V5Q9 8.3 5 9.6Q1 8.3 1 5V2Z',
  torre:'M1.5 9.5V1.2H3V2.5H4.3V1.2H5.7V2.5H7V1.2H8.5V9.5H6.2V7Q5 5.8 3.8 7V9.5Z',
  arbol:'M5 .5Q8.8 .8 8.8 4.4Q8.8 7 5.7 7.3V9.5H4.3V7.3Q1.2 7 1.2 4.4Q1.2 .8 5 .5Z',
  estrella:'M5 .4L6.3 3.5L9.6 3.8L7.1 6L7.9 9.3L5 7.6L2.1 9.3L2.9 6L.4 3.8L3.7 3.5Z',
  corona:'M.8 8.6L1.4 2.4L3.4 4.6L5 1.2L6.6 4.6L8.6 2.4L9.2 8.6Z',
  llama:'M5 .4Q8.6 3.6 8.2 6.4Q7.8 9.4 5 9.6Q2.2 9.4 1.8 6.4Q1.6 4.6 3.4 3.2Q3.4 5 4.6 5.4Q4 3 5 .4Z',
  luna:'M6.2 .6A4.6 4.6 0 1 0 9.4 7.2A3.8 3.8 0 1 1 6.2 .6Z',
  lobo:'M1 9.6L2.2 7.2L1.2 6.4L2.6 5.2L2.8 2.6L4.2 3.8L5 1L6 3.4L8.2 4.2L9.4 5.6L7.6 5.8L8.6 7L6.8 7L6.6 8.4L8 9.6Z',
  aguila:'M5 2.2L5.9 3.6L9.6 1.4L8.8 4.2L9.8 4.4L7.2 6.4L6.2 6.2L6.8 9.4L5 8.2L3.2 9.4L3.8 6.2L2.8 6.4L.2 4.4L1.2 4.2L.4 1.4L4.1 3.6Z',
  leon:'M5 .4L6 1.8L7.6 1.2L7.8 2.9L9.4 3.6L8.6 5L9.4 6.4L7.8 7.1L7.6 8.8L6 8.2L5 9.6L4 8.2L2.4 8.8L2.2 7.1L.6 6.4L1.4 5L.6 3.6L2.2 2.9L2.4 1.2L4 1.8ZM3.8 4.4A.5.5 0 1 0 3.8 5.4A.5.5 0 1 0 3.8 4.4ZM6.2 4.4A.5.5 0 1 0 6.2 5.4A.5.5 0 1 0 6.2 4.4ZM4.2 6.4H5.8L5 7.2Z',
  dragon:'M5.50 3.01L5.62 2.83L5.75 2.45L5.80 2.35L5.88 2.27L6.17 2.11L6.20 2.05L6.19 2.02L6.14 1.96L5.88 1.78L5.83 1.72L5.80 1.62L5.79 1.48L5.81 1.35L5.96 1.02L6 0.85L5.99 0.71L5.95 0.48L5.89 0.29L5.85 0.25L5.83 0.26L5.78 0.35L5.60 0.85L5.39 1.18L5.30 1.28L5.24 1.32L5 1.35L4.76 1.32L4.64 1.22L4.52 1.05L4.40 0.85L4.19 0.30L4.15 0.25L4.11 0.29L4.03 0.56L4 0.85L4.04 1.02L4.19 1.35L4.21 1.48L4.21 1.59L4.18 1.69L4.12 1.78L3.86 1.96L3.81 2.02L3.80 2.05L3.81 2.08L3.87 2.13L4.12 2.27L4.23 2.40L4.38 2.83L4.45 2.95L4.56 3.08L4.47 3.15L3.92 2.47L3.80 2.30L3.62 1.99L3.49 1.69L3.40 1.45L3.39 1.30L3.45 1.15L2.90 1.35L2.07 1.58L1.60 1.75L1.07 2.02L0.15 2.55L0.63 2.68L0.83 2.79L1 2.95L1.15 3.22L1.31 3.58L1.65 4.55L1.92 4.25L1.84 4.27L1.77 4.24L1.73 4.17L1.75 4.08L3.11 2.32L3.16 2.29L3.21 2.28L3.26 2.30L3.30 2.33L3.32 2.40L3.30 2.47L1.95 4.22L2.11 4.12L2.25 4.15L2.41 4.34L2.59 4.65L3.05 5.55L3.39 5.16L3.54 5.03L3.70 4.95L3.88 4.93L4.19 4.99L4.37 5.44L4.45 5.60L4.62 5.86L4.81 6.03L4.91 6.08L5 6.10L5.26 6.36L5.41 6.54L5.46 6.66L5.48 6.79L5.46 6.92L5.41 7.05L5.23 7.15L4.72 7.33L4.26 7.63L4.05 7.81L3.93 7.93L3.87 8.02L3.80 8.15L3.76 8.30L3.75 8.47L3.78 8.73L3.87 8.99L4.01 9.20L4.13 9.31L4.36 9.44L4.52 9.49L4.79 9.56L5.07 9.57L5.35 9.51L5.64 9.38L6.01 9.19L5.95 9.55L6.95 8.45L5.75 8.45L5.96 8.80L5.87 8.82L5.25 9.09L5.06 9.13L4.88 9.12L4.68 9.06L4.44 8.94L4.39 8.90L4.33 8.80L4.27 8.56L4.29 8.36L4.35 8.28L4.48 8.16L4.96 7.87L5.48 7.70L5.73 7.59L5.89 7.46L5.98 7.34L6.04 7.21L6.10 7.04L6.14 6.78L6.13 6.60L6.07 6.35L5.99 6.17L5.89 6.02L5.53 5.63L5.72 5.24L5.81 4.99L6.12 4.93L6.30 4.95L6.46 5.03L6.61 5.16L6.95 5.55L7.41 4.65L7.59 4.34L7.75 4.15L7.89 4.12L8.05 4.22L6.70 2.47L6.68 2.40L6.70 2.33L6.74 2.30L6.79 2.28L6.84 2.29L6.89 2.32L8.25 4.08L8.27 4.17L8.23 4.24L8.16 4.27L8.08 4.25L8.35 4.55L8.69 3.58L8.85 3.22L9 2.95L9.17 2.79L9.37 2.68L9.85 2.55L8.93 2.02L8.40 1.75L7.93 1.58L7.10 1.35L6.55 1.15L6.61 1.30L6.60 1.45L6.45 1.83L6.30 2.14L6.08 2.47L5.53 3.15L5.44 3.08ZM3.29 4.96L3.23 5.01L3.15 5L3.10 4.95L3.09 4.89L3.54 2.97L3.59 2.91L3.66 2.89L3.74 2.93L3.76 3.01ZM6.24 2.99L6.27 2.93L6.34 2.89L6.41 2.91L6.45 2.96L6.91 4.87L6.90 4.95L6.84 5L6.75 5L6.70 4.94ZM4.85 2.20L4.55 2.35L4.38 1.95ZM5.15 2.20L5.62 1.95L5.45 2.35Z',
  hacha:'M4.4 .6H5.6V9.6H4.4ZM5.6 2.4Q9 .4 9.6 2.6Q8.6 4.4 9.6 6.4Q9 8.6 5.6 6.6ZM4.4 2.4Q1 .4 .4 2.6Q1.4 4.4 .4 6.4Q1 8.6 4.4 6.6Z',
  ancla:'M5 .3A1.35 1.35 0 1 1 4.99 .3ZM5 1.1A.55.55 0 1 0 5.01 1.1ZM4.4 2.9H5.6V3.9H7.4V4.9H5.6V8.4Q7.6 8.1 8.4 6.4L7.6 6.2L9.4 5.2L9.6 7.2L9 6.8Q7.9 9.4 5 9.6Q2.1 9.4 1 6.8L.4 7.2L.6 5.2L2.4 6.2L1.6 6.4Q2.4 8.1 4.4 8.4V4.9H2.6V3.9H4.4Z',
  rayo:'M6.2 .4L1.8 5.6H4.6L3.6 9.6L8.2 4H5.4Z',
  montana:'M.3 9.2L3.6 3.2L5 5.4L6.8 2L9.7 9.2ZM6.8 2L7.9 4.6L7.2 4.2L6.6 4.8L6 4.1L5.6 4.5Z'
};
const EMB_NAMES = {espada:'Espada', escudo:'Escudo', torre:'Torre', arbol:'Árbol', estrella:'Estrella', corona:'Corona', llama:'Llama', luna:'Luna', lobo:'Lobo', aguila:'Águila', leon:'León', dragon:'Dragón', hacha:'Hacha', ancla:'Ancla', rayo:'Rayo', montana:'Montaña'};
const CLAN_COLORS = ['#ffc400','#e6261f','#0a5cff','#2bb34a','#9b3dff','#ff7a00','#00b8d9','#ff3d9a','#f4f1ea','#111111'];
const lightColor = c => { const n = parseInt(safeColor(c).slice(1), 16); return ((n>>16)*299 + ((n>>8)&255)*587 + (n&255)*114)/1000 > 160; };
function clanBadge(cl, size){
  const c = safeColor(cl && cl.color), e = EMBLEMS[cl && cl.emblem] || EMBLEMS.escudo, fg = lightColor(c) ? '#15171c' : '#fff';
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="M12 1.5L21.5 5V12Q21.5 19.5 12 23Q2.5 19.5 2.5 12V5Z" fill="${c}" stroke="#0d0f14" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 1.5L21.5 5V12Q21.5 19.5 12 23Z" fill="#000" opacity=".14"/><g transform="translate(6.5 6.2) scale(1.1)"><path d="${e}" fill="${fg}" fill-rule="evenodd"/></g></svg>`;
}
const ROLE = {lider:'👑 Líder', capitan:'⭐ Capitán', miembro:'Miembro'};
let clanPoll = null, clanLast = 0;
function updateClanBtn(){
  let b = $('#bClan');
  if(!b){ b = document.createElement('button'); b.id = 'bClan'; b.className = 'clanbtn'; b.setAttribute('aria-label', 'Clan'); document.body.appendChild(b); b.onclick = () => S.me ? showClan('miembros') : toast('Conectando… esperá un segundo'); }
  b.hidden = !!S.visitor;
  b.innerHTML = S.me && S.me.clan ? clanBadge(S.me.clan, 26) + `<span>${esc(S.me.clan.name)}</span>` : `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.6Q15.6 4.9 19.6 5.8V11.4Q19.6 18 12 21.6Q4.4 18 4.4 11.4V5.8Q8.4 4.9 12 2.6Z"/><path d="M9 11.5l2 2 4-4"/></svg><span>Clan</span>`;
}
function stopClanPoll(){ if(clanPoll){ clearInterval(clanPoll); clanPoll = null; } }
async function showClan(tab){
  stopClanPoll();
  openSheet('<h2>Clan</h2><p class="note">Cargando…</p>');
  let d;
  try{ d = await store.clanInfo(); }catch(e){ openSheet(`<h2>Clan</h2><p class="note">${esc(e.message)}</p><button class="close" data-close>Cerrar</button>`); return; }
  if(!d.clan){ S.me.clan = null; updateClanBtn(); return showNoClan(d); }
  const c = d.clan, role = d.role, boss = role === 'lider', officer = role === 'lider' || role === 'capitan';
  S.me.clan = {id:c.id, name:c.name, color:c.color, emblem:c.emblem, role}; updateClanBtn();
  const tb = d.members.reduce((a, m) => a + (m.blocks|0), 0), km = d.members.reduce((a, m) => a + (Number(m.m)||0), 0);
  const tabs = [['miembros','Miembros'],['chat','Chat'],['guerra','Guerra']].concat(boss ? [['ajustes','Ajustes']] : []);
  let body = '';
  if(tab === 'chat'){
    body = `<div class="chatlog" id="chatlog"><p class="note">Cargando mensajes…</p></div>
      <div class="chatin"><input type="text" id="chatmsg" maxlength="300" placeholder="Escribí a tu clan…" autocomplete="off"><button id="chatsend" aria-label="Enviar">➤</button></div>
      <p class="note" style="margin-top:6px">Sé respetuoso. No se permiten links, teléfonos ni mails. Tocá ⚑ para denunciar un mensaje.</p>`;
  }else if(tab === 'ajustes' && boss){
    body = `<label>Color del estandarte</label><div class="swatches">${CLAN_COLORS.map(x => `<button data-col="${x}" class="sw${x === c.color ? ' sel' : ''}" style="background:${x}" aria-label="${x}"></button>`).join('')}</div>
      <label>Emblema</label><div class="embs">${Object.keys(EMBLEMS).map(k => `<button data-emb="${k}" class="${k === c.emblem ? 'sel' : ''}">${clanBadge({color:c.color, emblem:k}, 30)}<small>${EMB_NAMES[k]}</small></button>`).join('')}</div>
      <label class="chk"><input type="checkbox" id="copen" ${c.open ? 'checked' : ''}> Aceptar solicitudes de cualquier jugador</label>
      <button class="close" id="csave" style="margin-top:12px">Guardar</button>
      <button id="ccode" style="width:100%;margin-top:8px;background:var(--asph2);color:var(--chalk)">Generar código de invitación nuevo</button>
      <p class="note">Generar un código nuevo anula el anterior.</p>`;
  }else{
    body = (officer && d.requests.length ? `<h3 class="sub">Quieren entrar (${d.requests.length})</h3><ol class="rank">${d.requests.map(p => `<li style="grid-template-columns:auto minmax(0,1fr) auto">${faceOf(p)}<span>${esc(p.name)}<small>Nivel ${p.level} · ${fmtKm(p.m)} km</small></span><span class="acts"><button data-acc="${p.id}">Aceptar</button><button data-rej="${p.id}" class="ghost">No</button></span></li>`).join('')}</ol>` : '')
      + `<ol class="rank">${d.members.map(m => {
          const can = !m.me && (boss || (role === 'capitan' && m.role === 'miembro'));
          return `<li class="${m.me ? 'me' : ''}" style="grid-template-columns:auto minmax(0,1fr) auto">${faceOf(m)}<span>${esc(m.name)}${m.me ? ' (vos)' : ''}${MVPS.has(m.id) ? ' ' + mvpSVG(18) : ''}<small>${ROLE[m.role]} · Nv ${m.level} · ${fmtKm(m.m)} km · ${fmtN(m.blocks)} cuadras</small></span>${can ? `<button class="ghost dots" data-mem="${m.id}" aria-label="Opciones">⋯</button>` : '<span></span>'}</li>`; }).join('')}</ol>
      <div class="invite"><div><b>Código de invitación</b><small>Pasáselo a tus amigos: lo ponen en Clan → Unirme con código</small></div><code>${esc(c.code)}</code><button id="cshare">Compartir</button></div>
      <button id="cleave" style="width:100%;margin-top:12px;background:none;color:#ff6b6b">Salir del clan</button>`;
  }
  openSheet(`<div class="clanhd">${clanBadge(c, 54)}<div><div class="t">${esc(c.name)}</div><div class="s">${d.members.length}/20 miembros · ${fmtN(tb)} cuadras · ${fmtKm(km)} km${c.trophies ? ` · 🏆 ${fmtN(c.trophies)}` : ''}</div></div></div>
    <div class="tabs">${tabs.map(([k, n]) => `<button data-ctab="${k}" class="${tab === k ? 'sel' : ''}">${n}</button>`).join('')}</div>${body}
    <button class="close" data-close style="margin-top:12px">Cerrar</button>`);
  $('#panel').querySelectorAll('[data-ctab]').forEach(b => b.onclick = () => b.dataset.ctab === 'guerra' ? showWar() : showClan(b.dataset.ctab));
  const act = (p, again) => p.then(() => showClan(again || tab)).catch(e => toast(e.message, 'lose'));
  $('#panel').querySelectorAll('[data-acc]').forEach(b => b.onclick = () => act(store.clanAnswer(b.dataset.acc, true)));
  $('#panel').querySelectorAll('[data-rej]').forEach(b => b.onclick = () => act(store.clanAnswer(b.dataset.rej, false)));
  $('#panel').querySelectorAll('[data-mem]').forEach(b => b.onclick = () => {
    const m = d.members.find(x => x.id === b.dataset.mem);
    const opts = boss ? [['capitan','Hacer capitán'],['miembro','Hacer miembro'],['lider','Pasarle el liderazgo'],['expulsar','Expulsar del clan']] : [['expulsar','Expulsar del clan']];
    openSheet(`<h2>${esc(m.name)}</h2><p class="note" style="margin-top:0">${ROLE[m.role]} · Nivel ${m.level}</p>${opts.filter(([k]) => k !== m.role).map(([k, n]) => `<button class="close" data-do="${k}" style="margin-top:8px;${k === 'expulsar' ? 'background:#5a1d1d;color:#fff' : 'background:var(--asph2);color:var(--chalk)'}">${n}</button>`).join('')}<button id="mback" style="width:100%;margin-top:10px;background:none;color:var(--mute)">Volver</button>`);
    $('#mback').onclick = () => showClan('miembros');
    $('#panel').querySelectorAll('[data-do]').forEach(x => x.onclick = () => {
      const k = x.dataset.do;
      if((k === 'expulsar' || k === 'lider') && !confirm(k === 'lider' ? `¿Pasarle el liderazgo a ${m.name}? Vos quedás como capitán.` : `¿Expulsar a ${m.name} del clan?`)) return;
      act(store.clanManage(m.id, k), 'miembros');
    });
  });
  if($('#cshare')) $('#cshare').onclick = async () => {
    const txt = `¡Sumate a mi clan "${c.name}" en Conquista! Bajá el juego en ${CFG.WEB_URL || 'linkshop.com.ar/conquista'} y en Clan → Unirme con código poné: ${c.code}`;
    try{ if(navigator.share){ await navigator.share({text:txt}); return; } }catch(e){ return; }
    try{ await navigator.clipboard.writeText(txt); toast('Invitación copiada', 'win'); }catch(e){ toast('Código: ' + c.code); }
  };
  if($('#cleave')) $('#cleave').onclick = () => {
    if(!confirm(boss && d.members.length > 1 ? 'Si salís, el liderazgo pasa a otro miembro. Después tenés que esperar 48 h para entrar a otro clan. ¿Salir?' : d.members.length === 1 ? 'Sos el único miembro: el clan se va a borrar. ¿Salir?' : 'Después de salir tenés que esperar 48 h para entrar a otro clan. ¿Salir?')) return;
    store.clanLeave().then(r => { applyState(r); S.me.clan = null; updateClanBtn(); refreshFlags(); showClan('miembros'); }).catch(e => toast(e.message, 'lose'));
  };
  if(tab === 'ajustes' && boss){
    let col = c.color, emb = c.emblem;
    $('#panel').querySelectorAll('[data-col]').forEach(b => b.onclick = () => { col = b.dataset.col; $('#panel').querySelectorAll('[data-col]').forEach(x => x.classList.toggle('sel', x === b)); $('#panel').querySelectorAll('[data-emb]').forEach(x => x.querySelector('svg').outerHTML = clanBadge({color:col, emblem:x.dataset.emb}, 30)); });
    $('#panel').querySelectorAll('[data-emb]').forEach(b => b.onclick = () => { emb = b.dataset.emb; $('#panel').querySelectorAll('[data-emb]').forEach(x => x.classList.toggle('sel', x === b)); });
    $('#csave').onclick = () => act(store.clanSettings({open:$('#copen').checked, color:col, emblem:emb}).then(() => { toast('Clan actualizado', 'win'); refreshFlags(); }), 'ajustes');
    $('#ccode').onclick = () => { if(confirm('¿Generar un código nuevo? El anterior deja de funcionar.')) act(store.clanSettings({newCode:true}), 'miembros'); };
  }
  if(tab === 'chat'){
    clanLast = 0; const log = $('#chatlog'); log.innerHTML = '';
    const draw = msgs => {
      if(!msgs.length && !log.children.length){ log.innerHTML = '<p class="note" id="chatempty">Todavía no hay mensajes. ¡Saludá a tu clan!</p>'; return; }
      if(msgs.length && $('#chatempty')) $('#chatempty').remove();
      const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
      for(const m of msgs){
        if(m.id <= clanLast) continue; clanLast = m.id;
        const el = document.createElement('div'); el.className = 'msg' + (m.me ? ' mine' : '');
        const t = new Date(m.at).toLocaleTimeString('es-AR', {hour:'2-digit', minute:'2-digit'});
        el.innerHTML = `${m.me ? '' : `<b style="color:${esc(safeColor(m.color))}">${esc(m.name || '?')}</b>`}<p>${m.deleted ? '<i>Mensaje borrado por moderación</i>' : esc(m.body)}</p><small>${t}${!m.me && !m.deleted ? ` · <button class="rep" data-rep="${m.id}" aria-label="Denunciar">⚑</button>` : ''}</small>`;
        log.appendChild(el);
      }
      if(atBottom || msgs.length) log.scrollTop = log.scrollHeight;
      log.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => { if(confirm('¿Denunciar este mensaje? Lo va a revisar un moderador.')) store.clanReport(+b.dataset.rep).then(() => toast('Gracias, lo vamos a revisar', 'win')).catch(e => toast(e.message, 'lose')); });
    };
    const pull = async () => { if(!document.body.contains(log) || !$('#sheet').classList.contains('open')){ stopClanPoll(); return; } try{ draw(await store.clanMsgs(clanLast)); }catch(e){} };
    await pull(); clanPoll = setInterval(pull, 4000);
    const send = async () => {
      const i = $('#chatmsg'), t = i.value.trim(); if(!t) return;
      $('#chatsend').disabled = true;
      try{ await store.clanSend(t); i.value = ''; await pull(); }catch(e){ toast(e.message, 'lose'); }
      $('#chatsend').disabled = false; i.focus();
    };
    $('#chatsend').onclick = send; $('#chatmsg').onkeydown = e => { if(e.key === 'Enter') send(); };
  }
}
async function showNoClan(d){
  const L = levelOf(S.me.xp), wait = d.left_at && (new Date(d.left_at).getTime() + 48*3600e3 > Date.now()) ? Math.ceil((new Date(d.left_at).getTime() + 48*3600e3 - Date.now())/3600e3) : 0;
  let list = [];
  try{ list = await store.clansList(); }catch(e){}
  const pend = new Set((d.requests || []).map(r => r.clan));
  let col = CLAN_COLORS[0], emb = 'escudo';
  openSheet(`<h2>Clanes</h2><p class="note" style="margin-top:0">Armá un clan con tus amigos: no se pueden robar cuadras entre ustedes, pueden defender las cuadras de los compañeros y su estandarte aparece en el mapa.</p>
    ${wait ? `<p class="note" style="color:#ffb84d">Saliste de un clan hace poco: podés entrar a otro en ${wait} h.</p>` : ''}
    <h3 class="sub">Unirme con código</h3><div class="code"><input type="text" id="jcode" maxlength="6" placeholder="ABC123" autocapitalize="characters" autocomplete="off" style="text-transform:uppercase"><button id="jgo">Unirme</button></div>
    <h3 class="sub">Clanes abiertos</h3>
    <ol class="rank">${list.filter(x => x.open).map(x => `<li style="grid-template-columns:auto minmax(0,1fr) auto">${clanBadge(x, 34)}<span>${esc(x.name)}<small>${x.members}/20 miembros · ${fmtN(x.blocks)} cuadras · ${x.km} km</small></span>${x.members >= 20 ? '<small>Lleno</small>' : pend.has(x.id) ? `<button class="ghost" data-cancel="${x.id}">Pedido ✓</button>` : `<button data-req="${x.id}">Pedir</button>`}</li>`).join('') || '<li style="grid-template-columns:1fr"><span>Todavía no hay clanes abiertos. ¡Creá el primero!</span></li>'}</ol>
    <h3 class="sub">Crear un clan</h3>
    ${L < 3 ? `<p class="note">Necesitás nivel 3 para crear un clan (estás en el ${L}). Mientras, podés unirte a uno.</p>` : `
    <label for="cname">Nombre</label><div class="code"><input type="text" id="cname" maxlength="24" placeholder="Los Caminantes del Norte" autocomplete="off"></div>
    <label>Color del estandarte</label><div class="swatches">${CLAN_COLORS.map((x, i) => `<button data-col="${x}" class="sw${i ? '' : ' sel'}" style="background:${x}" aria-label="${x}"></button>`).join('')}</div>
    <label>Emblema</label><div class="embs">${Object.keys(EMBLEMS).map(k => `<button data-emb="${k}" class="${k === emb ? 'sel' : ''}">${clanBadge({color:col, emblem:k}, 30)}<small>${EMB_NAMES[k]}</small></button>`).join('')}</div>
    <button class="close" id="cnew" style="margin-top:12px">Crear clan · 50 monedas</button>
    <p class="note">Tenés ${fmtN(S.me.coins)} monedas. Máximo 20 miembros por clan.</p>`}
    <button id="cclose" data-close style="width:100%;margin-top:10px;background:none;color:var(--mute)">Cerrar</button>`);
  const joined = r => { applyState(r); S.me.clan = r.clan || null; updateClanBtn(); refreshFlags(); toast(`¡Bienvenido a ${r.clan ? r.clan.name : 'tu clan'}!`, 'win'); showClan('miembros'); };
  $('#jgo').onclick = () => store.clanJoin($('#jcode').value).then(joined).catch(e => toast(e.message, 'lose'));
  $('#panel').querySelectorAll('[data-req]').forEach(b => b.onclick = () => store.clanRequest(b.dataset.req).then(() => { toast('Solicitud enviada: te avisamos cuando te acepten', 'win'); showClan('miembros'); }).catch(e => toast(e.message, 'lose')));
  $('#panel').querySelectorAll('[data-cancel]').forEach(b => b.onclick = () => store.clanCancelReq(b.dataset.cancel).then(() => showClan('miembros')).catch(e => toast(e.message, 'lose')));
  if($('#cnew')){
    $('#panel').querySelectorAll('[data-col]').forEach(b => b.onclick = () => { col = b.dataset.col; $('#panel').querySelectorAll('[data-col]').forEach(x => x.classList.toggle('sel', x === b)); $('#panel').querySelectorAll('[data-emb]').forEach(x => x.querySelector('svg').outerHTML = clanBadge({color:col, emblem:x.dataset.emb}, 30)); });
    $('#panel').querySelectorAll('[data-emb]').forEach(b => b.onclick = () => { emb = b.dataset.emb; $('#panel').querySelectorAll('[data-emb]').forEach(x => x.classList.toggle('sel', x === b)); });
    $('#cnew').onclick = () => store.clanCreate($('#cname').value, col, emb).then(joined).catch(e => toast(e.message, 'lose'));
  }
}
// Al cambiar de clan, repinta las banderas propias con el nuevo estandarte
function refreshFlags(){
  for(const [id, o] of S.owners) if(o.owner === S.me.id){ o.clan = S.me.clan ? S.me.clan.id : null; o.emblem = S.me.clan ? S.me.clan.emblem : null; o.clanColor = S.me.clan ? S.me.clan.color : null; const s = S.segs.get(id); if(s) paint(s); }
}

/* ---------- mi registro: pasos, km y cuadras por día / mes / año ---------- */
const MESES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
async function showRecord(by, metric){
  const back = () => VIEW ? showWebProfile() : showProfile();
  openSheet('<h2>Mi registro</h2><p class="note">Cargando…</p>');
  let d;
  try{ d = await store.myRecord(by); }catch(e){ openSheet(`<h2>Mi registro</h2><p class="note">No se pudo cargar: ${esc(e.message)}</p><button class="close" id="rback">Volver</button>`); $('#rback').onclick = back; return; }
  const rows = (d && d.rows || []).map(r => ({k:r.k, m:Number(r.m)||0, steps:Number(r.steps)||0, blocks:Number(r.blocks)||0}));
  const val = r => metric === 'pasos' ? r.steps : metric === 'cuadras' ? r.blocks : r.m;
  const show = v => metric === 'pasos' ? fmtN(Math.round(v)) : metric === 'cuadras' ? fmtN(v) : fmtKm(v);
  const unit = metric === 'pasos' ? 'pasos' : metric === 'cuadras' ? 'cuadras' : 'km';
  const lab = k => by === 'dia' ? String(+k.slice(8)) : by === 'mes' ? MESES[+k.slice(5,7)-1] : k;
  const full = k => by === 'dia' ? new Date(k + 'T12:00:00').toLocaleDateString('es-AR', {weekday:'long', day:'numeric', month:'long'})
    : by === 'mes' ? MESES[+k.slice(5,7)-1] + ' ' + k.slice(0,4) : 'Año ' + k;
  const tot = rows.reduce((a, r) => ({m:a.m + r.m, steps:a.steps + r.steps, blocks:a.blocks + r.blocks}), {m:0, steps:0, blocks:0});
  const max = Math.max(1e-9, ...rows.map(val)), last = rows[rows.length-1] || {k:'', m:0, steps:0, blocks:0};
  const active = rows.filter(r => r.m > 0 || r.blocks > 0);
  const best = active.length ? active.reduce((a, r) => val(r) > val(a) ? r : a) : null;
  const period = by === 'dia' ? 'Últimos 31 días' : by === 'mes' ? 'Últimos 12 meses' : 'Últimos 5 años';
  const nowLbl = by === 'dia' ? 'Hoy' : by === 'mes' ? 'Este mes' : 'Este año';
  const every = by === 'dia' ? 5 : 1;
  openSheet(`<h2>Mi registro</h2>
    <div class="tabs"><button data-rby="dia" class="${by==='dia'?'sel':''}">Día</button><button data-rby="mes" class="${by==='mes'?'sel':''}">Mes</button><button data-rby="anio" class="${by==='anio'?'sel':''}">Año</button></div>
    <div class="big" style="grid-template-columns:repeat(3,1fr)"><div><b>${fmtKm(last.m)}</b><span>km · ${nowLbl.toLowerCase()}</span></div><div><b>${fmtS(last.steps)}</b><span>pasos · ${nowLbl.toLowerCase()}</span></div><div><b>${fmtN(last.blocks)}</b><span>cuadras · ${nowLbl.toLowerCase()}</span></div></div>
    <div class="tabs" style="margin-top:12px"><button data-rm="km" class="${metric==='km'?'sel':''}">Km</button><button data-rm="pasos" class="${metric==='pasos'?'sel':''}">Pasos</button><button data-rm="cuadras" class="${metric==='cuadras'?'sel':''}">Cuadras</button></div>
    <div class="chart" role="img" aria-label="${esc(unit + ' por ' + (by==='anio'?'año':by==='mes'?'mes':'día'))}">
      ${rows.map((r, i) => `<button class="bar${i === rows.length-1 ? ' now' : ''}" data-i="${i}" aria-label="${esc(full(r.k) + ': ' + show(val(r)) + ' ' + unit)}"><i style="height:${val(r) > 0 ? Math.max(3, Math.round(val(r)/max*100)) : 0}%"></i><small>${(rows.length-1-i) % every === 0 ? esc(lab(r.k)) : ''}</small></button>`).join('')}
    </div>
    <p class="note" id="rsel" style="text-align:center;min-height:20px;margin:6px 0 0">${rows.length ? `${esc(nowLbl)}: <b>${show(val(last))} ${unit}</b> · tocá una barra para ver otro ${by==='anio'?'año':by==='mes'?'mes':'día'}` : 'Todavía no hay datos.'}</p>
    <div class="lvup" style="display:block;margin-top:10px"><b>${period}</b>
      <div class="s" style="margin-top:4px">${fmtKm(tot.m)} km · ${fmtS(tot.steps)} pasos · ${fmtN(tot.blocks)} cuadras conquistadas</div>
      ${best ? `<div class="s">Tu mejor ${by==='anio'?'año':by==='mes'?'mes':'día'}: ${esc(full(best.k))} (${show(val(best))} ${unit})</div>` : ''}
      ${active.length && by !== 'anio' ? `<div class="s">Promedio en ${by==='mes'?'los meses':'los días'} que caminaste: ${fmtKm(tot.m/active.length)} km</div>` : ''}</div>
    <ol class="rank">${active.slice().reverse().slice(0, 31).map(r => `<li style="grid-template-columns:minmax(0,1fr) auto"><span>${esc(full(r.k))}<small>${fmtS(r.steps)} pasos · ${fmtN(r.blocks)} cuadras</small></span><b>${fmtKm(r.m)} km</b></li>`).join('') || '<li style="grid-template-columns:1fr"><span>Salí a caminar y acá vas a ver tu historial.</span></li>'}</ol>
    <p class="note">Las cuadras cuentan cada conquista (incluye las que volviste a ganar). Los pasos son estimados según el largo de tu paso.</p>
    <button class="close" id="rback">Volver</button>`);
  $('#rback').onclick = back;
  $('#panel').querySelectorAll('[data-rby]').forEach(b => b.onclick = () => showRecord(b.dataset.rby, metric));
  $('#panel').querySelectorAll('[data-rm]').forEach(b => b.onclick = () => showRecord(by, b.dataset.rm));
  $('#panel').querySelectorAll('.bar').forEach(b => b.onclick = () => {
    const r = rows[+b.dataset.i];
    $('#panel').querySelectorAll('.bar').forEach(x => x.classList.toggle('sel', x === b));
    $('#rsel').innerHTML = `${esc(full(r.k))}: <b>${fmtKm(r.m)} km</b> · ${fmtS(r.steps)} pasos · ${fmtN(r.blocks)} cuadras`;
  });
}

function showDiag(){
  const lines = (window.__CQ_LOG || []).slice(-40);
  const env = [`Modo: ${NATIVE ? 'app Android' : VIEW ? 'web (solo mirar)' : 'web'}`, `Versión web: ${WEB_VERSION}`, `Online: ${navigator.onLine}`, `Ubicación: ${S.pos ? S.pos.map(n => n.toFixed(4)).join(', ') : 'sin datos'}`, `Cuadras cargadas: ${S.segs.size}`, `Jugador: ${S.me && S.me.id ? 'conectado' : 'no conectado'}`];
  openSheet(`<h2>Diagnóstico</h2><p class="note" style="margin-top:0">Si algo no funciona, sacale una captura a esta pantalla y mandásela a Linkshop.</p>
    <pre style="white-space:pre-wrap;font:12px/1.5 monospace;background:var(--asph2);padding:10px;border-radius:10px;color:var(--chalk)">${esc(env.join('\n'))}\n\n${esc(lines.length ? lines.join('\n') : 'Sin errores registrados.')}</pre>
    <button class="close" data-close>Cerrar</button>`);
}
function showDownload(){
  openSheet(`<div class="hero">${avatarSVG({skin:1,hair:0}, '#e6261f', 5)}<div><h2>Conquista para Android</h2><div class="s">Gratis · registra tu caminata con el celular bloqueado</div></div></div>
    <ol class="rules"><li>Tocá <b>Descargar</b>.</li><li>Abrí el archivo <b>conquista.apk</b> que se descargó.</li><li>Si Android pregunta, permití instalar apps desde tu navegador (es solo para esta instalación).</li><li>Abrí Conquista, dale permiso de ubicación y tocá <b>Empezar a caminar</b>.</li></ol>
    <a class="close" href="${esc(APK_URL)}" download style="display:grid;place-items:center;min-height:54px;border-radius:12px;text-decoration:none">Descargar Conquista</a>
    <p class="note">¿Tenés iPhone? Por ahora la app es solo para Android. Acá podés ver el mapa y el ranking.</p>
    ${adCards('Equipate para salir a conquistar', 2)}
    <button data-close style="width:100%;margin-top:8px;background:none;color:var(--mute)">Volver al mapa</button>`);
}
function showWebProfile(){
  if(S.visitor){
    openSheet(`<h2>Ver mis estadísticas</h2>
      <p class="note" style="margin-top:0">Pegá tu código de jugador. Lo encontrás en la app, tocando tu avatar.</p>
      <label for="pnew">Código de jugador</label><div class="code"><input type="text" id="pnew" placeholder="Código de jugador"><button id="puse">Ver</button></div>
      <p class="note">¿Todavía no jugás? Descargá la app y empezá a conquistar tu barrio.</p>
      <button class="close" id="pdl">Descargar la app</button>`);
    $('#puse').onclick = async () => { $('#puse').disabled = true; try{ await store.useCode($('#pnew').value); }catch(e){ $('#puse').disabled = false; toast(e.message, 'lose'); } };
    $('#pdl').onclick = showDownload;
    return;
  }
  const L = levelOf(S.me.xp), nx = xpFor(L+1), cu = xpFor(L);
  openSheet(`<div class="hero">${S.me.photo ? `<img class="face hero-ph" src="${esc(S.me.photo)}" alt="">` : avatarSVG(S.me.avatar, S.me.color, L)}<div><div class="t">${esc(S.me.name)}</div><div class="s">Nivel ${L} · ${esc(titleOf(L))}${S.me.instagram ? ` · @${esc(S.me.instagram)}` : ''}</div>
      <div class="xpbar"><i style="width:${Math.round((S.me.xp-cu)/(nx-cu)*100)}%"></i></div><div class="s">${fmtN(S.me.xp)} / ${fmtN(nx)} XP</div></div></div>
    <div class="big"><div><b>${fmtN(S.me.blocks)}</b><span>cuadras</span></div><div><b>${fmtKm(S.me.m)}</b><span>km</span></div><div><b>${fmtS(S.me.steps)}</b><span>pasos</span></div><div><b>${fmtS(S.me.coins)}</b><span>monedas</span></div></div>
    <div class="lvup" style="display:block"><b>${fmtN(S.me.coins)} monedas${S.me.locked ? ` <small style="font:400 13px Barlow,system-ui,sans-serif;color:var(--mute)">+${fmtN(S.me.locked)} en camino</small>` : ''}</b>
      <div class="xpbar"><i style="width:${Math.min(100, Math.round(S.me.coins % CFG.COUPON_COINS / CFG.COUPON_COINS*100))}%"></i></div>
      <div class="s" style="margin-top:6px">${S.me.coins >= CFG.COUPON_COINS ? `Podés pasar ${fmtN(Math.floor(S.me.coins/CFG.COUPON_COINS)*S.rate)} puntos a Linkshop desde la app.` : `Te faltan ${fmtN(CFG.COUPON_COINS - S.me.coins)} monedas para ganar ${fmtN(S.rate)} puntos Linkshop.`}</div>
      <button id="phist" style="min-height:40px;background:none;color:var(--sign);font-size:14px;padding:0;margin-top:6px">Ver mis canjes</button></div>
    <button id="prec" class="close" style="margin-top:10px;background:var(--asph2);color:var(--chalk)">📅 Mi registro: pasos y km por día, mes y año</button>
    <a class="close" id="pent" href="/entrenamiento/" style="display:block;box-sizing:border-box;margin-top:10px;text-align:center;text-decoration:none;background:var(--asph2);color:var(--chalk)">💪 Entrenamiento: mi rutina del gym</a>${NATIVE?'\n    <button class="close" data-home style="margin-top:10px;background:var(--asph2);color:var(--chalk)">⌂ Volver al inicio</button>':''}
    <div class="unl">${itemsOf(S.me.avatar).slice(1).map((it,i) => `<span class="${L >= i+2 ? 'on' : ''}">Nv ${i+2}: ${esc(it)}</span>`).join('')}</div>
    <p class="note">Para caminar, editar tu avatar o canjear monedas, usá la app.</p>
    ${adCards('Equipate como tu avatar', 2)}
    <button class="close" data-close>Volver al mapa</button>
    <button id="pforget" style="width:100%;margin-top:8px;background:none;color:var(--mute);font-size:14px">Dejar de ver mis datos en este navegador</button>`);
  $('#phist').onclick = showHistory;
  $('#prec').onclick = () => showRecord('dia', 'km');
  $('#pforget').onclick = () => store.forget();
}
async function showArmy(){
  openSheet('<h2>Tu ejército</h2><p class="note">Cargando…</p>');
  let a;
  try{ a = await store.myArmy(); }catch(e){ openSheet(`<h2>Tu ejército</h2><p class="note">${esc(e.message)}</p><button class="close" data-close>Cerrar</button>`); return; }
  const cls = CLASSES[S.me.avatar && S.me.avatar.cls], L = levelOf(S.me.xp), lvl = L + (S.me.avatar && S.me.avatar.cls === 'guerrero' ? 2 : 0);
  const sol = a.soldiers || [], bag = sol.filter(x => x.state === 'mochila'), planted = sol.filter(x => x.state === 'plantado'), fallen = sol.filter(x => x.state === 'muerto');
  const days = t => Math.max(0, Math.ceil((new Date(t) - Date.now())/86400000));
  const row = (icon, title, sub, btn) => `<li style="grid-template-columns:38px minmax(0,1fr) auto"><span class="solico">${icon}</span><span>${title}<small>${sub}</small></span>${btn || '<b></b>'}</li>`;
  const fig = x => soldierSVG(x.kind, x.level, S.me.color);
  const inDuel = sol.filter(x => x.state === 'duelo');
  openSheet(`<div class="clanhd">${cuartelSVG(54)}<div><div class="t">Tu ejército</div><div class="s">Cuartel ${bag.length}/10 · ${planted.length} defendiendo${inDuel.length ? ` · ${inDuel.length} en duelo` : ''}</div></div></div>
    ${S.visitor || !NATIVE && VIEW ? '' : `<button class="close" id="aduel" style="margin:0 0 10px">${ico('duelo', 18)} Duelos</button>`}
    <div class="lvup" style="display:block"><b>${fmtN(S.me.coins)} monedas</b>${cls ? esc(cls.name) + ' · ' + esc(cls.skill) : 'Elegí un personaje para tener habilidad especial'}</div>
    <div class="buy">
      <button data-buy="def"><span class="solbig">${soldierSVG('def', lvl, S.me.color)}</span><b>Defensor</b><small>Nivel ${lvl} · ${heartsFor(lvl)} corazones</small><em>15 monedas</em></button>
      <button data-buy="atk"><span class="solbig">${soldierSVG('atk', lvl, S.me.color)}</span><b>Atacante</b><small>Nivel ${lvl} · se usa solo</small><em>15 monedas</em></button>
    </div>
    <p class="note">El defensor se planta en una cuadra tuya: cada pasada de un rival le saca 1 corazón (1 por jugador cada 10 min), y quien le saca el último conquista la cuadra. El atacante viaja en tu mochila: al pasar por una cuadra defendida se usa solo; si su nivel es igual o mayor, conquistás en esa pasada.</p>
    <h3 class="sh">Cuartel (${bag.length}/10)</h3>
    <ol class="rank">${bag.length ? bag.map(x => row(fig(x), `${x.kind === 'def' ? 'Defensor' : 'Atacante'} ${rankOf(x.level).toLowerCase()} · nivel ${x.level}`, x.kind === 'def' ? `${heartsFor(x.level)} corazones al plantarlo` : 'Listo para atacar', x.kind === 'def' ? `<button data-plant="${x.id}" class="mini">Plantar</button>` : '')).join('') : '<li style="grid-template-columns:1fr"><span>Vacía. Comprá soldados con tus monedas.</span></li>'}</ol>
    <h3 class="sh">Plantados (${planted.length}/5)</h3>
    <ol class="rank">${planted.length ? planted.map(x => row(fig(x), `${esc(x.block_name || 'Cuadra')} · nivel ${x.level}`, `${hearts(x.hp, x.max_hp)} · vence en ${days(x.expires_at)} días${x.healed ? ' · ya usó su vida extra' : ''}`)).join('') : '<li style="grid-template-columns:1fr"><span>Ninguno todavía.</span></li>'}</ol>
    ${inDuel.length ? `<h3 class="sh">En duelo (${inDuel.length})</h3><ol class="rank">${inDuel.map(x => row(fig(x), `${x.kind === 'def' ? 'Defensor' : 'Atacante'} · nivel ${x.level}`, 'Vuelve al cuartel cuando termine el duelo')).join('')}</ol>` : ''}
    ${fallen.length ? `<h3 class="sh">Caídos en las últimas 24 h</h3><ol class="rank">${fallen.map(x => row('💀', `${x.kind === 'def' ? 'Defensor' : 'Atacante'} · nivel ${x.level}`, x.killed_by ? 'Lo derribó ' + esc(x.killed_by) : 'Cayó en batalla', a.can_revive ? `<button data-revive="${x.id}" class="mini">Revivir</button>` : '')).join('')}</ol>${S.me.avatar && S.me.avatar.cls === 'mago' && !a.can_revive ? '<p class="note">Ya usaste tu revivir de hoy.</p>' : ''}` : ''}
    <button class="close" data-close>Volver al mapa</button>`);
  if($('#aduel')) $('#aduel').onclick = showDuels;
  $('#panel').querySelectorAll('[data-buy]').forEach(b => b.onclick = async () => {
    if(S.me.coins < 15){ toast('Necesitás 15 monedas. Caminá y abrí cofres para juntar más.', 'lose'); return; }
    b.disabled = true;
    try{ applyState(await store.buy(b.dataset.buy)); toast(b.dataset.buy === 'def' ? '🛡 Defensor reclutado' : '⚔ Atacante reclutado', 'win'); showArmy(); }
    catch(e){ b.disabled = false; toast(e.message, 'lose'); }
  });
  $('#panel').querySelectorAll('[data-plant]').forEach(b => b.onclick = () => {
    S.planting = +b.dataset.plant; closeSheet();
    status('Tocá una cuadra tuya (de tu color) en el mapa para plantar el defensor'); toast('Tocá una cuadra tuya en el mapa');
  });
  $('#panel').querySelectorAll('[data-revive]').forEach(b => b.onclick = async () => {
    b.disabled = true;
    try{ await store.revive(+b.dataset.revive); toast('✨ Soldado revivido: volvió a tu mochila', 'win'); showArmy(); }
    catch(e){ b.disabled = false; toast(e.message, 'lose'); }
  });
}
function showClassPicker(first){
  let pick = (S.me.avatar && S.me.avatar.cls) || null;
  S.lockSheet = !!first;
  openSheet(`<h2>${first ? 'Elegí tu personaje' : 'Cambiar de personaje'}</h2>
    <p class="note" style="margin-top:0">${first ? 'Cada uno se equipa distinto a medida que subís de nivel. Así se ve en el nivel 10:' : 'Tu nivel no cambia, solo la vestimenta.'}</p>
    <div class="cls">${Object.entries(CLASSES).map(([k, c]) => `<button data-cls="${k}" class="${pick === k ? 'sel' : ''}"><span class="pv">${avatarSVG(Object.assign({}, S.me.avatar, {cls:k}), S.me.color, 10)}</span><b>${c.name}</b><small>${esc(c.tag)}</small></button>`).join('')}</div>
    <p class="note" id="cskill">${pick ? 'Habilidad: ' + esc(CLASSES[pick].skill) + '.' : 'Tocá un personaje para ver su habilidad especial.'}</p>
    <button class="close" id="cok">${first ? 'Empezar a jugar' : 'Guardar'}</button>
    ${first ? '' : '<button data-close style="width:100%;margin-top:8px;background:none;color:var(--mute)">Cancelar</button>'}`);
  $('#panel').querySelectorAll('[data-cls]').forEach(b => b.onclick = () => {
    pick = b.dataset.cls;
    $('#panel').querySelectorAll('[data-cls]').forEach(x => x.classList.toggle('sel', x === b));
    $('#cskill').textContent = 'Habilidad: ' + CLASSES[pick].skill + '.';
  });
  $('#cok').onclick = async () => {
    if(!pick){ toast('Elegí un personaje', 'lose'); return; }
    const av = Object.assign({skin:0, hair:0}, S.me.avatar, {cls:pick});
    $('#cok').disabled = true;
    try{
      await store.updateMe({name:S.me.name, color:S.me.color, avatar:av});
      S.me.avatar = av; S.avKey = null; S.lockSheet = false; closeSheet(); hud();
      if(first) toast(`¡Bienvenido, ${CLASSES[pick].name.toLowerCase()}! Salí a conquistar tu barrio.`, 'win');
    }catch(e){ $('#cok').disabled = false; toast('No se pudo guardar: ' + e.message, 'lose'); }
  };
}
function showRedeem(){
  const max = Math.min(Math.floor(S.me.coins/CFG.COUPON_COINS), 4);
  let saved = {}; try{ saved = JSON.parse(localStorage.getItem('conquista_contacto')) || {}; }catch(e){}
  openSheet(`<h2>Pasar monedas a puntos Linkshop</h2>
    <p class="note" style="margin-top:0">Cada ${CFG.COUPON_COINS} monedas = <b>${fmtN(S.rate)} puntos</b> ($${fmtN(S.rate)}) en tu cuenta de Linkshop. Los puntos quedan en tu número de teléfono, se acreditan cuando Linkshop confirma el canje y vencen a los 6 meses, como los de cualquier compra.</p>
    <label for="rph">Tu teléfono (el mismo que usás para comprar en Linkshop)</label><input type="text" id="rph" inputmode="tel" autocomplete="tel" value="${esc(saved.phone||'')}" placeholder="Ej: 362 4123456">
    <label for="rnm">Tu nombre</label><input type="text" id="rnm" maxlength="60" autocomplete="name" value="${esc(saved.name||'')}">
    <label>¿Cuánto querés pasar?</label><div class="tabs" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr))">${Array.from({length:max}, (_, i) => `<button data-q="${(i+1)*CFG.COUPON_COINS}" class="${i===0?'sel':''}">${fmtN((i+1)*CFG.COUPON_COINS)} monedas → ${fmtN((i+1)*S.rate)} pts</button>`).join('')}</div>
    <p class="note">Máximo 4 canjes por mes por teléfono.</p>
    <button class="close" id="rgo">Canjear</button><button data-close style="width:100%;margin-top:8px;background:none;color:var(--mute)">Cancelar</button>`);
  let q = CFG.COUPON_COINS;
  $('#panel').querySelectorAll('[data-q]').forEach(b => b.onclick = () => { q = +b.dataset.q; $('#panel').querySelectorAll('[data-q]').forEach(x => x.classList.toggle('sel', x === b)); });
  $('#rgo').onclick = async () => {
    const phone = $('#rph').value.trim(), name = $('#rnm').value.trim();
    if(phone.replace(/\D/g,'').length < 8){ toast('Revisá el teléfono', 'lose'); return; }
    $('#rgo').disabled = true; $('#rgo').textContent = 'Canjeando…';
    try{
      const r = await store.redeem(phone, name, q);
      try{ localStorage.setItem('conquista_contacto', JSON.stringify({phone, name})); }catch(e){}
      applyState(r);
      openSheet(`<h2>¡Listo! ${fmtN(r.points)} puntos en camino</h2>
        <p class="note" style="margin-top:0">Pasaste ${fmtN(q)} monedas a puntos Linkshop. Se acreditan en tu número cuando Linkshop confirme el canje; después los usás en la tienda como cualquier punto.</p>
        ${adCards('¿En qué los vas a usar?', 2)}<button class="close" data-close>Volver al mapa</button>`);
    }catch(e){ $('#rgo').disabled = false; $('#rgo').textContent = 'Canjear'; toast(e.message, 'lose'); }
  };
}
async function showHistory(){
  let list = [];
  try{ list = await store.myRedemptions(); }catch(e){ toast(e.message, 'lose'); return; }
  const st = {pendiente:'Esperando confirmación', acreditado:'Acreditado ✓', cancelado:'Cancelado (monedas devueltas)'};
  openSheet(`<h2>Mis canjes</h2><ol class="rank">${list.length ? list.map(x => `<li style="grid-template-columns:minmax(0,1fr) auto"><span>${fmtN(x.coins)} monedas → ${fmtN(x.points)} puntos<small>${new Date(x.created_at).toLocaleDateString('es-AR')} · ${esc(x.phone_masked)} · ${st[x.status] || esc(x.status)}</small></span><b></b></li>`).join('') : '<li style="grid-template-columns:1fr"><span>Todavía no hiciste canjes.</span></li>'}</ol>
    <button class="close" data-close>Volver</button>`);
}

$('#bGo').onclick = () => VIEW ? showDownload() : toggleWalk();
$('#bMe').onclick = () => !S.me ? toast('Conectando… esperá un segundo') : VIEW ? showWebProfile() : showProfile();
if(APP) APP.addListener('backButton', () => { if(entOpen()){ closeEnt(); showHome(); } else if(homeOpen()) APP.minimizeApp(); else if($('#sheet').classList.contains('open')) closeSheet(); else showHome(); });
$('#bRank').onclick = () => showRanking('blocks');
$('#bArmy').onclick = () => { if(S.visitor){ showDownload(); return; } if(!S.me) return toast('Conectando… esperá un segundo'); showArmy(); };
if(VIEW) $('#bArmy').hidden = true;
$('#bCenter').onclick = () => { S.freeUntil = 0; if(S.pos) map.setView(S.pos, 17); else status('Todavía no tengo tu ubicación'); };
// Si movés o hacés zoom en el mapa con el dedo, deja de seguirte por 30 s (o hasta que toques "centrar")
S.freeUntil = 0;
map.on('dragstart', () => { S.freeUntil = Date.now() + 30000; });
map.getContainer().addEventListener('touchstart', e => { if(e.touches.length > 1) S.freeUntil = Date.now() + 30000; }, {passive:true});
map.on('drag zoomend', () => { if(S.freeUntil > Date.now()) S.freeUntil = Date.now() + 30000; });

(async () => {
  try{ const st = Number(localStorage.getItem('cuadras_stride')); if(st) CFG.STRIDE_M = st; }catch(e){}
  $('#demo').hidden = !DEMO;
  let r;
  try{ const lp = JSON.parse(localStorage.getItem('cq_lastpos')); if(lp && lp.length === 2){ map.setView(lp, 17); maybeFetch(lp); } }catch(e){}
  if(!VIEW) startGPS();
  status('Conectando…');
  const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('el servidor no respondió en 20 s')), 20000));
  try{ r = await Promise.race([VIEW ? store.me() : store.init(), timeout]); }
  catch(e){ console.error(e); LOGF('init: ' + e.message); status('No pude conectar con el servidor: ' + e.message);
    openSheet(`<h2>No pudimos conectar</h2><p class="note" style="margin-top:0">${esc(e.message)}. Revisá tu conexión a internet y volvé a intentar.</p><button class="close" id="rtry">Reintentar</button><button id="rdiag" style="width:100%;margin-top:8px;background:none;color:var(--mute)">Ver diagnóstico</button>`);
    $('#rtry').onclick = () => location.reload(); $('#rdiag').onclick = showDiag; return; }
  if(!r){ S.visitor = true; r = {id:null, name:'Visitante', color:'#8a919c', avatar:{skin:0, hair:0}, xp:0, coins:0, total_m:0, total_steps:0, blocks_owned:0}; }
  S.me = {id:r.id, name:r.name, color:r.color, avatar:r.avatar || {}, xp:Number(r.xp)||0, coins:r.coins|0, locked:r.coins_locked|0,
    m:Number(r.total_m)||0, steps:Number(r.total_steps)||0, blocks:r.blocks_owned|0, photo:r.photo || null, instagram:r.instagram || '', igPublic:r.ig_public !== false, clan:r.clan || null};
  S.readyRes(); updateClanBtn(); setTimeout(checkDuels, 2500); setTimeout(checkUpdate, 8000); setTimeout(checkWar, 5000); loadMvps(); if(!warTimer) warTimer = setInterval(loadWar, 5*60e3); LOGF(`conectado a los ${((Date.now() - T0)/1000).toFixed(1)} s`);
  hud();
  store.subscribe(o => setOwner(o, true));
  loadProducts();
  try{ S.rate = Number((await store.redeemInfo()).points_per) || 1500; }catch(e){}
  await loadOpened();
  loadFixedPlaces();
  let seen = false; try{ seen = localStorage.getItem('conquista_welcome') === '1'; }catch(e){}
  if(!seen && VIEW){
    openSheet(`<div class="hero">${avatarSVG({skin:2,hair:2}, '#0a5cff', 7)}<div><h2>Conquistá tu ciudad caminando</h2></div></div>
      <ol class="rules"><li>Descargá la app de Android y caminá por la ciudad.</li><li>Cada cuadra que recorrés queda con tu bandera; si otro la camina, te la gana.</li><li>Abrí cofres, juntá monedas y pasalas a puntos Linkshop.</li></ol>
      <p class="note">Acá en la web ves el mapa con las cuadras de todos, el ranking y tus estadísticas.</p>
      <button class="close" id="wdl">Descargar la app</button><button data-close id="wok" style="width:100%;margin-top:8px;background:none;color:var(--mute)">Ver el mapa</button>`);
    $('#wdl').onclick = () => { try{ localStorage.setItem('conquista_welcome', '1'); }catch(e){} showDownload(); };
    $('#wok').addEventListener('click', () => { try{ localStorage.setItem('conquista_welcome', '1'); }catch(e){} });
  }else if(!seen){
    openSheet(`<div class="hero">${avatarSVG(S.me.avatar, S.me.color, 1)}<div><h2>Conquistá tu ciudad caminando</h2></div></div>
      <ol class="rules"><li>Tocá <b>Empezar a caminar</b> y guardá el celular: la app sigue contando aunque lo bloquees.</li><li>Recorré una cuadra casi entera y plantás tu bandera.</li><li>Si otro jugador camina tu cuadra, te la gana. ¡Defendela!</li><li>Ganá monedas caminando y pasando por los <b>cofres</b> del mapa (cambian todos los días). Cada 100 monedas las pasás a puntos Linkshop para gastar en la tienda.</li><li>Sumá XP, subí de nivel y equipá a tu avatar.</li></ol>
      <p class="note">Mirá el camino, no la pantalla, y cruzá por las esquinas. Solo cuenta a pie: en bici o en auto no suma. Guardamos tus cuadras, tus km y los cofres que abriste, no tu recorrido.</p>
      <p class="note">Tocá tu avatar abajo a la derecha para personalizarlo. Un juego de <b>Linkshop</b>.</p>
      <button class="close" data-close id="wok">¡Vamos!</button>`);
    $('#wok').addEventListener('click', () => { try{ localStorage.setItem('conquista_welcome', '1'); }catch(e){} if(!(S.me.avatar && S.me.avatar.cls)) setTimeout(() => showClassPicker(true), 60); });
  }else if(!VIEW && !(S.me.avatar && S.me.avatar.cls)) showClassPicker(true);
  if(VIEW) startGPS();
})();
}
