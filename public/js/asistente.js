/* Acomoda una lista (Excel, CSV o texto pegado) en productos. Reglas propias, sin IA.
   Nunca inventa: lo que no entiende lo pregunta y lo que falta lo deja vacío. */
import { norm, vacio, precio, cantidad, esSi, lista, leerProductos, limpiaProducto, foto as urlFoto, esEmoji } from './comun.js';
import { separador } from './excel.js';

const R = {
  costo: /(^|_)(costos?|cost|compras?|p_compra|margen|ganancia|utilidad|proveedor(es)?|inversion)(_|$)/,
  ignora: /^(total|importe|sub_?total|valor_total|monto|igv|fecha.*|vendidos?|ventas?|n|nro|num|numero|no|item_n|total_.*)$/,
  precio_caja: /^(precio|p|pv|p_v|costo)?_?(de_|por_|x_|la_)*(caja|cja|bulto)(_precio|_s)?$|^precio_.*(caja|bulto)/,
  piezas_caja: /^(piezas|pzas|pzs|pz|unidades|unids?|unds?|u|cant|cantidad)_?(por_|x_|en_|de_|la_)*(caja|cja|bulto)$|^(contenido|trae|vienen|empaque|unidades_caja|x_caja|caja_x|caja_de)$/,
  piezas_media_caja: /^(piezas|unidades|unds?)_?(por_|x_)*media_caja$/,
  stock_cajas: /^(stock|saldo|cant|cantidad)_(en_|de_)?cajas$/,
  stock: /^(stock.*|cant|cantidad|cantidades|saldo.*|existencias?|inventario|disponibles?|quedan|hay|unidades_disponibles|en_almacen|almacen)$/,
  codigo: /^(codigos?|cod|sku|ref|referencia|codigo_(de_)?(producto|articulo|barras?|interno)|cod_.*|id)$/,
  precio: /^(precios?|p_?unit(ario)?|p_?u|pu|precio_.*|p_?venta|pv|pvp|p_v|valor(_unitario|_venta)?|unitario|venta_s|p_s|costo_venta)$/,
  nombre: /^(nombres?|productos?|articulos?|mercaderias?|nombre_.*|producto_.*|articulo_.*|descripcion_(del_|de_)?(producto|articulo)|modelos?|platos?|prendas?)$/,
  descripcion: /^(descripcion.*|detalles?|observacion(es)?|caracteristicas|notas?)$/,
  item: /^items?$/,
  categoria: /^(categorias?|tipos?(_de_producto)?|rubros?|lineas?|familias?|grupos?|seccion|clase)$/,
  se_vende_por: /^(unidad(_de_medida)?|um|u_m|u_medida|und|se_vende_por|medida|presentacion|unid_med)$/,
  talla: /^(tallas?|numeros?_de_talla|medidas|size)$/,
  color: /^(colou?r(es)?)$/,
  opciones: /^(opciones|sabores|sabor|variantes?|variedades)$/,
  foto: /^(fotos?|imagen(es)?|img|url(_foto|_imagen)?|link(_foto)?)$/,
  vende_docena: /^vende_docena$/, vende_unidad: /^vende_unidad$/, oculto: /^(oculto|esconder|ocultar)$/
};
const ORDEN = ['ignora','piezas_media_caja','stock_cajas','piezas_caja','precio_caja','costo','vende_docena','vende_unidad','oculto','stock','codigo','precio','descripcion','nombre','item','categoria','se_vende_por','talla','color','opciones','foto'];
export const campoDe = t => { const n = norm(t); if (!n) return null; if (n.length > 45) return null; return ORDEN.find(k => R[k].test(n)) || null; };
const t = v => String(v ?? '').trim();
const conTexto = v => /[a-záéíóúñ]{2}/i.test(t(v));

/* Busca la fila de títulos entre las primeras 25 y dice qué es cada columna */
function encabezado(filas){
  let mejor = null;
  for (let f = 0; f < Math.min(filas.length, 25); f++){
    const cs = Array.from(filas[f], x => typeof x === 'string' ? campoDe(x) : null), u = new Set(cs.filter(Boolean));
    const tieneNombre = ['nombre','descripcion','item'].some(k => u.has(k)), tienePrecio = u.has('precio') || u.has('precio_caja');
    const p = u.size + (tieneNombre ? 2 : 0) + (tienePrecio ? 2 : 0);
    if (u.size >= 2 && (tieneNombre || tienePrecio) && (!mejor || p > mejor.p)) mejor = {f, cs, p, tieneNombre, tienePrecio};
  }
  return mejor;
}
const muestra = (filas, c) => filas.map(r => r[c]).filter(x => !vacio(x)).slice(0, 3).map(t).join(', ');
const esNum = v => !vacio(v) && !Number.isNaN(precio(v));

function hoja(h, resp, k, avisos, preguntas){
  const filas = h.filas, enc = encabezado(filas), rol = {}, extra = [], tit = enc ? Array.from(filas[enc.f], t) : [];
  const ini = enc ? enc.f + 1 : 0, cuerpo = filas.slice(ini).map((r,i) => Object.assign(Array.from(r, x => x ?? ''), {nf: ini+i}));
  const con = cuerpo.filter(r => r.some(x => !vacio(x))), ancho = Math.max(0, ...con.map(r => r.length));
  const cols = [...Array(ancho).keys()].filter(c => con.some(r => !vacio(r[c])));
  const porRol = {}; if (enc) enc.cs.forEach((x,c) => { if (x && cols.includes(c)) (porRol[x] ||= []).push(c); });

  /* nombre: si solo hay «descripción» o «item» con palabras, ese es el nombre */
  const palabras = c => con.filter(r => conTexto(r[c])).length;
  if (porRol.nombre) rol.nombre = porRol.nombre.sort((a,b) => palabras(b)-palabras(a))[0];
  else for (const x of ['descripcion','item']){ const c = (porRol[x]||[]).find(c => palabras(c) >= con.length*.4); if (c != null){ rol.nombre = c; porRol[x] = porRol[x].filter(y => y !== c); break; } }
  for (const x of ['codigo','categoria','se_vende_por','talla','color','opciones','foto','descripcion','stock_cajas','stock','piezas_caja','piezas_media_caja','precio_caja','vende_docena','vende_unidad','oculto']) if (porRol[x]?.length) rol[x] = porRol[x][0];
  const libres = cols.filter(c => !Object.values(rol).includes(c) && !['costo','ignora','precio'].includes(enc?.cs[c]));
  if (rol.nombre == null){
    const c = libres.filter(c => palabras(c) >= con.length*.4);
    if (!c.length) return null;
    if (c.length === 1 || !enc) rol.nombre = c.sort((a,b) => con.reduce((s,r) => s + t(r[b]).length - t(r[a]).length, 0))[0];
    else if (resp[k+'nombre'] != null) rol.nombre = +resp[k+'nombre'];
    else { preguntas.push({id:k+'nombre', texto:'¿Dónde está el nombre del producto?', opciones: c.slice(0,6).map(x => ({v:String(x), t: tit[x] || 'Columna '+(x+1), s: muestra(con,x)}))}); return {pendiente:true}; }
  }
  /* precio: si hay más de uno, o ninguno con título claro, se pregunta */
  let ps = (porRol.precio || []).filter(c => con.some(r => !vacio(r[c])));
  if (!ps.length && rol.precio_caja == null){ ps = libres.filter(c => c !== rol.nombre && con.filter(r => esNum(r[c]) || /s\/|\d[.,]\d\d/i.test(t(r[c]))).length >= con.length*.4); if (ps.length === 1 && enc && tit[ps[0]] && resp[k+'precio'] == null) ps.duda = true; }
  if (ps.length > 1 || ps.duda){
    if (resp[k+'precio'] == null){ preguntas.push({id:k+'precio', texto:'¿Qué precio ven tus clientes?', opciones: [...ps.slice(0,6).map(c => ({v:String(c), t: tit[c] || 'Columna '+(c+1), s: muestra(con,c)})), {v:'no', t:'Ninguno de estos'}]}); return {pendiente:true}; }
    if (resp[k+'precio'] !== 'no') rol.precio = +resp[k+'precio'];
    ps.filter(c => c !== rol.precio).forEach(c => extra.push(tit[c] || 'Columna '+(c+1)));
  } else if (ps.length) rol.precio = ps[0];
  if (rol.precio != null && rol.precio_caja == null && rol.piezas_caja != null && !/unit|unidad|_u$|c_u/.test(norm(tit[rol.precio]))){
    if (resp[k+'de'] == null){ preguntas.push({id:k+'de', texto:'¿Este precio es de uno o de la caja?', ejemplo: ejemplo(con, rol), opciones:[{v:'uno', t:'De uno'},{v:'caja', t:'De la caja'}]}); return {pendiente:true}; }
    if (resp[k+'de'] === 'caja'){ rol.precio_caja = rol.precio; delete rol.precio; }
  }
  if (rol.stock != null && rol.piezas_caja != null && rol.stock_cajas == null && con.some(r => cantidad(r[rol.stock]) > 0) && !/unid|und|pieza/.test(norm(tit[rol.stock]))){
    if (resp[k+'stock'] == null){ preguntas.push({id:k+'stock', texto:'¿Tu stock está en unidades o en cajas?', ejemplo: {n: t(con.find(r => !vacio(r[rol.stock]))?.[rol.nombre]), v: t(con.find(r => !vacio(r[rol.stock]))?.[rol.stock])}, opciones:[{v:'uno', t:'En unidades'},{v:'caja', t:'En cajas'}]}); return {pendiente:true}; }
    if (resp[k+'stock'] === 'caja'){ rol.stock_cajas = rol.stock; delete rol.stock; }
  }

  /* filas con una sola casilla escrita: pueden ser títulos («BEBIDAS») */
  const tienePrecio = r => [rol.precio, rol.precio_caja].some(c => c != null && !vacio(r[c]));
  const suelta = r => r.filter(x => !vacio(x)).length === 1 && conTexto(r.find(x => !vacio(x)));
  const util = con.filter(r => !/^(sub_?)?total(es)?(_|$)/.test(norm(r.find(x => !vacio(x)))) && !(enc && r.filter(x => !vacio(x)).every((x) => typeof x === 'string' && campoDe(x)) && r.filter(x => !vacio(x)).length > 1));
  const tits = cols.length > 1 ? util.filter((r,i) => suelta(r) && !/\d/.test(t(r.find(x => !vacio(x)))) && util[i+1] && !suelta(util[i+1])) : [];
  if (tits.length && util.some(tienePrecio)){
    if (resp[k+'titulos'] == null){ const n = tits.slice(0,3).map(r => `«${t(r.find(x => !vacio(x)))}»`).join(', '); preguntas.push({id:k+'titulos', texto:`${n}: ¿${tits.length > 1 ? 'son títulos o productos' : 'es un título o un producto'}?`, opciones:[{v:'si', t: tits.length > 1 ? 'Son títulos' : 'Es un título'},{v:'no', t: tits.length > 1 ? 'Son productos' : 'Es un producto'}]}); return {pendiente:true}; }
  }
  const comoTitulo = resp[k+'titulos'] === 'si' ? new Set(tits) : new Set();

  const repes = {}; util.forEach(r => { const n = norm(r[rol.nombre]); if (n) repes[n] = (repes[n]||0)+1; });
  let cat = '', out = [];
  for (const r of util){
    if (comoTitulo.has(r)){ cat = t(r.find(x => !vacio(x))); continue; }
    const g = x => rol[x] == null ? '' : r[rol[x]] ?? '';
    let nombre = t(g('nombre')); if (!nombre && !tienePrecio(r)) continue;
    const p = {codigo: t(g('codigo')), categoria: t(g('categoria')) || cat, se_vende_por: '', descripcion: t(g('descripcion')), foto:''};
    const uni = norm(g('se_vende_por')); if (uni && !/^(u|un|und|unds|unid|unidad|unidades|pza|pieza|niu|nan|\d+)$/.test(uni)) p.se_vende_por = /^(kg|kgs|kilo|kilos|kilogramo)$/.test(uni) ? 'kg' : t(g('se_vende_por')).toLowerCase();
    const T = lista(g('talla')), C = lista(g('color')), O = lista(g('opciones'));
    if (nombre && repes[norm(nombre)] > 1 && (T.length || C.length || O.length)) nombre += ' ' + [...T.map(x => 'talla '+x), ...C, ...O].join(' ');
    else { const grupos = [T,C,O].filter(x => x.length); let ops = grupos[0] || []; for (const gr of grupos.slice(1)) ops = ops.flatMap(a => gr.map(b => a+' '+b)); p.opciones = ops.join(', '); }
    p.nombre = nombre;
    const ft = t(g('foto')), lk = h.links?.[r.nf+':'+rol.foto]; p.foto = urlFoto(ft) || esEmoji(ft) ? ft : lk && urlFoto(lk) ? lk : '';
    if (h.fotos?.[r.nf]) p.archivo = h.fotos[r.nf];
    for (const x of ['vende_docena','vende_unidad','oculto']) if (esSi(g(x))) p[x] = 'si';
    /* números: se guardan solo si se entienden; si no, queda el texto para que lo corrija */
    const malo = {};
    for (const x of ['precio','precio_caja']){ if (rol[x] == null || vacio(g(x))) continue; const n = precio(g(x)); if (n > 0) p[x] = n; else malo[x] = t(g(x)); }
    for (const x of ['piezas_caja','piezas_media_caja']){ if (vacio(g(x))) continue; const n = cantidad(g(x)); if (n > 0) p[x] = Math.round(n); else if (Number.isNaN(n)) malo[x] = t(g(x)); }
    const enC = rol.stock_cajas != null && !vacio(g('stock_cajas')), s = cantidad(enC ? g('stock_cajas') : g('stock'));
    if (Number.isNaN(s)) malo.stock = t(enC ? g('stock_cajas') : g('stock'));
    else if (s !== null){ if (enC && s > 0 && !p.piezas_caja) malo.stock = t(g('stock_cajas')) + ' cajas'; else p.stock_piezas = enC ? s * (p.piezas_caja || 1) : s; }
    if (Object.keys(malo).length) p.malo = malo;
    out.push(p);
  }
  if (enc?.cs.some((x,c) => x === 'costo' && cols.includes(c))) avisos.add('Tu costo no se muestra.');
  const noUsadas = [...extra, ...(enc ? libres.filter(c => c !== rol.nombre && c !== rol.precio && tit[c] && enc.cs[c] !== 'item' && !ps.includes(c)).map(c => tit[c]) : [])];
  if (noUsadas.length) avisos.add('No usamos: ' + [...new Set(noUsadas)].slice(0,5).join(', ') + '.');
  return {out};
}

/* Devuelve {pregunta} si falta saber algo, o {productos, avisos} */
export function acomodar(hojas, resp = {}){
  const avisos = new Set();
  let H = hojas.map((h,i) => ({h, i, e: encabezado(h.filas)}));
  const buenas = H.filter(x => x.e?.tieneNombre && x.e?.tienePrecio);
  H = buenas.length ? buenas : H.filter(x => x.h.filas.some(r => r.some(conTexto) && r.some(esNum)));
  if (!H.length) return {productos:[], avisos:[]};
  if (H.length > 1){
    if (resp.hojas == null) return {pregunta:{id:'hojas', texto:'Tu Excel tiene varias hojas. ¿Cuál usamos?', opciones:[{v:'todas', t:'Todas'}, ...H.slice(0,8).map(x => ({v:String(x.i), t:x.h.nombre}))]}};
    if (resp.hojas !== 'todas') H = H.filter(x => String(x.i) === resp.hojas);
  }
  const productos = [];
  for (const x of H){
    const pr = [], r = hoja(x.h, resp, 'h'+x.i+'.', avisos, pr);
    if (pr.length) return {pregunta: H.length > 1 ? {...pr[0], hoja:x.h.nombre} : pr[0]};
    r?.out?.forEach(p => { if (H.length > 1 && !p.categoria) p.categoria = x.h.nombre; productos.push(p); });
  }
  return {productos, avisos:[...avisos]};
}
function ejemplo(con, rol){ const r = con.find(r => !vacio(r[rol.precio]) && !vacio(r[rol.nombre])) || []; return {n: t(r[rol.nombre]), v: 'S/ ' + t(typeof r[rol.precio] === 'number' ? r[rol.precio].toFixed(2) : r[rol.precio]).replace(/^s\/\.?\s*/i,'')}; }

/* Lista pegada: de Excel (con tabulador), o escrita como «Papa blanca 2.80» */
export function deTexto(texto){
  const L = String(texto).split(/\r?\n/).map(l => l.replace(/[\u200b-\u200f\u2060\ufeff]/g,'').trimEnd()).filter(l => l.trim());
  const s = separador(texto);
  if (s && s !== ',') return [{nombre:'Lista', filas: L.map(l => l.split(s).map(x => x.trim())), links:{}, fotos:{}}];
  const filas = L.map(l => {
    l = l.trim().replace(/^(?:[-*•·▪►➤✅✔️👉🔸🔹]+\s*|\d{1,3}[.)]\s+)/u, '').replace(/[*_]/g,'').trim();
    /* el precio es lo que sigue a «S/»; si no hay, el último número suelto al final */
    const m = l.match(/^(.*?)[\s:=–—-]*\bs\s*\/\s*\.?\s*(\d.*)$/i) || l.match(/^(.*?)(?:\s*[:=–—]\s*|\s+-\s*|\s+)((?:\d[\d.,]*)(?:\s*(?:soles|sol))?)$/i);
    if (m && /\s(x|a|por|y|de)$/i.test(m[1]) && /\d\s*(x|a|por|y|de)$/i.test(m[1])) return [l.replace(/\s*\d+\s*(x|a|por|y|de)\s*[\d.,]+$/i,''), l.match(/\d+\s*(x|a|por|y|de)\s*[\d.,]+$/i)?.[0] || ''];
    if (m && m[1].trim()) return [m[1].trim().replace(/[\s:=,–—-]+$/,''), m[2].trim()];
    return [l, ''];
  });
  return [{nombre:'Lista', filas: [['nombre','precio'], ...filas], links:{}, fotos:{}}];
}

/* Qué le falta a cada producto, para mostrarlo en la revisión */
export function revisar(productos){
  const filas = productos.map((p,i) => ({...p, id: p.id || 'n'+i, ...(p.malo?.precio && !p.precio ? {precio:p.malo.precio} : {}), ...(p.malo?.precio_caja && !p.precio_caja ? {precio_caja:p.malo.precio_caja} : {}), ...(p.malo?.stock && p.stock_piezas == null ? {stock:p.malo.stock.replace(/ cajas$/,''), ...(/ cajas$/.test(p.malo.stock) ? {stock_cajas:p.malo.stock.replace(/ cajas$/,'')} : {})} : {})}));
  return leerProductos(filas);
}
export const paraGuardar = p => { const q = limpiaProducto(p); for (const k of Object.keys(q)) if (q[k] === '' || q[k] == null) delete q[k]; return q; };
