/* Lee la hoja de Google de una tienda. Primero pide el Excel completo: conserva lo escrito y el nombre de cada pestaña.
   Si no se puede, usa la lectura por pestaña de antes. */
import { norm, parseCSV, aObjetos, conDatos, foto } from './comun.js';
import { leerArchivo } from './excel.js';
export const EJEMPLOS = {'ejemplo':'ejemplo/', 'ejemplo-ropa':'ejemplo/ropa/', 'ejemplo-papas':'ejemplo/papas/', 'ejemplo-comida':'ejemplo/comida/'};
export const HOJAS_DE_NYRO = ['1vmp2FvFYIMS6Md_IZG40S7KYdVyCIkSUuRAk2kl3rR8','1tSxYdvaVrNHJZSLuy88AF8l3fThfyhyExP2_HND0RUE'];
export const idDeHoja = v => { v = String(v||'').trim(); return (v.match(/\/spreadsheets\/(?:u\/\d+\/)?d\/([\w-]{20,})/) || v.match(/^([\w-]{30,})$/) || [])[1] || null; };
const corte = ms => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
async function csv(url){ const r = await fetch(url, {cache:'no-store', signal:corte(15000)}); if (!r.ok) throw new Error('cerrada'); const t = await r.text(); if (/^\s*</.test(t)) throw new Error('cerrada'); return parseCSV(t); }
const datosTienda = filas => { const cfg = {}, L = aObjetos(filas); L.forEach(r => { const k = norm(r.dato ?? Object.values(r)[0]); if (k) cfg[k] = String(r.valor ?? Object.values(r)[1] ?? '').trim(); }); return cfg; };
const esTienda = filas => { const h = (conDatos(filas)[0] || []).map(norm); return h.includes('dato') || h.includes('valor') || conDatos(filas).some(r => norm(r[0]) === 'whatsapp'); };
const titulos = filas => (conDatos(filas)[0] || []).map(norm);

export async function leerHoja(id){
  if (Object.hasOwn(EJEMPLOS, id)){ const b = EJEMPLOS[id], [p, t] = await Promise.all([csv(b+'productos.csv'), csv(b+'tienda.csv')]); return {cfg:datosTienda(t), filas:aObjetos(p), titulos:titulos(p), hayTienda:true, hayProductos:true}; }
  const base = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/`;
  try {
    const r = await fetch(base+'export?format=xlsx', {cache:'no-store', signal:corte(12000)}); if (!r.ok) throw new Error('http');
    const hojas = await leerArchivo(await r.arrayBuffer(), 'hoja.xlsx'), con = n => hojas.find(h => norm(h.nombre) === n);
    const pr = con('productos') || hojas.find(h => { const t = titulos(h.filas); return t.includes('nombre') && (t.includes('precio') || t.includes('precio_unidad')); }), ti = con('tienda') || hojas.find(h => h !== pr && esTienda(h.filas));
    if (!pr) return {cfg: ti ? datosTienda(ti.filas) : {}, filas:[], titulos:[], hayTienda:!!ti, hayProductos: hojas.some(h => norm(h.nombre) === 'productos')};
    const cab = pr.filas.findIndex(f => f.some(x => String(x).trim())), cf = pr.filas[cab].map(norm).indexOf('foto');
    if (cf >= 0) pr.filas.forEach((f,i) => { const l = pr.links[i+':'+cf]; if (l && i > cab && !foto(f[cf])) f[cf] = l; });
    return {cfg: ti ? datosTienda(ti.filas) : {}, filas:aObjetos(pr.filas), titulos:titulos(pr.filas), hayTienda:!!ti, hayProductos:true};
  } catch(e){
    if (e.codigo === 'vacio') return {cfg:{}, filas:[], titulos:[], hayTienda:false, hayProductos:true};
    const u = tab => `${base}gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}&_=${Date.now()}`;
    const [p, t] = await Promise.all([csv(u('Productos')), csv(u('Tienda')).catch(() => [])]), hayTienda = esTienda(t);
    return {cfg: hayTienda ? datosTienda(t) : {}, filas:aObjetos(p), titulos:titulos(p), hayTienda, hayProductos:true};
  }
}
