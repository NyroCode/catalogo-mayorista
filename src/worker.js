/* Servidor de las tiendas sin hoja de Google. Cada tienda es un Durable Object con su propia base:
   ahí viven sus productos, sus fotos y las conexiones de quienes la están mirando.
   No guarda nada de los compradores: el pedido va directo a WhatsApp. */
import { DurableObject } from 'cloudflare:workers';
import { limpiaProducto, limpiaTienda, leerProductos, telefonos, aSlug, LIMITES, NYRO_WA } from '../public/js/comun.js';

const json = (d, status = 200) => Response.json(d, {status, headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
const error = (texto, status = 400) => json({error:texto}, status);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2,'0')).join('');
const azar = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const SLUG = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;
const RESERVADOS = new Set('api editar ejemplo js css img fonts admin nyro devnyro www guia guias ayuda soporte tienda tiendas catalogo crear login cuenta pago pagos yape plin bcp bbva interbank scotiabank banco sunat reniec shalom olva marvisur whatsapp tiktok facebook instagram google mercado-libre mercadolibre falabella ripley'.split(' '));
const MAX_TIENDAS_IP = 30, MAX_TIENDAS_DIA = 400, MAX_CUERPO = 2.5e6, MAX_MIRANDO = 800;

export class Tienda extends DurableObject {
  constructor(ctx, env){
    super(ctx, env); this.sql = ctx.storage.sql;
    this.existe = [...this.sql.exec("SELECT name FROM sqlite_master WHERE name='kv'")].length > 0;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'));
  }
  lee(k){ const r = [...this.sql.exec('SELECT v FROM kv WHERE k=?', k)][0]; return r && JSON.parse(r.v); }
  pon(k, v){ this.sql.exec('INSERT OR REPLACE INTO kv VALUES(?,?)', k, JSON.stringify(v)); }
  viva(){ return this.existe && !this.lee('borrada'); }
  filas(){ return [...this.sql.exec('SELECT id, j FROM prod ORDER BY n, rowid')].map(r => ({id:r.id, ...JSON.parse(r.j)})); }
  /* Lo que ve el comprador: nunca salen los productos escondidos ni los que no tienen precio */
  publicos(filas){ const ok = new Set(leerProductos(filas).P.map(p => p.id)); return filas.filter(f => ok.has(f.id)); }

  async crear(cfg, productos, clave){
    if (this.existe) return false;
    this.ctx.storage.transactionSync(() => {
      this.sql.exec('CREATE TABLE kv(k TEXT PRIMARY KEY, v TEXT)');
      this.sql.exec('CREATE TABLE prod(id TEXT PRIMARY KEY, n REAL, j TEXT)');
      this.sql.exec('CREATE TABLE foto(id TEXT PRIMARY KEY, tipo TEXT, b BLOB)');
      this.sql.exec('CREATE TABLE hecho(id TEXT PRIMARY KEY, t INTEGER)');
      this.pon('clave', clave); this.pon('cfg', cfg); this.pon('v', 1); this.pon('creada', Date.now());
      productos.forEach((p,i) => this.sql.exec('INSERT INTO prod VALUES(?,?,?)', p.id, i, JSON.stringify(p.d)));
    });
    this.existe = true; return true;
  }
  publica(){ return this.viva() ? {v:this.lee('v'), cfg:this.lee('cfg'), productos:this.publicos(this.filas())} : null; }
  duena(clave){ if (!this.viva()) return false; const a = this.lee('clave'); let d = a.length ^ clave.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ clave.charCodeAt(i); return d === 0; }
  privada(clave){ if (!this.viva()) return {estado:404}; if (!this.duena(clave)) return {estado:403}; return {v:this.lee('v'), cfg:this.lee('cfg'), productos:this.filas()}; }

  cambiar(clave, ops){
    if (!this.viva()) return {estado:404}; if (!this.duena(clave)) return {estado:403};
    const tocados = new Set(), borrados = []; let cfg = null, mal = null;
    this.ctx.storage.transactionSync(() => {
      for (const o of ops){
        /* el mismo toque no cuenta dos veces si el celular lo reintenta */
        const n = String(o.n || '').slice(0,40);
        if (n){ if ([...this.sql.exec('SELECT 1 FROM hecho WHERE id=?', n)].length) continue; this.sql.exec('INSERT INTO hecho VALUES(?,?)', n, Date.now()); }
        if (o.t === 'tienda'){
          const c = {...this.lee('cfg'), ...limpiaTienda(o.datos || {})};
          if (!c.nombre || !telefonos(c.whatsapp).length){ mal = 'Pon el nombre y un WhatsApp correcto.'; continue; }
          this.pon('cfg', c); cfg = c; continue;
        }
        const id = String(o.id || ''), f = [...this.sql.exec('SELECT j FROM prod WHERE id=?', id)][0];
        if (o.t === 'nuevo'){
          if (f || !/^[a-z0-9]{6,20}$/.test(id)) continue;
          if ([...this.sql.exec('SELECT count(*) c FROM prod')][0].c >= LIMITES.productos){ mal = `Llegaste al máximo de ${LIMITES.productos} productos.`; continue; }
          const d = limpiaProducto(o.datos || {}); if (!d.nombre){ mal = 'Ponle un nombre al producto.'; continue; }
          this.sql.exec('INSERT INTO prod SELECT ?, coalesce(min(n),0)-1, ? FROM prod', id, JSON.stringify(d)); tocados.add(id); continue;
        }
        if (!f) continue;
        const d = JSON.parse(f.j), antes = d.foto;
        if (o.t === 'borrar'){ this.sql.exec('DELETE FROM prod WHERE id=?', id); borrados.push(id); this.sinFoto(antes); continue; }
        if (o.t === 'stock'){ if (d.stock_piezas == null || !Number.isFinite(+o.mas)) continue; d.stock_piezas = Math.min(1e8, Math.max(0, Math.round((d.stock_piezas + +o.mas)*1000)/1000)); }
        else if (o.t === 'cambio'){ Object.assign(d, limpiaProducto(o.datos || {})); if (!d.nombre){ mal = 'Ponle un nombre al producto.'; continue; } }
        else continue;
        this.sql.exec('UPDATE prod SET j=? WHERE id=?', JSON.stringify(d), id); tocados.add(id);
        if (antes !== d.foto) this.sinFoto(antes);
      }
      this.sql.exec('DELETE FROM hecho WHERE t < ?', Date.now() - 864e5);
      if (tocados.size || borrados.length || cfg) this.pon('v', this.lee('v') + 1);
    });
    if (tocados.size || borrados.length || cfg){
      const todas = this.filas(), pub = new Map(this.publicos(todas).map(p => [p.id, p])), m = {v:this.lee('v'), cambios:[], borrados:[...borrados]};
      for (const id of tocados) pub.has(id) ? m.cambios.push(pub.get(id)) : m.borrados.push(id);
      if (cfg) m.cfg = cfg;
      const s = JSON.stringify(m); for (const w of this.ctx.getWebSockets()) try { w.send(s); } catch(e){}
    }
    return {...this.privada(clave), aviso: mal};
  }
  sinFoto(u){ const id = String(u || '').match(/^\/f\/[^/]+\/(\w+)$/)?.[1]; if (id && !this.filas().some(p => p.foto === u) && this.lee('cfg').logo !== u) this.sql.exec('DELETE FROM foto WHERE id=?', id); }
  ponFoto(clave, tipo, b){
    if (!this.viva()) return {estado:404}; if (!this.duena(clave)) return {estado:403};
    if ([...this.sql.exec('SELECT count(*) c FROM foto')][0].c >= LIMITES.fotos) return {estado:413};
    const id = azar(8); this.sql.exec('INSERT INTO foto VALUES(?,?,?)', id, tipo, b); return {id};
  }
  daFoto(id){ if (!this.viva()) return null; const r = [...this.sql.exec('SELECT tipo, b FROM foto WHERE id=?', id)][0]; return r ? {tipo:r.tipo, b:r.b} : null; }
  /* El nombre queda ocupado para que nadie reciba a los clientes de una tienda borrada */
  borrar(clave){
    if (!this.viva()) return {estado:404}; if (!this.duena(clave)) return {estado:403};
    this.ctx.storage.transactionSync(() => { for (const t of ['prod','foto','hecho','kv']) this.sql.exec('DELETE FROM '+t); this.pon('borrada', Date.now()); });
    for (const w of this.ctx.getWebSockets()) try { w.close(4004, 'borrada'); } catch(e){}
    return {ok:true};
  }
  async fetch(){
    if (!this.viva()) return new Response(null, {status:404});
    if (this.ctx.getWebSockets().length >= MAX_MIRANDO) return new Response(null, {status:503});
    const [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b); b.send(JSON.stringify({v:this.lee('v'), hola:1}));
    return new Response(null, {status:101, webSocket:a});
  }
  webSocketMessage(){}
  webSocketClose(ws, c){ try { ws.close(c === 1005 || c === 1006 ? 1000 : c); } catch(e){} }
}

/* Cuenta cuántas tiendas se crean por conexión y por día. Se borra solo. */
export class Limite extends DurableObject {
  async suma(max){ const n = (await this.ctx.storage.get('n') || 0) + 1; if (n > max) return false; await this.ctx.storage.put('n', n); if (n === 1) await this.ctx.storage.setAlarm(Date.now() + 864e5); return true; }
  async alarm(){ await this.ctx.storage.deleteAll(); }
}

const tienda = (env, slug) => env.TIENDA.get(env.TIENDA.idFromName(slug));
const claveDe = async r => { const m = (r.headers.get('authorization') || '').match(/^Bearer ([0-9a-f]{40})$/); return m ? sha(m[1]) : 'x'; };
async function cuerpo(r, max){
  if (+(r.headers.get('content-length') || 0) > max) return null;
  const p = []; let n = 0; if (!r.body) return new Uint8Array();
  for await (const x of r.body){ n += x.length; if (n > max) return null; p.push(x); }
  const u = new Uint8Array(n); let o = 0; for (const x of p){ u.set(x,o); o += x.length; } return u;
}
const tipoFoto = b => b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : b[0] === 0x89 && b[1] === 0x50 ? 'image/png' : b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45 ? 'image/webp' : null;
const NO = {404:'Esta tienda no existe.', 403:'Tu enlace privado no es correcto.', 413:`Llegaste al máximo de ${LIMITES.fotos} fotos.`};

async function crear(req, env){
  const b = await cuerpo(req, MAX_CUERPO); if (!b) return error('Tu lista es demasiado grande.', 413);
  let d; try { d = JSON.parse(new TextDecoder().decode(b)); } catch(e){ return error('No se pudo leer tu lista.'); }
  const cfg = {color:'#3a1a8a', ...limpiaTienda(d?.tienda || {})};
  if (!cfg.nombre) return error('Pon el nombre de tu tienda.');
  if (!telefonos(cfg.whatsapp).length) return error('Revisa tu WhatsApp. Son 9 números y empieza con 9.');
  if (telefonos(cfg.whatsapp).includes(NYRO_WA)) return error('Ese es el WhatsApp de Nyro. Pon el tuyo.');
  if (!Array.isArray(d.productos) || !d.productos.length) return error('Pon al menos un producto con su precio.');
  if (d.productos.length > LIMITES.productos) return error(`El máximo es ${LIMITES.productos} productos.`);
  const productos = d.productos.map(p => ({id: azar(5), d: limpiaProducto(p || {})})).filter(p => p.d.nombre);
  if (!leerProductos(productos.map(p => ({id:p.id, ...p.d}))).P.length) return error('Pon al menos un producto con su precio.');
  let base = aSlug(cfg.nombre); if (base.length < 3) base = ('tienda-' + base).replace(/-$/,'');
  if (RESERVADOS.has(base)) base = ('tienda-' + base).slice(0,40);
  const dia = new Date().toISOString().slice(0,10), ip = await sha(dia + '|' + (req.headers.get('cf-connecting-ip') || 'local'));
  const lim = k => env.LIMITE.get(env.LIMITE.idFromName(k));
  if (!await lim('ip:'+ip).suma(+env.MAX_IP || MAX_TIENDAS_IP)) return error('Ya creaste varias tiendas hoy. Prueba mañana.', 429);
  if (!await lim('dia:'+dia).suma(MAX_TIENDAS_DIA)) return error('Hoy se crearon muchas tiendas. Prueba mañana.', 429);
  const clave = azar(20), h = await sha(clave);
  for (let i = 1; i <= 12; i++){
    const suf = i === 1 ? '' : i < 9 ? '-'+i : '-'+azar(2), slug = base.slice(0, 40 - suf.length).replace(/-$/,'') + suf;
    if (SLUG.test(slug) && await tienda(env, slug).crear(cfg, productos, h)) return json({slug, clave, ids: productos.map(p => p.id)}, 201);
  }
  return error('No se pudo crear. Prueba con otro nombre.', 409);
}

async function api(req, env, p){
  if (req.method !== 'GET'){ const o = req.headers.get('origin'); if (!o || new URL(o).host !== new URL(req.url).host) return error('No permitido.', 403); }
  if (p[1] === 'tiendas' && p.length === 2 && req.method === 'POST') return crear(req, env);
  if (p[1] !== 't' || !SLUG.test(p[2] || '')) return error('No existe.', 404);
  const T = tienda(env, p[2]), q = p[3] || '', M = req.method;
  if (M === 'GET' && !q){ const d = await T.publica(); return d ? json(d) : error(NO[404], 404); }
  if (M === 'GET' && q === 'vivo') return req.headers.get('upgrade') === 'websocket' ? T.fetch(req) : error('No permitido.', 426);
  const clave = await claveDe(req), da = d => d.estado ? error(NO[d.estado], d.estado) : json(d);
  if (M === 'GET' && q === 'privado') return da(await T.privada(clave));
  if (M === 'POST' && q === 'cambios'){
    const b = await cuerpo(req, MAX_CUERPO); let d; try { d = JSON.parse(new TextDecoder().decode(b)); } catch(e){}
    return Array.isArray(d?.ops) && d.ops.length <= 1000 ? da(await T.cambiar(clave, d.ops)) : error('No se pudo guardar.');
  }
  if (M === 'POST' && q === 'foto'){
    const b = await cuerpo(req, LIMITES.foto), tipo = b && tipoFoto(b); if (!b) return error('La foto pesa mucho.', 413); if (!tipo) return error('Ese archivo no es una foto.');
    const d = await T.ponFoto(clave, tipo, b); return d.estado ? da(d) : json({foto:`/f/${p[2]}/${d.id}`}, 201);
  }
  if (M === 'DELETE' && !q) return da(await T.borrar(clave));
  return error('No existe.', 404);
}

async function daFoto(req, env, ctx, p){
  if (!SLUG.test(p[1] || '') || !/^[0-9a-f]{16}$/.test(p[2] || '')) return new Response(null, {status:404});
  const c = caches.default, k = new Request(new URL('/'+p.join('/'), req.url)), g = await c.match(k); if (g) return g;
  const f = await tienda(env, p[1]).daFoto(p[2]); if (!f) return new Response(null, {status:404});
  const r = new Response(f.b, {headers:{'content-type':f.tipo, 'cache-control':'public, max-age=604800', 'x-content-type-options':'nosniff', 'content-security-policy':"default-src 'none'"}});
  ctx.waitUntil(c.put(k, r.clone())); return r;
}

/* La página de cada tienda sale con su nombre y su foto, para que se vean al compartir el enlace */
async function pagina(req, env, slug){
  const d = await tienda(env, slug).publica(), u = new URL(req.url), base = await env.ASSETS.fetch(new Request(new URL('/', u)));
  const nombre = d ? d.cfg.nombre : 'Esta tienda no existe', im = d && (d.cfg.logo || d.productos.map(p => p.foto).find(f => /^(\/f\/|https:)/.test(f || '')));
  const og = {'og:title':nombre, 'og:description': d ? d.cfg.lema || 'Mira los precios y pide por WhatsApp.' : '', 'og:url':u.origin+'/'+slug, 'og:site_name':nombre};
  let w = new HTMLRewriter()
    .on('head', {element(e){ e.prepend(`<script type="application/json" id="datos">${JSON.stringify({slug, tienda:d}).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,' ')}</script>`, {html:true}); }})
    .on('title', {element(e){ e.setInnerContent(nombre); }})
    .on('link[rel=canonical]', {element(e){ e.setAttribute('href', u.origin+'/'+slug); }})
    .on('meta[name=description]', {element(e){ e.setAttribute('content', og['og:description']); }})
    .on('meta[property]', {element(e){
      const k = e.getAttribute('property');
      if (k in og) e.setAttribute('content', og[k]);
      else if (/^og:image/.test(k) && im) k === 'og:image' ? e.setAttribute('content', new URL(im, u.origin).href) : e.remove();
    }});
  const r = new Response(base.body, {status: d ? 200 : 404, headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin','x-robots-tag':'noindex, nofollow'}});
  return w.transform(r);
}

export default {
  async fetch(req, env, ctx){
    const u = new URL(req.url), p = u.pathname.split('/').filter(Boolean);
    if (p[0] === 'api') return api(req, env, p);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, {status:405});
    if (p[0] === 'f' && p.length === 3) return daFoto(req, env, ctx, p);
    const s = (p[0] || '').toLowerCase();
    if (p.length === 1 && SLUG.test(s)) return s !== p[0] || u.pathname.endsWith('/') ? Response.redirect(u.origin + '/' + s, 301) : pagina(req, env, s);
    return new Response('No existe esta página.', {status:404, headers:{'content-type':'text/plain; charset=utf-8'}});
  }
};
