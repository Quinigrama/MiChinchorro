// Mi Chinchorro — «portero» para Telegram (Cloudflare Worker)
// © 2026 Roberto · Quinigrama. Todos los derechos reservados.
//
// Qué hace:
//  1. /entrar      → comprueba que los datos que manda Telegram son auténticos (firma con el token del bot)
//                    y devuelve un pase de Firebase (custom token) para ese usuario de Telegram.
//                    Si ese Telegram está vinculado a una cuenta de Google, el pase es el de esa cuenta.
//  2. /vincular    → con un código de 6 caracteres creado desde la app con Google, une ese Telegram a esa cuenta.
//  3. /desvincular → deshace la unión (ese Telegram vuelve a su cuenta propia de Telegram).
//
// Secretos (Cloudflare → el Worker → Settings → Variables and Secrets, tipo «Secret»):
//   BOT_TOKEN    → el token de @MiChinchorroBot (BotFather)
//   FIREBASE_SA  → el archivo JSON entero de la cuenta de servicio de Firebase
// NUNCA se ponen en GitHub ni en el chat.
//
// Comandos del bot (14/12/2026): abrir UNA vez https://<este-worker>/instalar en el navegador.
// Eso le dice a Telegram que mande aquí los mensajes del chat del bot (/telegram) y pone la lista de comandos.

const PROYECTO = 'michinchorro';
const ORIGENES = ['https://quinigrama.github.io', 'http://localhost:8765'];
const MAX_EDAD_TELEGRAM = 24 * 3600;   // los datos de Telegram valen 24 h
const MAX_EDAD_CODIGO = 5 * 60;        // el código de vincular vale 5 minutos

export default {
  async fetch(req, env) {
    const origen = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ORIGENES.includes(origen) ? origen : ORIGENES[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin'
    };
    const responder = (datos, estado = 200) => new Response(JSON.stringify(datos), { status: estado, headers: Object.assign({ 'Content-Type': 'application/json' }, cors) });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const ruta = new URL(req.url).pathname;
    if (req.method === 'GET' && ruta === '/') return responder({ ok: true, portero: 'Mi Chinchorro' });
    // ---- El bot contesta en el chat (/start, /help, /reglas) ----
    if (ruta === '/telegram') return mensajeBot(req, env);
    if (req.method === 'GET' && ruta === '/instalar') return responder(await instalarBot(new URL(req.url).origin, env));
    if (req.method !== 'POST') return responder({ error: 'método' }, 405);
    try {
      const cuerpo = await req.json();
      const tg = await comprobarTelegram(cuerpo.initData || '', env.BOT_TOKEN);
      if (!tg) return responder({ error: 'Telegram no válido' }, 401);
      const sa = JSON.parse(env.FIREBASE_SA);
      const fs = new Firestore(sa);
      const tgId = String(tg.id);

      if (ruta === '/entrar') {
        const enlace = await fs.leer(`telegram/${tgId}`);
        const uid = enlace && enlace.campos.uid ? enlace.campos.uid : `tg_${tgId}`;
        return responder({ token: await paseFirebase(sa, uid), uid, vinculado: !!enlace });
      }

      if (ruta === '/vincular') {
        const codigo = String(cuerpo.codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (!/^[A-Z0-9]{6}$/.test(codigo)) return responder({ error: 'código' }, 400);
        const v = await fs.leer(`vinculos/${codigo}`);
        if (!v || !v.campos.uid) return responder({ error: 'Ese código no existe' }, 404);
        await fs.borrar(`vinculos/${codigo}`);   // un solo uso
        if ((Date.now() - Date.parse(v.creado)) / 1000 > MAX_EDAD_CODIGO) return responder({ error: 'El código ha caducado' }, 410);
        const uid = v.campos.uid;
        await fs.escribir(`telegram/${tgId}`, { uid, cuando: new Date().toISOString(), nombre: (tg.first_name || '').slice(0, 40) });
        return responder({ token: await paseFirebase(sa, uid), uid, vinculado: true });
      }

      if (ruta === '/desvincular') {
        await fs.borrar(`telegram/${tgId}`);
        const uid = `tg_${tgId}`;
        return responder({ token: await paseFirebase(sa, uid), uid, vinculado: false });
      }

      return responder({ error: 'ruta' }, 404);
    } catch (e) {
      return responder({ error: 'fallo', detalle: String(e && e.message || e).slice(0, 200) }, 500);
    }
  }
};

/* ---------- Telegram: comprobar la firma de initData ----------
   https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app */
async function comprobarTelegram(initData, botToken) {
  if (!initData || !botToken) return null;
  const p = new URLSearchParams(initData);
  const hash = p.get('hash'); if (!hash) return null;
  p.delete('hash');
  const texto = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secreto = await hmac(new TextEncoder().encode('WebAppData'), botToken);
  const firma = hex(await hmac(secreto, texto));
  if (!igual(firma, hash)) return null;
  const fecha = Number(p.get('auth_date') || 0);
  if (!fecha || Date.now() / 1000 - fecha > MAX_EDAD_TELEGRAM) return null;
  try { const u = JSON.parse(p.get('user') || 'null'); return u && u.id ? u : null; } catch (e) { return null; }
}
async function hmac(clave, texto) {
  const k = await crypto.subtle.importKey('raw', clave, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(texto)));
}
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
function igual(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

/* ---------- Firmar con la clave de la cuenta de servicio (RS256) ---------- */
const b64url = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlTexto = t => b64url(new TextEncoder().encode(t));
let claveCache = null;
async function claveRSA(pem) {
  if (claveCache && claveCache.pem === pem) return claveCache.k;
  const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), c => c.charCodeAt(0));
  const k = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  claveCache = { pem, k }; return k;
}
async function jwt(sa, datos) {
  const cab = b64urlTexto(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: sa.private_key_id }));
  const cuerpo = b64urlTexto(JSON.stringify(datos));
  const firma = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', await claveRSA(sa.private_key), new TextEncoder().encode(`${cab}.${cuerpo}`));
  return `${cab}.${cuerpo}.${b64url(firma)}`;
}
// Pase de Firebase (custom token): la app lo usa con signInWithCustomToken
async function paseFirebase(sa, uid) {
  const ahora = Math.floor(Date.now() / 1000);
  return jwt(sa, {
    iss: sa.client_email, sub: sa.client_email,
    aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
    iat: ahora, exp: ahora + 3600, uid
  });
}

/* ---------- Firestore por REST, con permiso de administrador (no pasa por las reglas) ---------- */
class Firestore {
  constructor(sa) { this.sa = sa; this.base = `https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents/`; }
  async token() {
    if (this.t && this.t.hasta > Date.now()) return this.t.valor;
    const ahora = Math.floor(Date.now() / 1000);
    const firmado = await jwt(this.sa, { iss: this.sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: ahora, exp: ahora + 3600 });
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${firmado}` });
    const d = await r.json(); if (!d.access_token) throw new Error('token Google: ' + JSON.stringify(d).slice(0, 120));
    this.t = { valor: d.access_token, hasta: Date.now() + 50 * 60 * 1000 };
    return d.access_token;
  }
  async llamar(ruta, opciones = {}) {
    const r = await fetch(this.base + ruta, Object.assign({}, opciones, { headers: Object.assign({ Authorization: 'Bearer ' + await this.token(), 'Content-Type': 'application/json' }, opciones.headers || {}) }));
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`Firestore ${r.status}: ${(await r.text()).slice(0, 120)}`);
    return r.status === 204 ? {} : r.json();
  }
  async leer(ruta) {
    const d = await this.llamar(ruta); if (!d || !d.fields) return null;
    const campos = {}; for (const [k, v] of Object.entries(d.fields)) campos[k] = v.stringValue ?? v.integerValue ?? v.timestampValue ?? v.booleanValue ?? null;
    return { campos, creado: d.createTime };   // createTime lo pone Firestore: no se puede falsear
  }
  async escribir(ruta, datos) {
    const fields = {}; for (const [k, v] of Object.entries(datos)) fields[k] = { stringValue: String(v) };
    return this.llamar(ruta, { method: 'PATCH', body: JSON.stringify({ fields }) });
  }
  async borrar(ruta) { return this.llamar(ruta, { method: 'DELETE' }); }
}

/* ---------- El bot en el chat: /start, /help, /ayuda, /reglas ---------- */
const APP = 'https://quinigrama.github.io/MiChinchorro/';
const BOTON_JUGAR = { inline_keyboard: [[{ text: '🃏 Jugar', web_app: { url: APP } }]] };
const TEXTO_INICIO = `🃏 <b>¡Hola! Soy Mi Chinchorro</b>, el chinchón de toda la vida con baraja española.

• Juega contra la máquina (4 niveles, de Fácil a Experta).
• O juega online con la familia con un código de mesa.
• Gratis y sin anuncios. El dinero es de mentira 😉

Pulsa <b>🃏 Jugar</b> para empezar.
Para ver las reglas: /reglas`;
const TEXTO_REGLAS = `📖 <b>Cómo se juega al chinchón</b>

🂠 Cada uno tiene <b>7 cartas</b>. En tu turno <b>coges una</b> (del mazo o la de arriba del montón) y <b>tiras una</b>.

🔗 Hay que <b>ligar</b> las cartas:
• <b>tres o cuatro iguales</b> (tres sietes), o
• <b>escalera</b> de tres o más del mismo palo (4, 5 y 6 de copas).

✋ Cuando casi todo está ligado puedes <b>cerrar</b>: toca dos veces la carta que quieres tirar (se pone boca abajo) y arrástrala al montón.

➕ Las cartas que no estén ligadas <b>suman puntos</b>. Quien pasa de <b>100</b> se apunta una <b>raya</b> (0,20 €) y se reengancha con los puntos de quien más tiene.

⭐ Si cierras con todo ligado te quitas <b>10 puntos</b>. Y si haces <b>chinchón</b> (siete seguidas del mismo palo) <b>ganas la partida</b>.

🏆 La partida acaba cuando solo queda una persona por debajo de 100: gana y se lleva todas las rayas 💰.

💡 Las cartas ligadas llevan una raya de color debajo. En Ajustes puedes cambiar las reglas a tu gusto.`;

const secretoWebhook = async env => hex(await hmac(new TextEncoder().encode('MiChinchorro-webhook'), env.BOT_TOKEN || '')).slice(0, 48);
const apiBot = (env, metodo, datos) => fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${metodo}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos)
}).then(r => r.json());

async function mensajeBot(req, env) {
  // solo Telegram conoce el secreto (se lo dimos en /instalar)
  if (req.method !== 'POST' || req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== await secretoWebhook(env)) return new Response('no', { status: 403 });
  try {
    const upd = await req.json(), m = upd.message;
    if (m && m.chat && m.chat.type === 'private') {
      const t = (m.text || '').trim().toLowerCase().split(/[\s@]/)[0];
      const reglas = ['/help', '/ayuda', '/reglas', 'reglas', 'ayuda'].includes(t);
      await apiBot(env, 'sendMessage', { chat_id: m.chat.id, text: reglas ? TEXTO_REGLAS : TEXTO_INICIO, parse_mode: 'HTML', reply_markup: BOTON_JUGAR });
    }
  } catch (e) {}
  return new Response('ok');   // siempre 200 para que Telegram no repita
}

async function instalarBot(origen, env) {
  const webhook = await apiBot(env, 'setWebhook', { url: origen + '/telegram', secret_token: await secretoWebhook(env), allowed_updates: ['message'], drop_pending_updates: true });
  const comandos = [
    { command: 'start', description: 'Empezar y jugar' },
    { command: 'reglas', description: 'Cómo se juega al chinchón' },
    { command: 'help', description: 'Ayuda y reglas' }
  ];
  const c1 = await apiBot(env, 'setMyCommands', { commands: comandos });
  const c2 = await apiBot(env, 'setMyCommands', { commands: comandos, language_code: 'es' });
  return { webhook: webhook.ok, comandos: c1.ok && c2.ok, detalle: webhook.description || '' };
}
