// Mi Chinchorro — nube: Google y récords (parte de la interfaz)
// (troceado del antiguo index.html: se carga en el mismo orden que antes, ver index.html)

/* ---------- Nube: Google + récords (solo en la web publicada) ---------- */
// Dentro de Telegram no hay cuenta de Google (Google no deja iniciar sesión en su navegador interno): ver comun/telegram.js.
// Con el portero (PORTERO) se entra con la cuenta de Telegram, que se puede unir a la de Google.
const NUBE_OK = (!EN_TELEGRAM || !!PORTERO) && (/(^|\.)quinigrama\.github\.io$/.test(location.hostname) || location.hostname === 'localhost' || window.__nubePrueba);
function datosNube() {
  const e = EST;
  return { nombre: (PREF.nombre || 'Sin nombre').slice(0, 24), avatar: miAvatar(),
    estad: Object.assign({}, e, { saldoNeto: Math.round((CART.saldo - SALDO0) * 100) / 100, jugadasC: CART.jugadas, ganadasC: CART.ganadas }),
    reinicios: LS.get('mc-reinicios', {}) };
}
window.datosNube = datosNube;
function subirNube() { try { if (window.Nube && window.Nube.usuario) window.Nube.subir().catch(() => {}); } catch (e) {} }
function pintarNube() {
  const caja = $('nubeCaja'); if (!caja) return;
  caja.classList.toggle('oculto', !NUBE_OK);
  const u = window.Nube && window.Nube.usuario;
  $('bEntrar').classList.toggle('oculto', !!u || EN_TELEGRAM);
  $('bRecords').classList.toggle('oculto', !u);
  $('bOnline').classList.toggle('oculto', !u);
  const enlace = (id, t) => `<a href="#" id="${id}" style="color:var(--oro)">${t}</a>`;
  if (EN_TELEGRAM) {
    const unido = LS.get('mc-tg-unido', '0') === '1' || LS.get('mc-tg-unido', 0) === 1;
    $('nubeQuien').innerHTML = !u ? (tgFallo ? 'No se pudo conectar con tu cuenta de Telegram 📵 · ' + enlace('bTgReintentar', 'reintentar') + (tgError ? `<br><small style="opacity:.7">${esc(tgError)}</small>` : '') : 'Conectando con tu cuenta de Telegram… ⏳')
      : unido ? `Con tu cuenta de Telegram, unida a tu cuenta de Google ✅ · ${enlace('bTgDesunir', 'separar')}`
      : `Con tu cuenta de Telegram · ${enlace('bTgUnir', '🔗 unir con mi cuenta de Google')}`;
  } else {
    $('nubeQuien').innerHTML = u ? `Sesión iniciada: ${esc(u.displayName || u.email || PREF.nombre || '')} · ${PORTERO ? enlace('bTgCodigo', '📲 usar también en Telegram') + ' · ' : ''}${enlace('bSalirNube', 'salir')}` : '';
  }
  const s = $('bSalirNube'); if (s) s.onclick = ev => { ev.preventDefault(); window.Nube.salir().then(pintarNube); };
  const c = $('bTgCodigo'); if (c) c.onclick = ev => { ev.preventDefault(); mostrarCodigoTelegram(); };
  const un = $('bTgUnir'); if (un) un.onclick = ev => { ev.preventDefault(); pedirCodigoTelegram(); };
  const de = $('bTgDesunir'); if (de) de.onclick = ev => { ev.preventDefault(); separarTelegram(); };
  const re = $('bTgReintentar'); if (re) re.onclick = ev => { ev.preventDefault(); entrarConTelegram(); };
}
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
window.addEventListener('nube', () => {
  const u = window.Nube && window.Nube.usuario;
  if (u && u.photoURL && PREF.fotoGoogle !== u.photoURL) { PREF.fotoGoogle = u.photoURL; LS.set('mc-ajustes2', PREF); }
  pintarNube(); if (!$('records').classList.contains('oculto')) pintarRecords();
  if (INVITA && !ONLINE) atenderInvitacion(); else if (u) volverSolo(); });
$('bEntrar').onclick = async () => {
  if (!window.Nube) return aviso('Sin conexión ahora mismo 📵');
  try {
    aviso('Abriendo Google…'); await window.Nube.entrar(); try { localStorage.setItem('mc-nube', '1'); } catch (e) {}
    const u = window.Nube.usuario || {};
    if (u.photoURL) { PREF.fotoGoogle = u.photoURL; if (!PREF.avatar || /^letra:/.test(PREF.avatar)) PREF.avatar = 'google'; LS.set('mc-ajustes2', PREF); }
    pintarNube(); pintarInicio(); subirNube(); recCache = null;
    aviso(PREF.avatar === 'google' ? '¡Dentro! ☁️ Ya tienes tu foto de Google y puedes ver los récords' : '¡Dentro! ☁️ Ya puedes ver los récords (tu foto de Google está en ⚙️ Perfil)');
  }
  catch (e) { aviso(/popup/i.test(e && e.code || '') ? 'Se cerró la ventana de Google' : 'No se pudo entrar. ¿Hay internet?'); }
};
/* ---------- Telegram: cuenta propia y unión con Google (fases 2 y 3, 14/12/2026) ---------- */
let tgFallo = false, tgError = '';
async function entrarConTelegram() {
  if (!EN_TELEGRAM || !PORTERO || !window.Nube) return;
  tgFallo = false; pintarNube();
  try { await window.Nube.entrarTelegram(); recCache = null; subirNube(); }
  catch (e) { tgFallo = true; tgError = String(e && e.message || e).slice(0, 160); console.warn('telegram', e); }
  pintarNube();
}
async function mostrarCodigoTelegram() {
  let c;
  try { aviso('Preparando el código… ⏳'); c = await window.Nube.codigoVincular(); }
  catch (e) { return aviso(/permission|insufficient/i.test((e && (e.code || e.message)) || '') ? 'No se pudo crear el código: falta la regla «vinculos» en Firestore 🔐' : 'No se pudo crear el código. ¿Hay internet? 📵 (' + ((e && (e.code || e.message)) || '') + ')'); }
  ventana(`<h2>📲 Usar tu cuenta en Telegram</h2>
    <div class="sub">1. Abre Mi Chinchorro dentro de Telegram (<b>@MiChinchorroBot</b>).<br>2. En el inicio, toca <b>«🔗 unir con mi cuenta de Google»</b>.<br>3. Escribe este código:</div>
    <div style="font-size:2.4em;font-weight:800;letter-spacing:.18em;text-align:center;margin:14px 0;color:var(--oro)">${c}</div>
    <div class="nota">Vale 5 minutos y una sola vez. Después, en Telegram tendrás el mismo monedero, estadísticas, récords y mesas que aquí.</div>`,
    [{ t: 'Hecho 👍' }]);
}
function pedirCodigoTelegram() {
  ventana(`<h2>🔗 Unir con tu cuenta de Google</h2>
    <div class="sub">En el navegador, con tu cuenta de Google, toca <b>«📲 usar también en Telegram»</b> en el inicio. Te saldrá un código: escríbelo aquí.</div>
    <input id="tgCodigo" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="ABC123"
      style="font-size:1.8em;letter-spacing:.2em;text-align:center;width:100%;margin:12px 0;padding:8px;border-radius:12px;border:2px solid var(--oro);text-transform:uppercase">
    <div class="nota">Lo que hayas jugado en Telegram se suma a tu cuenta de Google.</div>`,
    [{ t: 'Unir ✅', f: async () => {
      const c = ($('tgCodigo') && $('tgCodigo').value || '').trim();
      try { aviso('Uniendo… ⏳'); await window.Nube.vincularTelegram(c); recCache = null; subirNube(); aviso('¡Unidas! ✅ Ahora es tu misma cuenta que en el navegador'); }
      catch (e) { aviso(/caducado/i.test(e.message) ? 'Ese código ha caducado: pide otro ⏱️' : /existe|código/i.test(e.message) ? 'Ese código no es correcto 🤔' : 'No se pudo unir. ¿Hay internet? 📵'); }
      pintarNube();
    } }, { t: 'Cancelar', clase: 'no' }]);
  setTimeout(() => { const i = $('tgCodigo'); if (i) i.focus(); }, 100);
}
function separarTelegram() {
  ventana(`<h2>¿Separar Telegram de tu Google?</h2><div class="sub">En Telegram volverás a tu cuenta propia de Telegram. Lo de tu cuenta de Google no se borra. Puedes volver a unirlas cuando quieras.</div>`,
    [{ t: 'Separar', f: async () => { try { await window.Nube.desvincularTelegram(); recCache = null; aviso('Separadas 👍'); } catch (e) { aviso('No se pudo. ¿Hay internet? 📵'); } pintarNube(); } },
     { t: 'Cancelar', clase: 'no' }]);
}
if (EN_TELEGRAM && PORTERO) setTimeout(() => entrarConTelegram(), 300);
$('bRecords').onclick = () => ir('records');
let recOrden = 'ganadas', recCache = null;
const REC_TABS = [['ganadas', '🏆 Ganadas'], ['pct', '% Victorias'], ['chinchones', '🎉 Chinchón'], ['menos10', '✨ −10'], ['rayas', '✏️ Rayas']];
function avatarSeguro(k) { return (typeof k === 'string' && (PERSONAJES[k] || FOTO_OK.test(k) || /^letra:[^:<>"]{1,2}:#[0-9a-f]{6}$/i.test(k))) ? k : 'letra:?:#888888'; }
async function pintarRecords() {
  $('recTabs').innerHTML = REC_TABS.map(([k, l]) => `<button data-rec="${k}" aria-pressed="${recOrden === k}">${l}</button>`).join('');
  $('recTabs').querySelectorAll('button').forEach(b => b.onclick = () => { recOrden = b.dataset.rec; pintarRecords(); });
  const lista = $('recLista');
  if (!window.Nube || !window.Nube.usuario) { lista.innerHTML = '<div class="grupo">Entra con Google desde el inicio para ver los récords.</div>'; return; }
  if (!recCache) lista.innerHTML = '<div class="grupo">Cargando récords… ⏳</div>';
  try {
    if (!recCache || Date.now() - recCache.t > 30000) { await window.Nube.subir().catch(() => {}); recCache = { t: Date.now(), datos: await window.Nube.records() }; }
  } catch (e) { lista.innerHTML = '<div class="grupo">No se pudieron cargar los récords. ¿Hay internet? 📵</div>'; return; }
  const yo = window.Nube.usuario.uid;
  const filas = recCache.datos.filter(d => d.estad && d.estad.partidas > 0).map(d => {
    const e = d.estad; return { id: d.id, nombre: d.nombre, avatar: avatarSeguro(d.avatar), e, pct: e.partidas ? Math.round(100 * e.ganadas / e.partidas) : 0 };
  });
  const val = f => recOrden === 'pct' ? f.pct : (f.e[recOrden] || 0);
  const asc = recOrden === 'rayas';
  filas.sort((a, b) => asc ? (val(a) / Math.max(1, a.e.partidas)) - (val(b) / Math.max(1, b.e.partidas)) : val(b) - val(a) || b.e.partidas - a.e.partidas);
  if (!filas.length) { lista.innerHTML = '<div class="grupo">Todavía no hay récords. ¡Juega una partida y serás la primera! 🥇</div>'; return; }
  // liga global: todas las personas juntas frente a cada nivel de bots
  const g = {}; let gente = 0;
  for (const d of recCache.datos) {
    const e = d.estad || {}; if (!e.lg_yo_m) continue; gente++;
    for (const c of LIGA_C) {
      g[`lg_yo_${c}`] = (g[`lg_yo_${c}`] || 0) + (e[`lg_yo_${c}`] || 0);
      for (const L of ['n5', 'n4', 'n3', 'n2', 'n1', 'n0']) g[`lg_${L}_${c}`] = (g[`lg_${L}_${c}`] || 0) + (e[`lgx_${L}_${c}`] || 0);
    }
  }
  const ligaGlobal = gente ? `<div class="grupo"><h3>🌍 Liga global de niveles</h3>${pintarLiga(g, { yo: `🙋 Personas (${gente})` })}</div>` : '';
  const medalla = k => ['🥇', '🥈', '🥉'][k] || (k + 1) + '.';
  const etiqueta = f => recOrden === 'pct' ? f.pct + ' %' : recOrden === 'rayas' ? `${media(f.e.rayas, f.e.partidas)} por partida` : val(f);
  // 🎯 Jugadores: contador anónimo (comun/contador.js)
  let jug = '';
  try {
    const c = await window.Contador.leer(), n = o => o.tg + o.web;
    jug = `<div class="grupo"><h3>🎯 Jugadores</h3><div>Hoy: <b>${n(c.hoy)}</b> · Últimos 7 días: <b>${n(c.semana)}</b> · Desde el principio: <b>${n(c.total)}</b></div>
      <div class="nota">De ellos, desde Telegram: hoy ${c.hoy.tg}, en 7 días ${c.semana.tg}, en total ${c.total.tg}. Cada móvil cuenta una vez al día; «7 días» suma los de cada día.</div></div>`;
  } catch (e) {}
  // La liga global va debajo de los jugadores (09/12/2026): arriba lo que interesa a todos, abajo los datos para afinar los niveles
  lista.innerHTML = jug + filas.slice(0, 50).map((f, k) => `<div class="recfila ${f.id === yo ? 'mia' : ''}">
      <span class="pos">${medalla(k)}</span><span class="avatar">${conInicial(f.nombre, () => avatarSVG(f.avatar))}</span>
      <span class="rnom">${esc(f.nombre || 'Sin nombre')}<small>${f.e.partidas} partidas · ${f.e.ganadas} ganadas</small></span>
      <b class="rval">${etiqueta(f)}</b></div>`).join('')
    + (asc ? '<div class="nota">En rayas gana quien menos paga por partida 😉</div>' : '')
    + (ligaGlobal ? '<div style="height:14px"></div>' + ligaGlobal : '');
}
pintarNube();

ir('inicio');
setTimeout(volverSolo, 400);
// Funciona sin internet una vez instalada
if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} }
