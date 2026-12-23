// La puerta: lee la llave del enlace, baja la app del almacén privado y la abre. Aquí no hay ni juegos ni claves.
const $ = id => document.getElementById(id);
// #k=<llave>: va detrás de la almohadilla para que no llegue a ningún servidor
const lee = t => { try { const l = JSON.parse(atob(t.match(/#k=([\w-]+)/)[1].replace(/-/g, '+').replace(/_/g, '/'))); return l.length === 3 && /^https:|^http:\/\/localhost/.test(l[0]) ? l : null; } catch { return null; } };
const pinta = (texto, que) => { $('di').textContent = texto; for (const x of ['via', 'f', 'otra']) $(x).hidden = x !== que; };
const pideEnlace = texto => pinta(texto, 'f');
async function entra(llave) {
  if (!('serviceWorker' in navigator) || !window.DecompressionStream) return pinta('Este navegador no puede abrir Jugada. En iPhone hace falta Safari con iOS 16.4 o más nuevo.');
  pinta('Preparando los juegos…', 'via');
  try { await navigator.serviceWorker.register('sw.js'); const r = await navigator.serviceWorker.ready; r.active.postMessage({ llave }); } catch { pinta('No se ha podido abrir. ¿Tienes conexión?', 'otra'); }
}
navigator.serviceWorker?.addEventListener('message', ({ data: d }) => {
  if (d.total) $('barra').style.width = d.van / d.total * 100 + '%';
  else if (d.hay) location.reload();
  else if (d.fallo === 'llave') pideEnlace('Este enlace no vale. Pide uno nuevo a quien te lo pasó.');
  else if (d.fallo) pinta('No se ha podido bajar todo. ¿Tienes conexión?', 'otra');
});
$('f').onsubmit = e => { e.preventDefault(); const t = $('enlace').value.trim(), l = lee(t); if (!l) return pideEnlace('Ese enlace no está completo. Cópialo entero.'); history.replaceState(null, '', t.slice(t.indexOf('#'))); entra(l); };
$('otra').onclick = () => location.reload();
const l = lee(location.hash); if (l) entra(l); else pideEnlace('Entra con el enlace que te han pasado.');
