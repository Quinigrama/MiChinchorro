// Mi Chinchorro: guarda la app para jugar sin internet
// Ojo: las cachés son comunes a todo quinigrama.github.io (MisNaipes, otros juegos…):
// este service worker solo crea y borra las suyas (las que empiezan por PREFIJO).
const PREFIJO = 'michinchorro-';
const CACHE = PREFIJO + 'v102';
const ARCHIVOS = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'comun/estilo.css', 'comun/telegram.js', 'sonidos/carta1.mp3', 'sonidos/carta2.mp3', 'sonidos/carta3.mp3', 'sonidos/carta4.mp3', 'sonidos/carta5.mp3', 'sonidos/carta6.mp3', 'sonidos/carta7.mp3', 'sonidos/carta8.mp3', 'sonidos/carta9.mp3', 'sonidos/carta10.mp3', 'sonidos/descarte1.mp3', 'sonidos/descarte2.mp3', 'sonidos/descarte3.mp3', 'sonidos/descarte4.mp3', 'sonidos/mezcla1.mp3', 'sonidos/mezcla2.mp3', 'sonidos/mezcla3.mp3', 'sonidos/mezcla4.mp3', 'sonidos/mezcla5.mp3', 'sonidos/mano1.mp3', 'sonidos/mano2.mp3', 'sonidos/mano3.mp3', 'sonidos/cuadrar1.mp3', 'sonidos/abanico1.mp3', 'sonidos/abanico2.mp3', 'sonidos/golpe1.mp3', 'sonidos/golpe2.mp3', 'sonidos/moneda1.mp3', 'sonidos/moneda2.mp3', 'sonidos/moneda3.mp3', 'sonidos/punado1.mp3', 'sonidos/punado2.mp3', 'comun/contador.js', 'chinchon/ajustes.js', 'chinchon/hilo.js', 'chinchon/reloj.js', 'chinchon/ia-worker.js', 'chinchon/bots.js', 'chinchon/mesa.js', 'chinchon/partida.js', 'chinchon/reglas.js', 'comun/animaciones.js', 'comun/avatares.js', 'comun/comentarios.js', 'comun/estadisticas.js', 'comun/ias.js', 'comun/interfaz.js', 'comun/mesas-online.js', 'comun/mis-mesas.js', 'comun/nube-ui.js', 'comun/nube.js', 'comun/radio.js', 'comun/sonido.js',
  'naipes-grabado/comodin.webp', 'naipes-grabado/01b.webp', 'naipes-grabado/01c.webp', 'naipes-grabado/01e.webp', 'naipes-grabado/01o.webp', 'naipes-grabado/02b.webp', 'naipes-grabado/02c.webp', 'naipes-grabado/02e.webp', 'naipes-grabado/02o.webp', 'naipes-grabado/03b.webp', 'naipes-grabado/03c.webp', 'naipes-grabado/03e.webp', 'naipes-grabado/03o.webp', 'naipes-grabado/04b.webp', 'naipes-grabado/04c.webp', 'naipes-grabado/04e.webp', 'naipes-grabado/04o.webp', 'naipes-grabado/05b.webp', 'naipes-grabado/05c.webp', 'naipes-grabado/05e.webp', 'naipes-grabado/05o.webp', 'naipes-grabado/06b.webp', 'naipes-grabado/06c.webp', 'naipes-grabado/06e.webp', 'naipes-grabado/06o.webp', 'naipes-grabado/07b.webp', 'naipes-grabado/07c.webp', 'naipes-grabado/07e.webp', 'naipes-grabado/07o.webp', 'naipes-grabado/08b.webp', 'naipes-grabado/08c.webp', 'naipes-grabado/08e.webp', 'naipes-grabado/08o.webp', 'naipes-grabado/09b.webp', 'naipes-grabado/09c.webp', 'naipes-grabado/09e.webp', 'naipes-grabado/09o.webp', 'naipes-grabado/10b.webp', 'naipes-grabado/10c.webp', 'naipes-grabado/10e.webp', 'naipes-grabado/10o.webp', 'naipes-grabado/11b.webp', 'naipes-grabado/11c.webp', 'naipes-grabado/11e.webp', 'naipes-grabado/11o.webp', 'naipes-grabado/12b.webp', 'naipes-grabado/12c.webp', 'naipes-grabado/12e.webp', 'naipes-grabado/12o.webp',
  'naipes-castellana/01o.svg', 'naipes-castellana/01c.svg', 'naipes-castellana/01b.svg', 'naipes-castellana/01e.svg', 'naipes-castellana/02o.svg', 'naipes-castellana/02c.svg', 'naipes-castellana/02b.svg', 'naipes-castellana/02e.svg', 'naipes-castellana/03o.svg', 'naipes-castellana/03c.svg', 'naipes-castellana/03b.svg', 'naipes-castellana/03e.svg', 'naipes-castellana/04o.svg', 'naipes-castellana/04c.svg', 'naipes-castellana/04b.svg', 'naipes-castellana/04e.svg', 'naipes-castellana/05o.svg', 'naipes-castellana/05c.svg', 'naipes-castellana/05b.svg', 'naipes-castellana/05e.svg', 'naipes-castellana/06o.svg', 'naipes-castellana/06c.svg', 'naipes-castellana/06b.svg', 'naipes-castellana/06e.svg', 'naipes-castellana/07o.svg', 'naipes-castellana/07c.svg', 'naipes-castellana/07b.svg', 'naipes-castellana/07e.svg', 'naipes-castellana/08o.svg', 'naipes-castellana/08c.svg', 'naipes-castellana/08b.svg', 'naipes-castellana/08e.svg', 'naipes-castellana/09o.svg', 'naipes-castellana/09c.svg', 'naipes-castellana/09b.svg', 'naipes-castellana/09e.svg', 'naipes-castellana/10o.svg', 'naipes-castellana/10c.svg', 'naipes-castellana/10b.svg', 'naipes-castellana/10e.svg', 'naipes-castellana/11o.svg', 'naipes-castellana/11c.svg', 'naipes-castellana/11b.svg', 'naipes-castellana/11e.svg', 'naipes-castellana/12o.svg', 'naipes-castellana/12c.svg', 'naipes-castellana/12b.svg', 'naipes-castellana/12e.svg', 'naipes-castellana/comodin.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIJO) && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Primero la red (para recibir mejoras); si no hay conexión, lo guardado
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // solo lo de la propia web: Google/Firebase van siempre por internet
  if (new URL(e.request.url).origin !== location.origin) return;
  // cache: 'no-cache' = preguntar siempre a GitHub si hay versión nueva (si no la hay, contesta «sin cambios» en un momento)
  // Si GitHub falla (error 5xx, como la página del unicornio), se usa lo guardado en el móvil en vez de mostrar el error (09/12/2026)
  // Imágenes de cartas, sonidos y dibujos: casi nunca cambian. Se sirven al momento desde el móvil
  // (antes se preguntaba a GitHub por cada carta y, con mala cobertura, alguna tardaba en salir) (10/12/2026).
  // Si cambian, se renuevan al subir la versión de la caché (las cachés viejas se borran al activar).
  if (/\.(webp|png|jpg|jpeg|svg|mp3|ogg)$/i.test(new URL(e.request.url).pathname)) {
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(g => g || fetch(e.request).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
      return r;
    })));
    return;
  }
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(async r => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); return r; }
    if (r.status >= 500) { const g = await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await caches.match('index.html')); if (g) return g; }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
