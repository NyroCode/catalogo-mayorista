/* Arma archivos .xlsx y .xls mínimos para las pruebas, sin librerías */
import zlib from 'node:zlib';
const E = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
export function zip(archivos){
  const loc = [], cen = []; let pos = 0;
  for (const [n, c] of Object.entries(archivos)){
    const nb = Buffer.from(n), b = Buffer.from(c), z = zlib.deflateRawSync(b), h = Buffer.alloc(30), k = Buffer.alloc(46), crc = zlib.crc32(b);
    h.writeUInt32LE(0x04034b50,0); h.writeUInt16LE(20,4); h.writeUInt16LE(8,8); h.writeUInt32LE(crc,14); h.writeUInt32LE(z.length,18); h.writeUInt32LE(b.length,22); h.writeUInt16LE(nb.length,26);
    k.writeUInt32LE(0x02014b50,0); k.writeUInt16LE(20,4); k.writeUInt16LE(20,6); k.writeUInt16LE(8,10); k.writeUInt32LE(crc,16); k.writeUInt32LE(z.length,20); k.writeUInt32LE(b.length,24); k.writeUInt16LE(nb.length,28); k.writeUInt32LE(pos,42);
    loc.push(h,nb,z); cen.push(k,nb); pos += 30+nb.length+z.length;
  }
  const c = Buffer.concat(cen), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50,0); e.writeUInt16LE(cen.length/2,8); e.writeUInt16LE(cen.length/2,10); e.writeUInt32LE(c.length,12); e.writeUInt32LE(pos,16);
  return new Uint8Array(Buffer.concat([...loc, c, e]));
}
const letra = c => c < 26 ? String.fromCharCode(65+c) : 'A'+String.fromCharCode(39+c);
/* hojas: {nombre: filas}. foto: {fila, png} pone una imagen sobre esa fila de la primera hoja */
export function xlsx(hojas, {foto, ocultas = []} = {}){
  const N = Object.keys(hojas), cad = [], a = {};
  N.forEach((n,i) => { a[`xl/worksheets/sheet${i+1}.xml`] = `<worksheet><sheetData>${hojas[n].map((f,r) => f.length ? `<row r="${r+1}">${f.map((v,c) => v === '' || v == null ? '' : typeof v === 'number' ? `<c r="${letra(c)}${r+1}"><v>${v}</v></c>` : `<c r="${letra(c)}${r+1}" t="s"><v>${cad.push(v)-1}</v></c>`).join('')}</row>` : '').join('')}</sheetData>${foto && !i ? '<drawing r:id="rId1"/>' : ''}</worksheet>`; });
  a['xl/sharedStrings.xml'] = `<sst>${cad.map(c => `<si><r><t xml:space="preserve">${E(c)}</t></r></si>`).join('')}</sst>`;
  a['xl/workbook.xml'] = `<workbook><sheets>${N.map((n,i) => `<sheet name="${E(n)}" sheetId="${i+1}" ${ocultas.includes(n) ? 'state="hidden" ' : ''}r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`;
  a['xl/_rels/workbook.xml.rels'] = `<Relationships>${N.map((n,i) => `<Relationship Id="rId${i+1}" Type="x/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}</Relationships>`;
  if (foto){ a['xl/worksheets/_rels/sheet1.xml.rels'] = '<Relationships><Relationship Id="rId1" Type="x/drawing" Target="../drawings/drawing1.xml"/></Relationships>'; a['xl/drawings/drawing1.xml'] = `<xdr:wsDr><xdr:twoCellAnchor><xdr:from><xdr:col>5</xdr:col><xdr:row>${foto.fila}</xdr:row></xdr:from><xdr:pic><a:blip r:embed="rId1"/></xdr:pic></xdr:twoCellAnchor></xdr:wsDr>`; a['xl/drawings/_rels/drawing1.xml.rels'] = '<Relationships><Relationship Id="rId1" Type="x/image" Target="../media/image1.png"/></Relationships>'; a['xl/media/image1.png'] = foto.png; }
  return zip(a);
}
export function xls(filas, {clave} = {}){
  const rec = (t, d) => { const h = Buffer.alloc(4); h.writeUInt16LE(t,0); h.writeUInt16LE(d.length,2); return Buffer.concat([h,d]); }, B = (...x) => Buffer.concat(x), w = n => { const b = Buffer.alloc(2); b.writeUInt16LE(n); return b; }, dw = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n >>> 0); return b; }, f8 = n => { const b = Buffer.alloc(8); b.writeDoubleLE(n); return b; };
  const cad = [], bof = t => rec(0x809, B(w(0x600),w(t),dw(0),dw(0),dw(0))), eof = rec(0x0a, Buffer.alloc(0)), cel = [];
  filas.forEach((f,r) => f.forEach((v,c) => { if (v === '') return; cel.push(typeof v === 'string' ? rec(0xfd, B(w(r),w(c),w(0),dw(cad.push(v)-1))) : Number.isInteger(v) ? rec(0x27e, B(w(r),w(c),w(0),dw(v<<2|2))) : Number.isInteger(+(v*100).toFixed(6)) && c % 2 ? rec(0x27e, B(w(r),w(c),w(0),dw(Math.round(v*100)<<2|3))) : rec(0x203, B(w(r),w(c),w(0),f8(v)))); }));
  /* la tabla de textos se corta a propósito en dos registros, como hace Excel */
  const sst = B(dw(cad.length),dw(cad.length),...cad.map(s => B(w(s.length),Buffer.from([1]),Buffer.from(s,'utf16le')))), corte = 8+3+4;
  const partida = cad[0].length > 2 ? B(rec(0xfc, sst.subarray(0,corte)), rec(0x3c, B(Buffer.from([1]), sst.subarray(corte)))) : rec(0xfc, sst);
  const cab = pos => B(bof(5), ...(clave ? [rec(0x2f, Buffer.alloc(6))] : []), rec(0x85, B(dw(pos),w(0),Buffer.from([5,0]),Buffer.from('Hoja1'))), partida, eof), g = cab(cab(0).length);
  let wb = B(g, bof(0x10), ...cel, eof); wb = B(wb, Buffer.alloc(Math.max(4608, Math.ceil(wb.length/512)*512) - wb.length));
  const n = wb.length/512, h = Buffer.alloc(512, 0xff); Buffer.from('d0cf11e0a1b11ae1','hex').copy(h); h.fill(0,8,76); h.writeUInt16LE(0x3e,24); h.writeUInt16LE(3,26); h.writeUInt16LE(0xfffe,28); h.writeUInt16LE(9,30); h.writeUInt16LE(6,32); h.writeUInt32LE(1,44); h.writeUInt32LE(1,48); h.writeUInt32LE(4096,56); h.writeUInt32LE(0xfffffffe,60); h.writeUInt32LE(0xfffffffe,68); h.writeUInt32LE(0,76);
  const fat = Buffer.alloc(512, 0xff); fat.writeUInt32LE(0xfffffffd,0); fat.writeUInt32LE(0xfffffffe,4); for (let i = 0; i < n; i++) fat.writeUInt32LE(i === n-1 ? 0xfffffffe : i+3, 8+i*4);
  const dir = Buffer.alloc(512), ent = (i,nm,t,s,l) => { Buffer.from(nm+'\0','utf16le').copy(dir,i*128); dir.writeUInt16LE((nm.length+1)*2,i*128+64); dir[i*128+66] = t; dir.writeUInt32LE(s,i*128+116); dir.writeUInt32LE(l,i*128+120); }; ent(0,'Root Entry',5,0xfffffffe,0); ent(1,'Workbook',2,2,wb.length);
  return new Uint8Array(B(h,fat,dir,wb));
}
