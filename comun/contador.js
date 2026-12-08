// Mi Chinchorro — contador anónimo de jugadores (08/12/2026)
// Cada aparato suma 1 una vez al día (y una vez en total), separando Telegram («tg») y navegador o app instalada («web»).
// No se guarda ningún nombre ni dato personal: solo números en Firestore, colección `contador`
// (documentos `d-AAAA-MM-DD` por día y `total`). Necesita las reglas de Firestore que permiten sumar de uno en uno.
// Se ve en Récords (🎯 Jugadores). Sin internet no hace nada y nunca impide jugar.
(function () {
  const CFG_C = {
    apiKey: "AIzaSyDoIPykr9tW7qSAVVniWAGuhnxCzm3-oak",
    authDomain: "michinchorro.firebaseapp.com",
    projectId: "michinchorro",
    appId: "1:167915556831:web:1e55307f16f38d15677e6a"
  };
  const B_C = 'https://www.gstatic.com/firebasejs/13.4.0/';
  const dia = (d = new Date()) => d.toLocaleDateString('sv');            // AAAA-MM-DD en la hora del móvil
  const lado = () => (typeof EN_TELEGRAM !== 'undefined' && EN_TELEGRAM) ? 'tg' : 'web';
  let base = null;
  function cargarC() {
    if (!base) base = (async () => {
      const [app, fs] = await Promise.all([import(B_C + 'firebase-app.js'), import(B_C + 'firebase-firestore.js')]);
      const a = app.getApps().find(x => x.name === 'contador') || app.initializeApp(CFG_C, 'contador');
      return { fs, db: fs.getFirestore(a) };
    })();
    base.catch(() => { base = null; });
    return base;
  }
  async function sumar(id) {
    const { fs, db } = await cargarC();
    await fs.setDoc(fs.doc(db, 'contador', id), { [lado()]: fs.increment(1) }, { merge: true });
  }
  async function contar() {
    if (!/(^|\.)quinigrama\.github\.io$/.test(location.hostname) && !window.__contadorPrueba) return;   // no contar pruebas en local
    const hoy = dia();
    try {
      if (LS.get('mc-contado', '') !== hoy) { await sumar('d-' + hoy); LS.set('mc-contado', hoy); }
      if (!LS.get('mc-contado-total', false)) { await sumar('total'); LS.set('mc-contado-total', true); }
    } catch (e) { /* sin internet o sin reglas: se intenta otro día */ }
  }
  // Lectura para Récords: hoy, últimos 7 días (suma de jugadores de cada día) y total de aparatos distintos
  async function leer() {
    const { fs, db } = await cargarC();
    const ids = []; for (let k = 0; k < 7; k++) { const d = new Date(); d.setDate(d.getDate() - k); ids.push('d-' + dia(d)); }
    const docs = await Promise.all(ids.concat('total').map(id => fs.getDoc(fs.doc(db, 'contador', id)).then(s => s.exists() ? s.data() : {})));
    const s = o => ({ tg: o.tg || 0, web: o.web || 0 });
    const semana = docs.slice(0, 7).reduce((t, o) => ({ tg: t.tg + (o.tg || 0), web: t.web + (o.web || 0) }), { tg: 0, web: 0 });
    return { hoy: s(docs[0]), semana, total: s(docs[7]) };
  }
  window.Contador = { contar, leer };
  setTimeout(contar, 4000);
})();
