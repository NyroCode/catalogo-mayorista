/*
  La tienda que ve el comprador — plantilla abierta de Nyro (licencia MIT).
  Los productos salen de una hoja de Google (?h=) o de una tienda guardada (catalogo.devnyro.com/nombre).
*/
import { NYRO_WA, esc, money, short, norm, telefonos, foto, leerProductos, unitOf, priceOf, plural, cant, porU, etiquetaStock } from './comun.js';
import { leerHoja, EJEMPLOS } from './hoja.js';

const HOJA_FIJA = '';                         // si usas tu propia copia de esta página, pega aquí el id de tu hoja
const $ = s => document.querySelector(s);
const DATOS = $('#datos') ? JSON.parse($('#datos').textContent) : null, SLUG = DATOS?.slug;
const HOJA = SLUG ? '' : (new URLSearchParams(location.search).get('h') || HOJA_FIJA || '').trim();
const ES_EJEMPLO = Object.hasOwn(EJEMPLOS, HOJA), DENTRO = window.top !== window;

let S = {cfg:{}, P:[], cats:[]}, guardada = null;   // guardada = {v, cfg, productos} de una tienda sin hoja
let cart = {}, filter = {cat:'', q:''}, detail = null, cartStep = 'edit', avisos = [], falta = '', revisando = false, enviado = false;
let order = {nombre:'', dni:'', cel:'', ciudad:'', referencia:'', agencia:'Shalom', entrega:'', nota:''};
const KEY = 'catalogo-cart-' + (SLUG ? '@'+SLUG : HOJA), KEYO = KEY + '-datos';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch(e){} };
const saveO = () => { try { sessionStorage.setItem(KEYO, JSON.stringify(order)); } catch(e){} };

/* ---------- Pedido ---------- */
const byId = id => S.P.find(p => p.id === id);
const opKey = o => norm(o) || encodeURIComponent(o);
const keyOf = (id,k,op) => id+':'+k+(op ? ':'+opKey(op) : '');       // producto : forma de venta [: opción]
const opOf = (p,key) => p.ops.find(o => opKey(o) === key.split(':')[2]) || '';
const usedBy = (p, except) => Object.entries(cart).reduce((s,[k,q]) => { const [id,u] = k.split(':'); return id === p.id && k !== except && unitOf(p,u) ? s + q*unitOf(p,u).n : s; }, 0);
const maxQty = (p,k,key) => p.stock == null ? 999 : Math.max(0, Math.floor((p.stock - usedBy(p, key || p.id+':'+k)) / unitOf(p,k).n));
const esMayor = () => S.P.some(p => p.units.some(u => u.k !== 'unidad'));
const lines = () => Object.entries(cart).map(([k,q]) => { const [id,u] = k.split(':'), p = byId(id); return {k,p,u,q,op:opOf(p,k),sub:Math.round(q*priceOf(p,u)*100)/100}; });
const total = () => lines().reduce((s,l) => s + l.sub, 0);
const titulo = l => l.p.name + (l.op ? ` (${l.op})` : '');
function clampCart(){
  for (const k of Object.keys(cart)){
    const [id,u] = k.split(':'), p = byId(id);
    if (!p || !unitOf(p,u) || (p.ops.length ? !opOf(p,k) : k.split(':')[2]) || !(cart[k] >= 1) || maxQty(p,u,k) < 1) delete cart[k];
    else cart[k] = Math.max(1, Math.min(Math.floor(cart[k]), maxQty(p,u,k)));
  }
  save();
}
/* Pedidos guardados antes del 29-dic-2026: la clave llevaba el número de fila */
function migra(){ for (const k of Object.keys(cart)){ const m = k.match(/^p\d+-([a-z0-9_]*)(:.*)$/); if (!m || byId(k.split(':')[0])) continue; const p = S.P.find(p => p.id.slice(0,20) === m[1]); if (p) cart[p.id + m[2]] = cart[k]; delete cart[k]; } }

/* Pone datos nuevos y dice qué cambió en el pedido del comprador */
function poner(cfg, filas){
  const antes = S.P.length ? lines().map(l => ({...l, precio: priceOf(l.p,l.u), t: titulo(l)})) : [];
  const r = leerProductos(filas); S = {cfg, P:r.P, cats:r.cats};
  if (filter.cat && !S.cats.some(c => c.k === filter.cat)) filter.cat = '';
  clampCart();
  const que = [];
  for (const a of antes){
    if (!(a.k in cart)){ que.push(byId(a.p.id) ? `${a.t}: se agotó. Lo quitamos.` : `${a.t}: ya no está. Lo quitamos.`); continue; }
    const p = byId(a.p.id), n = priceOf(p, a.u);
    if (n !== a.precio) que.push(`${a.t}: ahora cuesta ${money(n)}. Antes ${money(a.precio)}.`);
    if (cart[a.k] < a.q) que.push(`${a.t}: solo ${cart[a.k] === 1 ? 'queda' : 'quedan'} ${cart[a.k]}. Pediste ${a.q}.`);
  }
  return que;
}
/* Refresca la pantalla sin perder lo que la persona está escribiendo */
function pintar(que = []){
  if (que.length){ avisos = [...new Set([...avisos, ...que])]; cartStep = 'edit'; if (!$('#sheetCart').classList.contains('on')) toast('Cambió algo en tu pedido'); }
  cabecera(); renderChips(); renderGrid(); renderBar();
  if ($('#sheetDetail').classList.contains('on')){ if (byId(detail.id)){ const p = byId(detail.id); if (!unitOf(p, detail.unit)) detail.unit = p.units[0].k; if (detail.op && !p.ops.includes(detail.op)) detail.op = ''; conFoco(renderDetail); } else { closeSheets(); toast('Ese producto ya no está'); } }
  if ($('#sheetCart').classList.contains('on')){ conFoco(renderCart); if (que.length) $('#sheetCart .sh-body').scrollTop = 0; }
}
function conFoco(f){ const a = document.activeElement, id = a?.id, s = a?.selectionStart, y = $('.sheet.on .sh-body')?.scrollTop; f(); if (y) $('.sheet.on .sh-body').scrollTop = y; if (id && document.getElementById(id) && a !== document.getElementById(id)){ const n = document.getElementById(id); n.focus({preventScroll:true}); try { n.setSelectionRange(s, s); } catch(e){} } }

/* ---------- Datos: al abrir y en vivo ---------- */
let ultima = 0, leyendo = null, firma = '';
async function traer(){
  if (SLUG){ const r = await fetch('/api/t/'+SLUG, {cache:'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined}); if (r.status === 404) return {no:true}; if (!r.ok) throw new Error('red'); guardada = await r.json(); return {cfg:guardada.cfg, filas:guardada.productos}; }
  return leerHoja(HOJA);
}
function refrescar(){
  return leyendo ||= (async () => {
    try { const d = await traer(); ultima = Date.now(); if (d.no) return ['no']; const f = JSON.stringify([d.cfg, d.filas]); if (f === firma) return []; firma = f; const que = poner(d.cfg, d.filas); pintar(que); return que; }
    finally { leyendo = null; }
  })();
}
function enVivo(){
  if (ES_EJEMPLO) return;
  let ws = null, espera = 1000, ping = 0;
  const visible = () => document.visibilityState === 'visible';
  const conecta = () => {
    if (!SLUG || ws || !visible()) return;
    ws = new WebSocket(location.origin.replace(/^http/,'ws') + '/api/t/' + SLUG + '/vivo');
    ws.onopen = () => { espera = 1000; clearInterval(ping); ping = setInterval(() => { try { ws?.send('ping'); } catch(e){} }, 45000); };
    ws.onmessage = e => {
      if (e.data === 'pong') return; const m = JSON.parse(e.data);
      if (m.hola){ if (m.v !== guardada.v) refrescar().catch(() => {}); return; }
      if (m.v !== guardada.v + 1){ if (m.v > guardada.v) refrescar().catch(() => {}); return; }
      const M = new Map(guardada.productos.map(p => [p.id, p])), nuevos = m.cambios.filter(p => !M.has(p.id));
      m.borrados.forEach(id => M.delete(id)); m.cambios.forEach(p => M.has(p.id) && M.set(p.id, p));
      guardada = {v:m.v, cfg:m.cfg || guardada.cfg, productos:[...nuevos, ...M.values()]}; ultima = Date.now(); firma = '';
      pintar(poner(guardada.cfg, guardada.productos));
    };
    ws.onclose = e => { ws = null; clearInterval(ping); if (e.code === 4004) return noAbre('no'); if (visible()) setTimeout(conecta, espera); espera = Math.min(espera*2, 30000); };
  };
  conecta();
  document.addEventListener('visibilitychange', () => { if (visible()){ conecta(); if (Date.now() - ultima > 5000) refrescar().catch(() => {}); } });
  addEventListener('online', () => { conecta(); refrescar().catch(() => {}); });
  /* la hoja de Google no avisa: se vuelve a leer cada 20 segundos mientras la miran */
  setInterval(() => { if (visible() && navigator.onLine !== false && (SLUG ? !ws || ws.readyState !== 1 : true) && Date.now() - ultima > 18000) refrescar().catch(() => {}); }, 20000);
}

/* Formas de entrega de la tienda. Sin el dato: agencia y recojo. */
const ENT = {delivery:{t:'Que me lo traigan', s:'Delivery'}, envio:{t:'Que me lo manden', s:'Por agencia'}, recojo:{t:'Lo recojo', s:'En la tienda'}};
function entregas(){
  const v = norm(S.cfg.entregas || ''), L = [];
  if (/delivery|domicilio/.test(v)) L.push('delivery');
  if (/agencia|provincia|envio/.test(v)) L.push('envio');
  if (/recojo|recoge|tienda|local/.test(v)) L.push('recojo');
  const out = L.length ? L : ['envio','recojo'];
  if (!out.includes(order.entrega)) order.entrega = out[0];
  return out;
}
const pideDni = () => order.entrega === 'envio';

/* ---------- Pantalla ---------- */
function renderCatalog(){
  $('#app').innerHTML = `<div id="cab"></div>
  <div class="tools" style="top:0">
    <label class="search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b667c" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input id="q" type="search" placeholder="Busca un producto" autocomplete="off" aria-label="Buscar producto"></label>
    <div class="chips" id="chips" role="group" aria-label="Tipos de producto"></div>
  </div>
  <main class="grid" id="grid"></main>
  <footer class="foot">${ES_EJEMPLO ? '<b>Esto es un ejemplo</b> con productos inventados.<br>' : ''}
    <a href="/?utm_source=tienda" target="_top">Crea tu tienda gratis</a> · Hecho por <a href="https://devnyro.com/?utm_source=tienda-virtual&utm_medium=referral&utm_campaign=hecho-por-nyro" target="_blank" rel="noopener">Nyro</a></footer>`;
  cabecera(); renderChips(); renderGrid(); renderBar();
}
function cabecera(){
  const c = S.cfg, el = $('#cab'); if (!el) return;
  const color = /^#[0-9a-f]{6}$/i.test(c.color||'') ? c.color : '', st = document.documentElement.style;
  if (color){ st.setProperty('--violet', color); st.setProperty('--violet-deep', color); st.setProperty('--glow', `color-mix(in srgb, ${color} 72%, #fff)`); st.setProperty('--violet-soft', `color-mix(in srgb, ${color} 10%, #fff)`); }
  const hayStock = S.P.some(p => p.stock != null), n = c.nombre || 'Mi tienda'; document.title = n;
  const ini = n.trim().split(/\s+/).map(w => [...w][0]).join('').slice(0,2).toUpperCase();
  const d = new Date().toLocaleDateString('es-PE',{weekday:'long',day:'numeric',month:'long'});
  const h = `<header class="hero" style="padding-bottom:44px">
    <div class="brand">${c.logo && foto(c.logo) ? `<img class="logo" src="${esc(foto(c.logo))}" alt="">` : `<div class="dot" aria-hidden="true">${esc(ini)}</div>`}</div>
    <h1>${esc(c.titulo || n)}</h1>
    <p>${esc(c.envios || c.lema || 'Elige y pide por WhatsApp')}</p>
  </header>
  <div class="today" style="margin-top:-28px"><i class="pulse" aria-hidden="true"></i>
    <div><b>${hayStock ? 'Precios y stock de hoy' : 'Precios de hoy'}</b><small>${esc(d[0].toUpperCase()+d.slice(1))}</small></div>
    ${c.direccion ? `<div class="addr" style="max-width:48%;white-space:normal">${esc(c.direccion)}</div>` : ''}</div>`;
  if (el.h !== h){ el.innerHTML = h; el.h = h; }
}
function renderChips(){ const L = S.cats.length > 1 ? [{k:'',t:'Todo'}, ...S.cats] : []; $('#chips').innerHTML = L.map(c => `<button class="chip" type="button" aria-pressed="${filter.cat===c.k}" data-cat="${esc(c.k)}">${esc(c.t)}</button>`).join(''); }
const sinFoto = p => `<span class="nopic">${p?.emoji ? esc(p.emoji) : '📦'}</span>`;
const imgTag = p => p.img ? `<img data-foto src="${esc(p.img)}" alt="" loading="lazy" decoding="async">` : sinFoto(p);
document.addEventListener('error', e => { if (e.target.matches?.('img[data-foto]')) e.target.outerHTML = sinFoto(); else if (e.target.matches?.('img.logo')) e.target.remove(); }, true);
function renderGrid(){
  const q = norm(filter.q), grid = $('#grid'); if (!grid) return;
  if (!S.P.length){ grid.innerHTML = '<p class="empty">Esta tienda todavía no puso sus productos.</p>'; return; }
  const list = S.P.filter(p => (!filter.cat || p.catk === filter.cat) && (!q || norm(p.name+' '+p.cod+' '+p.cat+' '+p.desc).includes(q)));
  grid.innerHTML = list.length ? list.map(p => {
    const st = etiquetaStock(p), out = st?.cls === 'out', inC = Object.keys(cart).some(k => k.startsWith(p.id+':'));
    const tot = p.units.filter(u => u.k !== 'unidad').map(u => `${u.label} (${cant(u.n)}): <b>${short(priceOf(p,u.k))}</b>`).join('<br>');
    const chip = p.ops.join(' · ');
    return `<article class="card ${out?'out':''}">
      <button class="cardbtn" type="button" data-open="${esc(p.id)}" aria-label="Ver ${esc(p.name)}"></button>
      <div class="pic" style="background:#f1eef6">${imgTag(p)}${st ? `<span class="stock ${st.cls}">${esc(st.txt)}</span>` : ''}</div>
      <div class="info">${p.cod ? `<div class="code">Código ${esc(p.cod)}</div>` : ''}<div class="name">${esc(p.name)}</div>
        <div class="price"><b class="num">${short(p.cu)}</b><span>${esc(porU(p))}</span></div>
        ${tot ? `<div class="tot num">${tot}</div>` : ''}
        <div class="row">${chip ? `<span class="min" title="${esc(chip)}">${esc(chip)}</span>` : '<span></span>'}
          ${inC ? `<button class="add incart" type="button" data-open="${esc(p.id)}" aria-label="${esc(p.name)} está en tu pedido">✓</button>` : `<button class="add" type="button" data-${p.ops.length ? 'open' : 'quick'}="${esc(p.id)}" ${out?'disabled':''} aria-label="Agregar ${esc(p.name)}">+</button>`}</div>
      </div></article>`;
  }).join('') : `<p class="empty">No encontramos${filter.q ? ` “${esc(filter.q)}”` : ' productos'}.</p>`;
}
function renderBar(bump){
  const L = lines(), bar = $('#bar');
  $('#barCount').textContent = L.length;
  $('#barSmall').textContent = L.length === 1 ? 'producto en tu pedido' : 'productos en tu pedido';
  $('#barTotal').textContent = money(total());
  bar.classList.toggle('on', L.length > 0 && !$('.sheet.on'));
  if (bump){ bar.classList.remove('bump'); void bar.offsetWidth; bar.classList.add('bump'); }
}
function toast(t){ const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2000); }

/* El botón Atrás del celular cierra lo que está abierto y vuelve a los productos */
let lastFocus = null, esperaPop = false;
function openSheet(id){
  lastFocus = document.activeElement; document.querySelectorAll('.sheet.on').forEach(s => s.classList.remove('on'));
  $('#'+id).classList.add('on'); $('#veil').classList.add('on'); document.body.style.overflow = 'hidden'; renderBar();
  if (!history.state?.hoja) history.pushState({hoja:1}, '');
  const x = $('#'+id+' .x'); if (x) setTimeout(() => x.focus({preventScroll:true}), 60);
}
function closeSheets(porAtras){
  if (!$('.sheet.on')) return;
  document.querySelectorAll('.sheet.on').forEach(s => s.classList.remove('on')); $('#veil').classList.remove('on'); document.body.style.overflow = '';
  if (porAtras !== true && history.state?.hoja){ esperaPop = true; history.back(); }
  renderGrid(); renderBar(); if (lastFocus?.isConnected) lastFocus.focus({preventScroll:true});
}
addEventListener('popstate', () => { if (esperaPop){ esperaPop = false; if ($('.sheet.on') && !history.state?.hoja) history.pushState({hoja:1}, ''); return; } closeSheets(true); });

const head = t => `<div class="grab"></div><div class="sh-head"><h2>${t}</h2><button class="x" type="button" data-close aria-label="Cerrar">✕</button></div>`;
function openDetail(id){ const p = byId(id); if (!p) return; const prev = Object.keys(cart).find(k => k.startsWith(id+':')), k = prev ? prev.split(':')[1] : p.units[0].k, op = p.ops.length ? (prev && opOf(p,prev)) || (p.ops.length === 1 ? p.ops[0] : '') : ''; detail = {id, unit:k, op, qty: cart[keyOf(id,k,op)] || 1}; renderDetail(); openSheet('sheetDetail'); }
function renderDetail(){
  const p = byId(detail.id), u = unitOf(p, detail.unit), key = keyOf(p.id,u.k,detail.op), max = maxQty(p,u.k,key), st = etiquetaStock(p), out = max < 1, has = cart[key], sinOp = p.ops.length && !detail.op;
  if (!out) detail.qty = Math.max(1, Math.min(detail.qty, max));
  const facts = [u.n > 1 ? ['Vienen', cant(u.n)] : null, st ? ['Quedan', st.cls === 'out' ? 'Agotado' : st.txt.replace(/^(Hay|Quedan?) /,''), st.cls || 'ok'] : null, u.n > 1 ? ['Cada uno', short(u.precio ? u.precio/u.n : p.cu)] : null].filter(Boolean);
  $('#sheetDetail').innerHTML = head('Producto') + `<div class="sh-body">
    <div class="d-pic">${imgTag(p)}</div>
    ${p.cod ? `<p class="code" style="margin-top:12px">Código ${esc(p.cod)}</p>` : ''}<h3 class="d-name" style="margin-top:4px">${esc(p.name)}</h3>${p.desc ? `<p class="d-desc">${esc(p.desc)}</p>` : ''}
    ${p.ops.length ? `<div class="ops" role="radiogroup" aria-label="Elige uno"><small>Elige uno</small>${p.ops.map(o => `<button class="chip" type="button" role="radio" aria-checked="${o===detail.op}" aria-pressed="${o===detail.op}" data-op="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : ''}
    <div class="units ${p.units.length===1?'one':p.units.length===3?'three':''}" role="radiogroup" aria-label="Cómo lo llevas">
      ${p.units.map(x => `<button class="unit" type="button" role="radio" aria-checked="${x.k===u.k}" data-unit="${x.k}"><small>${esc(x.label)}${x.n > 1 ? ' · '+cant(x.n) : ''}</small><b class="num">${short(priceOf(p,x.k))}</b></button>`).join('')}
    </div>
    ${facts.length ? `<div class="facts" style="grid-template-columns:repeat(${facts.length},1fr)">${facts.map(([a,b,c]) => `<div class="fact ${c||''}"><small>${a}</small><b class="num">${esc(b)}</b></div>`).join('')}</div>` : ''}</div>
    <div class="sh-foot"><div class="buy">
      <div class="step"><button type="button" data-dq="-1" ${out||detail.qty<=1?'disabled':''} aria-label="Menos">−</button><output class="num">${out?0:detail.qty}</output><button type="button" data-dq="1" ${out||detail.qty>=max?'disabled':''} aria-label="Más">+</button></div>
      <button class="cta" type="button" data-addcart ${out||sinOp?'disabled':''}>${out ? (st?.cls === 'out' ? 'Agotado' : 'No hay más') : sinOp ? 'Elige uno' : (has?'Cambiar':'Agregar')+' · '+money(detail.qty*priceOf(p,u.k))}</button>
    </div>${has ? `<p class="note"><button type="button" class="enlace" data-remove="${esc(key)}">Quitar de mi pedido</button></p>` : ''}</div>`;
}

/* ---------- WhatsApp ---------- */
let pickedPhone = null;
function pickPhone(){ const L = telefonos(S.cfg.whatsapp); if (!L.length) return null; if (!L.includes(pickedPhone)) pickedPhone = L[Math.floor(Math.random()*L.length)]; return pickedPhone; }
function buildMessage(){
  const L = lines(), d = new Date(), z = n => String(n).padStart(2,'0');
  const ent = {recojo:'Lo recojo en la tienda', delivery:'Delivery', envio:'Envío por ' + (order.agencia === 'Otra' ? 'agencia' : order.agencia)}[order.entrega];
  const arma = corto => [
    `*PEDIDO - ${S.cfg.nombre || 'Mi tienda'}*`, `N.º ${z(d.getDate())}${z(d.getMonth()+1)}-${z(d.getHours())}${z(d.getMinutes())}`, ``,
    ...L.map(l => { const n = unitOf(l.p,l.u).n; return corto
      ? `- ${l.q} ${plural(l.p,l.u,l.q)} ${l.p.cod || l.p.name.slice(0,32)}${l.op ? ' '+l.op : ''}: ${l.sub.toFixed(2)}`
      : `- ${l.q} ${plural(l.p,l.u,l.q)}${n > 1 ? ` (${cant(n)})` : ''}${l.p.cod ? ', código '+l.p.cod : ''}: ${titulo(l)}, ${money(l.sub)}`; }), ``,
    `*Total: ${money(total())}*`, ``,
    `Nombre: ${order.nombre.trim()}`,
    pideDni() && order.dni.trim() ? `DNI o RUC: ${order.dni.trim()}` : null,
    order.cel.trim() ? `Celular: ${order.cel.trim()}` : null,
    `Entrega: ${ent}`,
    order.entrega === 'envio' ? `Ciudad: ${order.ciudad.trim()}` : null,
    order.entrega === 'delivery' ? `Dirección: ${order.ciudad.trim()}` : null,
    order.entrega === 'delivery' && order.referencia.trim() ? `Referencia: ${order.referencia.trim()}` : null,
    order.nota.trim() ? `Nota: ${order.nota.trim()}` : null
  ].filter(x => x !== null).join('\n');
  const m = arma(false); return encodeURIComponent(m).length > 3500 ? arma(true) : m;
}
const waURL = (ph, msg) => `https://wa.me/${ph}?text=${encodeURIComponent(msg)}`;
const queFalta = () => !order.nombre.trim() ? ['fNombre','Escribe tu nombre.'] : order.entrega === 'envio' && !order.ciudad.trim() ? ['fCiudad','Escribe tu ciudad.'] : order.entrega === 'delivery' && !order.ciudad.trim() ? ['fCiudad','Escribe tu dirección.'] : null;
const cuadroAvisos = () => avisos.length ? `<div class="cambio" role="alert"><b>Cambió algo en tu pedido</b><ul>${avisos.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div>` : '';
function renderCart(){
  const L = lines(), el = $('#sheetCart'), modos = entregas();
  if (!L.length){ el.innerHTML = head('Tu pedido') + `<div class="sh-body">${cuadroAvisos()}<p class="empty">Todavía no elegiste nada.</p></div><div class="sh-foot"><button class="cta ghost" type="button" data-close style="width:100%">Ver productos</button></div>`; return; }
  if (cartStep === 'send'){
    const msg = buildMessage(), ph = pickPhone() || (ES_EJEMPLO ? NYRO_WA : null);
    el.innerHTML = head('Revisa tu pedido') + `<div class="sh-body"><div class="phone"><div class="wa-head"><div class="av">✓</div><div><b>${esc(S.cfg.nombre || 'Mi tienda')}</b><small>WhatsApp</small></div></div><div class="bubble">${esc(msg).replace(/\*(.+?)\*/g,'<b>$1</b>')}</div></div>
      <div id="envio">${falta === 'red' ? '<div class="cambio" role="alert"><b>No hay internet</b><p>Tu pedido sigue aquí. Prueba otra vez.</p></div>' : ''}</div>
      <p class="note">${ES_EJEMPLO ? 'Es un ejemplo. Este mensaje llegaría a la tienda.' : ph ? 'Se abre WhatsApp. Ahí toca enviar.' : '<b>Esta tienda todavía no puso su WhatsApp.</b>'}</p>
      ${ph && !ES_EJEMPLO ? '<p class="note">La tienda te confirma si todavía hay.</p>' : ''}</div>
      <div class="sh-foot">${ph ? `<a class="cta wa" target="_blank" rel="noopener" id="waLink" href="${esc(waURL(ph,msg))}">${revisando ? 'Un momento…' : 'Enviar por WhatsApp'}</a>` : ''}
      <p class="note"><button type="button" class="enlace" data-step="edit">← Cambiar algo</button> &nbsp; <button type="button" class="enlace" data-copiar>Copiar pedido</button>${enviado ? ' &nbsp; <button type="button" class="enlace" data-vaciar>Ya lo envié</button>' : ''}</p></div>`;
    return;
  }
  el.innerHTML = head('Tu pedido') + `<div class="sh-body">${cuadroAvisos()}
    ${L.map(l => { const u = unitOf(l.p,l.u); return `<div class="line"><div class="th">${imgTag(l.p)}</div><div><b>${esc(titulo(l))}</b><small class="num">${u.n > 1 ? `${esc(u.label)} de ${cant(u.n)}` : `${short(l.p.cu)} ${esc(porU(l.p))}`}</small></div>
      <div class="r"><b class="num">${money(l.sub)}</b><div class="step sm"><button type="button" data-cq="-1" data-k="${esc(l.k)}" aria-label="${l.q<=1?'Quitar':'Menos'}">${l.q<=1?'🗑':'−'}</button><output class="num">${l.q}</output><button type="button" data-cq="1" data-k="${esc(l.k)}" ${l.q>=maxQty(l.p,l.u,l.k)?'disabled':''} aria-label="Más">+</button></div></div></div>`; }).join('')}
    <div class="sum"><div>Total<small>${order.entrega === 'recojo' ? '' : 'Sin contar el envío'}</small></div><b class="num">${money(total())}</b></div>
    <div class="form">
      <label>Tu nombre<input id="fNombre" value="${esc(order.nombre)}" autocomplete="name" maxlength="60"></label>
      <div><div class="lab">¿Cómo lo recibes?</div>
        <div class="seg" role="radiogroup" style="grid-template-columns:repeat(${modos.length},1fr)">${modos.map(m => `<button type="button" role="radio" aria-checked="${order.entrega===m}" data-ent="${m}">${ENT[m].t}<small>${m === 'recojo' && S.cfg.direccion ? esc(S.cfg.direccion.split(',')[0]) : ENT[m].s}</small></button>`).join('')}</div></div>
      ${order.entrega==='envio' ? `<div class="dos"><label>Tu ciudad<input id="fCiudad" value="${esc(order.ciudad)}" maxlength="40"></label><label>Agencia<select id="fAgencia">${['Shalom','Marvisur','Olva','Otra'].map(a => `<option ${order.agencia===a?'selected':''}>${a}</option>`).join('')}</select></label></div>
      <label>DNI o RUC (lo pide la agencia)<input id="fDni" value="${esc(order.dni)}" inputmode="numeric" maxlength="11"></label>` : ''}
      ${order.entrega==='delivery' ? `<label>Tu dirección<input id="fCiudad" value="${esc(order.ciudad)}" autocomplete="street-address" maxlength="120"></label><label>Referencia (si quieres)<input id="fRef" value="${esc(order.referencia)}" maxlength="80"></label>` : ''}
      <label>Tu celular (si quieres)<input id="fCel" value="${esc(order.cel)}" inputmode="tel" autocomplete="tel" maxlength="15"></label>
      <label>Una nota (si quieres)<input id="fNota" value="${esc(order.nota)}" maxlength="120"></label>
      ${S.cfg.pago ? `<p class="note" style="text-align:left;margin:0"><b>Cómo pagas:</b> ${esc(S.cfg.pago)}</p>` : ''}
    </div></div>
    <div class="sh-foot"><p class="falta" id="falta" role="alert">${esc(falta === 'red' ? '' : falta)}</p><button class="cta wa" type="button" data-step="send" style="width:100%">Ver mi pedido</button><p class="note">Primero lo revisas y después lo mandas</p></div>`;
}
async function enviar(e){
  if (ES_EJEMPLO || DENTRO) return;                 // en los ejemplos el enlace abre normal
  e.preventDefault(); if (revisando) return;
  revisando = true; falta = ''; renderCart();
  let que; try { que = await refrescar(); } catch(err){ que = null; }
  revisando = false;
  if (que === null){ falta = 'red'; return renderCart(); }
  if (que[0] === 'no') return noAbre('no');
  if (que.length || cartStep !== 'send' || !$('#sheetCart').classList.contains('on')) return;   // cambió algo: que lo vea antes de mandar
  const ph = pickPhone(); if (!ph || !lines().length) return renderCart();
  enviado = true; const url = waURL(ph, buildMessage()); renderCart(); location.href = url;
}

/* ---------- Eventos ---------- */
document.addEventListener('click', e => {
  if (e.target.closest('#waLink')) return enviar(e);
  const t = e.target.closest('button,[data-close]'); if (!t){ if (e.target.id === 'veil') closeSheets(); return; }
  const d = t.dataset;
  if ('close' in d) return closeSheets();
  if ('cat' in d){ filter.cat = d.cat; renderChips(); renderGrid(); return; }
  if (d.open) return openDetail(d.open);
  if (d.quick){ const p = byId(d.quick), u = p.units.find(u => maxQty(p,u.k) >= 1); if (!u) return; cart[p.id+':'+u.k] = 1; save(); renderGrid(); renderBar(true); toast(`Agregaste 1 ${plural(p,u.k,1)}`); return; }
  if (d.unit){ detail.unit = d.unit; detail.qty = cart[keyOf(detail.id,d.unit,detail.op)] || 1; return renderDetail(); }
  if (d.op){ detail.op = d.op; detail.qty = cart[keyOf(detail.id,detail.unit,d.op)] || 1; return renderDetail(); }
  if (d.dq){ detail.qty += +d.dq; return renderDetail(); }
  if ('addcart' in d){ cart[keyOf(detail.id,detail.unit,detail.op)] = detail.qty; enviado = false; clampCart(); closeSheets(); renderBar(true); toast('Agregado a tu pedido'); return; }
  if (d.remove){ delete cart[d.remove]; save(); closeSheets(); return; }
  if (d.cq){ const [id,u] = d.k.split(':'), p = byId(id), q = cart[d.k] + (+d.cq); if (q < 1) delete cart[d.k]; else cart[d.k] = Math.min(q, maxQty(p,u,d.k)); save(); return conFoco(renderCart); }
  if (d.ent){ if (d.ent !== order.entrega) order.ciudad = ''; order.entrega = d.ent; falta = ''; saveO(); return conFoco(renderCart); }
  if ('copiar' in d){ const m = buildMessage(); Promise.resolve(navigator.clipboard?.writeText(m) ?? Promise.reject()).then(() => toast('Pedido copiado'), () => toast('No se pudo copiar. Mantén el dedo sobre el texto.')); return; }
  if ('vaciar' in d){ cart = {}; avisos = []; enviado = false; cartStep = 'edit'; save(); closeSheets(); toast('Listo. Puedes hacer otro pedido.'); return; }
  if (d.step){
    if (d.step === 'send'){ const f = queFalta(); if (f){ falta = f[1]; renderCart(); const i = document.getElementById(f[0]); i.classList.add('mal'); i.focus(); i.scrollIntoView({block:'center'}); return; } avisos = []; }
    falta = ''; cartStep = d.step; renderCart(); $('#sheetCart .sh-body').scrollTop = 0; return;
  }
  if (t.id === 'bar'){ cartStep = 'edit'; falta = ''; renderCart(); openSheet('sheetCart'); }
});
const CAMPOS = {fNombre:'nombre', fDni:'dni', fCel:'cel', fCiudad:'ciudad', fAgencia:'agencia', fRef:'referencia', fNota:'nota'};
document.addEventListener('input', e => {
  const id = e.target.id, v = e.target.value;
  if (id === 'q'){ filter.q = v; renderGrid(); }
  if (CAMPOS[id]){ order[CAMPOS[id]] = v; saveO(); e.target.classList.remove('mal'); if (falta){ falta = ''; $('#falta').textContent = ''; } }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheets(); if (e.key === 'Enter' && e.target.id === 'q') e.target.blur(); });

/* ---------- Inicio ---------- */
function noAbre(cual){
  closeSheets(true); $('#bar').classList.remove('on');
  const red = cual === 'red';
  $('#app').innerHTML = `<div class="g-wrap"><div class="g-step" style="margin-top:30px"><h3>${red ? 'No hay internet' : 'Esta tienda no está abierta'}</h3><p>${red ? 'Revisa tu conexión y prueba otra vez.' : 'Pídele a la tienda su enlace nuevo.'}</p>
    <button class="cta" type="button" id="otra">Probar otra vez</button>
    ${red ? '' : `<details><summary>¿Es tu tienda?</summary><p>${SLUG ? 'Revisa que el enlace esté bien escrito.' : 'Abre tu hoja, toca Compartir y elige «Cualquier persona con el enlace».'} <a href="/">Crea tu tienda gratis</a>.</p></details>`}</div></div>`;
  $('#otra').onclick = () => location.reload();
}
(async function init(){
  if (history.state?.hoja) history.replaceState(null, '');
  try { cart = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch(e){ cart = {}; }
  try { Object.assign(order, JSON.parse(sessionStorage.getItem(KEYO) || '{}')); } catch(e){}
  try {
    let d;
    if (SLUG){ if (!DATOS.tienda) return noAbre('no'); guardada = DATOS.tienda; d = {cfg:guardada.cfg, filas:guardada.productos}; }
    else d = await leerHoja(HOJA);
    const r = leerProductos(d.filas); S = {cfg:d.cfg, P:r.P, cats:r.cats}; ultima = Date.now(); firma = JSON.stringify([d.cfg, d.filas]);
    migra();
    const guard = {...cart}; clampCart(); if (Object.keys(guard).some(k => cart[k] !== guard[k])) avisos = ['Algunos productos se agotaron o cambiaron.'];
    renderCatalog(); enVivo();
  } catch(e){ noAbre(navigator.onLine === false ? 'red' : 'cerrada'); }
})();
