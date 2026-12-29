/* Lee .xlsx, .xls y .csv en el navegador, sin librerías. Devuelve [{nombre, filas, links, fotos}]. */
import { parseCSV } from './comun.js';
const falla = m => { throw Object.assign(new Error(m), {codigo:m}); };
const MAX = 15e6, MAXTXT = 80e6, MAXFILAS = 6000, MAXCOLS = 80;
const ent = s => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (_, h, d, n) => n ? {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[n.toLowerCase()] : String.fromCodePoint(parseInt(h || d, h ? 16 : 10) || 32));
const attr = (tag, k) => { const m = tag.match(new RegExp(`(?:^|[\\s:])${k}\\s*=\\s*"([^"]*)"`)); return m ? ent(m[1]) : undefined; };
const col = ref => { let n = 0; for (const c of ref.match(/^[A-Z]+/)?.[0] || 'A') n = n*26 + c.charCodeAt(0) - 64; return n - 1; };

/* ---------- ZIP ---------- */
function indice(b){
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength); let e = b.length - 22;
  while (e >= 0 && e > b.length - 65600 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0 || v.getUint32(e, true) !== 0x06054b50) falla('danado');
  const out = new Map(), n = v.getUint16(e+10, true); let p = v.getUint32(e+16, true);
  for (let i = 0; i < n; i++){
    if (p + 46 > b.length || v.getUint32(p, true) !== 0x02014b50) falla('danado');
    const nl = v.getUint16(p+28, true), nombre = new TextDecoder().decode(b.subarray(p+46, p+46+nl));
    out.set(nombre.replace(/\\/g,'/').replace(/^\//,''), {met: v.getUint16(p+10, true), tam: v.getUint32(p+20, true), pos: v.getUint32(p+42, true)});
    p += 46 + nl + v.getUint16(p+30, true) + v.getUint16(p+32, true);
  }
  return {out, v, b};
}
async function saca(z, nombre){
  const e = z.out.get(nombre); if (!e) return null;
  if (e.pos + 30 > z.b.length) falla('danado');
  const ini = e.pos + 30 + z.v.getUint16(e.pos+26, true) + z.v.getUint16(e.pos+28, true), crudo = z.b.subarray(ini, ini + e.tam);
  if (e.met === 0) return crudo;
  if (e.met !== 8) falla('danado');
  if (typeof DecompressionStream === 'undefined') falla('navegador');
  const partes = []; let total = 0;
  try {
    const r = new Blob([crudo]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    for (;;){ const {done, value} = await r.read(); if (done) break; total += value.length; if (total > MAXTXT){ r.cancel(); break; } partes.push(value); }
  } catch(err){ falla('danado'); }
  if (total > MAXTXT) falla('grande');
  const u = new Uint8Array(total); let o = 0; for (const x of partes){ u.set(x, o); o += x.length; } return u;
}
const txt = async (z, n) => { const u = await saca(z, n); return u ? new TextDecoder().decode(u) : ''; };
const ruta = (base, t) => { if (t.startsWith('/')) return t.slice(1); const p = base.split('/').slice(0,-1); for (const x of t.split('/')) x === '..' ? p.pop() : x !== '.' && p.push(x); return p.join('/'); };
async function rels(z, archivo){
  const p = archivo.split('/'), n = p.pop(), x = await txt(z, [...p,'_rels',n+'.rels'].join('/')), out = {};
  for (const [t] of x.matchAll(/<(?:\w+:)?Relationship\s[^>]*>/g)) out[attr(t,'Id')] = {url: attr(t,'Target') || '', tipo: attr(t,'Type') || '', externo: attr(t,'TargetMode') === 'External'};
  for (const r of Object.values(out)) if (!r.externo) r.ruta = ruta(archivo, r.url);
  return out;
}
const textoDe = x => [...x.replace(/<(?:\w+:)?rPh[\s>][\s\S]*?<\/(?:\w+:)?rPh>/g,'').matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map(m => ent(m[1])).join('');

async function xlsx(b){
  const z = indice(b);
  if (!z.out.has('xl/workbook.xml')) falla('no-excel');
  const [wb, wr, ss] = await Promise.all([txt(z,'xl/workbook.xml'), rels(z,'xl/workbook.xml'), txt(z,'xl/sharedStrings.xml')]);
  const cad = [...ss.matchAll(/<(?:\w+:)?si(?:\s[^>]*)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?si>)/g)].map(m => textoDe(m[1] || ''));
  const hojas = [];
  for (const [t] of wb.matchAll(/<(?:\w+:)?sheet\s[^>]*>/g)){
    if (/hidden/i.test(attr(t,'state') || '')) continue;
    const r = wr[attr(t,'id')]; if (!r?.ruta || !/worksheet$/.test(r.tipo)) continue;
    const x = await txt(z, r.ruta), filas = []; let nf = -1;
    for (const m of x.matchAll(/<(?:\w+:)?row(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g)){
      const ref = attr(m[1] || '', 'r'); nf = ref ? ref - 1 : nf + 1;
      if (nf >= MAXFILAS) break;
      const f = []; let nc = -1;
      for (const c of (m[2] || '').matchAll(/<(?:\w+:)?c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)){
        const rc = attr(c[1] || '', 'r'); nc = rc ? col(rc) : nc + 1;
        if (nc >= MAXCOLS || !c[2]) continue;
        const tipo = attr(c[1] || '', 't'), val = c[2].match(/<(?:\w+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?v>/)?.[1];
        f[nc] = tipo === 's' ? cad[+val] ?? '' : tipo === 'inlineStr' ? textoDe(c[2]) : val == null || tipo === 'e' ? '' : tipo === 'str' ? ent(val) : tipo === 'b' ? (val === '1' ? 'si' : 'no') : Number.isFinite(+val) ? +val : ent(val);
      }
      filas[nf] = Array.from(f, y => y ?? '');
    }
    const hoja = {nombre: attr(t,'name') || 'Hoja', filas: Array.from(filas, y => y || []), links:{}, fotos:{}}, rr = await rels(z, r.ruta);
    for (const [h] of x.matchAll(/<(?:\w+:)?hyperlink\s[^>]*>/g)){ const u = rr[attr(h,'id')]?.url, ref = attr(h,'ref'); if (u && ref) hoja.links[(ref.match(/\d+/)[0]-1)+':'+col(ref)] = u; }
    /* fotos pegadas sobre las celdas */
    for (const d of Object.values(rr).filter(y => /\/drawing$/.test(y.tipo))){
      const dx = await txt(z, d.ruta), dr = await rels(z, d.ruta);
      for (const a of dx.matchAll(/<(?:\w+:)?(?:twoCellAnchor|oneCellAnchor)[\s>][\s\S]*?<\/(?:\w+:)?(?:twoCellAnchor|oneCellAnchor)>/g)){
        const fila = +a[0].match(/<(?:\w+:)?from>[\s\S]*?<(?:\w+:)?row>(\d+)</)?.[1], emb = a[0].match(/r:embed="([^"]+)"/)?.[1], im = dr[emb]?.ruta;
        const tipo = im && {png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', webp:'image/webp', gif:'image/gif'}[im.split('.').pop().toLowerCase()];
        if (tipo && fila >= 0 && !hoja.fotos[fila]){ const u = await saca(z, im); if (u) hoja.fotos[fila] = new Blob([u], {type:tipo}); }
      }
    }
    hojas.push(hoja);
  }
  return hojas;
}

/* ---------- XLS (Excel 97-2003): contenedor OLE + registros BIFF8 ---------- */
function ole(b){
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), sec = 1 << v.getUint16(30, true), mini = 1 << v.getUint16(32, true);
  if (sec < 512 || sec > 4096) falla('danado');
  const at = s => (s + 1) * sec, FIN = 0xfffffffa, fatS = [];
  for (let i = 0; i < 109; i++){ const s = v.getUint32(76 + i*4, true); if (s < FIN) fatS.push(s); }
  for (let d = v.getUint32(68, true), g = 0; d < FIN && g++ < 1000; ){ for (let i = 0; i < sec/4 - 1; i++){ const s = v.getUint32(at(d)+i*4, true); if (s < FIN) fatS.push(s); } d = v.getUint32(at(d)+sec-4, true); }
  const fat = []; for (const s of fatS) for (let i = 0; i < sec/4; i++) fat.push(v.getUint32(at(s)+i*4, true));
  const cadena = (s, de, tam, pos, max = Infinity) => { const o = []; let g = 0; while (s < FIN && g++ <= de.length && o.length*tam < max){ o.push(b.subarray(pos(s), pos(s)+tam)); s = de[s]; } const u = new Uint8Array(o.reduce((a,x) => a+x.length, 0)); let p = 0; for (const x of o){ u.set(x,p); p += x.length; } return u; };
  const dir = cadena(v.getUint32(48, true), fat, sec, at), dv = new DataView(dir.buffer), E = [];
  for (let p = 0; p + 128 <= dir.length; p += 128){ const l = dv.getUint16(p+64, true); E.push({n: l > 2 ? new TextDecoder('utf-16le').decode(dir.subarray(p, p+l-2)) : '', tipo: dir[p+66], ini: dv.getUint32(p+116, true), tam: dv.getUint32(p+120, true)}); }
  const raiz = E.find(e => e.tipo === 5);
  return {nombres: E.map(e => e.n), lee(n){
    const e = E.find(x => x.tipo === 2 && x.n.toLowerCase() === n.toLowerCase()); if (!e) return null;
    if (e.tam >= v.getUint32(56, true)) return cadena(e.ini, fat, sec, at, e.tam).subarray(0, e.tam);
    const cont = cadena(raiz.ini, fat, sec, at), mf = cadena(v.getUint32(60, true), fat, sec, at), md = new DataView(mf.buffer), mfat = []; for (let i = 0; i + 4 <= mf.length; i += 4) mfat.push(md.getUint32(i, true));
    const o = new Uint8Array(e.tam); let s = e.ini, p = 0; while (s < FIN && p < e.tam){ o.set(cont.subarray(s*mini, s*mini + Math.min(mini, e.tam-p)), p); p += mini; s = mfat[s]; } return o;
  }};
}
const latin = u => new TextDecoder('windows-1252').decode(u), utf16 = u => new TextDecoder('utf-16le').decode(u);
function xls(b){
  const o = ole(b);
  if (o.nombres.includes('EncryptedPackage')) falla('clave');
  const w = o.lee('Workbook') || o.lee('Book'); if (!w) falla('no-excel');
  const v = new DataView(w.buffer, w.byteOffset, w.byteLength), R = [];
  for (let p = 0; p + 4 <= w.length; ){ const t = v.getUint16(p, true), l = v.getUint16(p+2, true); R.push({t, p, d: w.subarray(p+4, p+4+l)}); p += 4 + l; }
  const u16 = (d,i) => d[i] | d[i+1] << 8, u32 = (d,i) => (d[i] | d[i+1]<<8 | d[i+2]<<16 | d[i+3]<<24) >>> 0;
  if (!R.length || R[0].t !== 0x809 || u16(R[0].d, 0) !== 0x600) falla('viejo');
  const cad = [], libro = []; let sst = null;
  for (const r of R){
    if (r.t === 0x2f) falla('clave');
    if (r.t === 0x85){ const n = r.d[6], ancho = r.d[7] & 1; if (!(r.d[4] & 3) && r.d[5] === 0) libro.push({pos: u32(r.d,0), nombre: ancho ? utf16(r.d.subarray(8, 8+n*2)) : latin(r.d.subarray(8, 8+n))}); }
    if (r.t === 0xfc) sst = [r.d]; else if (r.t === 0x3c && sst && !sst.fin) sst.push(r.d); else if (sst) sst.fin = true;
    if (r.t === 0x0a) break;
  }
  if (sst){ /* cadenas compartidas: pueden partirse entre registros CONTINUE */
    let k = 0, i = 8; const n = u32(sst[0], 4), sig = () => { while (k < sst.length && i >= sst[k].length){ k++; i = 0; } return k < sst.length; }, byte = () => sig() ? sst[k][i++] : 0, salta = m => { while (m > 0 && sig()){ const q = Math.min(m, sst[k].length - i); i += q; m -= q; } };
    for (let c = 0; c < n && sig(); c++){
      let falta = byte() | byte() << 8, fl = byte(); const rt = fl & 8 ? byte() | byte() << 8 : 0, ex = fl & 4 ? (byte() | byte()<<8 | byte()<<16 | byte()<<24) >>> 0 : 0; let s = '';
      while (falta > 0){
        if (i >= sst[k].length){ k++; i = 0; if (k >= sst.length) break; fl = sst[k][i++]; }
        const a = fl & 1 ? 2 : 1, q = Math.min(falta, Math.floor((sst[k].length - i) / a)); if (!q){ i = sst[k].length; continue; }
        s += a === 2 ? utf16(sst[k].subarray(i, i+q*2)) : latin(sst[k].subarray(i, i+q)); i += q*a; falta -= q;
      }
      cad.push(s); salta(rt*4 + ex);
    }
  }
  const rk = x => { let n; if (x & 2) n = (x | 0) >> 2; else { const d = new DataView(new ArrayBuffer(8)); d.setUint32(0, x & 0xfffffffc); n = d.getFloat64(0); } return x & 1 ? n/100 : n; };
  const f64 = (d,i) => new DataView(d.buffer, d.byteOffset, d.byteLength).getFloat64(i, true);
  return libro.map(h => {
    const filas = [], pon = (f,c,x) => { if (f < MAXFILAS && c < MAXCOLS) (filas[f] ||= [])[c] = x; }; let k = R.findIndex(r => r.p === h.pos), ult = null, prof = 0;
    for (; k >= 0 && k < R.length; k++){
      const {t, d} = R[k];
      if (t === 0x809) prof++; else if (t === 0x0a){ if (--prof <= 0) break; } else if (prof > 1) continue;
      else if (t === 0xfd) pon(u16(d,0), u16(d,2), cad[u32(d,6)] ?? '');
      else if (t === 0x203) pon(u16(d,0), u16(d,2), f64(d,6));
      else if (t === 0x27e) pon(u16(d,0), u16(d,2), rk(u32(d,6)));
      else if (t === 0xbd) for (let c = u16(d,2), i = 4; i + 6 <= d.length - 2; c++, i += 6) pon(u16(d,0), c, rk(u32(d,i+2)));
      else if (t === 0x204){ const n = u16(d,6); pon(u16(d,0), u16(d,2), d[8] & 1 ? utf16(d.subarray(9, 9+n*2)) : latin(d.subarray(9, 9+n))); }
      else if (t === 0x06){ if (u16(d,12) === 0xffff){ if (d[6] === 0) ult = [u16(d,0), u16(d,2)]; else if (d[6] === 1) pon(u16(d,0), u16(d,2), d[8] ? 'si' : 'no'); } else pon(u16(d,0), u16(d,2), f64(d,6)); }
      else if (t === 0x207 && ult){ const n = u16(d,0); pon(...ult, d[2] & 1 ? utf16(d.subarray(3, 3+n*2)) : latin(d.subarray(3, 3+n))); ult = null; }
    }
    return {nombre: h.nombre, filas: Array.from(filas, f => Array.from(f || [], x => x ?? '')), links:{}, fotos:{}};
  });
}

/* ---------- Texto ---------- */
export function separador(t){
  const L = t.split(/\r?\n/).filter(l => l.trim()).slice(0, 15); let mejor = null, puntos = 0;
  for (const s of ['\t',';','|',',']){ const n = L.map(l => { let q = false, c = 0; for (const x of l){ if (x === '"') q = !q; else if (x === s && !q) c++; } return c; }); const con = n.filter(x => x > 0).length; if (con >= Math.max(1, L.length * .6) && con > puntos){ mejor = s; puntos = con; } }
  return mejor;
}
function decodifica(b){
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', {fatal:true}).decode(b); } catch(e){ return latin(b); }
}
const html = t => [...t.matchAll(/<table[\s>][\s\S]*?<\/table>/gi)].map((m, i) => ({nombre:'Tabla '+(i+1), links:{}, fotos:{}, filas: [...m[0].matchAll(/<tr[\s>][\s\S]*?<\/tr>/gi)].map(r => [...r[0].matchAll(/<t[dh](?:\s[^>]*)?>([\s\S]*?)<\/t[dh]>/gi)].map(c => ent(c[1].replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ')).replace(/\s+/g,' ').trim()))}));

export async function leerArchivo(datos, nombre = ''){
  const b = datos instanceof Uint8Array ? datos : new Uint8Array(datos);
  if (!b.length) falla('vacio');
  if (b.length > MAX) falla('grande');
  let hojas;
  try {
    if (b[0] === 0x50 && b[1] === 0x4b) hojas = await xlsx(b);
    else if (b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0) hojas = xls(b);
    else {
      const t = decodifica(b);
      if (/<table[\s>]/i.test(t.slice(0, 5e5))) hojas = html(t);
      else if (/\.(xlsx|xlsm)$/i.test(nombre)) falla('danado');
      else if (/^%PDF|^\x89PNG|^\xff\xd8|^GIF8|\u0000/.test(t.slice(0, 2000)) || !/\.(csv|txt|tsv|xls)$/i.test(nombre)) falla('no-excel');
      else hojas = [{nombre:'Lista', filas: parseCSV(t, separador(t) || ','), links:{}, fotos:{}}];
    }
  } catch(e){ if (e.codigo) throw e; falla('danado'); }
  hojas = hojas.filter(h => h.filas.some(f => f.some(x => String(x).trim() !== '')));
  if (!hojas.length) falla('vacio');
  return hojas;
}
export const MENSAJES = {
  'no-excel':'Ese archivo no es un Excel. Busca uno que termine en .xlsx, .xls o .csv.',
  danado:'Ese archivo está dañado. Ábrelo en Excel, guárdalo otra vez y súbelo.',
  clave:'Tu Excel tiene contraseña. Quítasela y súbelo otra vez.',
  vacio:'Tu archivo está vacío. Pon al menos un producto con su precio.',
  grande:'Tu archivo pesa mucho. Quítale las fotos y súbelo otra vez.',
  viejo:'Tu Excel es muy antiguo. Guárdalo como .xlsx y súbelo otra vez.',
  navegador:'Tu navegador es antiguo. Actualiza Chrome o usa otro celular.'
};
