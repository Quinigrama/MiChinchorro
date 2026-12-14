// Mi Chinchorro — dentro de Telegram (Mini App), fase 1 (08/12/2026)
// Telegram abre la web con los datos de arranque en la dirección (#tgWebAppData=…). Si vienen, estamos dentro de Telegram:
//  - Google no deja iniciar sesión en el navegador interno de Telegram (error 403 disallowed_useragent),
//    así que se juega sin cuenta: se esconden «Entrar con Google», récords de todos y mesas online (NUBE_OK en nube-ui.js).
//  - Se avisa de que, para jugar online, hay que abrir la app en el navegador.
//  - Se carga el SDK de Telegram solo aquí (fuera de Telegram no se descarga nada) para ocupar toda la pantalla
//    y que al arrastrar cartas hacia abajo no se cierre la app.
// Fases 2 y 3 (14/12/2026): con el «portero» (Cloudflare Worker, ver herramientas/portero.js) se entra con la cuenta de Telegram
// y se puede unir a la cuenta de Google con un código. Si PORTERO está vacío, todo sigue como en la fase 1.
// Dirección del portero en Cloudflare (se rellena al crearlo; vacío = sin cuenta dentro de Telegram)
const PORTERO = 'https://michinchorro-portero.quinigrama.workers.dev';
const EN_TELEGRAM = (() => {
  try {
    if (/tgWebApp(Data|Platform|Version)=/.test(location.hash + location.search)) { sessionStorage.setItem('mc-telegram', '1'); return true; }
    return sessionStorage.getItem('mc-telegram') === '1';
  } catch (e) { return /tgWebApp/.test(location.hash); }
})();
if (EN_TELEGRAM) {
  document.documentElement.classList.add('en-telegram');
  const s = document.createElement('script');
  s.src = 'https://telegram.org/js/telegram-web-app.js';
  s.onload = () => {
    const tg = window.Telegram && Telegram.WebApp; if (!tg) return;
    try { tg.ready(); tg.expand(); } catch (e) {}
    try { if (tg.disableVerticalSwipes) tg.disableVerticalSwipes(); } catch (e) {}   // arrastrar cartas sin cerrar la app
    try { tg.setHeaderColor('#174a2e'); tg.setBackgroundColor('#174a2e'); } catch (e) {}
    // en la bienvenida, el nombre de Telegram ya escrito (se puede cambiar)
    try {
      const nom = tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.first_name;
      const poner = () => { const i = document.getElementById('perfNombre'); if (nom && i && !i.value) i.value = nom; };
      poner(); new MutationObserver(poner).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  };
  document.head.appendChild(s);
  // Aviso en el inicio, donde iría «Jugar online / Entrar con Google»
  if (!PORTERO) document.addEventListener('DOMContentLoaded', () => {
    const caja = document.getElementById('nubeCaja'); if (!caja) return;
    const n = document.createElement('div');
    n.className = 'pie'; n.id = 'avisoTelegram'; n.style.cssText = 'max-width:340px;margin:4px auto 0;line-height:1.35';
    n.innerHTML = 'Desde Telegram se juega sin cuenta. Para <b>jugar online</b> y ver los <b>récords de todos</b>, ' +
      '<a href="#" id="abrirFuera" style="color:#f3c44f;font-weight:700">abre Mi Chinchorro en el navegador</a> y entra con Google.';
    caja.after(n);
    document.getElementById('abrirFuera').onclick = e => {
      e.preventDefault();
      const url = location.origin + location.pathname;
      const tg = window.Telegram && Telegram.WebApp;
      if (tg && tg.openLink) tg.openLink(url); else window.open(url, '_blank');
    };
  });
}
