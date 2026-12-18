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
const TPL_VER = 'GW-TEMPLATE-V5';
// prices are not printed by default on store documents (user can add them in Excel)
const STORE_DOCS = ['Purchase Receipt', 'Delivery Order', 'Stock Transfer', 'Production Order', 'Stock Adjustment'];
const PRICE_F = ['rate', 'amount', 'total', 'standard_rate', 'unit_cost']; // fleet amounts (freight, trip charge, rent) always print
const INK = 'FF111827', GRAY = 'FF6B7280', LINE = 'FFE5E7EB', SOFT = 'FFF9FAFB', HEAD = 'FFF3F4F6', ACC = 'FF16A34A';
async function buildDefault(doctype) {
  const m = C.META[doctype];
  const noPrice = STORE_DOCS.includes(doctype);
  const keep = f => !(noPrice && PRICE_F.includes(f.f));
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Print', { views: [{ showGridLines: false }], pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.45, right: 0.45, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } } });
  const NC = 8;
  ws.columns = [5, 24, 16, 12, 12, 12, 12, 14].map(w => ({ width: w }));
  const hair = { style: 'thin', color: { argb: LINE } };
  let r = 1;
  const merge = (row, c1, c2) => { if (c2 > c1) ws.mergeCells(row, c1, row, c2); return ws.getCell(row, c1); };
  const set = (cell, v, font, al) => { cell.value = v; if (font) cell.font = Object.assign({ name: 'Calibri', size: 10, color: { argb: INK } }, font); cell.alignment = Object.assign({ vertical: 'middle', wrapText: true }, al || {}); return cell; };
  // header
  ws.getRow(r).height = 30;
  set(merge(r, 1, 5), '{{company.company_name}}', { bold: true, size: 18 });
  set(merge(r, 6, 8), m.label.replace(/\s*\(.*\)/, '').replace(/s$/, '').toUpperCase(), { bold: true, size: 13, color: { argb: ACC } }, { horizontal: 'right' });
  r++;
  set(merge(r, 1, 5), '{{company.address}}', { size: 9, color: { argb: GRAY } });
  set(merge(r, 6, 8), '# {{name}}', { bold: true, size: 11 }, { horizontal: 'right' });
  r++;
  set(merge(r, 1, 5), 'Phone {{company.phone}}    VAT {{company.tax_id}}', { size: 9, color: { argb: GRAY } });
  set(merge(r, 6, 8), '{{status}}', { size: 9, bold: true, color: { argb: GRAY } }, { horizontal: 'right' });
  r++;
  for (let c = 1; c <= NC; c++) ws.getCell(r, c).border = { bottom: { style: 'medium', color: { argb: ACC } } };
  ws.getRow(r).height = 6; r += 2;
  // info: two columns (label above value), ERPNext style
  const hf = m.fields.filter(f => !['table', 'image', 'text', 'password'].includes(f.t) && !['default_warehouse', 'total', 'total_input', 'total_output', 'scrap_qty', 'expected_output', 'process_loss'].includes(f.f) && keep(f));
  const card = (row, c1, c2, f) => {
    const lab = merge(row, c1, c2), val = merge(row + 1, c1, c2);
    set(lab, f.l.replace(/\s*\(.*\)/, '').toUpperCase(), { size: 7.5, bold: true, color: { argb: GRAY } }, { indent: 1 });
    set(val, `{{${f.f}}}`, { size: 10.5 }, { indent: 1 });
    for (let c = c1; c <= c2; c++) { lab.fill = val.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT } }; ws.getCell(row, c).fill = ws.getCell(row + 1, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT } }; }
    ws.getRow(row).height = 14; ws.getRow(row + 1).height = 18;
  };
  for (let i = 0; i < hf.length; i += 2) {
    card(r, 1, 4, hf[i]);
    if (hf[i + 1]) card(r, 5, 8, hf[i + 1]);
    r += 2; ws.getRow(r).height = 4; r++;
  }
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
  // totals
  const tot = m.fields.filter(f => (['total', 'total_input', 'scrap_qty', 'total_output', 'freight_charges'].includes(f.f) || (f.f === 'amount' && !m.child)) && keep(f));
  if (tot.length) r++;
  for (const f of tot) {
    const l = merge(r, 5, 6), v = merge(r, 7, 8);
    set(l, f.l.replace(/\s*\(.*\)/, ''), { bold: true, size: 9.5, color: { argb: GRAY } }, { indent: 1 });
    set(v, `{{${f.f}}}`, { bold: true, size: 12 }, { indent: 1 });
    if (f.t === 'currency') v.numFmt = '#,##0.00';
    for (let k = 5; k <= 8; k++) ws.getCell(r, k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0FDF4' } };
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
  // help sheet
  const h = wb.addWorksheet('Help - Fields');
  h.columns = [{ width: 36 }, { width: 50 }];
  h.addRow([TPL_VER, 'do not change this cell (template version)']);
  h.addRow(['Placeholder', 'Meaning']).font = { bold: true };
  h.addRow(['Design freely on the "Print" sheet (first sheet). Fonts, colours, borders, merges, column widths and logo pictures are kept.', '']);
  h.addRow(['A row with {{table.field}} repeats once per line item. Prices are not on store documents by default: add {{items.rate}} / {{items.amount}} / {{total}} if you want them.', '']);
  for (const k of ['company_name', 'address', 'phone', 'email', 'tax_id', 'logo']) h.addRow([`{{company.${k}}}`, 'Company Settings']);
  for (const k of ['name', 'status', 'print_date', 'print_user']) h.addRow([`{{${k}}}`, 'Document']);
  for (const f of m.fields) {
    if (f.t === 'table') { for (const cf of C.META[f.o].fields) h.addRow([`{{${f.f}.${cf.f}}}`, `${f.l} > ${cf.l}`]); if (C.META[f.o].fields.some(x => x.f === 'item')) h.addRow([`{{${f.f}.item_name}}`, 'Item name']); h.addRow([`{{${f.f}.#}}`, 'Row number']); }
    else h.addRow([f.t === 'image' ? `{{image:${f.f}}}` : `{{${f.f}}}`, f.l]);
  }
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
  const subst = (text, row, rowNo, numFmt) => {
    if (typeof text !== 'string') return esc(fmtVal(text, numFmt));
    return text.split(/(\{\{[^}]+\}\})/).map(part => {
      const m = part.match(/^\{\{\s*([^}]+?)\s*\}\}$/);
      if (!m) return esc(part);
      const key = m[1];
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
  return page(`${doctype} ${doc.name}`, html, land);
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
