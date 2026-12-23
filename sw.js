// Guarda la app en el móvil y la pone al día. Lo que se juega llega de un almacén privado: sin la llave del enlace no hay nada que bajar.
const LLAVE = 'jugada-llave', caja = n => 'jugada-v' + n, TIPO = { js: 'text/javascript', html: 'text/html; charset=utf-8', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const apunta = async (que, v) => (await caches.open(LLAVE)).put(que, new Response(JSON.stringify(v))), lee = async que => (await (await caches.open(LLAVE)).match(que))?.json();
const huella = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');

async function pide(cual = '') {
  const [url, publica, clave] = await lee('llave') || []; if (!url) throw Error('sin llave');
  const r = await fetch(url, { method: 'POST', signal: AbortSignal.timeout?.(20000), headers: { 'content-type': 'application/json', apikey: publica }, body: JSON.stringify({ clave, huella: cual }) });
  if (r.status === 401 || r.status === 403) throw Error('llave'); const t = r.ok && await r.json(); if (!t) throw Error('almacén ' + r.status); return t;
}
async function archivo(h) {
  const z = Uint8Array.from(atob(await pide(h)), c => c.charCodeAt(0)), b = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if (await huella(b) !== h) throw Error('a medias: ' + h); return b;
}
const pon = (c, ruta, b) => c.put(ruta, new Response(b, { headers: { 'content-type': TIPO[ruta.split('.').pop()] || 'text/plain' } }));
// la lista: número, APK mínimo y "huella ruta" por archivo; lo que va detrás de reparto.js se baja cuando hace falta
const lista = texto => { const [n, , ...l] = texto.trim().split('\n'), todo = l.map(x => [x.slice(0, 64), x.slice(65)]), i = todo.findIndex(x => x[1] === 'reparto.js') + 1; return { n: +n, base: todo.slice(0, i), sueltos: todo.slice(i) }; };

/* ---------- versiones ---------- */
let buscando = null;
const busca = avisa => buscando ||= (async () => {
  const texto = await pide(), { n, base, sueltos } = lista(texto), tengo = await lee('version') || 0, bajada = await lee('bajada') || 0; if (n <= Math.max(tengo, bajada)) return Math.max(tengo, bajada);
  const vieja = tengo && await caches.open(caja(tengo)), nueva = await caches.open(caja(n)), cola = [...base.map(x => [...x, true]), ...sueltos], total = base.length; let van = 0;
  const baja = async () => { for (let x; (x = cola.shift());) {
    const [h, ruta, hace] = x, r = vieja && await vieja.match(ruta); if (!r && !hace) continue;
    let b = r && await r.arrayBuffer(); if (!b || await huella(b) !== h) b = await archivo(h); await pon(nueva, ruta, b); if (hace) avisa?.({ van: ++van, total });
  } };
  await Promise.all([1, 2, 3, 4, 5, 6].map(baja)); await pon(nueva, 'version.txt', texto); await apunta('bajada', n); return n;
})().finally(() => { buscando = null; });
// la versión nueva se estrena al abrir la app, nunca a media partida
async function estrena() { const n = await lee('bajada') || 0, v = await lee('version') || 0; if (n > v) { await apunta('version', n); for (const k of await caches.keys()) if (k.startsWith('jugada-v') && k !== caja(n)) await caches.delete(k); sueltos = null; } return Math.max(n, v); }

/* ---------- servir ---------- */
let sueltos = null;
async function da(ruta, peticion) {
  const n = peticion.mode === 'navigate' ? await estrena() : await lee('version'); if (!n) return fetch(peticion);
  const c = await caches.open(caja(n)), r = await c.match(ruta); if (r) return r;
  if (!sueltos) { const t = await c.match('version.txt'); sueltos = new Map(t ? lista(await t.text()).sueltos.map(([h, x]) => [x, h]) : []); }
  if (!sueltos.has(ruta)) return fetch(peticion);
  try { const b = await archivo(sueltos.get(ruta)); await pon(c, ruta, b).catch(() => {}); return new Response(b, { headers: { 'content-type': 'text/javascript' } }); } catch { return Response.error(); }
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
// la página manda { llave?, tengo } y recibe { van, total } y al final { hay } o { fallo }
self.addEventListener('message', e => { const di = m => e.source?.postMessage(m); e.waitUntil((async () => {
  try { if (e.data.llave) await apunta('llave', e.data.llave); const n = await busca(di); di({ hay: n, nueva: n > (await lee('version') || 0) }); } catch (x) { di({ fallo: x.message === 'llave' || x.message === 'sin llave' ? 'llave' : 'red' }); }
})()); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL('./', self.registration.scope).pathname; if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(base)) return;
  e.respondWith(da(u.pathname.slice(base.length) || 'index.html', e.request));
});
