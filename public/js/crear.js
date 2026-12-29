/* Portada: sube tu Excel, pega tu lista o escribe tus productos, y sale tu tienda. También acepta una hoja de Google. */
import { esc, money, numero, precio, telefonos, leerProductos, NYRO_WA } from './comun.js';
import { leerArchivo, MENSAJES } from './excel.js';
import { acomodar, deTexto, revisar, paraGuardar } from './asistente.js';
import { leerHoja, idDeHoja, HOJAS_DE_NYRO } from './hoja.js';
import { $, achica, mini, toast, editarProducto, formTienda, leeTienda, textoPrecio, mias, guardaMia, cajaEnlaces, enlaces, subeFoto, manda, copiar } from './editor.js';

const F = $('#flujo'), BORR = 'nyro-borrador';
let hojas = null, resp = {}, L = [], avisos = [], tienda = {}, soloMal = false, ocupado = false;
const guarda = () => { try { L.length ? localStorage.setItem(BORR, JSON.stringify({L:L.map(({archivo, ...p}) => p), tienda})) : localStorage.removeItem(BORR); } catch(e){} };

/* Cada pantalla del flujo es un paso del botón Atrás */
function pantalla(html, paso){
  document.body.classList.add('en-flujo'); F.hidden = false; F.innerHTML = `<div class="w-f">${html}</div>`; scrollTo(0,0);
  if (paso && history.state?.paso !== paso) history.pushState({paso}, '');
  F.querySelector('h1')?.focus({preventScroll:true});
}
function salir(){ document.body.classList.remove('en-flujo'); F.hidden = true; F.innerHTML = ''; misTiendas(); }
addEventListener('popstate', e => { const p = e.state?.paso; if (document.querySelector('dialog[open]')) document.querySelector('dialog[open]').close(); if (p === 'pegar') verPegar(); else if (p === 'revisa' && L.length) verRevisa(); else if (p === 'tienda' && L.length) verTienda(); else salir(); });
const h1 = t => `<h1 tabindex="-1">${t}</h1>`;
const volver = '<button type="button" class="enl" data-atras>← Volver</button>';
const falla = (txt) => { pantalla(`${volver}${h1('No pudimos leerlo')}<p class="err caja" role="alert">${esc(txt)}</p><label class="btn">Subir otro archivo<input type="file" data-excel></label><button type="button" class="btn alt" data-pegar>Pegar mi lista</button>`, 'mal'); };

async function conArchivo(f){
  pantalla(`${h1('Leyendo tu lista…')}`, 'lee');
  try { hojas = await leerArchivo(await f.arrayBuffer(), f.name); resp = {}; sigue(); }
  catch(e){ falla(MENSAJES[e.codigo] || MENSAJES.danado); }
}
function sigue(){
  const r = acomodar(hojas, resp);
  if (r.pregunta){
    const q = r.pregunta;
    pantalla(`${volver}${q.hoja ? `<p class="ayuda">Hoja «${esc(q.hoja)}»</p>` : ''}${h1(esc(q.texto))}${q.ejemplo?.n ? `<p class="ejemplo">${esc(q.ejemplo.n)}: <b>${esc(q.ejemplo.v)}</b></p>` : ''}
      <div class="resp">${q.opciones.map(o => `<button type="button" class="btn alt" data-r="${esc(o.v)}">${esc(o.t)}${o.s ? `<small>${esc(o.s)}</small>` : ''}</button>`).join('')}</div>`, 'pregunta');
    F.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { resp[q.id] = b.dataset.r; sigue(); });
    return;
  }
  if (!r.productos.length) return falla('No encontramos productos con su precio. Revisa que tu lista tenga nombre y precio.');
  if (r.productos.length > 1000) return falla('Tu lista tiene más de 1000 productos. Divídela y prueba otra vez.');
  L = r.productos; avisos = r.avisos; guarda(); verRevisa(true); fotosDelExcel();
}
async function fotosDelExcel(){ for (const p of L) if (p.archivo && p.archivo.type !== 'image/jpeg-listo') try { p.archivo = await achica(p.archivo); } catch(e){ delete p.archivo; } }

function verPegar(){
  pantalla(`${volver}${h1('Pega tu lista')}<p>Un producto por línea, con su precio al final.</p>
    <textarea id="pTxt" rows="9" aria-label="Tu lista" placeholder="Papa blanca 2.80&#10;Polo básico S/ 25&#10;Torta de chocolate 45"></textarea><p class="err" role="alert"></p><button type="button" class="btn" id="pOk">Seguir</button>`, 'pegar');
  $('#pOk').onclick = () => { const v = $('#pTxt').value; if (!v.trim()){ $('.err', F).textContent = 'Pega o escribe al menos un producto.'; return; } hojas = deTexto(v); resp = {}; sigue(); };
}
const nuevoProducto = () => editarProducto({}, {nuevo:true, alGuardar: async (c, archivo) => { L.unshift({...limpio(c), ...(archivo ? {archivo} : {})}); guarda(); verRevisa(); }});
const limpio = c => Object.fromEntries(Object.entries(c).filter(([,v]) => v !== '' && v != null));

function verRevisa(){
  const r = revisar(L), mal = new Map(); r.problemas.forEach(p => { if (!mal.has(p.i)) mal.set(p.i, p); });
  const graves = [...mal.values()].filter(p => p.grave).length, ver = L.map((p,i) => ({p,i,m:mal.get(i)})), orden = [...ver.filter(x => x.m), ...ver.filter(x => !x.m)].filter(x => !soloMal || x.m), n = r.P.length;
  if (!mal.size) soloMal = false;
  pantalla(`${volver}${h1(n === 1 ? 'Tienes 1 producto listo' : `Tienes ${n} productos listos`)}
    ${mal.size ? `<p class="caja aviso-c" role="status"><b>${mal.size === 1 ? 'Falta corregir 1.' : `Falta corregir ${mal.size}.`}</b> ${graves ? 'Los que no tienen precio no se verán.' : ''} <button type="button" class="enl" id="rMal">${soloMal ? 'Ver todos' : 'Ver solo esos'}</button></p>` : '<p>Revisa que esté bien. Toca un producto para cambiarlo.</p>'}
    ${avisos.map(a => `<p class="ayuda">${esc(a)}</p>`).join('')}
    <ul class="lista">${orden.slice(0, verRevisa.max || 60).map(({p,i,m}) => `<li data-fila><button type="button" data-ed="${i}">${mini(p)}<span class="det"><b>${esc(p.nombre || 'Sin nombre')}</b><small>${esc([p.categoria, p.opciones, p.piezas_caja ? `Caja de ${p.piezas_caja}` : '', p.stock_piezas != null ? (p.stock_piezas ? `Quedan ${p.piezas_caja ? +(p.stock_piezas/p.piezas_caja).toFixed(1)+' cajas' : p.stock_piezas}` : 'Agotado') : ''].filter(Boolean).join(' · '))}</small>${m ? `<small class="aviso">${esc(m.texto)}</small>` : ''}</span><span class="pre">${p.precio == null && p.precio_caja == null ? 'Poner precio' : esc(textoPrecio(p))}</span></button></li>`).join('')}</ul>
    ${orden.length > (verRevisa.max || 60) ? '<button type="button" class="btn alt" id="rMas">Ver más</button>' : ''}
    <button type="button" class="btn alt" id="rNew">+ Agregar otro</button>
    <div class="pie-f"><button type="button" class="btn" id="rOk" ${n ? '' : 'disabled'}>Seguir</button></div>`, 'revisa');
  $('#rNew').onclick = nuevoProducto; $('#rOk').onclick = verTienda;
  if ($('#rMal')) $('#rMal').onclick = () => { soloMal = !soloMal; verRevisa(); };
  if ($('#rMas')) $('#rMas').onclick = () => { const y = scrollY; verRevisa.max = (verRevisa.max || 60) + 100; verRevisa(); scrollTo(0,y); };
  F.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { const i = +b.dataset.ed, p = L[i], y = scrollY; editarProducto(p, {
    alGuardar: async (c, archivo) => { const n = {...p, ...c}; delete n.malo; for (const k in n) if (n[k] === '' || n[k] == null) delete n[k]; if ('foto' in c) delete n.archivo; if (archivo) n.archivo = archivo; L[i] = n; guarda(); verRevisa(); scrollTo(0,y); },
    alBorrar: () => { L.splice(i,1); guarda(); L.length ? verRevisa() : history.back(); scrollTo(0,y); }}); });
}
function verTienda(){
  pantalla(`${volver}${h1('Tu tienda')}<form id="tF" novalidate>${formTienda(tienda)}<p class="err" role="alert"></p><button class="btn" id="tOk">Crear mi tienda</button><p class="ayuda">Gratis. Todos los que tengan el enlace pueden verla.</p></form>`, 'tienda');
  $('#tF').oninput = () => { $('.err', F).textContent = ''; };
  $('#tF').onsubmit = async e => {
    e.preventDefault(); if (ocupado) return;
    const r = leeTienda(F); if (r.mal){ $('.err', F).textContent = r.mal; const i = document.getElementById(r.id), de = i.closest('details'); if (de) de.open = true; i.focus(); return; }
    tienda = r.datos; guarda(); ocupado = true; const b = $('#tOk'); b.disabled = true; b.textContent = 'Creando…';
    try {
      /* el orden de los números que devuelve el servidor es el de la lista enviada */
      const lista = L.filter(p => p.nombre), q = await fetch('/api/tiendas', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({tienda, productos:lista.map(paraGuardar)})}).catch(() => null);
      const d = q ? await q.json().catch(() => ({})) : {error:'No hay internet. Tu lista sigue aquí. Prueba otra vez.'};
      if (!d.slug){ $('.err', F).textContent = d.error || 'No se pudo crear. Prueba otra vez.'; b.disabled = false; b.textContent = 'Crear mi tienda'; return; }
      guardaMia({slug:d.slug, clave:d.clave, nombre:tienda.nombre});
      const con = lista.map((p,i) => ({p, id:d.ids[i]})).filter(x => x.p.archivo); let hechas = 0, malas = 0;
      const cola = [...con], sube = async () => { for (let x; (x = cola.shift()); ){ try { const f = await subeFoto(d.slug, d.clave, x.p.archivo); await manda(d.slug, d.clave, [{t:'cambio', id:x.id, datos:{foto:f}}]); } catch(err){ malas++; } hechas++; b.textContent = `Subiendo fotos: ${hechas} de ${con.length}`; } };
      if (con.length) await Promise.all([sube(), sube(), sube()]);
      L = []; try { localStorage.removeItem(BORR); } catch(x){} listo(d, malas);
    } finally { ocupado = false; }
  };
}
function listo(d, malas){
  const l = enlaces(d.slug, d.clave);
  pantalla(`${h1('¡Listo! Tu tienda ya abre')}${malas ? `<p class="caja aviso-c">${malas === 1 ? 'Una foto no subió.' : `${malas} fotos no subieron.`} Súbelas desde tu enlace privado.</p>` : ''}${cajaEnlaces(d.slug, d.clave, tienda.nombre, tienda.whatsapp)}
    <div class="pie-2"><a class="btn" href="${esc(l.publico)}">Ver mi tienda</a><a class="btn alt" href="${esc(l.privado)}">Cambiar precios y stock</a></div><p class="ayuda">Pon tu enlace en tu perfil de TikTok.</p>`);
  history.replaceState({paso:'listo'}, '');
}
function misTiendas(){
  const el = $('#mias'), M = mias(); let b = null; try { b = JSON.parse(localStorage.getItem(BORR)); } catch(e){}
  el.innerHTML = (b?.L?.length ? `<p class="mia"><span>Dejaste una lista a medias (${b.L.length}).</span> <button type="button" class="enl" id="sigo">Seguir</button> <button type="button" class="enl" id="boto">Borrarla</button></p>` : '') + M.slice(0,5).map(x => `<p class="mia"><span>Tu tienda: <b>${esc(x.nombre)}</b></span> <a href="${esc(enlaces(x.slug,x.clave).privado)}">Cambiar precios</a> <a href="/${esc(x.slug)}">Verla</a></p>`).join('');
  if ($('#sigo')) $('#sigo').onclick = () => { L = b.L; tienda = b.tienda || {}; avisos = []; verRevisa(); };
  if ($('#boto')) $('#boto').onclick = () => { localStorage.removeItem(BORR); L = []; tienda = {}; misTiendas(); };
}

/* ---------- Hoja de Google ---------- */
async function conHoja(){
  const out = $('#gOut'), id = idDeHoja($('#gLink').value), mal = (...x) => { out.innerHTML = `<div class="err caja" role="alert">${x.map(y => `<p>${esc(y)}</p>`).join('')}</div>`; };
  if (!id) return mal('Ese enlace no es. Abre tu lista, toca Compartir y luego Copiar enlace.');
  if (HOJAS_DE_NYRO.includes(id)) return mal('Esa es la hoja de ejemplo. Primero haz tu copia.');
  out.innerHTML = '<p class="ayuda">Revisando tu lista…</p>';
  let h; try { h = await leerHoja(id); } catch(e){ return mal(navigator.onLine === false ? 'No hay internet. Prueba otra vez.' : 'Tu lista está cerrada. Toca Compartir y elige «Cualquier persona con el enlace».'); }
  if (!h.hayProductos) return mal('No encontramos la pestaña Productos. Ponle ese nombre otra vez.');
  if (h.filas.length && !h.titulos.some(t => ['nombre','producto','articulo'].includes(t))) return mal('No encontramos la columna «nombre». Ponle ese título otra vez.');
  if (h.filas.length && !h.titulos.some(t => ['precio','precio_unidad','precio_caja'].includes(t))) return mal('No encontramos la columna «precio». Ponle ese título otra vez.');
  const r = leerProductos(h.filas), prob = r.problemas.slice(0,8).map(p => `${p.nombre}: ${p.texto}`); if (r.problemas.length > 8) prob.push(`Y ${r.problemas.length-8} más.`);
  if (!r.P.length) return mal(r.problemas.length ? 'Ningún producto está listo todavía.' : 'Tu lista está vacía. Pon al menos un producto con su precio.', ...prob);
  if (!h.hayTienda) return mal('No encontramos la pestaña Tienda. Ponle ese nombre otra vez.');
  const tel = telefonos(h.cfg.whatsapp);
  if (!tel.length) return mal(h.cfg.whatsapp ? `Revisa tu WhatsApp: ${h.cfg.whatsapp}. Son 9 números y empieza con 9.` : 'Falta tu WhatsApp en la pestaña Tienda. Ahí te llegan los pedidos.');
  if (tel.includes(NYRO_WA)) return mal('Tu lista tiene el WhatsApp de Nyro. Pon el tuyo en la pestaña Tienda.');
  const link = `${location.origin}${location.pathname}?h=${id}`, n = r.P.length;
  out.innerHTML = `<div class="bien"><b>¡Listo! Ya tienes ${n} ${n === 1 ? 'producto' : 'productos'}.</b><p>Este es tu enlace:</p><input id="gPub" readonly value="${esc(link)}" aria-label="Enlace de tu tienda"><button class="btn" type="button" data-copia="gPub">Copiar enlace</button> <a class="btn alt" href="${esc(link)}">Ver mi tienda</a>
    ${prob.length ? `<div class="aviso-c caja"><b>Falta corregir:</b>${prob.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : ''}</div>`;
}

/* ---------- Portada ---------- */
document.addEventListener('change', e => { if (e.target.matches('[data-excel]') && e.target.files[0]){ const f = e.target.files[0]; e.target.value = ''; conArchivo(f); } });
document.addEventListener('click', e => {
  if (e.target.closest('[data-pegar]')) return verPegar();
  if (e.target.closest('[data-uno]')){ if (!L.length) try { const b = JSON.parse(localStorage.getItem(BORR)); if (b?.L){ L = b.L; tienda = b.tienda || {}; } } catch(x){} avisos = []; return void nuevoProducto(); }
  if (e.target.closest('[data-atras]')) return history.back();
});
for (const ev of ['dragover','drop']) addEventListener(ev, e => { if (![...(e.dataTransfer?.types || [])].includes('Files')) return; e.preventDefault(); if (ev === 'drop' && F.hidden && e.dataTransfer.files[0]) conArchivo(e.dataTransfer.files[0]); });
document.querySelectorAll('[data-ej]').forEach(b => b.onclick = () => { document.querySelectorAll('[data-ej]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#nvMarco').contentWindow.location.replace('?h=' + b.dataset.ej); $('#nvAbrir').href = '?h=' + b.dataset.ej; });
const upd = () => { const pr = precio($('#mP').value), sk = numero($('#mS').value); $('#mPr').textContent = pr > 0 ? money(pr) : 'S/ —'; $('#mSk').textContent = Number.isNaN(sk) ? '' : sk <= 0 ? 'Agotado' : (sk <= 3 ? 'Quedan ' : 'Hay ') + sk + ' kg'; };
$('#mP').addEventListener('input', upd); $('#mS').addEventListener('input', upd);
$('#gGo').onclick = conHoja; $('#gLink').addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); conHoja(); } });
if (history.state?.paso) history.replaceState(null, '');
misTiendas();
