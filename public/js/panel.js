/* Panel privado: la tienda cambia precio y stock con un toque y sus clientes lo ven solos. */
import { esc, norm, leerProductos, etiquetaStock, cantidad, plural } from './comun.js';
import { $, mini, toast, ventana, editarProducto, formTienda, leeTienda, bonitoTel, textoPrecio, mias, guardaMia, olvidaMia, cajaEnlaces, enlaces, subeFoto, manda, achica } from './editor.js';
const A = $('#panel'); let slug, clave, D = null, q = '', ws = null, max = 80;

function entra(){
  const m = location.hash.slice(1).match(/^([a-z0-9-]{3,40})~([0-9a-f]{40})$/), g = mias()[0];
  if (!m && !location.hash && g){ location.replace('#'+g.slug+'~'+g.clave); return; }
  if (!m) return sinLlave();
  [, slug, clave] = m; D = null; q = ''; ws?.close(); ws = null; carga().then(vivo);
}
const sinLlave = txt => { const M = mias(); A.innerHTML = `<div class="w-f"><h1>${txt || 'Abre tu enlace privado'}</h1><p>Es el que te dimos al crear tu tienda. Búscalo en tu WhatsApp.</p>${M.map(x => `<p class="mia"><b>${esc(x.nombre)}</b> <a href="#${esc(x.slug)}~${esc(x.clave)}">Abrir</a></p>`).join('')}
  <p>¿Lo perdiste? <a href="https://wa.me/51978349180?text=${encodeURIComponent('Hola Nyro, perdí el enlace privado de mi tienda.')}" target="_blank" rel="noopener">Escríbenos por WhatsApp</a>.</p><a class="btn" href="/">Crear una tienda</a></div>`; };
async function carga(){
  try {
    const r = await fetch(`/api/t/${slug}/privado`, {headers:{authorization:'Bearer '+clave}, cache:'no-store'});
    if (r.status === 403 || r.status === 404){ if (r.status === 404) olvidaMia(slug); D = null; return sinLlave(r.status === 404 ? 'Esta tienda ya no existe' : 'Ese enlace no es correcto'); }
    if (!r.ok) throw 0; pon(await r.json());
  } catch(e){ if (!D) A.innerHTML = '<div class="w-f"><h1>No hay internet</h1><p>Revisa tu conexión.</p><button type="button" class="btn" onclick="location.reload()">Probar otra vez</button></div>'; }
}
function pon(d){ if (D && d.v < D.v) return; D = d; guardaMia({slug, clave, nombre:d.cfg.nombre}); pinta(); }
function vivo(){
  if (!D || ws || document.visibilityState !== 'visible') return; const de = slug;
  ws = new WebSocket(location.origin.replace(/^http/,'ws')+`/api/t/${slug}/vivo`); const w = ws;
  w.onmessage = e => { if (e.data !== 'pong' && D && JSON.parse(e.data).v > D.v) carga(); };
  w.onclose = () => { if (ws === w) ws = null; if (de === slug && D) setTimeout(vivo, 4000); };
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && D){ vivo(); carga(); } });

function pinta(){
  if (!$('#lst')){
    A.innerHTML = `<header class="p-top"><div class="w-p"><b id="pNom"></b><a href="/${esc(slug)}" target="_blank" rel="noopener">Ver mi tienda</a></div></header>
      <main class="w-p"><div class="p-bot"><button type="button" class="btn" id="bNew">+ Agregar producto</button><button type="button" class="btn alt" id="bCom">Compartir</button><button type="button" class="btn alt" id="bTie">Mi tienda</button></div>
      <p class="ayuda">Lo que cambias aquí, tus clientes lo ven solos. Cuando vendas, toca «Se vendió».</p>
      <input id="pQ" type="search" placeholder="Busca un producto" aria-label="Buscar producto" autocomplete="off"><ul class="lista p" id="lst"></ul></main>`;
    $('#pQ').oninput = e => { q = e.target.value; filas(); };
    $('#bNew').onclick = () => editarProducto({}, {nuevo:true, alGuardar:(c,f) => guardar({t:'nuevo', id:[...crypto.getRandomValues(new Uint8Array(5))].map(x => x.toString(16).padStart(2,'0')).join('')}, c, f)});
    $('#bCom').onclick = () => ventana(`<header><h2>Tus enlaces</h2><button type="button" class="cerrar" data-x aria-label="Cerrar">✕</button></header><div class="cpo">${cajaEnlaces(slug, clave, D.cfg.nombre, D.cfg.whatsapp)}</div>`);
    $('#bTie').onclick = miTienda;
  }
  $('#pNom').textContent = D.cfg.nombre; document.title = D.cfg.nombre + ' · Mis productos'; filas();
}
function filas(){
  const r = leerProductos(D.productos), P = new Map(r.P.map(p => [p.id,p])), mal = new Map(); r.problemas.forEach(p => { if (!mal.has(p.id)) mal.set(p.id, p); });
  const n = norm(q), ver = D.productos.filter(p => !n || norm([p.nombre,p.codigo,p.categoria].join(' ')).includes(n)); ver.sort((a,b) => (mal.get(b.id)?.grave|0) - (mal.get(a.id)?.grave|0));
  $('#lst').innerHTML = ver.slice(0,max).map(p => { const x = P.get(p.id), st = x && etiquetaStock(x), m = mal.get(p.id), id = esc(p.id);
    return `<li data-fila class="${p.oculto ? 'oc' : ''}"><button type="button" data-ed="${id}">${mini(p)}<span class="det"><b>${esc(p.nombre)}</b><small class="${st?.cls||''}">${p.oculto ? 'Escondido' : st ? esc(st.txt) : ''}</small>${m ? `<small class="aviso">${esc(m.texto)}</small>` : ''}</span><span class="pre">${esc(textoPrecio(p))}</span></button>
      ${x ? `<div class="tq">${x.stock == null ? `<button type="button" data-mas="${id}">Poner cuántos quedan</button>` : `<button type="button" data-ven="${id}" ${st.cls === 'out' ? 'disabled' : ''}>Se vendió 1</button><button type="button" data-ago="${id}" ${x.stock <= 0 ? 'disabled' : ''}>Se agotó</button><button type="button" data-mas="${id}">Llegó más</button>`}</div>` : ''}</li>`; }).join('') || `<li class="nada">${D.productos.length ? 'No encontramos ese producto.' : 'Todavía no tienes productos.'}</li>`;
  if (ver.length > max) $('#lst').insertAdjacentHTML('beforeend', '<li class="nada"><button type="button" class="btn alt" id="pMas">Ver más</button></li>');
}
async function ops(o, bien, deshacer){ try { const d = await manda(slug, clave, o); pon(d); if (d.aviso) return d.aviso; if (bien) toast(bien, deshacer && {t:'Deshacer', f:() => ops(deshacer, 'Listo, como antes')}); } catch(e){ toast(e.message); return e.message; } }
async function guardar(base, c, f){ try { if (f) c.foto = await subeFoto(slug, clave, f); } catch(e){ return e.message; } if (!Object.keys(c).length) return; return ops([{...base, datos:c}], 'Guardado'); }
const prod = id => D.productos.find(p => p.id === id), leido = id => leerProductos([prod(id)]).P[0];
function vende(id, u){ const n = leido(id).units.find(x => x.k === u).n; ops([{t:'stock', id, mas:-n}], `Vendiste 1 ${plural(leido(id),u,1)}`, [{t:'stock', id, mas:n}]); }
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !D) return; const d = b.dataset;
  if (b.id === 'pMas'){ max += 150; return filas(); }
  if (d.ed){ const p = prod(d.ed); return void editarProducto(p, {alGuardar:(c,f) => guardar({t:'cambio', id:p.id}, c, f), alBorrar:() => ops([{t:'borrar', id:p.id}], 'Producto borrado')}); }
  if (d.ven){ const x = leido(d.ven), U = x.units.filter(u => u.n <= x.stock); if (U.length === 1) return vende(d.ven, U[0].k);
    const v = ventana(`<header><h2>¿Qué vendiste?</h2><button type="button" class="cerrar" data-x aria-label="Cerrar">✕</button></header><div class="cpo resp">${U.map(u => `<button type="button" class="btn alt" data-u="${u.k}">1 ${esc(plural(x,u.k,1))}</button>`).join('')}</div>`); v.querySelectorAll('[data-u]').forEach(k => k.onclick = () => { v.close(); vende(d.ven, k.dataset.u); }); return; }
  if (d.ago){ const s = prod(d.ago).stock_piezas; return void ops([{t:'cambio', id:d.ago, datos:{stock_piezas:0}}], 'Ahora sale agotado', [{t:'cambio', id:d.ago, datos:{stock_piezas:s}}]); }
  if (d.mas){ const p = prod(d.mas), x = leido(d.mas), caja = p.piezas_caja && p.vende_unidad !== 'si' ? p.piezas_caja : 1, nuevo = x.stock == null;
    const v = ventana(`<form method="dialog" novalidate><header><h2>${nuevo ? '¿Cuántos te quedan?' : '¿Cuántos llegaron?'}</h2><button type="button" class="cerrar" data-x aria-label="Cerrar">✕</button></header><div class="cpo"><label for="mN">${esc(p.nombre)}${caja > 1 ? ' (en cajas)' : ''}<input id="mN" inputmode="decimal" autocomplete="off"></label></div><footer><p class="err" role="alert"></p><button class="btn">Guardar</button></footer></form>`);
    $('#mN', v).focus(); $('form', v).onsubmit = async ev => { ev.preventDefault(); const n = cantidad($('#mN', v).value); if (n === null || Number.isNaN(n) || (!nuevo && !n)){ $('.err', v).textContent = 'Escribe solo el número.'; return; } const m = await ops([nuevo ? {t:'cambio', id:p.id, datos:{stock_piezas:n*caja}} : {t:'stock', id:p.id, mas:n*caja}], 'Guardado'); if (m) $('.err', v).textContent = m; else v.close(); }; }
});
function miTienda(){
  const c = {...D.cfg, whatsapp:bonitoTel(D.cfg.whatsapp)}; let archivo = null;
  const v = ventana(`<form method="dialog" novalidate><header><h2>Mi tienda</h2><button type="button" class="cerrar" data-x aria-label="Cerrar">✕</button></header><div class="cpo"><div class="fotoed"><span id="lMini">${mini({foto:c.logo})}</span><label class="btn alt">Poner logo<input type="file" id="lFoto" accept="image/*"></label></div>${formTienda(c, true)}
    <button type="button" class="enl rojo" id="tDelT">Borrar mi tienda</button></div><footer><p class="err" role="alert"></p><button class="btn">Guardar</button></footer></form>`);
  $('#lFoto', v).onchange = async e => { try { archivo = await achica(e.target.files[0]); $('#lMini', v).innerHTML = mini({archivo}); } catch(x){ $('.err', v).textContent = 'Esa foto no se puede usar. Prueba con otra.'; } };
  $('#tDelT', v).onclick = async e => { const b = e.target; if (!b.dataset.s){ b.dataset.s = 1; b.textContent = '¿Seguro? Se borra todo y no se puede recuperar. Toca otra vez.'; return; }
    b.disabled = true; const r = await fetch('/api/t/'+slug, {method:'DELETE', headers:{authorization:'Bearer '+clave}}).catch(() => null); if (!r?.ok){ b.disabled = false; $('.err', v).textContent = 'No se pudo borrar. Prueba otra vez.'; return; } olvidaMia(slug); D = null; v.close(); A.innerHTML = '<div class="w-f"><h1>Tu tienda se borró</h1><a class="btn" href="/">Crear otra</a></div>'; };
  $('form', v).onsubmit = async e => { e.preventDefault(); const r = leeTienda(v), err = $('.err', v); if (r.mal){ err.textContent = r.mal; document.getElementById(r.id).focus(); return; } try { if (archivo) r.datos.logo = await subeFoto(slug, clave, archivo); } catch(x){ err.textContent = x.message; return; } const m = await ops([{t:'tienda', datos:r.datos}], 'Guardado'); if (m) err.textContent = m; else v.close(); };
}
addEventListener('hashchange', () => { A.innerHTML = ''; entra(); });
entra();
