/* Reglas compartidas por la tienda, el asistente, el panel y el servidor. Sin dependencias. */
export const NYRO_WA = '51978349180';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dec = {minimumFractionDigits:2, maximumFractionDigits:2};
export const money = n => 'S/ ' + n.toLocaleString('es-PE', dec);
export const short = n => 'S/ ' + (Number.isInteger(n) ? n.toLocaleString('es-PE') : n.toLocaleString('es-PE', dec));
export const norm = s => String(s ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
export const redondo = n => Math.round((n + Number.EPSILON) * 100) / 100;
export const vacio = v => v == null || String(v).trim() === '';
export const esSi = v => v === true || /^(s[ií]?|x|1|ok|yes|verdadero|true|✓|✔)$/i.test(String(v ?? '').trim());

/* ---------- Números: si no se entiende, NaN. Nunca se adivina. ---------- */
export function numero(v){
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
  const s = String(v ?? '').replace(/[\s\u00a0\u202f]/g,'');
  if (/^-?\d+$/.test(s)) return +s;
  if (/^-?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(s)) return +s.replace(/,/g,'');
  if (/^-?[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(s)) return +s.replace(/\./g,'').replace(',','.');
  if (/^-?\d*[.,]\d+$/.test(s)) return +s.replace(',','.');
  return NaN;
}
const COLA = /\s*(?:\.-|-|c\/u|cu|cada un[oa]|(?:(?:\/|x|por|el|la)\s*)?(?:kg|kilos?|und|unid|unidad|uni|u|plato|par|litro|lt|metro|mt)\.?)$/i;
export function precio(v){
  if (typeof v === 'number') return Number.isFinite(v) ? redondo(v) : NaN;
  let s = String(v ?? '').trim();
  s = s.replace(/^(?:s\s*\/\s*\.?|s\.\s*\/?\s*\.?|pen|soles)\s*(?=[\d-])/i, '');
  s = s.replace(COLA, '').replace(/\s*(?:nuevos\s+)?(?:soles|sol|pen|s\/\.?)$/i, '').trim();
  if (/\d\s+\d/.test(s)) return NaN;
  return redondo(numero(s));
}
/* Cantidades: «agotado» es 0; «5 cajas» es 5; lo que no se entiende es NaN y vacío es null. */
export function cantidad(v){
  if (vacio(v)) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? Math.max(0, v) : NaN;
  const s = String(v).trim();
  if (/^(agotad[oa]s?|sin stock|no hay( stock)?|no queda( nada)?|nada|cero|no|-)$/i.test(s)) return 0;
  const m = s.match(/^(-?[\d.,]+)\s*[a-záéíóúñ./]*$/i);
  return m ? Math.max(0, numero(m[1])) : NaN;
}

/* ---------- WhatsApp ---------- */
export function telefonos(v){
  const out = [];
  for (const parte of String(v ?? '').split(/[,;\/\n|]+|\s+[yoe]\s+/i)){
    let d = parte.replace(/\D/g,'');
    if (!d) continue;
    const m = d.match(/^(?:(?:0{0,2}51)?9\d{8})+$/);
    if (m) for (const x of d.matchAll(/(?:0{0,2}51)?(9\d{8})/g)) out.push('51' + x[1]);
    else {
      d = d.replace(/^00/, '');
      const masInternacional = /^\s*(\+|00)/.test(parte);
      if (!/^(0|51)/.test(d) && (masInternacional ? d.length >= 8 : d.length >= 11) && d.length <= 15) out.push(d);
    }
  }
  return [...new Set(out)];
}

/* ---------- Fotos ---------- */
export const esEmoji = v => /^\p{Extended_Pictographic}/u.test(String(v||'').trim()) && String(v).trim().length <= 12;
export function foto(u){
  u = String(u||'').trim(); if (!u) return '';
  const m = u.match(/(?:drive|docs)\.google\.com\/(?:file\/d\/|open\?(?:[^#]*&)?id=|uc\?(?:[^#]*&)?id=)([\w-]+)/);
  if (m) return `https://drive.google.com/thumbnail?id=${m[1]}&sz=w800`;
  if (/^http:\/\//i.test(u)) return u.replace(/^http/i,'https');
  return /^https:\/\//i.test(u) || /^\/f\/[\w/-]+$/.test(u) || /^ejemplo\/img\/[\w.-]+$/.test(u) ? u : '';
}

/* ---------- Productos ---------- */
export const TOPE = 1e6;
export const lista = v => { const vistos = new Map(); String(v ?? '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean).forEach(x => { const k = norm(x) || x; if (!vistos.has(k)) vistos.set(k, x); }); return [...vistos.values()]; };
const primero = (r, ...ks) => { for (const k of ks) if (!vacio(r[k])) return r[k]; return ''; };
const texto = v => String(v ?? '').trim();
const entero = v => { const n = cantidad(v); return n > 0 ? Math.round(n) : 0; };

/* Convierte filas (de la hoja o de la tienda guardada) en productos. «problemas» es solo para la dueña o el dueño. */
export function leerProductos(filas){
  const problemas = [], P = [];
  const base = r => norm(r.codigo) || norm(r.nombre);
  const veces = {}; filas.forEach(r => { const b = base(r); veces[b] = (veces[b]||0) + 1; });
  const usados = new Set();
  filas.forEach((r, i) => {
    const nombre = texto(primero(r,'nombre','producto','articulo')), oculto = esSi(r.oculto);
    const pvTxt = primero(r,'precio_unidad','precio'), pcTxt = r.precio_caja;
    const avisa = (campo, texto, grave) => problemas.push({i, id:r.id, nombre: nombre || `Fila ${i+2}`, campo, texto, grave: !!grave});
    if (!nombre && vacio(pvTxt) && vacio(pcTxt)) return;
    if (oculto) return;
    if (!nombre) return avisa('nombre', 'Le falta el nombre.', true);
    const caja = entero(primero(r,'piezas_caja','unidades_caja')), media = entero(primero(r,'piezas_media_caja','unidades_media_caja'));
    let cu = precio(pvTxt); const pCaja = precio(pcTxt);
    const cajaOk = caja > 0 && pCaja > 0 && pCaja <= TOPE, soloCaja = vacio(pvTxt) && cajaOk;
    if (soloCaja) cu = pCaja / caja;
    if (vacio(pvTxt) && !soloCaja) return avisa('precio', !vacio(pcTxt) && !caja ? 'Dinos cuántos vienen en la caja.' : 'Le falta el precio.', true);
    if (!Number.isFinite(cu)) return avisa('precio', `No entendimos el precio «${texto(pvTxt)}». Escribe solo el número.`, true);
    if (cu <= 0) return avisa('precio', 'El precio tiene que ser mayor que 0.', true);
    if (cu > TOPE) return avisa('precio', 'Ese precio es demasiado alto. Revísalo.', true);
    if (!vacio(pcTxt) && !cajaOk) avisa('precio_caja', caja ? 'No entendimos el precio de la caja.' : 'Dinos cuántos vienen en la caja.');

    const units = [];
    if (caja) units.push({k:'caja', n:caja, label:'Caja', precio: cajaOk ? pCaja : null});
    if (!soloCaja){
      if (media) units.push({k:'media', n:media, label:'Media caja'});
      if (esSi(r.vende_docena)) units.push({k:'docena', n:12, label:'Docena'});
    }
    const uni = texto(r.se_vende_por).toLowerCase();
    if (!units.length || (esSi(r.vende_unidad) && !soloCaja)) units.push({k:'unidad', n:1, label: uni ? uni[0].toUpperCase()+uni.slice(1) : 'Unidad'});

    let stock = null;
    if (r.stock_piezas != null) stock = Math.max(0, +r.stock_piezas || 0);
    else {
      const enCajas = !vacio(r.stock_cajas), sTxt = enCajas ? r.stock_cajas : r.stock, s = cantidad(sTxt);
      if (s === null) stock = null;
      else if (Number.isNaN(s)) avisa('stock', `No entendimos el stock «${texto(sTxt)}». Escribe solo el número.`);
      else if (enCajas && !caja && s > 0) avisa('piezas_caja', 'Pusiste stock en cajas. Dinos cuántos vienen en la caja.');
      else {
        stock = s * (caja || 1);
        if (stock > 0 && !units.some(u => u.n <= stock)) avisa('stock', `Tienes ${s}, pero vendes de ${Math.min(...units.map(u => u.n))} en ${Math.min(...units.map(u => u.n))}. Sale como agotado.`);
      }
    }
    if (!vacio(r.foto) && !esEmoji(r.foto) && !foto(r.foto)) avisa('foto', 'El enlace de la foto no sirve.');

    let id = r.id || base(r) || 'p'+i;
    if (!r.id && veces[base(r)] > 1) id = norm(texto(r.codigo)+' '+nombre) || id;
    if (usados.has(id)){ let n = 2; while (usados.has(id+'-'+n)) n++; id += '-'+n; }
    usados.add(id);
    P.push({i, id, uni, ops: lista(r.opciones), emoji: esEmoji(r.foto) ? texto(r.foto) : '', img: esEmoji(r.foto) ? '' : foto(r.foto), cod: texto(r.codigo), name: nombre, cat: texto(r.categoria) || 'Otros', cu, units, desc: texto(r.descripcion), stock});
  });
  /* «Cat», «cat» y «CAT» son la misma categoría: manda la primera forma escrita */
  const cats = new Map(); P.forEach(p => { p.catk = norm(p.cat) || p.cat; if (!cats.has(p.catk)) cats.set(p.catk, p.cat); p.cat = cats.get(p.catk); });
  return {P, problemas, cats: [...cats].map(([k,t]) => ({k,t}))};
}
export const unitOf = (p,k) => p.units.find(u => u.k === k);
export const priceOf = (p,k) => { const u = unitOf(p,k); return u.precio || redondo(p.cu * u.n); };

/* «kg» no cambia en plural; «plato» → «platos», «porción» → «porciones», «bolsa de 5 kg» → «bolsas de 5 kg» */
export function enPlural(t){
  const [w, ...rest] = t.split(' ');
  if (/^(kg|g|gr|l|lt|lts|ml|m|cm|m2|und)\.?$/i.test(w) || /s$/i.test(w)) return t;
  const pl = /ón$/i.test(w) ? w.slice(0,-2)+'ones' : /z$/i.test(w) ? w.slice(0,-1)+'ces' : /[aeiouáéó]$/i.test(w) ? w+'s' : w+'es';
  return [pl, ...rest].join(' ');
}
export const plural = (p,k,n) => ({caja:['caja','cajas'], media:['media caja','medias cajas'], docena:['docena','docenas'], unidad: p.uni ? [p.uni, enPlural(p.uni)] : ['unidad','unidades']}[k][n === 1 ? 0 : 1]);
export const cant = n => n + (n === 1 ? ' unidad' : ' unidades');
export const porU = p => p.uni ? 'por '+p.uni : 'cada uno';
export function etiquetaStock(p){
  if (p.stock == null) return null;
  const min = Math.min(...p.units.map(u => u.n));
  if (p.stock < min) return {cls:'out', txt:'Agotado'};
  const caja = unitOf(p,'caja'), enCaja = caja && p.stock >= caja.n;
  const c = enCaja ? Math.floor(p.stock / caja.n) : p.stock;
  const w = plural(p, enCaja ? 'caja' : 'unidad', c);
  return c <= 3 ? {cls:'low', txt:`${c === 1 ? 'Queda' : 'Quedan'} ${c} ${w}`} : {cls:'', txt:`Hay ${c} ${w}`};
}

/* ---------- CSV ---------- */
export function parseCSV(t, sep = ','){
  t = String(t).replace(/^\ufeff/,'');
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++){
    const c = t[i];
    if (q){ if (c === '"'){ if (t[i+1] === '"'){ f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"' && f === '') q = true;
    else if (c === sep){ row.push(f); f = ''; }
    else if (c === '\n' || c === '\r'){ if (c === '\r' && t[i+1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f !== '' || row.length){ row.push(f); rows.push(row); }
  return rows;
}
export const conDatos = filas => filas.filter(r => r.some(x => !vacio(x)));
export const aObjetos = filas => { const L = conDatos(filas); if (!L.length) return []; const h = L[0].map(norm); return L.slice(1).map(r => Object.fromEntries(h.map((k,i) => [k, typeof r[i] === 'string' ? r[i].trim() : r[i] ?? '']).filter(([k]) => k))); };

/* ---------- Datos que se guardan en una tienda sin hoja (los usa también el servidor) ---------- */
const recorta = (v, n) => texto(v).replace(/[\u0000-\u001f\u007f]+/g,' ').slice(0, n);
export const LIMITES = {productos:1000, fotos:300, foto:200*1024};
export function limpiaProducto(c){
  const p = {}, num = (k, max) => { if (!(k in c)) return; if (c[k] === null || c[k] === ''){ p[k] = null; return; } const n = +c[k]; p[k] = Number.isFinite(n) && n >= 0 && n <= max ? n : null; };
  for (const [k,n] of [['nombre',120],['codigo',40],['categoria',40],['se_vende_por',30],['opciones',300],['descripcion',300],['foto',500]]) if (k in c) p[k] = recorta(c[k], n);
  if (p.foto && !esEmoji(p.foto) && !foto(p.foto)) p.foto = '';
  num('precio', TOPE); num('precio_caja', TOPE); num('stock_piezas', 1e8); num('piezas_caja', 1e5); num('piezas_media_caja', 1e5);
  for (const k of ['precio','precio_caja']) if (p[k] != null) p[k] = redondo(p[k]) || null;
  for (const k of ['piezas_caja','piezas_media_caja']) if (p[k] != null) p[k] = Math.round(p[k]) || null;
  for (const k of ['vende_docena','vende_unidad','oculto']) if (k in c) p[k] = esSi(c[k]) ? 'si' : '';
  return p;
}
export const COLORES = ['#3a1a8a','#1f4e8c','#0f6b5c','#4f6b1f','#a33a12','#a3154f','#7a1f1f','#2b3338'];
export function limpiaTienda(c){
  const t = {};
  for (const [k,n] of [['nombre',50],['lema',60],['direccion',90],['pago',120],['logo',500]]) if (k in c) t[k] = recorta(c[k], n);
  if (t.logo) t.logo = foto(t.logo);
  if ('whatsapp' in c) t.whatsapp = telefonos(c.whatsapp).slice(0,10).join(', ');
  if ('color' in c) t.color = COLORES.includes(c.color) ? c.color : COLORES[0];
  if ('entregas' in c) t.entregas = ['delivery','agencia','recojo'].filter(x => String(c.entregas).includes(x)).join(', ');
  return t;
}
export const aSlug = s => norm(s).replace(/_/g,'-').slice(0,40).replace(/-$/,'');
