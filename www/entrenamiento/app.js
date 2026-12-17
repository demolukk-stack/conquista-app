
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});
{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const hoy=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const fmtD=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('es-AR',{weekday:'short',day:'numeric',month:'short'})};
const nf=(n,d=0)=>Number(n).toLocaleString('es-AR',{maximumFractionDigits:d});
/* ---------- catálogo de ejercicios por grupo ----------
   [nombre, grupos, músculos, imágenes (inicio[, fin]), consejos] */
const GROUPS=['Pecho','Espalda','Bíceps','Tríceps','Hombros','Piernas','Glúteos','Abdomen'];
const MIOS='Mis ejercicios';
const CAT=[
['Press banca','Pecho','Pecho, tríceps y hombro anterior','press-banca-inicio press-banca-fin',['Acostate con las escápulas juntas y apoyadas en el banco, pies firmes en el piso.','Bajá la barra controlada hasta la parte baja del pecho, con los codos a unos 45° del torso.','Empujá hasta estirar los brazos sin despegar la cola del banco.']],
['Press banca inclinado','Pecho','Pecho superior, hombro anterior y tríceps','press-inclinado-inicio press-inclinado-fin',['Banco a 30–45°, escápulas juntas y pies firmes.','Bajá la barra hasta la parte alta del pecho, con los codos a unos 45°.','Empujá hasta estirar los brazos sin despegar la espalda del banco.']],
['Aperturas con mancuernas','Pecho','Pecho','aperturas-fin aperturas-inicio',['Acostado en banco plano o inclinado, mancuernas arriba con los codos apenas flexionados.','Abrí los brazos en arco hasta sentir el estiramiento del pecho, sin pasar la línea de los hombros.','Cerrá el arco apretando el pecho, como si abrazaras un barril.']],
['Fly en máquina','Pecho','Pecho','fly-maquina-inicio fly-maquina-fin',['Ajustá el asiento para que las manijas queden a la altura del pecho.','Juntá los brazos adelante apretando el pecho, sin encorvar la espalda.','Volvé lento hasta sentir el estiramiento, sin dejar caer el peso.']],
['Flexiones','Pecho Tríceps','Pecho, tríceps y hombro anterior','flexiones',['Manos un poco más anchas que los hombros, cuerpo recto de la cabeza a los talones.','Bajá el pecho cerca del piso con los codos a unos 45° del torso.','Empujá hasta estirar los brazos sin hundir la cadera. Más fácil: con las rodillas apoyadas.']],
['Fondos','Pecho Tríceps','Pecho, tríceps y hombro anterior','fondos',['Arrancá con los brazos estirados y los hombros lejos de las orejas.','Bajá doblando los codos hasta unos 90°, con el torso apenas inclinado.','Empujá hasta estirar: más inclinado trabaja más pecho, más vertical más tríceps.']],
['Dominadas','Espalda','Dorsales y bíceps','dominadas',['Colgate con agarre en pronación, un poco más ancho que los hombros y los brazos estirados.','Tirá llevando el pecho hacia la barra y los codos hacia abajo.','Pasá el mentón por encima de la barra y bajá completo, sin balancearte.']],
['Jalón al pecho','Espalda','Dorsales, espalda media y bíceps','jalon-pecho',['Sentado con los muslos trabados, agarre un poco más ancho que los hombros.','Tirá la barra hacia la parte alta del pecho llevando los codos abajo y atrás.','Volvé arriba controlado hasta estirar los brazos, sin balancear el torso.']],
['Jalón agarre cerrado','Espalda','Dorsales y bíceps','jalon-cerrado',['Agarre cerrado o manija en V, con las palmas enfrentadas o hacia vos.','Tirá hasta el pecho con el torso apenas inclinado hacia atrás.','Apretá la espalda abajo y subí lento.']],
['Remo sentado en polea','Espalda','Espalda media, dorsales y bíceps','remo-polea',['Sentado con las rodillas apenas flexionadas y la espalda recta.','Tirá la manija hacia el abdomen llevando los codos atrás y juntando las escápulas.','Estirá los brazos controlado sin redondear la espalda.']],
['Remo con barra','Espalda','Dorsales, espalda media y bíceps','remo-barra',['Inclinate llevando la cadera atrás, espalda recta y rodillas un poco flexionadas.','Tirá la barra hacia el abdomen llevando los codos hacia atrás.','Apretá las escápulas arriba y bajá controlado, sin mover el torso.']],
['Remo con mancuerna','Espalda','Dorsales, espalda media y bíceps','remo-mancuerna',['Torso inclinado con la espalda recta (podés apoyar una mano y una rodilla en un banco).','Tirá la mancuerna hacia la cadera con el codo pegado al cuerpo.','Bajá estirando el brazo del todo, sin girar el torso.']],
['Remo en T','Espalda','Espalda media, dorsales y trapecio','remo-t',['Parado sobre la barra, cadera atrás y espalda recta a unos 45°.','Tirá el peso hacia el pecho llevando los codos atrás.','Apretá las escápulas arriba y bajá controlado.']],
['Pullover en polea','Espalda','Dorsales','pullover-inicio pullover-fin',['De pie frente a la polea alta, torso inclinado y brazos casi estirados.','Bajá la barra en arco hasta los muslos usando la espalda, sin doblar los codos.','Volvé arriba lento hasta sentir el estiramiento de los dorsales.']],
['Peso muerto','Espalda Piernas','Isquiotibiales, glúteos y espalda baja','peso-muerto',['Arrancá con la barra pegada a las canillas, sobre la mitad del pie.','Espalda recta y pecho arriba; empujá el piso con las piernas.','Subí la barra rozando las piernas y terminá con la cadera extendida, sin tirarte hacia atrás.']],
['Curl bíceps','Bíceps','Bíceps y antebrazo','curl-biceps',['Codos pegados al costado del cuerpo y quietos durante todo el movimiento.','Subí la mancuerna con la palma hacia arriba, sin balancear el torso.','Bajá lento hasta estirar del todo el brazo.']],
['Curl con barra','Bíceps','Bíceps y antebrazo','curl-barra',['De pie, barra con agarre al ancho de los hombros y palmas hacia adelante.','Subí la barra doblando los codos, que quedan quietos al costado del cuerpo.','Bajá lento hasta estirar los brazos sin balancear la espalda.']],
['Curl martillo','Bíceps','Braquial, bíceps y antebrazo','curl-martillo',['Mancuernas con las palmas enfrentadas, como si agarraras un martillo.','Subí sin girar la muñeca, con los codos pegados al cuerpo.','Bajá controlado hasta estirar el brazo.']],
['Curl inclinado','Bíceps','Bíceps (cabeza larga)','curl-inclinado',['Sentado en banco inclinado a 45–60°, brazos colgando detrás del cuerpo.','Subí las mancuernas sin adelantar los codos.','Bajá hasta estirar del todo: ese estiramiento es lo que hace efectivo este ejercicio.']],
['Curl predicador','Bíceps','Bíceps','curl-predicador',['Brazos apoyados en el atril (banco Scott), axilas pegadas al borde.','Subí la barra o mancuerna sin despegar los brazos del apoyo.','Bajá lento casi hasta estirar, sin trabar el codo de golpe.']],
['Curl concentrado','Bíceps','Bíceps','curl-concentrado',['Sentado, apoyá el codo en la cara interna del muslo.','Subí la mancuerna hacia el hombro girando la palma hacia arriba.','Bajá controlado, sin mover el brazo de apoyo.']],
['Curl en polea','Bíceps','Bíceps','curl-polea',['De pie frente a la polea baja, codos pegados al cuerpo.','Subí la manija hasta el hombro: la polea mantiene la tensión en todo el recorrido.','Bajá lento sin dejar que el peso te tire los brazos hacia adelante.']],
['Extensión tríceps','Tríceps','Tríceps','extension-triceps',['Sostené la mancuerna arriba con los brazos estirados y los codos hacia el techo.','Bajala por detrás de la cabeza doblando solo los codos.','Estirá sin abrir los codos ni arquear la espalda.']],
['Press francés','Tríceps','Tríceps','press-frances',['Acostado, barra arriba del pecho con los brazos estirados.','Bajá la barra hacia la frente doblando solo los codos, que apuntan al techo.','Estirá los brazos sin abrir los codos.']],
['Extensión en polea','Tríceps','Tríceps','extension-polea',['De pie frente a la polea alta, codos pegados al costado.','Empujá la barra o soga hacia abajo hasta estirar los brazos.','Subí controlado hasta unos 90° sin despegar los codos del cuerpo.']],
['Patada de tríceps','Tríceps','Tríceps','patada-triceps',['Torso inclinado con una mano apoyada, brazo de trabajo pegado al cuerpo y codo a 90°.','Estirá el brazo hacia atrás hasta dejarlo recto.','Volvé despacio sin mover el codo de lugar.']],
['Fondos en banco','Tríceps','Tríceps','fondos-banco',['Manos en el borde del banco detrás tuyo, piernas estiradas adelante (dobladas es más fácil).','Bajá doblando los codos hacia atrás hasta unos 90°.','Empujá hasta estirar los brazos, con la espalda cerca del banco.']],
['Press militar','Hombros','Hombros y tríceps','press-militar',['De pie, glúteos y abdomen apretados, barra a la altura de las clavículas.','Empujá en línea recta hacia arriba, corriendo apenas la cabeza para que pase la barra.','Arriba, la barra queda sobre la mitad del pie; no arquees la zona lumbar.']],
['Press con mancuernas','Hombros','Hombros y tríceps','press-mancuernas',['Sentado con respaldo, mancuernas a la altura de los hombros.','Empujá hacia arriba hasta casi juntar las mancuernas sobre la cabeza.','Bajá controlado hasta la altura de las orejas, sin arquear la espalda.']],
['Press Arnold','Hombros','Hombros (los tres haces) y tríceps','arnold-inicio arnold-fin',['Arrancá con las mancuernas frente a la cara y las palmas hacia vos.','Mientras subís, girá las palmas hacia adelante y abrí los codos.','Arriba los brazos quedan estirados; bajá deshaciendo el giro.']],
['Elevaciones laterales','Hombros','Hombro medio','laterales',['De pie o sentado, mancuernas al costado y codos apenas flexionados.','Subí los brazos hacia los costados hasta la altura de los hombros.','Bajá lento; usá poco peso y no te impulses con el cuerpo.']],
['Elevaciones frontales','Hombros','Hombro anterior','frontales-inicio frontales-fin',['De pie, mancuernas adelante de los muslos.','Subí los brazos estirados al frente hasta la altura de los hombros.','Bajá controlado sin balancear el torso.']],
['Pájaros','Hombros Espalda','Hombro posterior y espalda alta','pajaros',['Inclinate hacia adelante con la espalda recta, mancuernas colgando.','Abrí los brazos hacia los costados con los codos apenas flexionados.','Apretá las escápulas arriba y bajá lento.']],
['Remo al cuello','Hombros','Hombro medio y trapecio','remo-cuello',['De pie, barra adelante con agarre cerrado.','Subí la barra pegada al cuerpo llevando los codos hacia arriba y afuera.','Pará a la altura del pecho (no más alto, para cuidar el hombro) y bajá controlado.']],
['Sentadilla','Piernas Glúteos','Cuádriceps, glúteos e isquiotibiales','sentadilla',['Barra apoyada sobre los trapecios, pies al ancho de los hombros y puntas un poco hacia afuera.','Bajá llevando la cadera atrás y abajo, con las rodillas en la línea de los pies.','Espalda neutra y pecho arriba: bajá al menos hasta que el muslo quede paralelo al piso y subí empujando con todo el pie.']],
['Prensa','Piernas','Cuádriceps y glúteos','prensa',['Espalda y cadera bien apoyadas en el respaldo, pies al ancho de los hombros en la plataforma.','Bajá la plataforma hasta que la rodilla quede a unos 90°, sin que se despegue la cola.','Empujá con todo el pie sin trabar las rodillas al final.']],
['Zancadas','Piernas Glúteos','Cuádriceps y glúteos','zancadas',['Dá un paso largo hacia adelante con el torso erguido.','Bajá hasta que la rodilla de atrás casi toque el piso; las dos rodillas quedan a unos 90°.','Empujá con el talón del pie de adelante para volver.']],
['Sentadilla búlgara','Piernas Glúteos','Cuádriceps y glúteos','bulgara',['Pie de atrás apoyado en un banco, pie de adelante a un paso largo.','Bajá en vertical hasta que el muslo de adelante quede paralelo al piso.','Subí empujando con el talón de adelante, con el torso apenas inclinado.']],
['Extensión de cuádriceps','Piernas','Cuádriceps','extension-cuadriceps',['Sentado con la espalda apoyada y el rodillo sobre los tobillos.','Estirá las piernas hasta dejarlas rectas, apretando los cuádriceps.','Bajá lento sin dejar caer el peso.']],
['Curl femoral','Piernas','Isquiotibiales','curl-femoral',['Acostado boca abajo, rodillo justo arriba de los talones y rodillas al borde del banco.','Llevá los talones hacia la cola sin levantar la cadera.','Bajá controlado hasta casi estirar.']],
['Peso muerto rumano','Piernas Glúteos','Isquiotibiales, glúteos y espalda baja','pm-rumano-inicio pm-rumano-fin',['De pie con la barra a la altura de los muslos, rodillas apenas flexionadas.','Bajá la barra pegada a las piernas llevando la cadera hacia atrás, con la espalda recta.','Bajá hasta sentir el estiramiento atrás del muslo y volvé empujando la cadera adelante.']],
['Gemelos','Piernas','Gemelos (pantorrillas)','gemelos',['De pie, con la punta de los pies sobre un escalón o disco y mancuernas a los costados.','Subí en puntas de pie lo más alto que puedas.','Bajá lento hasta estirar el talón por debajo del escalón.']],
['Hip thrust','Glúteos','Glúteos e isquiotibiales','hip-thrust-inicio hip-thrust-fin',['Apoyá la parte alta de la espalda en el banco, con la barra sobre la cadera (usá una almohadilla).','Pies apoyados al ancho de la cadera, rodillas a unos 90° arriba.','Subí la cadera apretando los glúteos hasta alinear hombros, cadera y rodillas; bajá controlado.']],
['Puente de glúteo','Glúteos','Glúteos','puente-inicio puente-fin',['Boca arriba, rodillas flexionadas y pies apoyados cerca de la cola.','Subí la cadera apretando los glúteos hasta alinear hombros, cadera y rodillas.','Bajá lento sin apoyar del todo y repetí.']],
['Puente a una pierna','Glúteos','Glúteos e isquiotibiales','puente-1p-inicio puente-1p-fin',['Como el puente, pero con una pierna estirada hacia arriba.','Empujá con el talón del pie apoyado y subí la cadera sin que se incline hacia un lado.','Hacé todas las repes antes de cambiar de pierna.']],
['Patada de glúteo','Glúteos','Glúteos','patada-cuad-inicio patada-cuad-fin',['En cuadrupedia: manos bajo los hombros, rodillas bajo la cadera.','Subí una pierna doblada con la planta hacia el techo, sin arquear la zona lumbar.','Bajá sin apoyar la rodilla y repetí.']],
['Patada en polea','Glúteos','Glúteos','patada-maquina',['Tobillera en la polea baja, sostenete de la máquina con el torso apenas inclinado.','Llevá la pierna estirada hacia atrás apretando el glúteo.','Volvé controlado sin balancear el cuerpo.']],
['Step up','Glúteos Piernas','Glúteos y cuádriceps','step-up-inicio step-up-fin',['Pie completo sobre el cajón o escalón, de una altura cercana a la rodilla.','Subí empujando con la pierna de arriba, sin impulsarte con la de abajo.','Bajá despacio y hacé todas las repes con una pierna antes de cambiar.']],
['Sentadilla sumo','Glúteos Piernas','Glúteos, aductores y cuádriceps','sumo-inicio sumo-fin',['Pies bien abiertos con las puntas hacia afuera, mancuerna o pesa rusa entre las piernas.','Bajá con el torso erguido y las rodillas en la dirección de los pies.','Subí apretando los glúteos.']],
['Peso muerto a una pierna','Glúteos','Glúteos, isquiotibiales y equilibrio','pm-1p-inicio pm-1p-fin',['De pie sobre una pierna, rodilla apenas flexionada, mancuerna en la mano contraria.','Inclinate hacia adelante llevando la otra pierna atrás, en línea con el torso.','Volvé a subir apretando el glúteo de la pierna de apoyo.']],
['Pull through en polea','Glúteos','Glúteos e isquiotibiales','pull-through-inicio pull-through-fin',['De espaldas a la polea baja, soga entre las piernas y pies algo abiertos.','Llevá la cadera hacia atrás con la espalda recta, dejando pasar la soga.','Volvé a quedar de pie empujando la cadera adelante y apretando los glúteos.']],
['Abducción acostado','Glúteos','Glúteo medio','abd-acostado-inicio abd-acostado-fin',['Acostado de costado, piernas estiradas y cabeza apoyada en el brazo.','Subí la pierna de arriba sin girar la punta del pie hacia el techo.','Bajá lento sin apoyarla. Podés sumar una banda elástica.']],
['Abducción en cuadrupedia','Glúteos','Glúteo medio','abd-cuad-inicio abd-cuad-fin',['En cuadrupedia, con la espalda recta.','Abrí la pierna doblada hacia el costado hasta la altura de la cadera.','Bajá controlado sin girar el torso.']],
['Abductores en máquina','Glúteos','Glúteo medio y abductores','abductores-inicio abductores-fin',['Sentado con la espalda apoyada y las almohadillas por fuera de las rodillas.','Abrí las piernas lo más que puedas apretando los glúteos.','Volvé lento sin que choquen las placas.']],
['Abdominales','Abdomen','Abdomen (recto abdominal)','abdominales',['Boca arriba, con las rodillas flexionadas y los pies apoyados.','Manos a los costados de la cabeza, sin tirar del cuello.','Despegá los hombros del piso contrayendo el abdomen y bajá lento.']],
['Plancha','Abdomen','Abdomen y zona media','plancha',['Antebrazos apoyados bajo los hombros, cuerpo recto de la cabeza a los talones.','Apretá el abdomen y los glúteos, sin hundir ni levantar la cadera.','Sostené la posición: podés contar segundos en lugar de repes.']]
].map(([n,g,m,img,t])=>({n,g:g.split(' '),m,img:img.split(' ').map(f=>'/entrenamiento/img/'+f+'.jpg'),t}));
const BY=Object.fromEntries(CAT.map(e=>[e.n,e]));
const BASE=CAT.map(e=>e.n);
const LS='repes-v1';
let S={days:{},ex:[],rest:90,rut:[],sess:{}};
let cur={ex:'Press banca',count:0,goal:10,g:'Pecho'};
let db=null,uid=null,col=null,chain=Promise.resolve();
const ld=()=>{try{const o=JSON.parse(localStorage.getItem(LS)||'null');if(o){S.days=o.days||{};S.ex=o.ex||[];S.rest=o.rest??90;S.rut=cleanRut(o.rut);S.sess=o.sess&&typeof o.sess==='object'?o.sess:{};if(o.cur)cur=Object.assign(cur,o.cur,{count:0})}}catch(e){}};
const keepLocal=()=>{try{localStorage.setItem(LS,JSON.stringify({days:S.days,ex:S.ex,rest:S.rest,rut:S.rut,sess:S.sess,cur:{ex:cur.ex,goal:cur.goal,g:cur.g}}))}catch(e){}};
const allEx=()=>{const s=new Set([...BASE,...S.ex]);for(const d of Object.values(S.days))for(const x of d)s.add(x.ex);return [...s]};
const used=()=>{const m={};for(const d of Object.values(S.days))for(const x of d)m[x.ex]=1;return m};

/* ---------- guardado ---------- */
function persistDay(date){
 keepLocal();
 if(SBC){sbSaveDay(date);return}
 if(!col)return;
 const body={fecha:date,series:(S.days[date]||[]).slice(),sesiones:(S.sess[date]||[]).slice()};
 chain=chain.then(()=>body.series.length||body.sesiones.length?col.doc('d'+date).set(body):col.doc('d'+date).delete()).catch(e=>setSync('No se pudo guardar en la nube ('+e.code+'). Queda en este navegador.'));
}
function persistCfg(){keepLocal();if(SBC){sbSaveCfg();return}if(!col)return;const b={ejercicios:S.ex.slice(),descanso:S.rest,rutina:JSON.parse(JSON.stringify(S.rut))};chain=chain.then(()=>col.doc('config').set(b)).catch(()=>{})}
const setSync=t=>$('sync').textContent=t;

/* ---------- contador ---------- */
const CIRC=502.65;
function drawCount(){
 $('count').textContent=cur.count;
 const g=cur.goal,f=g?Math.min(cur.count/g,1):(cur.count%10)/10;
 $('ring').style.strokeDashoffset=CIRC*(1-f);
 $('ring').setAttribute('stroke',g&&cur.count>=g?'#2f8a4a':'var(--red)');
 $('goalTxt').textContent=g?(cur.count>=g?'¡meta cumplida!':'de '+g+' repes'):'tocá para sumar';
}
function bump(n){cur.count=Math.max(0,cur.count+n);try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}drawCount()}
$('plate').addEventListener('click',()=>{audio();bump(1)});
$('minus').onclick=()=>bump(-1);
$('zero').onclick=()=>{cur.count=0;drawCount()};
$('goal').onchange=e=>{cur.goal=+e.target.value;drawCount();keepLocal()};
document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(!$('ses').hidden){if(ses&&ses.phase==='set'&&(e.key==='ArrowUp'||e.key==='+')){$('sPad').click();e.preventDefault()}return}if(e.key==='ArrowUp'||e.key==='+'){bump(1);e.preventDefault()}if(e.key==='ArrowDown'||e.key==='-'){bump(-1);e.preventDefault()}});
const kgV=()=>Math.max(0,parseFloat(String($('kg').value).replace(',','.'))||0);
$('kgMinus').onclick=()=>{$('kg').value=Math.max(0,kgV()-2.5)};
$('kgPlus').onclick=()=>{$('kg').value=kgV()+2.5};

function lastFor(ex){
 const ds=Object.keys(S.days).sort().reverse();
 for(const d of ds){const s=S.days[d].filter(x=>x.ex===ex);if(s.length)return {d,s:s[s.length-1]}}
 return null;
}
const mine=()=>allEx().filter(n=>!BY[n]);
const groupOf=n=>BY[n]?BY[n].g[0]:MIOS;
/* referencia: la última sesión anterior a hoy con ese ejercicio */
function prevSession(ex){
 const t=hoy(),ds=Object.keys(S.days).filter(d=>d<t).sort().reverse();
 for(const d of ds){const s=S.days[d].filter(x=>x.ex===ex);if(s.length)return {d,sets:s}}
 return null;
}
function relDay(d){const n=Math.round((toD(hoy())-toD(d))/864e5);return n<=1?'ayer':n<14?`hace ${n} días`:`hace ${Math.round(n/7)} semanas`}
function setsStr(sets,hl){const kg=sets.some(x=>x.kg);
 return sets.map((x,j)=>`<span class="${j===hl-1?'hl':''}">${x.kg?nf(x.kg,1)+' × ':''}${x.reps}</span>`).join(' · ')+`<span class="u"> ${kg?'(kg × repes)':'repes'}</span>`}
function drawChips(){
 const gs=[...GROUPS,MIOS];if(!gs.includes(cur.g))cur.g=groupOf(cur.ex);
 $('groups').innerHTML=gs.map(g=>`<button role="tab" aria-selected="${g===cur.g}" data-g="${esc(g)}">${esc(g)}</button>`).join('');
 const ex=cur.g===MIOS?mine():CAT.filter(e=>e.g.includes(cur.g)).map(e=>e.n);
 $('chips').innerHTML=ex.map(n=>`<button class="chip" aria-pressed="${n===cur.ex}" data-ex="${esc(n)}">${esc(n)}</button>`).join('')+
  `<button class="chip add" id="addEx">+ Otro</button>`;
 $('exName').textContent=cur.ex;
 const l=lastFor(cur.ex);
 const pv=prevSession(cur.ex),td=(S.days[hoy()]||[]).filter(x=>x.ex===cur.ex);
 $('lastTxt').innerHTML=(pv?`<b>La vez anterior</b> · ${esc(fmtD(pv.d))} (${relDay(pv.d)})<br>${setsStr(pv.sets)}`:'Primera vez con este ejercicio: todavía no hay una sesión anterior.')
  +(td.length?`<br><b>Hoy</b> · ${setsStr(td)}`:'');
}
$('groups').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;cur.g=b.dataset.g;drawChips();keepLocal();const c=$('chips');c.scrollLeft=0});
$('chips').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='addEx'){openAdd();return}
 selectEx(b.dataset.ex);
});
function openAdd(){
 const c=$('chips');const w=document.createElement('span');w.className='row';w.style.flex='none';
 w.innerHTML='<input id="newEx" placeholder="Nombre del ejercicio" maxlength="40" style="width:200px"><button id="okEx">Agregar</button>';
 c.querySelector('#addEx').replaceWith(w);const i=$('newEx');i.focus();
 const ok=()=>{const v=i.value.trim();if(v&&!allEx().includes(v)){S.ex.push(v);persistCfg()}if(v){cur.ex=v;cur.g=groupOf(v);cur.count=0;$('kg').value=0}drawChips();renderHow();drawCount()};
 $('okEx').onclick=ok;i.onkeydown=e=>{if(e.key==='Enter')ok();if(e.key==='Escape')drawChips()};
}

$('save').onclick=()=>{
 audio();
 if(cur.count<1){$('goalTxt').textContent='sumá al menos 1 repe';return}
 const d=hoy();(S.days[d]=S.days[d]||[]).push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),ex:cur.ex,kg:kgV(),reps:cur.count,t:Date.now()});
 persistDay(d);const ex=cur.ex,kg=kgV();cur.count=0;drawCount();renderAll();startRest();
 const it=todayItem(ex);if(!it)return;
 const n=doneCount(ex);
 const sd=setAt(it,n);
 if(n<it.sets.length){const nx=setAt(it,n+1);$('kg').value=nx.kg;setGoal(nx.reps)}
 if(n===it.sets.length){
  if(it.sets.some(s=>s.kg>0))toast(`Completaste las ${it.sets.length} series de ${ex}. ¿Subís el peso para la próxima?`,[['Subir 2,5 kg cada serie',()=>{it.sets.forEach(s=>{if(s.kg>0)s.kg=kgN(s.kg+2.5)});saveRut()}],['Así está bien',null]]);
  else toast(`Completaste las ${it.sets.length} series de ${ex}. ¿Sumás una repe para la próxima?`,[['Sumar 1 repe a cada serie',()=>{it.sets.forEach(s=>s.reps++);saveRut()}],['Así está bien',null]]);
 }else if(n<=it.sets.length&&kg!==sd.kg&&!askedKg.has(ex+'#'+n)){askedKg.add(ex+'#'+n);
  toast(`Usaste ${nf(kg,1)} kg y tu rutina dice ${nf(sd.kg,1)} kg para la serie ${n}.`,[['Actualizar mi rutina',()=>{sd.kg=kg;saveRut()}],['No',null]]);
 }
};
const askedKg=new Set();

/* ---------- descanso ---------- */
let rT=null,rEnd=0,ac=null;
function audio(){try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}}
function beep(){try{if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.35)}catch(e){}}
function restNotify(at,body){try{const p=window.parent;if(p!==window&&p.__entRest)p.__entRest(at,body)}catch(e){}}
function restCancel(){try{const p=window.parent;if(p!==window&&p.__entRestCancel)p.__entRestCancel()}catch(e){}}
function startRest(){
 clearInterval(rT);const s=S.rest;if(!s){$('rest').classList.remove('on');return}
 rEnd=Date.now()+s*1000;$('rest').classList.add('on');restNotify(rEnd,'Proxima serie - '+cur.ex);
 const tick=()=>{const left=Math.max(0,rEnd-Date.now()),sec=Math.ceil(left/1000);
  $('restNum').textContent=Math.floor(sec/60)+':'+pad(sec%60);$('restBar').style.width=(left/(s*1000)*100)+'%';
  if(!left){clearInterval(rT);beep();try{navigator.vibrate&&navigator.vibrate([120,80,120])}catch(e){}$('restNum').textContent='¡Dale!';setTimeout(()=>$('rest').classList.remove('on'),4000)}};
 tick();rT=setInterval(tick,250);
}
$('skip').onclick=()=>{clearInterval(rT);restCancel();$('rest').classList.remove('on')};
$('restSel').onchange=e=>{S.rest=+e.target.value;persistCfg()};

/* ---------- hoy ---------- */
let lastDel=null;
function renderToday(){
 const d=hoy(),s=S.days[d]||[];
 $('todayTitle').textContent='Hoy, '+fmtD(d);
 const reps=s.reduce((a,x)=>a+x.reps,0),vol=s.reduce((a,x)=>a+x.kg*x.reps,0);
 $('sum').innerHTML=[['Series',s.length],['Repes',reps],['Volumen (kg)',nf(vol)]].map(([l,v])=>`<div><span class="num">${v}</span><span class="small muted">${l}</span></div>`).join('');
 if(!s.length){$('todayList').innerHTML='<p class="empty">Cuando guardes tu primera serie aparece acá, agrupada por ejercicio.</p>';return}
 const g={};s.forEach(x=>(g[x.ex]=g[x.ex]||[]).push(x));
 $('todayList').innerHTML=Object.entries(g).map(([ex,xs])=>`<div class="ex"><h3><span>${esc(ex)}</span><small>${xs.length} ${xs.length>1?'series':'serie'} · ${xs.reduce((a,x)=>a+x.reps,0)} repes</small></h3><div class="sets">${
  xs.map(x=>x.id===editId?`<span class="set setedit"><input type="number" inputmode="numeric" min="1" max="200" id="edR" value="${x.reps}" aria-label="Repes"> repes ×<input type="number" inputmode="decimal" min="0" step="0.5" id="edK" value="${x.kg}" aria-label="Kilos"> kg<button data-save="${esc(x.id)}">Guardar</button><button data-cancel="1">Cancelar</button></span>`
   :`<span class="set"><button class="ed" data-edit="${esc(x.id)}" aria-label="Corregir serie">${x.kg?nf(x.kg,1)+' kg × ':''}${x.reps}</button>${x.dur?`<small class="muted" style="font-weight:500">${mmss(x.dur)}</small>`:''}<button data-del="${esc(x.id)}" aria-label="Borrar serie">×</button></span>`).join('')}</div></div>`).join('')+'<p class="small muted" style="margin:0">Tocá una serie para corregir las repes o el peso.</p>';
}
let editId=null;
$('todayList').addEventListener('click',e=>{
 const ed=e.target.closest('[data-edit]');if(ed){editId=ed.dataset.edit;renderToday();const r=$('edR');if(r){r.focus();r.select()}return}
 if(e.target.closest('[data-cancel]')){editId=null;renderToday();return}
 const sv=e.target.closest('[data-save]');if(sv){const x=(S.days[hoy()]||[]).find(y=>y.id===sv.dataset.save);
  if(x){x.reps=cint($('edR').value,1,200,x.reps);x.kg=kgN(String($('edK').value).replace(',','.'));persistDay(hoy())}
  editId=null;renderAll();toast('Serie corregida.',[['Ok',null]]);return}
 const b=e.target.closest('[data-del]');if(!b)return;
 const d=hoy(),arr=S.days[d]||[],i=arr.findIndex(x=>x.id===b.dataset.del);if(i<0)return;
 lastDel={d,i,x:arr.splice(i,1)[0]};if(SBC)sbDel(d,lastDel.x.id);persistDay(d);renderAll();
 toast('Serie borrada.',[['Deshacer',undoDel]]);
});
function undoDel(){if(!lastDel)return;const {d,i,x}=lastDel;if(SBC)sbUndel(d,x.id);(S.days[d]=S.days[d]||[]).splice(i,0,x);persistDay(d);lastDel=null;renderAll()}

/* ---------- progreso ---------- */
const MET=[['max','Peso máx'],['rm','1RM estimado'],['vol','Volumen'],['reps','Repes']];
let pg={ex:null,m:'max'};
function series(ex,m){
 return Object.keys(S.days).sort().map(d=>{const s=S.days[d].filter(x=>x.ex===ex);if(!s.length)return null;
  let v=0;if(m==='max')v=Math.max(...s.map(x=>x.kg));else if(m==='rm')v=Math.max(...s.map(x=>x.kg*(1+x.reps/30)));else if(m==='vol')v=s.reduce((a,x)=>a+x.kg*x.reps,0);else v=s.reduce((a,x)=>a+x.reps,0);
  return {d,v,best:Math.max(...s.map(x=>x.reps))}}).filter(Boolean);
}
const unit=m=>m==='reps'?'repes':'kg';
function renderProgress(){
 const u=used(),opts=Object.keys(u);
 if(!pg.ex||!u[pg.ex])pg.ex=u[cur.ex]?cur.ex:opts[0]||null;
 $('pgEx').innerHTML=opts.length?[...GROUPS,MIOS].map(g=>{const xs=opts.filter(n=>groupOf(n)===g);return xs.length?`<optgroup label="${esc(g)}">${xs.map(n=>`<option ${n===pg.ex?'selected':''}>${esc(n)}</option>`).join('')}</optgroup>`:''}).join(''):'<option>Sin datos todavía</option>';
 $('pgEx').disabled=!opts.length;
 const bw=pg.ex&&series(pg.ex,'max').every(p=>p.v===0);
 if(bw&&pg.m!=='reps')pg.m='reps';
 $('tabs').innerHTML=MET.map(([k,l])=>`<button aria-pressed="${k===pg.m}" data-m="${k}" ${bw&&k!=='reps'?'disabled':''}>${l}</button>`).join('');
 const pts=pg.ex?series(pg.ex,pg.m):[];
 const fmt=v=>nf(v,pg.m==='max'?1:0)+' '+unit(pg.m);
 if(pts.length){
  const rec=pts.reduce((a,p)=>p.v>a.v?p:a,pts[0]),last=pts[pts.length-1],prev=pts[pts.length-2];
  const dlt=prev?last.v-prev.v:null;
  $('stats').innerHTML=`<div class="stat"><div class="num">${fmt(rec.v)}</div><div class="lab">Récord · ${fmtD(rec.d)}</div></div>
   <div class="stat"><div class="num">${fmt(last.v)}</div><div class="lab">Última sesión · ${fmtD(last.d)}</div></div>
   <div class="stat"><div class="num ${dlt>0?'up':dlt<0?'down':''}">${dlt==null?'—':(dlt>0?'+':'')+nf(dlt,1)}</div><div class="lab">vs. sesión anterior</div></div>`;
 }else $('stats').innerHTML='';
 drawChart(pts);
}
$('pgEx').onchange=e=>{pg.ex=e.target.value;renderProgress()};
$('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b&&!b.disabled){pg.m=b.dataset.m;renderProgress()}});
let lastPts=[];
const chart=$('chart');
function drawChart(pts){
 lastPts=pts;const W=chart.clientWidth,H=chart.clientHeight;
 const msg=!pts.length?'Guardá series y acá vas a ver cómo subís semana a semana.':pts.length<2?'Con una sesión más de este ejercicio ya se dibuja la línea.':'';
 $('chartMsg').textContent=msg;
 if(pts.length<2||!W){chart.innerHTML='';return}
 const narrow=W<520,L=narrow?40:56,R=narrow?16:28,T=28,B=36;
 const vs=pts.map(p=>p.v);let lo=Math.min(...vs),hi=Math.max(...vs);if(lo===hi){lo=lo*.9;hi=hi*1.1||1}
 const padv=(hi-lo)*.12;lo=Math.max(0,lo-padv);hi+=padv;
 const x=i=>L+(W-L-R)*i/(pts.length-1),y=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo));
 const ticks=4;let g='';
 for(let k=0;k<=ticks;k++){const v=lo+(hi-lo)*k/ticks,yy=y(v);g+=`<line x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}" stroke="var(--line)"/><text x="${L-8}" y="${yy+4}" text-anchor="end" font-size="12" fill="var(--mute)">${nf(v)}</text>`}
 const path=pts.map((p,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(p.v).toFixed(1)).join(' ');
 const area=path+` L${x(pts.length-1)} ${H-B} L${x(0)} ${H-B} Z`;
 const step=Math.max(1,Math.ceil(pts.length/(narrow?3:6)));
 let lab='';pts.forEach((p,i)=>{if(i%step===0||i===pts.length-1){if(i!==pts.length-1&&pts.length-1-i<step/2)return;lab+=`<text x="${x(i)}" y="${H-12}" text-anchor="${i===0?'start':i===pts.length-1?'end':'middle'}" font-size="12" fill="var(--mute)">${esc(fmtD(p.d).replace(/^\w+\.?,?\s/,''))}</text>`}});
 const rIdx=vs.indexOf(Math.max(...vs));
 const dots=pts.length>40?'':pts.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.v)}" r="${i===rIdx?6:4}" fill="${i===rIdx?'var(--red)':'var(--card)'}" stroke="${i===rIdx?'var(--red)':'var(--blue)'}" stroke-width="2.5"><title>${esc(fmtD(p.d))}: ${nf(p.v,1)}</title></circle>`).join('');
 const lx=x(pts.length-1),ly=y(pts[pts.length-1].v);
 chart.innerHTML=g+`<path d="${area}" fill="var(--blue)" opacity=".1"/><path d="${path}" fill="none" stroke="var(--blue)" stroke-width="3" stroke-linejoin="round"/>`+dots+lab+
  `<text x="${lx-8}" y="${Math.max(16,ly-12)}" text-anchor="end" font-size="14" font-weight="700" fill="var(--ink)">${nf(pts[pts.length-1].v,1)} ${unit(pg.m)}</text>`;
}
const ro=new ResizeObserver(()=>drawChart(lastPts));ro.observe(chart);

/* ---------- historial y respaldo ---------- */
function renderHist(){
 const ds=Object.keys(S.days).filter(d=>S.days[d].length).sort().reverse().slice(0,60);
 $('hist').innerHTML=ds.length?ds.map(d=>{const s=S.days[d];const ex=[...new Set(s.map(x=>x.ex))];
  return `<tr><td class="d">${esc(fmtD(d))}</td><td>${ex.map(esc).join(', ')}</td><td class="r">${s.length}</td><td class="r">${s.reduce((a,x)=>a+x.reps,0)}</td><td class="r">${nf(s.reduce((a,x)=>a+x.kg*x.reps,0))} kg</td><td class="r">${(S.sess[d]||[]).length?fmtDur(S.sess[d].reduce((a,x)=>a+(+x.dur||0),0)):'—'}</td></tr>`}).join('')
  :'<tr><td colspan="6" class="empty">Sin entrenamientos guardados todavía.</td></tr>';
}
$('copy').onclick=async()=>{const t=JSON.stringify({app:'repes',v:1,days:S.days,ex:S.ex});$('bk').value=t;try{await navigator.clipboard.writeText(t);$('bkMsg').textContent='Copiado.'}catch(e){$('bk').select();$('bkMsg').textContent='Seleccionado: copialo con Ctrl+C.'}};
$('imp').onclick=()=>{
 try{const o=JSON.parse($('bk').value);if(!o||typeof o.days!=='object')throw 0;let n=0;
  for(const [d,arr] of Object.entries(o.days)){if(!/^\d{4}-\d\d-\d\d$/.test(d)||!Array.isArray(arr))continue;const have=new Set((S.days[d]||[]).map(x=>x.id));
   const add=arr.filter(x=>x&&typeof x.ex==='string'&&!have.has(x.id)).map(x=>({id:String(x.id||Math.random().toString(36).slice(2)),ex:x.ex.slice(0,40),kg:+x.kg||0,reps:Math.max(0,parseInt(x.reps)||0),t:+x.t||0}));
   if(add.length){S.days[d]=(S.days[d]||[]).concat(add);n+=add.length;persistDay(d)}}
  if(Array.isArray(o.ex)){for(const e of o.ex)if(typeof e==='string'&&!allEx().includes(e))S.ex.push(e.slice(0,40));persistCfg()}
  $('bkMsg').textContent=n?`Importadas ${n} series.`:'No había series nuevas.';renderAll();
 }catch(e){$('bkMsg').textContent='Ese texto no parece un respaldo válido.'}
};

/* ---------- cómo se hace ---------- */
let howEx=null,picT=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function renderHow(){
 const h=BY[cur.ex],fig=$('fig'),pic=$('pic'),phase=document.querySelector('.how .phase');
 $('howT').textContent='Cómo se hace: '+cur.ex;
 if(howEx===cur.ex)return;howEx=cur.ex;clearInterval(picT);
 pic.classList.toggle('on',!!h);fig.style.display=h?'none':'';phase.style.display='';
 if(!h){
  $('howM').textContent='';
  $('howL').innerHTML='<li>Este ejercicio lo agregaste vos, así que todavía no tiene imagen ni consejos.</li>';
  fig.innerHTML='<circle cx="100" cy="70" r="46" fill="var(--line)"/><text x="100" y="84" text-anchor="middle" font-size="40" font-family="Anton,Impact,sans-serif" fill="var(--mute)">?</text>';
  phase.style.display='none';return;
 }
 $('howM').textContent=h.m;
 $('howL').innerHTML=h.t.map(x=>`<li>${esc(x)}</li>`).join('');
 const [a,b]=h.img;$('picA').src=a;$('picA').alt=cur.ex+(b?' — inicio':'');$('picA').classList.remove('off');
 if(b){$('picB').src=b;$('picB').alt=cur.ex+' — fin';$('picB').style.display='';$('picB').classList.add('off');
  let on=false;const show=()=>{$('picB').classList.toggle('off',!on);$('picA').classList.toggle('off',on);$('phA').classList.toggle('on',!on);$('phB').classList.toggle('on',on)};
  show();if(!reduced)picT=setInterval(()=>{on=!on;show()},1500);
 }else{$('picB').style.display='none';phase.style.display='none'}
}
$('helpBtn').onclick=()=>$('como').scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});

/* ---------- modo claro / oscuro (se recuerda la elección) ---------- */
const SUN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>';
const MOON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/></svg>';
const isDark=()=>{const t=document.documentElement.getAttribute('data-theme');return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
function drawThemeBtn(){const d=isDark(),b=$('themeBtn');b.innerHTML=d?SUN:MOON;b.setAttribute('aria-label',d?'Cambiar a modo claro':'Cambiar a modo oscuro');
 try{document.querySelector('meta[name=theme-color]')?.setAttribute('content',d?'#111215':'#f4f3ef')}catch(e){}}
$('themeBtn').onclick=()=>{const t=isDark()?'light':'dark';document.documentElement.setAttribute('data-theme',t);try{localStorage.setItem('repes-theme',t)}catch(e){}drawThemeBtn();drawChart(lastPts)};
drawThemeBtn();
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',drawThemeBtn)}catch(e){}

/* ---------- avisos ---------- */
let toastT=null;
function toast(txt,btns){
 $('undoTxt').textContent=txt;
 $('undoBtns').innerHTML=btns.map((b,i)=>`<button data-i="${i}">${esc(b[0])}</button>`).join('');
 $('undoBtns').onclick=e=>{const k=e.target.closest('button');if(!k)return;const b=btns[+k.dataset.i];$('undo').classList.remove('on');b[1]&&b[1]()};
 $('undo').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('undo').classList.remove('on'),8000);
}

/* ---------- mi rutina ---------- */
const DN=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'],DNL=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'];
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const cint=(v,a,b,d)=>{v=parseInt(v);return isNaN(v)?d:Math.min(b,Math.max(a,v))};
const wdOf=s=>{const [y,m,d]=s.split('-').map(Number);return (new Date(y,m-1,d).getDay()+6)%7};
function cleanRut(a){return (Array.isArray(a)?a:[]).filter(r=>r&&typeof r==='object').map(r=>({id:String(r.id||rid()).slice(0,20),nombre:String(r.nombre||'Día').slice(0,40),desde:/^\d{4}-\d\d-\d\d$/.test(r.desde)?r.desde:'',
 descanso:cint(r.descanso,15,600,120),dias:[...new Set((Array.isArray(r.dias)?r.dias:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<7))].sort(),
 items:(Array.isArray(r.items)?r.items:[]).filter(i=>i&&typeof i.ex==='string').map(normItem)}))}
const kgN=v=>Math.max(0,Math.min(999,Math.round((+v||0)*10)/10));
function normItem(i){const sets=Array.isArray(i.sets)&&i.sets.length?i.sets.slice(0,20).map(s=>({reps:cint(s&&s.reps,1,200,10),kg:kgN(s&&s.kg)})):Array.from({length:cint(i.series,1,20,3)},()=>({reps:cint(i.reps,1,200,10),kg:kgN(i.kg)}));return {ex:String(i.ex).slice(0,40),sets}}
const setAt=(it,n)=>it.sets[Math.min(Math.max(n,1),it.sets.length)-1];
const setTxt=s=>(s.kg?nf(s.kg,1)+' kg × ':'')+s.reps+' repes';
const todayRuts=()=>S.rut.filter(r=>r.dias.includes(wdOf(hoy())));
const doneCount=ex=>(S.days[hoy()]||[]).filter(x=>x.ex===ex).length;
const todayItem=ex=>{for(const r of todayRuts()){const i=r.items.find(i=>i.ex===ex);if(i)return i}return null};
function setGoal(n){const s=$('goal');n=+n||0;if(![...s.options].some(o=>o.value===String(n))){const o=document.createElement('option');o.value=o.textContent=String(n);s.add(o)}s.value=String(n);cur.goal=n}
function selectEx(ex){
 cur.ex=ex;cur.g=groupOf(ex);cur.count=0;
 const it=todayItem(ex),l=lastFor(ex);
 const st=it?setAt(it,doneCount(ex)+1):null;
 $('kg').value=st?st.kg:(l?l.s.kg:0);
 if(st)setGoal(st.reps);
 drawChips();renderHow();drawCount();renderPlan();keepLocal();
}
function renderPlan(){
 const p=$('plan'),wd=wdOf(hoy()),ds=todayRuts();
 if(!S.rut.length){p.innerHTML='<p style="margin:0">Todavía no armaste tu rutina. <a href="#rutina">Armala en Mi rutina</a> y acá vas a ver qué te toca cada día.</p>';return}
 if(!ds.length){let nx=null;for(let o=1;o<=7&&!nx;o++){const w=(wd+o)%7,r=S.rut.find(r=>r.dias.includes(w));if(r)nx={r,w}}
  p.innerHTML=`<p style="margin:0"><b>Hoy (${DNL[wd]}) no tenés rutina.</b> ${nx?`Lo próximo es ${esc(nx.r.nombre)}, el ${DNL[nx.w]}.`:'Asigná días a tu rutina para verla acá.'}</p>`;return}
 p.innerHTML=ds.map(r=>{
  const done=r.items.filter(i=>doneCount(i.ex)>=i.sets.length).length;
  const act=ses&&ses.date===hoy()&&ses.rid===r.id&&ses.phase!=='done';
  return `<h3>Hoy te toca: ${esc(r.nombre)} <small class="muted">${done} de ${r.items.length} ejercicios completos</small></h3>${r.items.length?`<button class="btn-go" data-start="${esc(r.id)}">${act?'Continuar entrenamiento':'Comenzar rutina'}</button>`:''}`+
   (r.items.length?`<div class="pitems">${r.items.map((i,k)=>{const n=doneCount(i.ex);return `<button class="pi ${n>=i.sets.length?'done':''}" aria-pressed="${i.ex===cur.ex}" data-r="${esc(r.id)}" data-k="${k}">${esc(i.ex)}<small>${n}/${i.sets.length} series · ${n<i.sets.length?'próxima: '+setTxt(setAt(i,n+1)):'¡completo!'}</small></button>`}).join('')}</div>`
   :'<p class="small muted" style="margin:0">Este día todavía no tiene ejercicios.</p>')}).join('');
}
$('plan').addEventListener('click',e=>{const b=e.target.closest('.pi');if(!b)return;const r=S.rut.find(r=>r.id===b.dataset.r);const it=r&&r.items[+b.dataset.k];if(it)selectEx(it.ex)});

const TPL={
 'Cuerpo completo · 3 días':[['Cuerpo completo',[0,2,4],[['Sentadilla',3,10],['Press banca',3,10],['Remo con barra',3,10],['Press militar',3,10],['Curl bíceps',3,12],['Extensión en polea',3,12],['Plancha',3,30]]]],
 'Torso / Piernas · 4 días':[['Torso',[0,3],[['Press banca',4,8],['Remo con barra',4,8],['Press con mancuernas',3,10],['Jalón al pecho',3,10],['Curl con barra',3,10],['Press francés',3,10]]],
  ['Piernas',[1,4],[['Sentadilla',4,8],['Peso muerto rumano',3,10],['Prensa',3,12],['Curl femoral',3,12],['Hip thrust',3,10],['Gemelos',3,15]]]],
 'Empuje / Tirón / Piernas · 6 días':[['Empuje',[0,3],[['Press banca',4,8],['Press banca inclinado',3,10],['Press militar',3,10],['Elevaciones laterales',3,12],['Extensión en polea',3,12],['Fondos',3,10]]],
  ['Tirón',[1,4],[['Dominadas',3,8],['Remo con barra',4,8],['Jalón al pecho',3,10],['Pájaros',3,12],['Curl con barra',3,10],['Curl martillo',3,12]]],
  ['Piernas',[2,5],[['Sentadilla',4,8],['Peso muerto rumano',3,10],['Prensa',3,12],['Extensión de cuádriceps',3,12],['Curl femoral',3,12],['Gemelos',3,15]]]],
 'Glúteos y piernas · 3 días':[['Glúteos',[0,3],[['Hip thrust',4,10],['Sentadilla sumo',3,12],['Peso muerto rumano',3,10],['Patada en polea',3,12],['Abductores en máquina',3,15],['Puente a una pierna',3,12]]],
  ['Piernas',[5],[['Sentadilla',4,10],['Zancadas',3,12],['Prensa',3,12],['Sentadilla búlgara',3,10],['Curl femoral',3,12],['Gemelos',3,15]]]]
};
$('tplSel').insertAdjacentHTML('beforeend',Object.keys(TPL).map(k=>`<option>${esc(k)}</option>`).join(''));
$('tplBtn').onclick=()=>{
 const t=TPL[$('tplSel').value];if(!t)return;
 for(const [nombre,dias,items] of t)S.rut.push({id:rid(),nombre,desde:hoy(),dias:dias.slice(),items:items.map(([ex,series,reps])=>{const l=lastFor(ex);return {ex,sets:Array.from({length:series},()=>({reps,kg:l?l.s.kg:0}))}})});
 $('tplSel').value='';saveRut();
 toast('Plantilla cargada. Ajustá los pesos y los días a tu gusto.',[['Ok',null]]);
};
$('rutNew').onclick=()=>{S.rut.push({id:rid(),nombre:'Día '+(S.rut.length+1),desde:hoy(),dias:[],items:[]});saveRut();
 const ins=$('rutList').querySelectorAll('.rname');const last=ins[ins.length-1];if(last){last.focus();last.select()}};
function exOptions(){
 const g=[...GROUPS.map(gr=>[gr,CAT.filter(e=>e.g[0]===gr).map(e=>e.n)]),[MIOS,mine()]].filter(x=>x[1].length);
 return '<option value="">Elegí un ejercicio…</option>'+g.map(([gr,xs])=>`<optgroup label="${esc(gr)}">${xs.map(n=>`<option>${esc(n)}</option>`).join('')}</optgroup>`).join('');
}
function renderRut(){
 const L=$('rutList'),ae=document.activeElement;
 if(ae&&L.contains(ae)&&ae.tagName==='INPUT')return;
 if(!S.rut.length){L.innerHTML='<div class="rempty">Todavía no tenés días de rutina. Creá uno con <b>+ Nuevo día de rutina</b> o cargá una plantilla y después la ajustás.</div>';return}
 const opts=exOptions();
 L.innerHTML=S.rut.map(r=>`<div class="rcard" data-id="${esc(r.id)}">
  <div class="rhead"><input class="rname" value="${esc(r.nombre)}" maxlength="40" aria-label="Nombre del día"><button class="btn-go" style="margin:0" data-start="${esc(r.id)}">Comenzar</button><button data-act="del">Borrar día</button></div>
  <div class="wd" role="group" aria-label="Días de la semana">${DN.map((d,i)=>`<button data-act="day" data-d="${i}" aria-pressed="${r.dias.includes(i)}" aria-label="${DNL[i]}">${d}</button>`).join('')}</div>
  ${r.items.length?`<div class="rexs">${r.items.map((i,k)=>`<div class="rex">
   <div class="rex-h"><div><b>${esc(i.ex)}</b> <small class="muted">${esc(groupOf(i.ex))} · ${i.sets.length} ${i.sets.length>1?'series':'serie'}</small></div><div class="acts"><button data-act="up" data-k="${k}" aria-label="Subir ${esc(i.ex)}">↑</button><button data-act="down" data-k="${k}" aria-label="Bajar ${esc(i.ex)}">↓</button><button data-act="rm" data-k="${k}" aria-label="Quitar ${esc(i.ex)}">×</button></div></div>
   <div class="rsets">${i.sets.map((s,j)=>`<div class="rset"><span class="sn">Serie ${j+1}</span><label><input type="number" inputmode="numeric" min="1" max="200" data-f="reps" data-k="${k}" data-s="${j}" value="${s.reps}" aria-label="Repes de la serie ${j+1} de ${esc(i.ex)}">repes</label><span class="x">×</span><label><input type="number" inputmode="decimal" min="0" step="0.5" data-f="kg" data-k="${k}" data-s="${j}" value="${s.kg}" aria-label="Kilos de la serie ${j+1} de ${esc(i.ex)}">kg</label>${i.sets.length>1?`<button class="rmset" data-act="rmset" data-k="${k}" data-s="${j}" aria-label="Quitar la serie ${j+1} de ${esc(i.ex)}">Quitar</button>`:''}</div>`).join('')}</div>
   ${i.sets.length<20?`<button class="addset" data-act="addset" data-k="${k}">+ Agregar serie</button>`:''}
  </div>`).join('')}</div>`
   :'<p class="small muted">Agregá los ejercicios de este día.</p>'}
  <div class="radd"><select class="addsel" aria-label="Ejercicio para agregar">${opts}</select><button data-act="add">Agregar</button><label class="small muted" style="display:flex;align-items:center;gap:6px">Descanso entre series<select class="restsel">${RESTS.map(v=>`<option value="${v}" ${v===r.descanso?'selected':''}>${mmss(v)}</option>`).join('')}</select></label></div>
 </div>`).join('');
}
function saveRut(){persistCfg();renderRut();renderPlan();renderStats()}
let rutT=null;
$('rutList').addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');if(!b)return;
 const card=b.closest('.rcard'),idx=S.rut.findIndex(x=>x.id===card.dataset.id),r=S.rut[idx];if(!r)return;
 const k=+b.dataset.k,act=b.dataset.act;
 if(act==='day'){const d=+b.dataset.d;r.dias=r.dias.includes(d)?r.dias.filter(x=>x!==d):[...r.dias,d].sort()}
 else if(act==='del'){S.rut.splice(idx,1);if(SBC){const pp=pend();pp.cleared=!S.rut.length;setPend(pp)}toast(`Borraste "${r.nombre}".`,[['Deshacer',()=>{S.rut.splice(idx,0,r);saveRut()}]])}
 else if(act==='addset'){const it=r.items[k];if(it&&it.sets.length<20){const l=it.sets[it.sets.length-1];it.sets.push({reps:l.reps,kg:l.kg})}}
 else if(act==='rmset'){const it=r.items[k];if(it&&it.sets.length>1)it.sets.splice(+b.dataset.s,1)}
 else if(act==='rm'){const it=r.items.splice(k,1)[0];toast(`Quitaste ${it.ex}.`,[['Deshacer',()=>{r.items.splice(k,0,it);saveRut()}]])}
 else if(act==='up'&&k>0)[r.items[k-1],r.items[k]]=[r.items[k],r.items[k-1]];
 else if(act==='down'&&k<r.items.length-1)[r.items[k+1],r.items[k]]=[r.items[k],r.items[k+1]];
 else if(act==='add'){const ex=card.querySelector('.addsel').value;if(!ex)return;const l=lastFor(ex);r.items.push({ex,sets:Array.from({length:3},()=>({reps:10,kg:l?l.s.kg:0}))})}
 saveRut();
});
$('rutList').addEventListener('input',e=>{
 const t=e.target,card=t.closest('.rcard');if(!card)return;const r=S.rut.find(x=>x.id===card.dataset.id);if(!r)return;
 if(t.classList.contains('rname'))r.nombre=t.value.slice(0,40)||'Día';
 else if(t.dataset.f){const it=r.items[+t.dataset.k],s=it&&it.sets[+t.dataset.s];if(!s)return;
  if(t.dataset.f==='kg')s.kg=kgN(String(t.value).replace(',','.'));else s.reps=cint(t.value,1,200,s.reps)}
 clearTimeout(rutT);rutT=setTimeout(()=>{persistCfg();renderPlan()},600);
});
$('rutList').addEventListener('change',e=>{if(!e.target.classList.contains('restsel'))return;const r=S.rut.find(x=>x.id===e.target.closest('.rcard').dataset.id);if(r){r.descanso=+e.target.value;persistCfg()}});
$('rutList').addEventListener('focusout',e=>{if(e.target.tagName==='INPUT')setTimeout(()=>{if(!$('rutList').contains(document.activeElement)||document.activeElement.tagName!=='INPUT')renderRut()},0)});

/* ---------- estadísticas ---------- */
let st={p:'sem',m:'vol'};
const isoD=dt=>dt.getFullYear()+'-'+pad(dt.getMonth()+1)+'-'+pad(dt.getDate());
const toD=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const weekKey=s=>{const dt=toD(s);dt.setDate(dt.getDate()-((dt.getDay()+6)%7));return isoD(dt)};
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'],MESL=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function periodKeys(){
 const out=[],t=hoy();
 if(st.p==='sem'){const dt=toD(weekKey(t));for(let i=7;i>=0;i--){const x=new Date(dt);x.setDate(x.getDate()-7*i);out.push(isoD(x))}}
 else{const [y,m]=t.split('-').map(Number);for(let i=5;i>=0;i--){const x=new Date(y,m-1-i,1);out.push(x.getFullYear()+'-'+pad(x.getMonth()+1))}}
 return out;
}
const keyOf=s=>st.p==='sem'?weekKey(s):s.slice(0,7);
const metV=a=>st.m==='vol'?a.vol:st.m==='reps'?a.reps:a.series;
const fmtM=v=>st.m==='vol'?nf(v)+' kg':nf(v)+(st.m==='reps'?' repes':' series');
function dlt(c,p,unit,dec){if(p==null)return '';const d=c-p;if(!d)return '<span class="dlt">=</span>';return `<span class="dlt ${d>0?'up':'down'}">${d>0?'+':'−'}${nf(Math.abs(d),dec||0)}${unit}</span>`}
function renderStats(){
 const keys=periodKeys(),A={};keys.forEach(k=>A[k]={dias:new Set(),series:0,reps:0,vol:0,time:0,ex:{}});
 for(const [d,ss] of Object.entries(S.sess)){const a=A[keyOf(d)];if(a&&Array.isArray(ss))a.time+=ss.reduce((s,x)=>s+(+x.dur||0),0)}
 for(const [d,arr] of Object.entries(S.days)){const a=A[keyOf(d)];if(!a||!arr.length)continue;a.dias.add(d);
  for(const x of arr){a.series++;a.reps+=x.reps;a.vol+=x.kg*x.reps;const e=a.ex[x.ex]=a.ex[x.ex]||{max:0,reps:0,vol:0,dur:0,nd:0};if(x.dur){e.dur+=x.dur;e.nd++}e.max=Math.max(e.max,x.kg);e.reps+=x.reps;e.vol+=x.kg*x.reps}}
 const ck=keys[keys.length-1],c=A[ck],p=A[keys[keys.length-2]],sem=st.p==='sem';
 const start=sem?toD(ck):toD(ck+'-01'),end=sem?new Date(start.getFullYear(),start.getMonth(),start.getDate()+6):new Date(start.getFullYear(),start.getMonth()+1,0);
 $('stRange').textContent=sem?`Semana del ${start.getDate()} de ${MESL[start.getMonth()]} al ${end.getDate()} de ${MESL[end.getMonth()]}`:`${MESL[start.getMonth()][0].toUpperCase()+MESL[start.getMonth()].slice(1)} ${start.getFullYear()}`;
 const pl=sem?'la semana anterior':'el mes anterior';
 const pct=(a,b)=>!b?(a?'<span class="dl">sin datos para comparar</span>':'<span class="dl">—</span>'):`<span class="dl ${a>=b?'up':'down'}">${a>=b?'+':'−'}${nf(Math.abs((a-b)/b*100))}% vs ${pl}</span>`;
 $('kpis').innerHTML=[['Días entrenados',c.dias.size,p.dias.size,v=>v],['Series',c.series,p.series,v=>v],['Repes',c.reps,p.reps,v=>nf(v)],['Carga total',c.vol,p.vol,v=>nf(v)+' kg'],['Tiempo entrenando',c.time,p.time,v=>v?fmtDur(v):'—']]
  .map(([l,a,b,f])=>`<div class="kpi"><div class="num">${f(a)}</div><div class="lab">${l}</div>${pct(a,b)}</div>`).join('');
 // cumplimiento de la rutina
 const t=toD(hoy()),planned_=(s,w)=>S.rut.some(r=>r.dias.includes(w)&&(!r.desde||s>=r.desde));let planned=0,done=0,extra=0;
 for(const x=new Date(start);x<=end&&x<=t;x.setDate(x.getDate()+1)){const s=isoD(x),trained=!!(S.days[s]&&S.days[s].length);if(planned_(s,(x.getDay()+6)%7)){planned++;if(trained)done++}else if(trained)extra++}
 $('comp').innerHTML=!S.rut.length?'<b>Cumplimiento de la rutina</b><div class="small muted">Armá tu rutina en Mi rutina para medir cuántos días cumplís.</div>'
  :`<b>Cumplimiento de la rutina: ${done} de ${planned} días</b>${extra?` <span class="small muted">· ${extra} ${extra>1?'días extra':'día extra'}</span>`:''}<div class="small muted">Cuenta los días que tu rutina marca para ${sem?'esta semana':'este mes'}, hasta hoy y desde que la armaste.</div><div class="tr"><i style="width:${planned?Math.round(done/planned*100):0}%"></i></div>`;
 // barras
 $('barsT').textContent=`Evolución ${sem?'semanal':'mensual'} · ${st.m==='vol'?'carga total':st.m}`;
 const vals=keys.map(k=>metV(A[k])),mx=Math.max(1,...vals);
 $('bars').innerHTML=keys.map((k,i)=>{const lab=sem?(()=>{const d=toD(k);return d.getDate()+' '+MES[d.getMonth()]})():MES[+k.slice(5)-1];
  return `<div class="bar ${i===keys.length-1?'cur':''}"><span>${lab}</span><span class="tr"><i style="width:${vals[i]/mx*100}%"></i></span><span class="v">${fmtM(vals[i])}</span></div>`}).join('');
 // tabla por ejercicio
 const names=Object.keys(c.ex).sort((a,b)=>([...GROUPS,MIOS].indexOf(groupOf(a))-[...GROUPS,MIOS].indexOf(groupOf(b)))||a.localeCompare(b));
 $('stTbl').innerHTML=names.length?names.map(n=>{const e=c.ex[n],q=p.ex[n];
  return `<tr><td><b>${esc(n)}</b><br><small class="muted">${esc(groupOf(n))}</small></td>
   <td class="r">${e.max?nf(e.max,1)+' kg':'—'}${e.max&&q?dlt(e.max,q.max,' kg',1):''}</td>
   <td class="r">${nf(e.reps)}${q?dlt(e.reps,q.reps,''):''}</td>
   <td class="r">${e.vol?nf(e.vol)+' kg':'—'}${e.vol&&q?dlt(e.vol,q.vol,' kg'):''}</td><td class="r">${e.nd?mmss(e.dur/e.nd):'—'}</td></tr>`}).join('')
  :`<tr><td colspan="5" class="empty">Todavía no registraste series ${sem?'esta semana':'este mes'}.</td></tr>`;
}
$('stPer').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;st.p=b.dataset.p;$('stPer').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));renderStats()});
$('stMet').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;st.m=b.dataset.m;$('stMet').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));renderStats()});

/* ---------- modo entrenamiento ---------- */
const SK='repes-ses';
const mmss=s=>{s=Math.max(0,Math.round(s));return s>=3600?Math.floor(s/3600)+':'+pad(Math.floor(s%3600/60))+':'+pad(s%60):Math.floor(s/60)+':'+pad(s%60)};
const fmtDur=s=>{const m=Math.round(s/60);return m>=60?Math.floor(m/60)+' h '+(m%60)+' min':m+' min'};
const RESTS=[60,90,120,180,240,300];
let ses=null,sesT=null,wake=null;
try{ses=JSON.parse(localStorage.getItem(SK)||'null');if(ses&&(ses.date!==hoy()||ses.phase==='done'))ses=null;if(ses)ses.items=ses.items.map(normItem)}catch(e){ses=null}
const keepSes=()=>{try{ses?localStorage.setItem(SK,JSON.stringify(ses)):localStorage.removeItem(SK)}catch(e){}};
function startSes(id){
 if(ses&&ses.date===hoy()){openSes();return}
 const r=S.rut.find(x=>x.id===id);if(!r||!r.items.length){toast('Este día de rutina no tiene ejercicios todavía.',[['Ok',null]]);return}
 ses={rid:r.id,name:r.nombre,date:hoy(),start:Date.now(),items:r.items.map(i=>({ex:i.ex,sets:i.sets.map(s=>({...s}))})),i:0,s:1,phase:'ready',t0:0,prevEnd:0,rEnd:0,rDur:r.descanso||120,cnt:0,log:[]};
 keepSes();openSes();
}
async function openSes(){
 $('ses').hidden=false;document.body.style.overflow='hidden';$('sesEnd').textContent='Terminar';renderSes();
 clearInterval(sesT);sesT=setInterval(tickSes,250);
}
function closeSes(){if(!ses||ses.phase!=='rest')restCancel();$('ses').hidden=true;document.body.style.overflow='';clearInterval(sesT);renderPlan()}
const sItem=()=>ses.items[ses.i];
function prevBox(ex,n){const pv=prevSession(ex);
 if(!pv)return '<div class="prev">Primera vez con este ejercicio: no hay una sesión anterior para comparar.</div>';
 const ps=pv.sets[n-1];
 return `<div class="prev"><b>La vez anterior</b> · ${esc(fmtD(pv.d))} (${relDay(pv.d)})<br>${setsStr(pv.sets,n)}${ps?`<br>En la serie ${n} hiciste <b>${ps.kg?nf(ps.kg,1)+' kg × ':''}${ps.reps} repes</b>.`:''}</div>`}
const sSet=()=>setAt(sItem(),ses.s);
const setChips=it=>`<div class="ses-steps" aria-label="Series de este ejercicio">${it.sets.map((s,j)=>`<span class="${j<ses.s-1?'ok':j===ses.s-1?'now':''}">${j+1}: ${s.kg?nf(s.kg,1)+' kg × '+s.reps:s.reps+' repes'}</span>`).join('')}</div>`;
function renderSes(){
 $('sesName').textContent=ses.name;
 $('sesSteps').innerHTML=ses.items.map((it,k)=>`<span class="${ses.log.some(x=>x.ex===it.ex)&&(k<ses.i||ses.phase==='done')?'ok':k===ses.i&&ses.phase!=='done'?'now':''}">${esc(it.ex)}</span>`).join('');
 const B=$('sesBody'),it=sItem();
 if(ses.phase==='done'){renderSum();return}
 const img=BY[it.ex]?`<img src="${esc(BY[it.ex].img[0])}" alt="">`:'';
 const head=`<div class="ses-ex">${img}<div><h2>${esc(it.ex)}</h2><div class="muted">Serie ${ses.s} de ${it.sets.length} · ejercicio ${ses.i+1} de ${ses.items.length}</div></div></div>`+setChips(it)+prevBox(it.ex,ses.s);
 const st=sSet();
 const last=ses.log[ses.log.length-1];
 const lastTxt=last?`Última serie: ${last.reps} repes${last.kg?' con '+nf(last.kg,1)+' kg':''} en ${mmss(last.dur)}.`:'';
 if(ses.phase==='ready'){
  B.innerHTML=head+`<div class="ses-f"><label>Kilos<input id="sKg" type="number" inputmode="decimal" step="0.5" min="0" value="${st.kg}"></label><label>Repes objetivo<input id="sReps" type="number" inputmode="numeric" min="1" value="${st.reps}"></label></div>
   ${lastTxt?`<div class="ses-note">${esc(lastTxt)}</div>`:''}
   <button class="ses-big go" id="sGo">Comenzar serie ${ses.s}</button>
   <div class="row"><button id="sSkip">Saltar ejercicio</button><label class="small muted">Descanso entre series <select id="sRest">${RESTS.map(v=>`<option value="${v}" ${v===ses.rDur?'selected':''}>${mmss(v)}</option>`).join('')}</select></label></div>`;
  $('sKg').oninput=e=>{st.kg=kgN(String(e.target.value).replace(',','.'));keepSes()};
  $('sReps').oninput=e=>{st.reps=cint(e.target.value,1,200,st.reps);keepSes()};
  $('sGo').onclick=()=>{audio();const now=Date.now();ses.lastRest=ses.prevEnd?Math.round((now-ses.prevEnd)/1000):0;ses.phase='set';ses.t0=now;ses.cnt=0;keepSes();renderSes()};
  $('sSkip').onclick=()=>{ses.i++;ses.s=1;if(ses.i>=ses.items.length)finishSes();else{keepSes();renderSes()}};
  $('sRest').onchange=e=>{ses.rDur=+e.target.value;keepSes();const r=S.rut.find(x=>x.id===ses.rid);if(r){r.descanso=ses.rDur;persistCfg()}};
 }else if(ses.phase==='set'){
  B.innerHTML=head+`<div class="ses-time"><span class="num" id="tSet">0:00</span><span class="muted">tiempo de la serie</span></div>
   <button class="ses-pad" id="sPad" aria-label="Sumar una repetición"><span class="num" id="sCnt">${ses.cnt}</span><span>de ${st.reps} repes${st.kg?' con '+nf(st.kg,1)+' kg':''} · tocá en cada repe</span></button>
   <div class="row"><button id="sMinus">−1 repe</button><span class="small muted">Si no contás, se guardan las ${st.reps} repes objetivo.</span></div>
   <button class="ses-big red" id="sDone">Terminar serie</button>`;
  $('sPad').onclick=()=>{ses.cnt++;try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}$('sCnt').textContent=ses.cnt;keepSes()};
  $('sMinus').onclick=()=>{ses.cnt=Math.max(0,ses.cnt-1);$('sCnt').textContent=ses.cnt;keepSes()};
  $('sDone').onclick=doneSet;
 }else if(ses.phase==='rest'){
  const nx=sItem();
  B.innerHTML=`<div class="ses-note"><b>Lo que hiciste</b> <span class="small muted">· serie de ${esc(last.ex)} en ${mmss(last.dur)}</span>
    <div class="fixrow"><button data-fx="r-" aria-label="Una repe menos">−</button><span class="num" id="fxR">${last.reps}</span><span>repes</span><button data-fx="r+" aria-label="Una repe más">+</button></div>
    <div class="fixrow"><button data-fx="k-" aria-label="2,5 kg menos">−</button><span class="num" id="fxK">${nf(last.kg,1)}</span><span>kg</span><button data-fx="k+" aria-label="2,5 kg más">+</button></div>
    <span class="small muted">¿Hiciste otra cosa? Corregilo acá; se guarda solo.</span></div>
   <div class="ses-time"><span class="muted">Descanso</span><span class="num" id="tRest">${mmss(ses.rDur)}</span></div>
   <div class="ses-bar"><i id="rBar" style="width:100%"></i></div>${INAPP?'<div class="small muted" style="text-align:center">📳 Cuando termine te llega «¡DALE!» al celular y al reloj, aunque bloquees la pantalla</div>':''}
   <div class="ses-ex">${BY[nx.ex]?`<img src="${esc(BY[nx.ex].img[0])}" alt="">`:''}<div><div class="small muted">Lo que sigue</div><b style="font-size:20px">${esc(nx.ex)}</b><div class="muted">Serie ${ses.s} de ${nx.sets.length} · ${setTxt(setAt(nx,ses.s))}</div></div></div>
   <div class="row"><button id="rMinus">−30 s</button><button id="rPlus">+30 s</button><button id="rSkip">Saltar descanso</button></div>`;
  B.querySelectorAll('.fixrow').forEach(r=>r.onclick=e=>{const b=e.target.closest('[data-fx]');if(!b)return;
   const f=b.dataset.fx;if(f==='r-')last.reps=Math.max(1,last.reps-1);if(f==='r+')last.reps=Math.min(200,last.reps+1);
   if(f==='k-')last.kg=kgN(last.kg-2.5);if(f==='k+')last.kg=kgN(last.kg+2.5);
   $('fxR').textContent=last.reps;$('fxK').textContent=nf(last.kg,1);fixLogged(last);});
  $('rMinus').onclick=()=>{ses.rEnd-=30000;keepSes();restAt();tickSes()};
  $('rPlus').onclick=()=>{ses.rEnd+=30000;keepSes();restAt();tickSes()};
  $('rSkip').onclick=()=>{restCancel();ses.phase='ready';keepSes();renderSes()};
 }
 tickSes();
}
let fixT=null;
function fixLogged(l){
 const arr=S.days[ses.date]||[],e=arr.find(x=>x.id===l.id);if(e){e.reps=l.reps;e.kg=l.kg}
 const it=ses.items[l.i],st=it&&it.sets[l.s-1];if(st){st.reps=l.reps;st.kg=l.kg}
 keepSes();clearTimeout(fixT);fixT=setTimeout(()=>{persistDay(ses.date);renderAll()},700);
}
function doneSet(){
 audio();const it=sItem(),st=sSet(),now=Date.now(),dur=Math.round((now-ses.t0)/1000),reps=ses.cnt||st.reps;
 const e={id:now.toString(36)+Math.random().toString(36).slice(2,5),ex:it.ex,kg:st.kg,reps,t:now,dur,rest:ses.lastRest||0};
 (S.days[ses.date]=S.days[ses.date]||[]).push(e);persistDay(ses.date);
 ses.log.push({id:e.id,i:ses.i,s:ses.s,ex:it.ex,kg:st.kg,reps,dur,rest:e.rest});ses.prevEnd=now;
 if(reps!==st.reps)st.reps=reps;
 if(ses.s<it.sets.length)ses.s++;else{ses.i++;ses.s=1}
 if(ses.i>=ses.items.length){finishSes();renderAll();return}
 ses.phase='rest';ses.rEnd=now+ses.rDur*1000;ses.beeped=false;keepSes();restAt();renderSes();renderAll();
}
function restAt(){const nx=sItem();if(!nx)return restNotify(ses.rEnd,'Termino el descanso');const st=setAt(nx,ses.s);restNotify(ses.rEnd,'Serie '+ses.s+' - '+nx.ex+(st.kg?' '+nf(st.kg,1)+' kg':'')+' x '+st.reps)}
function tickSes(){
 if(!ses||$('ses').hidden)return;const now=Date.now();
 $('sesClock').textContent=mmss(((ses.phase==='done'?ses.end:now)-ses.start)/1000);
 if(ses.phase==='set'&&$('tSet'))$('tSet').textContent=mmss((now-ses.t0)/1000);
 if(ses.phase==='rest'&&$('tRest')){
  const left=(ses.rEnd-now)/1000;$('tRest').textContent=mmss(Math.ceil(left));$('rBar').style.width=Math.max(0,Math.min(100,left/ses.rDur*100))+'%';
  if(left<=0){beep();setTimeout(beep,450);try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}ses.phase='ready';keepSes();renderSes();
   const g=$('sGo');if(g)g.textContent='¡A la serie '+ses.s+'! Comenzar';}
 }
}
function finishSes(){
 restCancel();const end=Date.now();ses.end=end;ses.phase='done';
 if(ses.log.length){(S.sess[ses.date]=S.sess[ses.date]||[]).push({rut:ses.name,inicio:ses.start,fin:end,dur:Math.round((end-ses.start)/1000),series:ses.log.length});persistDay(ses.date)}
 keepSes();renderSes();renderAll();$('sesEnd').textContent='Cerrar';
}
function renderSum(){
 const L=ses.log,tot=(ses.end-ses.start)/1000,act=L.reduce((a,x)=>a+x.dur,0),rest=L.reduce((a,x)=>a+x.rest,0);
 const by={};L.forEach(x=>{const e=by[x.ex]=by[x.ex]||{n:0,reps:0,max:0,dur:0,vol:0};e.n++;e.reps+=x.reps;e.max=Math.max(e.max,x.kg);e.dur+=x.dur;e.vol+=x.kg*x.reps});
 const r=S.rut.find(x=>x.id===ses.rid);
 const changed=r?ses.items.filter(it=>{const o=r.items.find(i=>i.ex===it.ex);return o&&JSON.stringify(o.sets)!==JSON.stringify(it.sets)}):[];
 $('sesBody').innerHTML=!L.length?`<h2 style="margin:0">Entrenamiento cancelado</h2><p class="muted">No guardaste ninguna serie.</p><button class="ses-big" id="sClose">Cerrar</button>`:
  `<h2 style="margin:0">¡Entrenamiento terminado!</h2>
  <div class="ses-sum"><div><span class="num">${mmss(tot)}</span><span class="small muted">tiempo total</span></div><div><span class="num">${mmss(act)}</span><span class="small muted">en series</span></div><div><span class="num">${mmss(rest)}</span><span class="small muted">descansando</span></div>
   <div><span class="num">${L.length}</span><span class="small muted">series</span></div><div><span class="num">${nf(L.reduce((a,x)=>a+x.reps,0))}</span><span class="small muted">repes</span></div><div><span class="num">${nf(L.reduce((a,x)=>a+x.kg*x.reps,0))}</span><span class="small muted">kg de carga total</span></div></div>
  <table class="stack"><thead><tr><th>Ejercicio</th><th class="r">Series</th><th class="r">Repes</th><th class="r">Peso máx.</th><th class="r">Tiempo/serie</th></tr></thead><tbody>${Object.entries(by).map(([n,e])=>`<tr><td><b>${esc(n)}</b></td><td class="r">${e.n}</td><td class="r">${e.reps}</td><td class="r">${e.max?nf(e.max,1)+' kg':'—'}</td><td class="r">${mmss(e.dur/e.n)}</td></tr>`).join('')}</tbody></table>
  ${changed.length?`<div class="ses-note"><b>Cambiaste pesos o repes</b> en ${changed.map(c=>esc(c.ex)).join(', ')}.<div class="row" style="margin-top:8px"><button id="sKeep">Guardarlos en mi rutina</button></div></div>`:''}
  <p class="small muted">¿Algo quedó mal anotado? Tocá la serie en <b>Hoy</b>, en la pantalla principal, y corregila.</p>
  <button class="ses-big" id="sClose">Cerrar</button>`;
 $('sClose').onclick=()=>{ses=null;keepSes();closeSes()};
 if($('sKeep'))$('sKeep').onclick=()=>{for(const it of changed){const o=r.items.find(i=>i.ex===it.ex);if(o)o.sets=it.sets.map(s=>({...s}))}saveRut();$('sKeep').closest('.ses-note').innerHTML='Listo, tu rutina quedó actualizada.'};
}
$('sesEnd').onclick=()=>{if(!ses)return closeSes();if(ses.phase==='done'){ses=null;keepSes();closeSes();return}
 if(ses.phase==='set'&&ses.cnt>0)doneSet();if(ses&&ses.phase!=='done')finishSes()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-start]');if(b)startSes(b.dataset.start)});

function renderAll(){drawChips();renderHow();renderPlan();renderToday();renderRut();renderStats();renderProgress();renderHist();$('restSel').value=String(S.rest)}

/* ---------- cuenta compartida con Conquista (solo en linkshop.com.ar) ---------- */
const SBC=window.ENT_CFG&&window.ENT_CFG.url?window.ENT_CFG:null;
// ¿Estamos adentro de la app de Conquista? (se abre como una capa sobre el mapa)
const INAPP=(()=>{try{const p=window.parent;return p!==window&&!!(p.Capacitor&&p.Capacitor.isNativePlatform&&p.Capacitor.isNativePlatform())}catch(e){return false}})();
if(INAPP)document.addEventListener('click',e=>{const a=e.target.closest('a[target="_blank"]');if(!a)return;e.preventDefault();try{window.parent.open(a.href,'_blank')}catch(_){}});
const PK='repes-pend',OWN='repes-owner';
let SBT=null,SBP=null,flushing=null;
async function rpc(fn,args){
 const r=await fetch(SBC.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:SBC.key,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(args)});
 const t=await r.text();let d=null;try{d=t?JSON.parse(t):null}catch(e){}
 if(!r.ok){const e=new Error((d&&(d.message||d.hint))||('Error del servidor ('+r.status+')'));e.status=r.status;throw e}
 return d;
}
const pend=()=>{try{const p=JSON.parse(localStorage.getItem(PK)||'null');return p&&Array.isArray(p.days)?p:{days:[],cfg:false}}catch(e){return {days:[],cfg:false}}};
const setPend=p=>{try{localStorage.setItem(PK,JSON.stringify(p))}catch(e){}};
function sbSaveDay(d){const p=pend();if(!p.days.includes(d))p.days.push(d);setPend(p);flush()}
function sbSaveCfg(){const p=pend();p.cfg=true;setPend(p);flush()}
function sbDel(d,id){const p=pend();p.del=p.del||{};p.del[d]=p.del[d]||[];if(!p.del[d].includes(id))p.del[d].push(id);setPend(p)}
function sbUndel(d,id){const p=pend();if(p.del&&p.del[d])p.del[d]=p.del[d].filter(x=>x!==id);setPend(p)}
/* Sincronización: antes de guardar se trae lo último de la cuenta y se mezcla, y solo se sube
   lo que cambió en este dispositivo. Así una pestaña vieja o un celular sin señal no pisa lo
   que hiciste en otro lado. */
const SNAP='repes-snap',J=x=>JSON.stringify(x);
const getSnap=()=>{try{return JSON.parse(localStorage.getItem(SNAP)||'null')}catch(e){return null}};
const setSnap=o=>{try{localStorage.setItem(SNAP,JSON.stringify(o))}catch(e){}};
function mergeDay(cloud,local,del){
 const out=[],seen=new Set(),dl=new Set(del||[]);
 for(const x of local||[])if(x&&x.id&&!seen.has(x.id)){seen.add(x.id);out.push(x)}
 for(const x of cloud||[])if(x&&x.id&&!seen.has(x.id)&&!dl.has(x.id)){seen.add(x.id);out.push(x)}
 return out.sort((a,b)=>(a.t||0)-(b.t||0));
}
function mergeSess(cloud,local){const m=new Map();for(const x of [...(cloud||[]),...(local||[])])if(x&&x.inicio)m.set(x.inicio,x);return [...m.values()].sort((a,b)=>a.inicio-b.inicio)}
function reconcile(r){
 const p=pend(),snap=getSnap(),c=r.config||null;
 const cloud={ex:c&&Array.isArray(c.ejercicios)?c.ejercicios.filter(x=>typeof x==='string'):[],rest:c&&typeof c.descanso==='number'?c.descanso:90,rut:cleanRut(c&&c.rutina)};
 if(p.cfg){
  const ch=snap?{ex:J(S.ex)!==J(snap.ex),rest:S.rest!==snap.rest,rut:J(S.rut)!==J(snap.rut)}:{ex:true,rest:true,rut:true};
  if(!ch.ex)S.ex=cloud.ex;if(!ch.rest)S.rest=cloud.rest;if(!ch.rut)S.rut=cloud.rut;
  if(!S.rut.length&&cloud.rut.length&&!p.cleared)S.rut=cloud.rut;   // nunca vaciar una rutina guardada sin querer
  if(J(S.ex)===J(cloud.ex)&&S.rest===cloud.rest&&J(S.rut)===J(cloud.rut)){p.cfg=false;setSnap({base:c&&c.updated_at,ex:cloud.ex,rest:cloud.rest,rut:cloud.rut})}
 }else if(c&&!cloud.rut.length&&S.rut.length&&!p.cleared){
  S.ex=cloud.ex;S.rest=cloud.rest;p.cfg=true;           // la cuenta perdió la rutina y este dispositivo la tiene: se recupera
  setSnap({base:c.updated_at,ex:cloud.ex,rest:cloud.rest,rut:cloud.rut});
 }else{
  S.ex=cloud.ex;S.rest=cloud.rest;S.rut=cloud.rut;setSnap({base:c&&c.updated_at,ex:cloud.ex,rest:cloud.rest,rut:cloud.rut});
 }
 const cd={},cs={};for(const d of r.dias||[]){cd[d.fecha]=Array.isArray(d.series)?d.series:[];cs[d.fecha]=Array.isArray(d.sesiones)?d.sesiones:[]}
 const days={},sess={};
 for(const d of Object.keys(cd))days[d]=cd[d];
 for(const d of Object.keys(cs))if(cs[d].length)sess[d]=cs[d];
 for(const d of p.days){days[d]=mergeDay(cd[d],S.days[d],p.del&&p.del[d]);const ss=mergeSess(cs[d],S.sess[d]);if(ss.length)sess[d]=ss;else delete sess[d]}
 S.days=days;S.sess=sess;setPend(p);
}
async function pushPending(){
 let p=pend();
 if(p.cfg){
  const sent={ex:S.ex,rest:S.rest,rut:JSON.parse(J(S.rut))};
  const t=await rpc('ent_save_config',{p_token:SBT,p_ejercicios:sent.ex,p_descanso:sent.rest,p_rutina:sent.rut});
  setSnap({base:t,...sent});p=pend();
  if(J(S.ex)===J(sent.ex)&&S.rest===sent.rest&&J(S.rut)===J(sent.rut)){p.cfg=false;p.cleared=false}
  setPend(p);
 }
 for(const d of [...p.days]){
  const sent={s:J(S.days[d]||[]),x:J(S.sess[d]||[])};
  await rpc('ent_save_day',{p_token:SBT,p_fecha:d,p_series:S.days[d]||[],p_sesiones:S.sess[d]||[]});
  p=pend();if(J(S.days[d]||[])===sent.s&&J(S.sess[d]||[])===sent.x){p.days=p.days.filter(x=>x!==d);if(p.del)delete p.del[d]}setPend(p);
 }
}
let syncing=null,syncAgain=false;
async function sync(first){
 if(syncing){syncAgain=true;return syncing}
 syncing=(async()=>{
  do{
   syncAgain=false;
   const r=await rpc('ent_load',{p_token:SBT});
   if(first){
    SBP=r.player;first=false;
    let owner=null;try{owner=localStorage.getItem(OWN)}catch(e){}
    if(owner&&owner!==SBP.id){S.days={};S.sess={};S.ex=[];S.rut=[];setPend({days:[],cfg:false});try{localStorage.removeItem(SNAP)}catch(e){}}
    else if(!r.config&&!(r.dias||[]).length){const localHas=Object.values(S.days).some(a=>a.length)||S.rut.length||S.ex.length;
     if(localHas){const p=pend();p.days=[...new Set([...p.days,...Object.keys(S.days).filter(d=>S.days[d].length)])];p.cfg=true;setPend(p)}}
    try{localStorage.setItem(OWN,SBP.id)}catch(e){}
   }
   reconcile(r);keepLocal();renderAll();
   await pushPending();
  }while(syncAgain);
 })();
 try{await syncing;setSync('Guardado en tu cuenta ✓')}
 catch(e){setSync('Sin conexión: se guarda en este celular y se sube después');throw e}
 finally{syncing=null}
}
function flush(){if(!SBT||!SBP)return;return sync(false).catch(()=>{})}
function clearLocal(){try{[LS,OWN,PK,SK,SNAP].forEach(k=>localStorage.removeItem(k))}catch(e){}}
async function sbLoad(){
 setSync('Sincronizando…');
 await sync(!SBP);
 keepLocal();renderAll();
 $('acctBtn').hidden=false;$('acctBtn').textContent=SBP.name||'Mi cuenta';
}
function acctView(html){$('acctIn').innerHTML=html;$('acct').hidden=false;document.body.style.overflow='hidden'}
function acctClose(){$('acct').hidden=true;document.body.style.overflow=''}
function showWelcome(msg){
 acctView(`<h2 style="margin:0" id="acctT">Tu cuenta</h2>
  <p>Entrenamiento usa la misma cuenta que <b>Conquista</b>: cada uno tiene su rutina y su progreso, y lo ve desde cualquier celular.</p>
  ${msg?`<div class="ses-note">${esc(msg)}</div>`:''}
  <div class="ses-note" style="display:grid;gap:10px"><b>Soy nuevo</b><label class="small muted" for="aName">¿Cómo te llamamos?</label><input id="aName" maxlength="24" placeholder="Tu nombre" autocomplete="nickname"><button class="ses-big go" id="aNew">Crear mi cuenta</button></div>
  <div class="ses-note" style="display:grid;gap:10px"><b>Ya juego a Conquista</b><span class="small muted">En Conquista, entrá a tu perfil y copiá tu código de jugador.</span><input id="aCode" placeholder="Pegá tu código de jugador" autocomplete="off" spellcheck="false"><button class="ses-big" id="aUse">Entrar con mi código</button></div>
  <p class="small muted" id="aMsg" role="status"></p>`);
 $('aNew').onclick=async()=>{
  const name=$('aName').value.trim();if(!name){$('aMsg').textContent='Escribí tu nombre.';$('aName').focus();return}
  $('aNew').disabled=true;$('aMsg').textContent='Creando tu cuenta…';
  try{const t=(crypto.randomUUID()+crypto.randomUUID()).replace(/-/g,'');
   await rpc('conquista_join',{p_token:t,p_name:name,p_color:'#e6261f'});
   try{localStorage.setItem('conquista_token',t)}catch(e){}SBT=t;SBP=null;acctClose();await sbLoad();
  }catch(e){$('aMsg').textContent='No se pudo crear la cuenta: '+e.message;$('aNew').disabled=false}
 };
 $('aUse').onclick=()=>useCode($('aCode').value,$('aMsg'),$('aUse'));
}
async function useCode(c,msgEl,btn){
 c=(c||'').trim();if(c.length<32){msgEl.textContent='Ese código no es válido.';return}
 btn.disabled=true;msgEl.textContent='Buscando tu cuenta…';
 try{await rpc('conquista_me',{p_token:c})}catch(e){msgEl.textContent='No encontramos una cuenta con ese código.';btn.disabled=false;return}
 if(c!==SBT){clearLocal();S={days:{},ex:[],rest:90,rut:[],sess:{}};ses=null}SBP=null;
 try{localStorage.setItem('conquista_token',c)}catch(e){}SBT=c;acctClose();
 try{await sbLoad()}catch(e){setSync('No se pudo cargar tu cuenta: '+e.message)}
}
function showAccount(){
 acctView(`<div class="ses-top"><h2 style="margin:0" id="acctT">Mi cuenta</h2><button id="aClose">Cerrar</button></div>
  <p>Hola, <b>${esc(SBP?SBP.name:'')}</b>. Esta es la misma cuenta que usás en Conquista.</p>
  <div class="ses-note" style="display:grid;gap:10px"><b>Tu código de jugador</b>
   <span class="small muted">Con este código entrás desde otro celular, acá o en Conquista. No se lo pases a nadie: es la llave de tu cuenta. Guardalo en un lugar seguro.</span>
   <input id="aMine" readonly value="••••••••••••••••" aria-label="Tu código de jugador"><div class="row"><button id="aShow">Mostrar</button><button id="aCopy">Copiar</button></div></div>
  ${INAPP?'<p class="small muted">Estás dentro de la app de Conquista: la cuenta es la misma y se maneja desde ahí.</p>':`<div class="ses-note" style="display:grid;gap:10px"><b>Entrar con otra cuenta</b><input id="aCode" placeholder="Pegá otro código de jugador" autocomplete="off" spellcheck="false"><button id="aUse">Entrar</button></div>
  <div class="ses-note" style="display:grid;gap:10px"><b>Cerrar sesión en este celular</b><span class="small muted">También se cierra Conquista en este navegador. Para volver a entrar vas a necesitar tu código.</span><button id="aOut">Cerrar sesión</button></div>`}
  <p class="small muted" id="aMsg" role="status"></p>`);
 $('aClose').onclick=acctClose;
 $('aShow').onclick=()=>{$('aMine').value=SBT;$('aMine').select()};
 $('aCopy').onclick=async()=>{try{await navigator.clipboard.writeText(SBT);$('aMsg').textContent='Código copiado.'}catch(e){$('aMine').value=SBT;$('aMine').select();$('aMsg').textContent='Seleccionado: copialo con el menú del celular.'}};
 if(INAPP)return;
 $('aUse').onclick=()=>useCode($('aCode').value,$('aMsg'),$('aUse'));
 $('aOut').onclick=()=>{
  if(pend().days.length||pend().cfg){$('aMsg').textContent='Todavía hay datos sin subir. Conectate a internet y esperá a ver "Guardado en tu cuenta" antes de cerrar sesión.';return}
  $('aOut').closest('.ses-note').innerHTML='<b>¿Seguro?</b><span class="small muted">Si no tenés tu código anotado, no vas a poder volver a entrar a esta cuenta.</span><div class="row"><button id="aOutYes">Sí, cerrar sesión</button><button id="aOutNo">Cancelar</button></div>';
  $('aOutNo').onclick=showAccount;
  $('aOutYes').onclick=()=>{clearLocal();try{localStorage.removeItem('conquista_token')}catch(e){}location.reload()};
 };
}
async function loadShop(){
 try{
  const r=await fetch(SBC.url+'/rest/v1/products?select=id,store,category,name,price,images&stock=eq.true&store=in.(urbanvibe,padel)&limit=200',{headers:{apikey:SBC.key,Accept:'application/json'}});
  if(!r.ok)return;const all=(await r.json()).filter(p=>(p.store!=='urbanvibe'||p.category==='deportivo')&&Array.isArray(p.images)&&p.images.length&&typeof p.images[0]==='string');
  if(!all.length)return;
  for(let i=all.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[all[i],all[j]]=[all[j],all[i]]}
  const img=u=>/^https:\/\//.test(u)?u:(u[0]==='/'?u:'/'+u);
  $('ads').innerHTML=all.slice(0,3).map(p=>`<a class="ad" href="https://www.linkshop.com.ar/" target="_blank" rel="noopener"><img src="${esc(img(p.images[0]))}" alt="" loading="lazy"><span>${esc(p.name)}</span><b>$${esc(Math.round(Number(p.price)||0).toLocaleString('es-AR'))}</b></a>`).join('');
  $('shopBand').hidden=false;
 }catch(e){}
}
async function sbStart(){
 setSync('Conectando…');
 $('acctBtn').onclick=showAccount;$('shopLink').hidden=false;loadShop();
 try{SBT=localStorage.getItem('conquista_token')}catch(e){}
 // entrada desde la app de Conquista: el código llega en el link (#c=...) y se borra de la barra enseguida
 const hm=/^#c=([A-Za-z0-9_-]{32,128})$/.exec(location.hash||'');
 if(hm){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  if(hm[1]!==SBT){try{await rpc('conquista_me',{p_token:hm[1]});clearLocal();S={days:{},ex:[],rest:90,rut:[],sess:{}};ses=null;localStorage.setItem('conquista_token',hm[1]);SBT=hm[1];renderAll()}catch(e){}}}
 if(!SBT||SBT.length<32){SBT=null;showWelcome();return}
 try{await sbLoad()}catch(e){
  if(/inexistente|inválida/i.test(e.message)){SBT=null;showWelcome('No encontramos la cuenta guardada en este celular. Creá una nueva o entrá con tu código.')}
  else setSync('Sin conexión: usando los datos guardados en este celular');
 }
 window.addEventListener('online',()=>{SBP?flush():sbLoad().catch(()=>{})});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)(SBP?flush():sbLoad().catch(()=>{}))});
 window.addEventListener('focus',()=>{if(SBP)flush()});
 setInterval(()=>{if(!document.hidden)flush()},60000);
}

/* ---------- arranque ---------- */
ld();
setGoal(cur.goal);
{const it=todayItem(cur.ex),l=lastFor(cur.ex);if(it){const st=setAt(it,doneCount(cur.ex)+1);$('kg').value=st.kg;setGoal(st.reps)}else if(l)$('kg').value=l.s.kg}
renderAll();drawCount();
setSync('Guardado en este dispositivo');
if(SBC)sbStart();
else (async()=>{
 try{
  db=await claude.use('db');const user=await claude.use('user');
  uid=user?await user.id():null;
  if(!db||!uid){setSync('Guardado en este dispositivo');return}
  col=db.collection('data/users/'+uid);
  setSync('Sincronizando…');
  let first=true;const to=setTimeout(()=>setSync('Sin conexión a la nube: se guarda en este navegador'),10000);
  col.onSnapshot(snap=>{
   if(!snap.metadata.fromCache)clearTimeout(to);
   const days={},sess={};let cfg=null;
   for(const d of snap.docs){const b=d.data()||{};if(d.id==='config')cfg=b;else if(d.id[0]==='d'&&Array.isArray(b.series)){days[d.id.slice(1)]=b.series;if(Array.isArray(b.sesiones))sess[d.id.slice(1)]=b.sesiones}}
   if(first&&!snap.metadata.fromCache){first=false;
    // primera vez en la nube: subir lo que había en este navegador
    for(const d of Object.keys(S.days))if(!days[d]&&S.days[d].length){days[d]=S.days[d];if(S.sess[d])sess[d]=S.sess[d];persistDay(d)}
    if(!cfg&&(S.ex.length||S.rest!==90||S.rut.length))persistCfg();
   }
   S.days=days;S.sess=sess;if(cfg){S.ex=Array.isArray(cfg.ejercicios)?cfg.ejercicios.filter(x=>typeof x==='string'):S.ex;if(typeof cfg.descanso==='number')S.rest=cfg.descanso;if(Array.isArray(cfg.rutina))S.rut=cleanRut(cfg.rutina)}
   keepLocal();renderAll();
   if(!snap.metadata.fromCache)setSync('Guardado en tu cuenta ✓');
  },e=>{clearTimeout(to);setSync('Guardado en este dispositivo')});
 }catch(e){setSync('Guardado en este dispositivo')}
})();
}
