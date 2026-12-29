/* Piezas que usan la portada (crear) y el panel privado: fotos, formulario de producto y datos de la tienda. */
import { esc, precio, cantidad, telefonos, foto, esEmoji, esSi, COLORES, NYRO_WA, short } from './comun.js';
export const $ = (s, r = document) => r.querySelector(s);
const t = v => String(v ?? '').trim();

export async function achica(archivo, max = 190*1024){
  let im; const url = URL.createObjectURL(archivo);
  try { im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('foto')); i.src = url; }); }
  finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
  for (const [lado, q] of [[1000,.82],[900,.72],[750,.65],[600,.6],[450,.5]]){
    const e = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.naturalWidth*e)); c.height = Math.max(1, Math.round(im.naturalHeight*e));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(im,0,0,c.width,c.height);
    const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', q)); if (b && b.size <= max) return b;
  }
  throw new Error('foto');
}
const urls = new WeakMap();
export const verFoto = p => { if (p.archivo){ if (!urls.has(p.archivo)) urls.set(p.archivo, URL.createObjectURL(p.archivo)); return urls.get(p.archivo); } return esEmoji(p.foto) ? '' : foto(p.foto); };
export const mini = p => { const u = verFoto(p); return `<span class="mini">${u ? `<img data-mini src="${esc(u)}" alt="" loading="lazy">` : esEmoji(p.foto) ? esc(p.foto) : '📦'}</span>`; };
document.addEventListener('error', e => { if (e.target.matches?.('img[data-mini]')){ const s = e.target.parentElement; s.textContent = '📦'; s.classList.add('rota'); s.title = 'La foto no carga'; const f = s.closest('[data-fila]')?.querySelector('.det'); if (f && !f.querySelector('.rotatxt')) f.insertAdjacentHTML('beforeend','<small class="aviso rotatxt">La foto no carga. Sube otra.</small>'); } }, true);

export function toast(txt, accion){
  let el = $('#aviso'); if (!el){ el = document.createElement('div'); el.id = 'aviso'; el.setAttribute('role','status'); document.body.append(el); }
  el.textContent = txt; if (accion){ const b = document.createElement('button'); b.type = 'button'; b.textContent = accion.t; b.onclick = () => { el.classList.remove('on'); accion.f(); }; el.append(b); }
  const d = document.querySelector('dialog[open]'); (d || document.body).append(el);
  el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), accion ? 7000 : 3200);
}
export async function copiar(txt, caja){
  try { await navigator.clipboard.writeText(txt); toast('Enlace copiado'); }
  catch(e){ if (caja){ caja.focus(); caja.select?.(); let ok = false; try { ok = document.execCommand('copy'); } catch(x){} toast(ok ? 'Enlace copiado' : 'Mantén el dedo sobre el enlace y toca Copiar.'); } }
}
export function ventana(html, clase = ''){
  const d = document.createElement('dialog'); d.className = 'vent ' + clase; d.innerHTML = html; document.body.append(d); d.showModal();
  d.addEventListener('close', () => { const a = $('#aviso'); if (a && d.contains(a)) document.body.append(a); d.remove(); });
  d.addEventListener('click', e => { if (e.target.closest('[data-x]')) d.close(); }); return d;
}
const op = (id, label, valor, extra = '') => `<label for="${id}">${label}<input id="${id}" value="${esc(valor)}" autocomplete="off" ${extra}></label>`;
const check = (id, label, on) => `<label class="chk"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span>${label}</span></label>`;

/* Formulario de un producto. «alGuardar» recibe solo lo que cambió. */
export function editarProducto(p, {nuevo, alGuardar, alBorrar}){
  const m = p.malo || {}, caja = +p.piezas_caja || 0, porCaja = caja && p.precio == null && p.precio_caja != null, enCajas = caja && !(p.vende_unidad === 'si');
  const stockVer = m.stock ?? (p.stock_piezas == null ? '' : enCajas ? +(p.stock_piezas/caja).toFixed(2) : p.stock_piezas), masAbierto = caja || p.vende_docena || p.codigo || p.oculto;
  const d = ventana(`<form method="dialog" novalidate><header><h2>${nuevo ? 'Nuevo producto' : 'Cambiar producto'}</h2><button type="button" class="cerrar" data-x aria-label="Cerrar">✕</button></header>
    <div class="cpo">
      <div class="fotoed"><span id="eMini">${mini(p)}</span><label class="btn alt">${verFoto(p) ? 'Cambiar foto' : 'Poner foto'}<input type="file" id="eFoto" accept="image/*"></label>${verFoto(p) ? '<button type="button" class="enl" id="eSin">Quitar</button>' : ''}</div>
      ${op('eNom','Nombre', p.nombre, 'maxlength="120"')}
      <div class="dos">${op('ePre','Precio de uno', m.precio ?? p.precio ?? '', 'inputmode="decimal" placeholder="Ejemplo: 7.50"')}
      ${op('eSto', enCajas ? '¿Cuántas cajas te quedan?' : '¿Cuántos te quedan?', stockVer, 'inputmode="decimal" placeholder="Si quieres"')}</div>
      ${op('eCat','Tipo de producto', p.categoria, 'maxlength="40" placeholder="Ejemplo: Juguetes"')}
      ${op('eOpc','Tallas, colores o sabores', p.opciones, 'maxlength="300" placeholder="S, M, L"')}
      ${op('eUni','¿Cómo lo vendes?', p.se_vende_por, 'maxlength="30" placeholder="Kilo, plato, par. Vacío es por unidad"')}
      ${op('eDes','Un detalle', p.descripcion, 'maxlength="300"')}
      <details ${masAbierto ? 'open' : ''}><summary>Vendo por caja o docena</summary>
        <div class="dos">${op('eCaj','¿Cuántos vienen en la caja?', m.piezas_caja ?? p.piezas_caja ?? '', 'inputmode="numeric"')}${op('ePca','Precio de la caja', m.precio_caja ?? p.precio_caja ?? '', 'inputmode="decimal" placeholder="Si es distinto"')}</div>
        ${op('eMed','¿Cuántos en media caja?', p.piezas_media_caja ?? '', 'inputmode="numeric"')}
        ${check('eDoc','También por docena', p.vende_docena === 'si')}${check('eSue','También de uno en uno', p.vende_unidad === 'si')}
        ${op('eCod','Código (si tienes)', p.codigo, 'maxlength="40"')}</details>
      ${check('eOcu','Esconder este producto', p.oculto === 'si')}
    </div>
    <footer><p class="err" role="alert"></p><button class="btn" id="eOk">Guardar</button>${alBorrar ? '<button type="button" class="enl rojo" id="eDel">Borrar producto</button>' : ''}</footer></form>`);
  let archivo = null, sinFoto = false; const v = id => t($('#'+id, d).value), err = (txt, id) => { $('.err', d).textContent = txt; if (id) $('#'+id, d).focus(); };
  $('#eFoto', d).onchange = async e => { const f = e.target.files[0]; if (!f) return; try { archivo = await achica(f); sinFoto = false; $('#eMini', d).innerHTML = mini({archivo}); err(''); } catch(x){ err('Esa foto no se puede usar. Prueba con otra.'); } };
  if ($('#eSin', d)) $('#eSin', d).onclick = () => { archivo = null; sinFoto = true; $('#eMini', d).innerHTML = mini({}); };
  const abreCaja = () => $('#eSto', d).closest('label').firstChild.textContent = cantidad(v('eCaj')) > 0 && !$('#eSue', d).checked ? '¿Cuántas cajas te quedan?' : '¿Cuántos te quedan?';
  $('#eCaj', d).oninput = abreCaja; $('#eSue', d).onchange = abreCaja;
  if ($('#eDel', d)) $('#eDel', d).onclick = e => { if (e.target.dataset.s){ d.close(); alBorrar(); } else { e.target.dataset.s = 1; e.target.textContent = '¿Seguro? Toca otra vez para borrar'; } };
  $('form', d).onsubmit = async e => {
    e.preventDefault();
    const n = {nombre:v('eNom'), categoria:v('eCat'), opciones:v('eOpc'), se_vende_por:v('eUni'), descripcion:v('eDes'), codigo:v('eCod'), vende_docena:$('#eDoc',d).checked?'si':'', vende_unidad:$('#eSue',d).checked?'si':'', oculto:$('#eOcu',d).checked?'si':''};
    if (!n.nombre) return err('Escribe el nombre.', 'eNom');
    for (const [id,k,txt] of [['ePre','precio','No entendimos el precio. Escribe solo el número.'],['ePca','precio_caja','No entendimos el precio de la caja.']]){ const x = v(id); n[k] = x === '' ? null : precio(x); if (x !== '' && !(n[k] > 0 && n[k] <= 1e6)) return err(n[k] <= 0 ? 'El precio tiene que ser mayor que 0.' : txt, id); }
    for (const [id,k] of [['eCaj','piezas_caja'],['eMed','piezas_media_caja']]){ const x = v(id); n[k] = x === '' ? null : Math.round(cantidad(x)); if (x !== '' && !(n[k] > 0)) return err('Escribe cuántos vienen. Solo el número.', id); }
    if (n.precio_caja && !n.piezas_caja) return err('Dinos cuántos vienen en la caja.', 'eCaj');
    if (n.precio == null && !n.precio_caja) return err('Escribe el precio.', 'ePre');
    const s = cantidad(v('eSto')); if (Number.isNaN(s)) return err('Escribe cuántos te quedan. Solo el número.', 'eSto');
    n.stock_piezas = s === null ? null : n.piezas_caja && n.vende_unidad !== 'si' ? s * n.piezas_caja : s;
    if (sinFoto) n.foto = '';
    const cambios = Object.fromEntries(Object.entries(n).filter(([k,x]) => nuevo || k === 'foto' || (x ?? '') !== (p[k] ?? '')));
    const b = $('#eOk', d); b.disabled = true; b.textContent = 'Guardando…';
    const mal = await alGuardar(cambios, archivo); if (mal){ b.disabled = false; b.textContent = 'Guardar'; return err(mal); } d.close();
  };
  if (nuevo) $('#eNom', d).focus();
  return d;
}

/* Datos de la tienda: al crear y en el panel */
export function formTienda(c, completo){
  const ent = String(c.entregas ?? 'recojo'), extra = `
    <fieldset><legend>¿Cómo entregas?</legend>${check('tDel','Lo llevo (delivery)', ent.includes('delivery'))}${check('tAge','Lo mando por agencia', ent.includes('agencia'))}${check('tRec','Lo recogen en mi tienda', ent.includes('recojo'))}</fieldset>
    ${op('tPag','¿Cómo te pagan?', c.pago, 'maxlength="120" placeholder="Yape, Plin, efectivo"')}
    ${op('tDir','Tu dirección', c.direccion, 'maxlength="90" autocomplete="street-address" placeholder="Si quieres"')}
    ${op('tLem','Una frase corta', c.lema, 'maxlength="60" placeholder="Ejemplo: Ropa para todos los días"')}
    <fieldset><legend>Elige un color</legend><div class="colores">${COLORES.map((x,i) => `<label style="--c:${x}"><input type="radio" name="tCol" value="${x}" ${(c.color || COLORES[0]) === x ? 'checked' : ''} aria-label="Color ${i+1}"></label>`).join('')}</div></fieldset>`;
  return `${op('tNom','¿Cómo se llama tu tienda?', c.nombre, 'maxlength="50" placeholder="Ejemplo: Bodega Rosita"')}
    ${op('tWa','Tu WhatsApp', c.whatsapp, 'inputmode="tel" placeholder="987 654 321"')}<p class="ayuda">Ahí te llegan los pedidos. Si son varios, sepáralos con coma.</p>${completo ? extra : `<details><summary>Más cosas de tu tienda (si quieres)</summary>${extra}</details>`}`;
}
export function leeTienda(r = document){
  const v = id => t($('#'+id, r).value), n = {nombre:v('tNom'), whatsapp:v('tWa'), pago:v('tPag'), direccion:v('tDir'), lema:v('tLem'), color:$('[name=tCol]:checked', r)?.value, entregas:[['tDel','delivery'],['tAge','agencia'],['tRec','recojo']].filter(([i]) => $('#'+i, r).checked).map(x => x[1]).join(', ')};
  if (!n.nombre) return {mal:'Escribe el nombre de tu tienda.', id:'tNom'};
  const partes = n.whatsapp.split(/[,;\/\n]+/).filter(x => x.trim()), tel = telefonos(n.whatsapp);
  if (!partes.length) return {mal:'Escribe tu WhatsApp. Ahí te llegan los pedidos.', id:'tWa'};
  const malo = partes.find(x => !telefonos(x).length); if (malo) return {mal:`Revisa este número: ${malo.trim()}. Son 9 números y empieza con 9.`, id:'tWa'};
  if (tel.includes(NYRO_WA)) return {mal:'Ese es el WhatsApp de Nyro. Pon el tuyo.', id:'tWa'};
  if (!n.entregas) return {mal:'Elige cómo entregas.', id:'tDel'};
  return {datos:{...n, whatsapp:tel.join(', ')}};
}
export const bonitoTel = v => telefonos(v).map(x => x.replace(/^51(9\d\d)(\d{3})(\d{3})$/,'$1 $2 $3')).join(', ');
export const textoPrecio = p => p.precio != null ? short(p.precio) : p.precio_caja != null ? short(p.precio_caja)+' la caja' : 'Sin precio';

/* Enlaces guardados en este celular */
const LL = 'nyro-tiendas';
export const mias = () => { try { return JSON.parse(localStorage.getItem(LL)) || []; } catch(e){ return []; } };
export const guardaMia = x => { try { localStorage.setItem(LL, JSON.stringify([x, ...mias().filter(y => y.slug !== x.slug)].slice(0,20))); } catch(e){} };
export const olvidaMia = slug => { try { localStorage.setItem(LL, JSON.stringify(mias().filter(y => y.slug !== slug))); } catch(e){} };
export const enlaces = (slug, clave) => ({publico:`${location.origin}/${slug}`, privado:`${location.origin}/editar#${slug}~${clave}`});
export const cajaEnlaces = (slug, clave, nombre, wa) => { const L = enlaces(slug, clave); return `
  <div class="enlace"><b>Para tus clientes</b><input id="lPub" readonly value="${esc(L.publico)}" aria-label="Enlace para tus clientes"><div><button type="button" class="btn" data-copia="lPub">Copiar</button><a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Mira los precios de '+nombre+' y pide por aquí: '+L.publico)}">Mandar por WhatsApp</a></div></div>
  <div class="enlace priv"><b>Solo para ti</b><p>Con este cambias precios y stock. No se lo pases a nadie.</p><input id="lPri" readonly value="${esc(L.privado)}" aria-label="Tu enlace privado"><div><button type="button" class="btn alt" data-copia="lPri">Copiar</button><a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/${telefonos(wa)[0] || ''}?text=${encodeURIComponent('Mi enlace privado de '+nombre+'. No compartir: '+L.privado)}">Guardarlo en mi WhatsApp</a></div></div>`; };
document.addEventListener('click', e => { const b = e.target.closest('[data-copia]'); if (b){ const i = document.getElementById(b.dataset.copia); copiar(i.value, i); } });
export async function subeFoto(slug, clave, b){
  for (let i = 0; i < 3; i++){ try { const r = await fetch(`/api/t/${slug}/foto`, {method:'POST', headers:{authorization:'Bearer '+clave, 'content-type':'image/jpeg'}, body:b}); const d = await r.json(); if (r.ok) return d.foto; if (r.status < 500) throw Object.assign(new Error(d.error), {fijo:1}); } catch(e){ if (e.fijo) throw e; } await new Promise(k => setTimeout(k, 700*(i+1))); }
  throw new Error('No se pudo subir la foto. Prueba otra vez.');
}
export async function manda(slug, clave, ops){
  ops = ops.map(o => ({n: crypto.randomUUID?.() || Math.random().toString(36).slice(2)+Date.now(), ...o}));
  for (let i = 0; i < 3; i++){
    try { const r = await fetch(`/api/t/${slug}/cambios`, {method:'POST', headers:{authorization:'Bearer '+clave, 'content-type':'application/json'}, body:JSON.stringify({ops})}); const d = await r.json(); if (r.ok) return d; if (r.status < 500) throw Object.assign(new Error(d.error), {fijo:1}); }
    catch(e){ if (e.fijo) throw e; } await new Promise(k => setTimeout(k, 600*(i+1)));
  }
  throw new Error('No hay internet. No se guardó.');
}
export { esSi };
