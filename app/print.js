// Green Warehouse Management - Excel (.xlsx) print templates -> HTML -> Print / Save as PDF
// Placeholders: {{field}}  {{company.company_name}}  {{items.item}} (repeats row per child row)  {{items.#}} (row no)
//               {{image:bill_image}}  {{company.logo}}  {{status}}  {{print_date}}
'use strict';
const path = require('path');
const fs = require('fs');
const ExcelJS = require('exceljs');
const C = require('./core');

const TDIR = path.join(C.DATA, 'templates');
const tplPath = dt => path.join(TDIR, dt.replace(/[^A-Za-z0-9 ]/g, '') + '.xlsx');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const GREEN = 'FF1E7B4F';

/* ---------- default template builder (modern, v2) ---------- */
const TPL_VER = 'GW-TEMPLATE-V9';
// Code 128 (set B) barcode as SVG: only the document number, so a scanner opens / finds the document
const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232'.split(' ');
function barcodeSvg(text, h) {
  const s = String(text).replace(/[^\x20-\x7e]/g, '');
  const codes = [104]; for (const ch of s) codes.push(ch.charCodeAt(0) - 32);
  let sum = 104; for (let i = 1; i < codes.length; i++) sum += codes[i] * i; codes.push(sum % 103);
  const pat = codes.map(c => C128[c]).join('') + '2331112';
  let x = 10, bars = ''; [...pat].forEach((w, i) => { w = +w; if (i % 2 === 0) bars += `<rect x="${x}" y="0" width="${w}" height="${h}"/>`; x += w; });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x + 10} ${h}" width="${Math.round((x + 10) * 1.6)}" height="${Math.round(h * 1.6)}" shape-rendering="crispEdges" fill="#111">${bars}</svg>`;
}
// prices are not printed by default on store documents (user can add them in Excel)
const STORE_DOCS = ['Purchase Receipt', 'Delivery Order', 'Stock Transfer', 'Production Order', 'Stock Adjustment'];
const PRICE_F = ['rate', 'amount', 'total', 'standard_rate', 'unit_cost']; // fleet amounts (freight, trip charge, rent) always print
const INK = 'FF111827', GRAY = 'FF6B7280', LINE = 'FFE5E7EB', SOFT = 'FFF9FAFB', HEAD = 'FFF3F4F6', ACC = 'FF16A34A';
async function buildDefault(doctype) {
  const m = C.META[doctype];
  const noPrice = STORE_DOCS.includes(doctype);
  const keep = f => !f.hide && !(noPrice && PRICE_F.includes(f.f));
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Print', { views: [{ showGridLines: false }], pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.45, right: 0.45, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } } });
  // wide child tables (payroll: 9 columns) get more print columns so no column is cut
  const NC = Math.max(8, ...m.fields.filter(f => f.t === 'table').map(f => C.META[f.o].fields.filter(keep).length + 1));
  ws.columns = (NC === 8 ? [5, 24, 16, 12, 12, 12, 12, 14] : [4, 18, 14].concat(Array(NC - 3).fill(11))).map(w => ({ width: w }));
  const hair = { style: 'thin', color: { argb: LINE } };
  let r = 1;
  const merge = (row, c1, c2) => { if (c2 > c1) ws.mergeCells(row, c1, row, c2); return ws.getCell(row, c1); };
  const set = (cell, v, font, al) => { cell.value = v; if (font) cell.font = Object.assign({ name: 'Calibri', size: 10, color: { argb: INK } }, font); cell.alignment = Object.assign({ vertical: 'middle', wrapText: true }, al || {}); return cell; };
  // header
  ws.getRow(r).height = 30;
  set(merge(r, 1, 5), '{{company.company_name}}', { bold: true, size: 18 });
  set(merge(r, 6, NC), m.label.replace(/\s*\(.*\)/, '').replace(/s$/, '').toUpperCase(), { bold: true, size: 13, color: { argb: ACC } }, { horizontal: 'right' });
  r++;
  set(merge(r, 1, 5), '{{company.address}}', { size: 9, color: { argb: GRAY } });
  set(merge(r, 6, NC), '# {{name}}', { bold: true, size: 11 }, { horizontal: 'right' });
  r++;
  set(merge(r, 1, 5), 'Phone {{company.phone}}    VAT {{company.tax_id}}', { size: 9, color: { argb: GRAY } });
  set(merge(r, 6, NC), '{{status}}', { size: 9, bold: true, color: { argb: GRAY } }, { horizontal: 'right' });
  r++;
  for (let c = 1; c <= NC; c++) ws.getCell(r, c).border = { bottom: { style: 'medium', color: { argb: ACC } } };
  ws.getRow(r).height = 6; r += 2;
  // party (customer / vendor with VAT, CR, national address) + QR code
  const partyF = m.fields.find(f => f.t === 'link' && (f.o === 'Customer' || f.o === 'Vendor'));
  if (partyF) {
    set(merge(r, 1, NC - 2), '{{@party}}', { size: 10 }, { vertical: 'top' });
    set(merge(r, NC - 1, NC), '{{@barcode}}', { size: 9 }, { horizontal: 'right', vertical: 'top' });
    ws.getRow(r).height = 20; r += 2;
  }
  // only the fields that have a value on this document are printed
  set(merge(r, 1, NC), '{{@info}}', { size: 10 }, { vertical: 'top' });
  ws.getRow(r).height = 20; r += 2;
  // tables
  for (const tf of m.fields.filter(f => f.t === 'table')) {
    r++;
    set(merge(r, 1, NC), tf.l.replace(/\s*\(.*\)/, ''), { bold: true, size: 10.5 });
    r++;
    const cf = C.META[tf.o].fields.filter(keep);
    const cols = [{ f: '#', l: '#' }].concat(cf).slice(0, NC);
    const spans = cols.map(() => 1); let extra = NC - cols.length;
    const wide = cols.findIndex(c => c.f === 'item');
    while (extra > 0) { const i = wide > 0 && spans[wide] < 3 ? wide : 1 + ((NC - extra) % (cols.length - 1 || 1)); spans[Math.min(i, cols.length - 1)]++; extra--; }
    let c = 1;
    cols.forEach((f, i) => {
      const cell = merge(r, c, c + spans[i] - 1);
      set(cell, f.l.replace(/\s*\(.*\)/, '').toUpperCase(), { bold: true, size: 8, color: { argb: 'FF374151' } }, { indent: f.f === '#' ? 0 : 0 });
      for (let k = 0; k < spans[i]; k++) { ws.getCell(r, c + k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEAD } }; ws.getCell(r, c + k).border = { bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } } }; }
      c += spans[i];
    });
    ws.getRow(r).height = 20;
    r++; c = 1;
    cols.forEach((f, i) => {
      const cell = merge(r, c, c + spans[i] - 1);
      set(cell, f.f === 'item' ? `{{${tf.f}.item}}  {{${tf.f}.item_name}}` : `{{${tf.f}.${f.f}}}`, { size: 9.5 });
      if (f.t === 'currency') cell.numFmt = '#,##0.00';
      for (let k = 0; k < spans[i]; k++) ws.getCell(r, c + k).border = { bottom: hair };
      c += spans[i];
    });
    ws.getRow(r).height = 18;
    r++;
  }
  if (m.fields.some(f => f.t === 'table' && C.META[f.o].fields.some(x => x.f === 'item'))) { r++; set(merge(r, 1, NC), '{{@summary}}', { size: 10 }, { vertical: 'top' }); ws.getRow(r).height = 20; r++; }
  // totals
  const tot = m.fields.filter(f => (['total', 'total_input', 'scrap_qty', 'total_output', 'freight_charges'].includes(f.f) || (f.f === 'amount' && !m.child)) && keep(f));
  if (tot.length) r++;
  for (const f of tot) {
    const l = merge(r, NC - 3, NC - 2), v = merge(r, NC - 1, NC);
    set(l, f.l.replace(/\s*\(.*\)/, ''), { bold: true, size: 9.5, color: { argb: GRAY } }, { indent: 1 });
    set(v, `{{${f.f}}}`, { bold: true, size: 12 }, { indent: 1 });
    if (f.t === 'currency') v.numFmt = '#,##0.00';
    for (let k = NC - 3; k <= NC; k++) ws.getCell(r, k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0FDF4' } };
    ws.getRow(r).height = 22; r++;
  }
  if (m.fields.some(f => f.f === 'remarks')) { r++; const cell = set(merge(r, 1, NC), 'Remarks: {{remarks}}', { size: 9, color: { argb: GRAY } }, { vertical: 'top' }); ws.getRow(r).height = 28; }
  const img = m.fields.find(f => f.t === 'image');
  if (img) { r += 2; set(merge(r, 1, 3), `{{image:${img.f}}}`); ws.getRow(r).height = 10; }
  r += 4;
  const sig = doctype === 'Delivery Order' ? ['Prepared By', 'Driver', 'Received By'] : doctype === 'Partner Transaction' ? ['Prepared By', 'Partner', 'Approved By'] : doctype === 'Driver Reimbursement' ? ['Prepared By', 'Driver', 'Approved By'] : ['Prepared By', 'Checked By', 'Approved By'];
  for (const [c1, c2, t] of [[1, 2, sig[0]], [4, 5, sig[1]], [7, 8, sig[2]]]) {
    set(merge(r, c1, c2), t, { size: 9, bold: true, color: { argb: GRAY } }, { horizontal: 'center' });
    for (let k = c1; k <= c2; k++) ws.getCell(r, k).border = { top: { style: 'thin', color: { argb: 'FF9CA3AF' } } };
  }
  r += 2; set(merge(r, 1, NC), 'Printed {{print_date}} · {{print_user}} · Green Warehouse Management', { size: 7.5, italic: true, color: { argb: 'FF9CA3AF' } }, { horizontal: 'center' });
  // help sheet: every placeholder, grouped, to copy into the Print sheet
  const h = wb.addWorksheet('Help - Fields');
  h.columns = [{ width: 40 }, { width: 62 }];
  h.addRow([TPL_VER, 'do not change this cell (template version)']).font = { color: { argb: 'FF9CA3AF' }, size: 8 };
  h.addRow(['Design freely on the "Print" sheet (first sheet): fonts, colours, borders, merges, column widths and a logo picture are kept. Copy any placeholder below into a cell.', '']);
  const sec = t => { h.addRow([]); const r = h.addRow([t]); r.font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } }; r.getCell(1).fill = r.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN } }; h.addRow(['Placeholder', 'Shows']).font = { bold: true }; };
  const row = (k, v) => h.addRow([k, v]);
  sec('1 · Company');
  [['company_name', 'Company name'], ['address', 'Address'], ['phone', 'Phone'], ['email', 'Email'], ['tax_id', 'VAT No'], ['cr_no', 'CR No'], ['logo', 'Logo picture']].forEach(([k, l]) => row(`{{company.${k}}}`, l));
  sec('2 · Document');
  [['name', 'Document number'], ['status', 'Draft / Submitted / Cancelled'], ['print_date', 'Date and time of printing'], ['print_user', 'Who printed it']].forEach(([k, l]) => row(`{{${k}}}`, l));
  const plain = m.fields.filter(f => !['table', 'image'].includes(f.t));
  const T_F = ['transport_type', 'fleet', 'driver', 'freight_charges', 'trip_expense', 'trip_charge', 'hired_vehicle', 'hire_driver', 'hire_rent', 'start_odometer', 'end_odometer', 'vendor_transport_paid', 'vendor_vehicle_type', 'vendor_transport_mode', 'other_kind', 'other_desc', 'other_amount', 'odometer'];
  for (const f of plain.filter(f => !T_F.includes(f.f))) row(`{{${f.f}}}`, f.l);
  if (partyF) {
    sec(`3 · ${partyF.o} (from the ${partyF.o} form)`);
    row('{{@party}}', `Ready block: name, Arabic name, VAT, CR, phone and the National Address`);
    [['name', 'Name'], ['name_local', 'Name in Arabic'], ['tax_id', 'VAT No'], ['cr_no', 'CR No'], ['phone', 'Phone'], ['building_no', 'Building No'], ['street', 'Street'], ['secondary_no', 'Secondary No'], ['district', 'District'], ['postal_code', 'Postal Code'], ['city', 'City'], ['country', 'Country'], ['short_address', 'Short Address']].forEach(([k, l]) => row(`{{party.${k}}}`, l));
  }
  const tfs = plain.filter(f => T_F.includes(f.f));
  if (tfs.length) { sec('4 · Transport / Vehicle'); for (const f of tfs) row(`{{${f.f}}}`, f.l); }
  for (const f of m.fields.filter(f => f.t === 'table')) {
    sec(`5 · Lines: ${f.l.replace(/\s*\(.*$/, '')} (a row with these repeats once per line)`);
    row(`{{${f.f}.#}}`, 'Line number');
    for (const cf of C.META[f.o].fields) row(`{{${f.f}.${cf.f}}}`, cf.l);
    if (C.META[f.o].fields.some(x => x.f === 'item')) row(`{{${f.f}.item_name}}`, 'Item name');
  }
  sec('6 · Totals and ready blocks');
  row('{{@summary}}', 'Lines, total quantity per unit (500 × 13Kg) and total in base unit (6,500 kg)');
  row('{{@total_qty}}', 'Total quantity per unit, as text'); row('{{@total_base}}', 'Total in base unit (weight / length …), as text'); row('{{@lines}}', 'Number of lines');
  row('{{@info}}', 'All filled fields of the document as small cards'); row('{{@barcode}}', 'Barcode (Code 128) of the document number');
  for (const f of m.fields.filter(f => ['total', 'amount', 'net_amount', 'vat_total', 'total_output', 'scrap_qty'].includes(f.f))) row(`{{${f.f}}}`, f.l);
  const imgs = m.fields.filter(f => f.t === 'image');
  if (imgs.length) { sec('7 · Pictures'); for (const f of imgs) row(`{{image:${f.f}}}`, f.l); }
  h.eachRow(r => { r.alignment = { wrapText: true, vertical: 'top' }; });
  await wb.xlsx.writeFile(tplPath(doctype));
}
function layout(n, total) {
  const s = Array(n).fill(1); let extra = total - n; let i = 1;
  while (extra > 0 && n > 1) { s[i] += 1; extra--; i = i + 1 >= n ? 1 : i + 1; }
  return s;
}
const customList = () => C.getSingle('tpl_custom', { list: [] }).list;
function markCustom(dt, on) { const l = new Set(customList()); if (on) l.add(dt); else l.delete(dt); C.setSingle('tpl_custom', { list: [...l] }); }
async function isCurrentDefault(file) {
  try { const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(file); const h = wb.getWorksheet('Help - Fields'); return !!h && String(h.getCell('A1').value) === TPL_VER; } catch (e) { return false; }
}
async function ensure(doctype) {
  const p = tplPath(doctype);
  // old built-in templates are upgraded automatically; templates uploaded by the user are never touched
  if (!fs.existsSync(p) || (!customList().includes(doctype) && !(await isCurrentDefault(p)))) await buildDefault(doctype);
  return p;
}
async function reset(doctype) { markCustom(doctype, false); if (fs.existsSync(tplPath(doctype))) fs.unlinkSync(tplPath(doctype)); return ensure(doctype); }

/* ---------- render ---------- */
const argb = c => c && c.argb && c.argb.length === 8 ? '#' + c.argb.slice(2) : null;
function fmtVal(v, numFmt, fieldType, cur) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number' || fieldType === 'currency' || fieldType === 'float') {
    const n = +v; if (isNaN(n)) return String(v);
    if (fieldType === 'currency' || /0\.00/.test(numFmt || '')) return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return n.toLocaleString('en-US', { maximumFractionDigits: 3 });
  }
  if (fieldType === 'check') return v ? 'Yes' : 'No';
  if (fieldType === 'date' && /^\d{4}-\d\d-\d\d$/.test(v)) { const [y, m, d] = String(v).split('-'); return `${d}-${m}-${y}`; }
  return String(v);
}
function cellText(cell) {
  const v = cell.value;
  if (v == null) return '';
  if (typeof v === 'object') {
    if (v.richText) return v.richText.map(t => t.text).join('');
    if ('result' in v) return v.result == null ? '' : v.result;
    if (v.text) return v.text;
    if (v instanceof Date) return v.toISOString().slice(0, 10);
  }
  return v;
}
function fieldType(doctype, key) {
  const m = C.META[doctype];
  if (key.includes('.')) { const [t, f] = key.split('.'); const tf = m.fields.find(x => x.f === t); if (tf && C.META[tf.o]) { const c = C.META[tf.o].fields.find(x => x.f === f); return c && c.t; } return null; }
  const f = m.fields.find(x => x.f === key); return f && f.t;
}

async function render(doctype, doc, user) {
  const file = await ensure(doctype);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  const ws = wb.worksheets[0];
  const company = C.getSingle('company');
  const ctx = Object.assign({}, doc, { print_date: new Date().toISOString().slice(0, 16).replace('T', ' '), print_user: user.full_name });
  const tables = C.META[doctype].fields.filter(f => f.t === 'table').map(f => f.f);
  for (const t of tables) for (const row of ctx[t] || []) if (row.item && row.item_name == null) row.item_name = C.value('Item', row.item, 'item_name') || '';
  const fileUri = fn => {
    if (!fn) return '';
    const p = path.join(C.DATA, 'files', path.basename(String(fn).replace(/^\/files\//, '')));
    if (!fs.existsSync(p)) return '';
    const ext = path.extname(p).slice(1).toLowerCase();
    if (!['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) return '';
    return `data:image/${ext === 'jpg' ? 'jpeg' : ext};base64,` + fs.readFileSync(p).toString('base64');
  };
  const blocks = await printBlocks(doctype, ctx, company);
  const subst = (text, row, rowNo, numFmt) => {
    if (typeof text !== 'string') return esc(fmtVal(text, numFmt));
    return text.split(/(\{\{[^}]+\}\})/).map(part => {
      const m = part.match(/^\{\{\s*([^}]+?)\s*\}\}$/);
      if (!m) return esc(part);
      const key = m[1];
      if (key[0] === '@') return blocks[key.slice(1)] || '';
      if (key.startsWith('party.')) return esc((blocks.__party || {})[key.slice(6)] || '');
      if (key.startsWith('image:')) { const u = fileUri(ctx[key.slice(6)]); return u ? `<img src="${u}" style="max-height:160px;max-width:100%">` : ''; }
      if (key === 'company.logo') { const u = fileUri(company.logo); return u ? `<img src="${u}" style="max-height:70px">` : ''; }
      if (key.startsWith('company.')) return esc(company[key.slice(8)] || '');
      if (key.includes('.')) { const [, f] = key.split('.'); if (f === '#') return rowNo || ''; return esc(fmtVal(row ? row[f] : '', numFmt, fieldType(doctype, key))); }
      return esc(fmtVal(ctx[key], numFmt, fieldType(doctype, key)));
    }).join('');
  };

  const maxCol = Math.max(ws.columnCount, 1), maxRow = ws.rowCount;
  // which rows repeat?
  const repeatOf = {};
  for (let r = 1; r <= maxRow; r++) {
    for (let c = 1; c <= maxCol; c++) {
      const t = cellText(ws.getCell(r, c));
      if (typeof t === 'string') { const m = t.match(/\{\{\s*([a-z_]+)\.[^}]+\}\}/); if (m && tables.includes(m[1])) { repeatOf[r] = m[1]; break; } }
    }
  }
  // merges
  const merges = (ws.model.merges || []).map(a => {
    const [s, e] = a.split(':'); const p = x => { const m = x.match(/([A-Z]+)(\d+)/); return [m[1].split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0), +m[2]]; };
    const [c1, r1] = p(s), [c2, r2] = p(e); return { r1, c1, r2, c2 };
  });
  const covered = new Set(), spanAt = {};
  for (const m of merges) { spanAt[m.r1 + ':' + m.c1] = m; for (let r = m.r1; r <= m.r2; r++) for (let c = m.c1; c <= m.c2; c++) if (r !== m.r1 || c !== m.c1) covered.add(r + ':' + c); }
  // images in template (logo etc.)
  const imgs = {};
  for (const im of ws.getImages ? ws.getImages() : []) {
    const media = wb.getImage(+im.imageId); if (!media || !media.buffer) continue;
    const r = Math.floor(im.range.tl.nativeRow != null ? im.range.tl.nativeRow : im.range.tl.row) + 1, c = Math.floor(im.range.tl.nativeCol != null ? im.range.tl.nativeCol : im.range.tl.col) + 1;
    let w = 0, h = 0;
    if (im.range.ext) { w = im.range.ext.width; h = im.range.ext.height; }
    else if (im.range.br) { for (let k = Math.floor(im.range.tl.col); k < Math.ceil(im.range.br.col); k++) w += colPx(ws, k + 1); for (let k = Math.floor(im.range.tl.row); k < Math.ceil(im.range.br.row); k++) h += rowPx(ws, k + 1); }
    (imgs[r + ':' + c] = imgs[r + ':' + c] || []).push(`<img src="data:image/${media.extension === 'jpg' ? 'jpeg' : media.extension};base64,${media.buffer.toString('base64')}" style="position:absolute;left:0;top:0;${w ? 'width:' + Math.round(w) + 'px;' : ''}${h ? 'height:' + Math.round(h) + 'px;' : ''}z-index:2">`);
  }

  let html = '<table class="xl"><colgroup>';
  let totW = 0; for (let c = 1; c <= maxCol; c++) totW += colPx(ws, c);
  for (let c = 1; c <= maxCol; c++) html += `<col style="width:${(colPx(ws, c) / totW * 100).toFixed(3)}%">`;
  html += '</colgroup>';
  for (let r = 1; r <= maxRow; r++) {
    const tname = repeatOf[r];
    const items = tname ? (ctx[tname] || []) : [null];
    if (tname && !items.length) continue;
    items.forEach((row, i) => {
      html += `<tr style="height:${rowPx(ws, r)}px">`;
      for (let c = 1; c <= maxCol; c++) {
        if (covered.has(r + ':' + c)) continue;
        const cell = ws.getCell(r, c);
        const m = spanAt[r + ':' + c];
        const span = m ? ` colspan="${m.c2 - m.c1 + 1}" rowspan="${tname ? 1 : m.r2 - m.r1 + 1}"` : '';
        const st = styleOf(m ? mergedStyle(ws, m) : cell);
        const content = subst(cellText(cell), row, i + 1, cell.numFmt);
        const im = imgs[r + ':' + c] ? `<div style="position:relative;height:0">${imgs[r + ':' + c].join('')}</div>` : '';
        html += `<td${span} style="${st}">${im}${content}</td>`;
      }
      html += '</tr>';
    });
  }
  html += '</table>';
  const ps = ws.pageSetup || {};
  const land = ps.orientation === 'landscape';
  const mm = C.META[doctype];
  return page(`${mm.dname || mm.label.replace(/\s*\(.*\)/, '').replace(/s$/, '')} ${doc.name}`, html, land);
}
const lbl = f => String(f.l || '').replace(/\s*\(.*$/, '');
const card = (l, v) => `<div style="background:#f9fafb;border-radius:6px;padding:5px 9px"><div style="font-size:9.5px;font-weight:700;color:#6b7280;letter-spacing:.3px">${esc(l.toUpperCase())}</div><div style="font-size:13.5px;color:#111827">${v}</div></div>`;
const num = v => (+v).toLocaleString('en-US', { maximumFractionDigits: 3 });
async function printBlocks(doctype, d, company) {
  const m = C.META[doctype], out = {};
  const noPrice = STORE_DOCS.includes(doctype);
  const partyF = m.fields.find(f => f.t === 'link' && (f.o === 'Customer' || f.o === 'Vendor'));
  const SKIP = ['default_warehouse', 'total', 'total_input', 'total_output', 'scrap_qty', 'expected_output', 'process_loss', 'trip_expense', 'remarks'];
  const info = m.fields.filter(f => !f.hide && !['table', 'image', 'text', 'password'].includes(f.t) && !SKIP.includes(f.f) && f !== partyF && !(noPrice && PRICE_F.includes(f.f)) && !(f.f.startsWith('other_') && !/^Income/.test(d.other_kind || '')))
    .filter(f => d[f.f] !== null && d[f.f] !== undefined && d[f.f] !== '' && !(f.t === 'check' && !d[f.f]) && !(['currency', 'float', 'int'].includes(f.t) && !+d[f.f]))
    .map(f => card(lbl(f), esc(fmtVal(d[f.f], '', f.t))));
  out.info = info.length ? `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;white-space:normal">${info.join('')}</div>` : '';
  let p = null;
  if (partyF && d[partyF.f]) {
    try { p = C.getDoc(partyF.o, d[partyF.f]); } catch (e) {}
    if (p) {
      out.__party = p;
      const addr = [[p.building_no && 'Bldg ' + p.building_no, p.street].filter(Boolean).join(' '), p.secondary_no && 'Add. No ' + p.secondary_no, p.district, [p.city, p.postal_code].filter(Boolean).join(' '), p.country].filter(Boolean).join(', ');
      out.party = `<div style="white-space:normal;border:1px solid #e5e7eb;border-radius:8px;padding:8px 11px"><div style="font-size:9.5px;font-weight:700;color:#6b7280">${esc(lbl(partyF).toUpperCase())}</div>
        <div style="font-size:15px;font-weight:700">${esc(p.name)}${p.name_local ? ` · <span style="font-weight:600;color:#374151" dir="rtl">${esc(p.name_local)}</span>` : ''}</div>
        <div style="font-size:12px;color:#374151;margin-top:2px">${[p.tax_id && 'VAT <b>' + esc(p.tax_id) + '</b>', p.cr_no && 'CR <b>' + esc(p.cr_no) + '</b>', p.phone && 'Phone ' + esc(p.phone)].filter(Boolean).join(' &nbsp;·&nbsp; ')}</div>
        ${addr ? `<div style="font-size:12px;color:#374151">${esc(addr)}${p.short_address ? ` &nbsp;·&nbsp; Short Address <b>${esc(p.short_address)}</b>` : ''}</div>` : ''}${p.address ? `<div style="font-size:11.5px;color:#6b7280">${esc(p.address)}</div>` : ''}</div>`;
    }
  }
  // totals of the lines: per unit (500 × 13Kg) and per base unit (6,500 kg)
  const rows = []; for (const f of m.fields.filter(f => f.t === 'table')) for (const r of d[f.f] || []) if (r.item && +r.qty) rows.push(r);
  if (rows.length) {
    const byU = new Map(), byB = new Map();
    for (const r of rows) {
      const base = C.value('Item', r.item, 'stock_uom') || ''; const u = r.uom || base;
      let fac = 1; try { fac = C.uomFactor(r.item, u); } catch (e) {}
      byU.set(u, (byU.get(u) || 0) + +r.qty); byB.set(base, (byB.get(base) || 0) + r.qty * fac);
    }
    const units = [...byU].map(([u, q]) => `${num(q)} ${esc(u)}`).join(' + '), bases = [...byB].map(([u, q]) => `${num(q)} ${esc(u)}`).join(' + ');
    out.summary = `<div style="display:grid;grid-template-columns:1fr 2fr 2fr;gap:6px;white-space:normal">${card('Lines', rows.length)}${card('Total Quantity', units)}${card('Total in Base Unit (weight / length…)', '<b>' + bases + '</b>')}</div>`;
    out.__qty = units; out.__base = bases; out.total_qty = units; out.total_base = bases; out.lines = String(rows.length);
  }
  out.barcode = `<div style="display:inline-block;text-align:center">${barcodeSvg(d.name, 42)}<div style="font-size:11px;letter-spacing:2px;font-family:Consolas,monospace">${esc(d.name)}</div></div>`;
  out.qr = out.barcode; // older templates used {{@qr}}
  return out;
}
function colPx(ws, c) { const w = ws.getColumn(c).width; return Math.round((w || 9.14) * 7 + 5); }
function rowPx(ws, r) { const h = ws.getRow(r).height; return Math.round((h || 15) * 1.333); }
function mergedStyle(ws, m) {
  // borders of a merged range come from its edge cells
  const tl = ws.getCell(m.r1, m.c1), br = ws.getCell(m.r2, m.c2);
  const b = Object.assign({}, tl.border || {});
  if (br.border && br.border.right) b.right = br.border.right;
  if (br.border && br.border.bottom) b.bottom = br.border.bottom;
  return { font: tl.font, alignment: tl.alignment, fill: tl.fill, border: b };
}
function styleOf(cell) {
  const s = [];
  const f = cell.font || {};
  if (f.bold) s.push('font-weight:700');
  if (f.italic) s.push('font-style:italic');
  if (f.underline) s.push('text-decoration:underline');
  s.push(`font-size:${(f.size || 10) * 1.333}px`);
  if (f.name) s.push(`font-family:'${f.name}',Calibri,Arial,sans-serif`);
  const fc = argb(f.color); if (fc) s.push('color:' + fc);
  const a = cell.alignment || {};
  if (a.horizontal) s.push('text-align:' + ({ centerContinuous: 'center', distributed: 'justify', fill: 'left' }[a.horizontal] || a.horizontal));
  s.push('vertical-align:' + ({ middle: 'middle', top: 'top', bottom: 'bottom' }[a.vertical] || 'bottom'));
  s.push(a.wrapText ? 'white-space:pre-wrap' : 'white-space:nowrap');
  const fill = cell.fill;
  if (fill && fill.type === 'pattern' && fill.pattern === 'solid') { const bg = argb(fill.fgColor); if (bg) s.push('background:' + bg); }
  const bw = { thin: '1px solid', hair: '1px solid', dotted: '1px dotted', dashed: '1px dashed', medium: '2px solid', thick: '3px solid', double: '3px double', mediumDashed: '2px dashed' };
  for (const side of ['top', 'right', 'bottom', 'left']) {
    const b = cell.border && cell.border[side];
    if (b && b.style) s.push(`border-${side}:${bw[b.style] || '1px solid'} ${argb(b.color) || '#000'}`);
  }
  return s.join(';');
}
function page(title, body, landscape) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
@page{size:A4 ${landscape ? 'landscape' : 'portrait'};margin:10mm}
body{margin:0;background:#f3f4f6;font-family:Calibri,Arial,sans-serif}
.bar{position:sticky;top:0;background:#fff;color:#111827;border-bottom:1px solid #e5e7eb;padding:10px 16px;display:flex;gap:10px;align-items:center;z-index:9;font-family:'Segoe UI',system-ui,sans-serif}
.bar b{flex:1}.bar button{background:#fff;color:#374151;border:1px solid #d1d5db;border-radius:8px;padding:7px 14px;font-weight:600;cursor:pointer;font-family:inherit}.bar button:first-of-type{background:#111827;color:#fff;border-color:#111827}
.sheet{background:#fff;width:${landscape ? '277mm' : '190mm'};margin:22px auto;padding:12mm 11mm;border-radius:10px;box-shadow:0 10px 40px -12px rgba(0,0,0,.18)}
table.xl{border-collapse:collapse;table-layout:fixed;width:100%}table.xl td{padding:3px 6px;overflow:hidden;line-height:1.25}
@media print{.bar{display:none}body{background:#fff}.sheet{box-shadow:none;margin:0;padding:0;width:auto}}
</style></head><body><div class="bar"><b>${esc(title)}</b><button onclick="print()">🖨 Print / Save as PDF</button><button onclick="close()">Close</button></div>
<div class="sheet">${body}</div></body></html>`;
}
module.exports = { render, ensure, reset, tplPath, TDIR, markCustom, customList };
