// La puerta: lee la llave del enlace, baja la app del almacén privado y la abre. Aquí no hay ni juegos ni claves.
const $ = id => document.getElementById(id);
// #k=<llave>: va detrás de la almohadilla para que no llegue a ningún servidor
const lee = t => { try { const l = JSON.parse(atob(t.match(/#k=([\w-]+)/)[1].replace(/-/g, '+').replace(/_/g, '/'))); return l.length === 3 && /^https:|^http:\/\/localhost/.test(l[0]) ? l : null; } catch { return null; } };
const pinta = (texto, que) => { $('di').textContent = texto; for (const x of ['via', 'f', 'otra', 'app']) $(x).hidden = x !== que; };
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
$('f').onsubmit = e => { e.preventDefault(); const t = $('enlace').value.trim(), l = lee(t); if (!l) return pideEnlace('Ese enlace no está completo. Cópialo entero.'); history.replaceState(null, '', t.slice(t.indexOf('#')) + (reto ? '&reto=' + reto[1] : '')); entra(l); };
$('otra').onclick = () => location.reload();
// #reto=<juego>.<puntos>.<quién>: un colega te reta. En Android lo abre la app; en iPhone un enlace no puede abrir el icono de la pantalla de inicio
const l = lee(location.hash), reto = /[#&]reto=([a-z0-9]{1,40}\.(\d{1,7})\.([\w%~!*.-]{0,180}))(?=&|$)/.exec(location.hash);
let quien = ''; try { quien = decodeURIComponent(reto?.[3] || '').trim().slice(0, 20); } catch {} const liga = /^liga\./.test(reto?.[1] || ''), dice = liga ? `Te invitan a una competición de Jugada. Código: ${quien}.` : `${quien || 'Un colega'} te reta: ha hecho ${reto?.[2]}.`; // reto=liga.1.CODIGO: invitación a una competición
if (l) entra(l);
else if (!reto) pideEnlace('Entra con el enlace que te han pasado.');
else if (!/Android/.test(navigator.userAgent)) pideEnlace(`${dice} Abre Jugada desde tu pantalla de inicio${liga ? ' y escríbelo en «Competir», «Tengo un código»' : ''}. Para jugar aquí, pega tu enlace de Jugada.`);
else {
  // sin «package»: vale la app que haya, la de los amigos o la de Play Store (com.playbbygames.jugada)
  // lo abre el toque en el botón: Chrome no deja saltar a una app sin él, y al intentarlo manda a la página de «&sin» aunque la app esté bien
  const vuelta = location.href.split('#')[0] + '#reto=' + reto[1] + '&sin', sin = /&sin$/.test(location.hash);
  pinta(sin ? `${dice} No se ha podido abrir la app. Entra en Jugada desde su icono e instala la app nueva si te la ofrece en el menú.` : dice, 'app'); $('app').textContent = sin ? 'Probar otra vez' : liga ? 'Ver la competición' : 'Jugar';
  $('app').href = `intent://reto/${reto[1]}#Intent;scheme=jugada;S.browser_fallback_url=${encodeURIComponent(vuelta)};end`;
  addEventListener('hashchange', () => location.reload());
}
