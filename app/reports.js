// Green Warehouse Management - reports (category: Item, Warehouse, Driver, Fleet, Production)
'use strict';
const C = require('./core');
const { tbl, r2 } = C;
const all = (sql, ...a) => C.db.prepare(sql).all(...a).map(r => Object.assign({}, r));
const get = (sql, ...a) => C.db.prepare(sql).get(...a);

const F = {
  item: { f: 'item', t: 'link', o: 'Item', l: 'Item' },
  warehouse: { f: 'warehouse', t: 'link', o: 'Warehouse', l: 'Warehouse' },
  item_type: { f: 'item_type', t: 'select', l: 'Item Type', opts: '\nRaw Material\nFinished Good\nPacking Material\nRecycle\nScrap\nOther' },
  from: { f: 'from_date', t: 'date', l: 'From Date' },
  to: { f: 'to_date', t: 'date', l: 'To Date' },
  fleet: { f: 'fleet', t: 'link', o: 'Fleet', l: 'Fleet' },
  driver: { f: 'driver', t: 'link', o: 'Driver', l: 'Driver' },
  customer: { f: 'customer', t: 'link', o: 'Customer', l: 'Customer' },
  expense_type: { f: 'expense_type', t: 'link', o: 'Expense Type', l: 'Expense Type' },
  partner: { f: 'partner', t: 'link', o: 'Partner', l: 'Partner' },
};
const D1 = '0000-01-01', D2 = '9999-12-31';

function whFilter(user, alias) {
  if (!user.warehouses.length) return { sql: '', args: [] };
  return { sql: ` AND ${alias || ''}warehouse IN (${user.warehouses.map(() => '?').join(',')})`, args: user.warehouses };
}
function driverFilter(user, doctype, col) {
  const p = user.perms[doctype];
  if (!p || !p.own) return { sql: '', args: [] };
  if (!user.drivers.length) return { sql: ' AND 1=0', args: [] };
  return { sql: ` AND ${col || 'driver'} IN (${user.drivers.map(() => '?').join(',')})`, args: user.drivers };
}
function uoms(item) { return C.itemUnits(item).filter(u => u.factor !== 1 || u.uom !== C.value('Item', item, 'stock_uom')).sort((a, b) => b.factor - a.factor); }
function breakdown(item, base, stockUom) {
  let rest = Math.round(base * 1000) / 1000; const parts = [];
  if (rest <= 0) return '';
  for (const u of uoms(item)) if (u.factor > 1 && rest >= u.factor) { const n = Math.floor(rest / u.factor + 1e-9); parts.push(n + ' ' + u.uom); rest = Math.round((rest - n * u.factor) * 1000) / 1000; }
  if (rest > 0) parts.push(rest + ' ' + stockUom);
  return parts.join(' + ');
}

const R = {};
function rep(name, def) { R[name] = Object.assign({ name }, def); }

/* -------- ITEM / WAREHOUSE -------- */
rep('stock_balance', { label: 'Stock Balance (single unit or multi unit packages)', category: 'Item', doctypes: ['Item'],
  filters: [F.item, F.warehouse, F.item_type, { f: 'unit_profile', t: 'link', o: 'Unit Profile', l: 'Unit Profile' }, { f: 'mode', t: 'select', l: 'Unit Mode', opts: 'Single Unit (base)\nMulti Unit (packages)', d: 'Single Unit (base)' },
    { f: 'bundle', t: 'link', o: 'UoM', l: 'Show also in Bundle (e.g. Ton, Pallet1.5)' }, F.to],
  run(f, user) {
    const w = whFilter(user, 's.');
    let sql = `SELECT s.item, i.item_name, i.item_type, i.stock_uom, i.track_packages, s.warehouse, s.uom, SUM(s.qty) qty, SUM(s.base_qty) base, SUM(s.base_qty*s.rate) val
      FROM sle s JOIN ${tbl('Item')} i ON i.name=s.item WHERE s.posting_date<=?`;
    const a = [f.to_date || D2];
    if (f.item) { sql += ' AND s.item=?'; a.push(f.item); }
    if (f.warehouse) { sql += ' AND s.warehouse=?'; a.push(f.warehouse); }
    if (f.item_type) { sql += ' AND i.item_type=?'; a.push(f.item_type); }
    if (f.unit_profile) { sql += ' AND i.unit_profile=?'; a.push(f.unit_profile); }
    sql += w.sql; a.push(...w.args);
    const multi = (f.mode || '').startsWith('Multi');
    if (!multi) {
      // optional bundle column: the same balance expressed in a bigger unit (Ton, Pallet1.5…); totals stay in base units
      const bf = it => { if (!f.bundle) return null; const u = C.itemUnits(it).find(x => x.uom === f.bundle); return u ? u.factor : null; };
      const rows = all(sql + ' GROUP BY s.item, s.warehouse HAVING ABS(SUM(s.base_qty))>1e-9 ORDER BY s.item, s.warehouse', ...a)
        .map(r => { const k = bf(r.item); return { item: r.item, item_name: r.item_name, item_type: r.item_type, warehouse: r.warehouse, bundle_qty: k ? Math.round(r.base / k * 1000) / 1000 : null, qty: r2(r.base * 1000) / 1000, uom: r.stock_uom, value: r2(r.val) }; });
      const cols = [{ f: 'item', l: 'Item' }, { f: 'item_name', l: 'Item Name' }, { f: 'item_type', l: 'Type' }, { f: 'warehouse', l: 'Warehouse' }];
      if (f.bundle) cols.push({ f: 'bundle_qty', l: 'Qty in ' + f.bundle, t: 'float' });
      cols.push({ f: 'qty', l: 'Balance Qty (base)', t: 'float' }, { f: 'uom', l: 'Base Unit' }, { f: 'value', l: 'Stock Value', t: 'currency' });
      return { columns: cols, rows, total: f.bundle ? ['bundle_qty', 'qty', 'value'] : ['qty', 'value'] };
    }
    const tracked = all(sql + ' AND COALESCE(i.track_packages,0)=1 GROUP BY s.item, s.warehouse, s.uom HAVING ABS(SUM(s.qty))>1e-9', ...a)
      .map(r => ({ item: r.item, item_name: r.item_name, warehouse: r.warehouse, pkg_qty: r2(r.qty * 1000) / 1000, package: r.uom, base_qty: r2(r.base * 1000) / 1000, stock_uom: r.stock_uom, breakdown: `${r2(r.qty)} × ${r.uom}` }));
    const loose = all(sql + ' AND COALESCE(i.track_packages,0)=0 GROUP BY s.item, s.warehouse HAVING ABS(SUM(s.base_qty))>1e-9', ...a)
      .map(r => ({ item: r.item, item_name: r.item_name, warehouse: r.warehouse, pkg_qty: r2(r.base * 1000) / 1000, package: r.stock_uom, base_qty: r2(r.base * 1000) / 1000, stock_uom: r.stock_uom, breakdown: breakdown(r.item, r.base, r.stock_uom) }));
    const rows = tracked.concat(loose).sort((x, y) => (x.item + x.warehouse + x.package).localeCompare(y.item + y.warehouse + y.package));
    return { columns: [{ f: 'item', l: 'Item' }, { f: 'item_name', l: 'Item Name' }, { f: 'warehouse', l: 'Warehouse' }, { f: 'pkg_qty', l: 'Qty', t: 'float' }, { f: 'package', l: 'Package / Unit' }, { f: 'base_qty', l: 'Base Qty', t: 'float' }, { f: 'stock_uom', l: 'Base Unit' }, { f: 'breakdown', l: 'Multi-Unit Breakdown' }], rows, total: ['base_qty'] };
  } });

rep('stock_ledger', { label: 'Stock Ledger (In / Out)', category: 'Item', doctypes: ['Item'], filters: [F.item, F.warehouse, F.from, F.to],
  run(f, user) {
    const w = whFilter(user);
    let sql = 'SELECT * FROM sle WHERE posting_date BETWEEN ? AND ?'; const a = [f.from_date || D1, f.to_date || D2];
    if (f.item) { sql += ' AND item=?'; a.push(f.item); }
    if (f.warehouse) { sql += ' AND warehouse=?'; a.push(f.warehouse); }
    sql += w.sql; a.push(...w.args);
    const bal = {};
    const open = (it, wh) => get('SELECT COALESCE(SUM(base_qty),0) b FROM sle WHERE item=? AND warehouse=? AND posting_date<?', it, wh, f.from_date || D1).b;
    const rows = all(sql + ' ORDER BY posting_date, id', ...a).map(r => {
      const k = r.item + '|' + r.warehouse; if (!(k in bal)) bal[k] = open(r.item, r.warehouse);
      bal[k] += r.base_qty;
      return { posting_date: r.posting_date, voucher_type: r.voucher_type, voucher_no: r.voucher_no, item: r.item, warehouse: r.warehouse, uom: r.uom,
        in_qty: r.qty > 0 ? r.qty : null, out_qty: r.qty < 0 ? -r.qty : null, base_qty: r2(r.base_qty * 1000) / 1000, balance: r2(bal[k] * 1000) / 1000 };
    });
    return { columns: [{ f: 'posting_date', l: 'Date' }, { f: 'voucher_type', l: 'Type' }, { f: 'voucher_no', l: 'Voucher', link: 'voucher_type' }, { f: 'item', l: 'Item' }, { f: 'warehouse', l: 'Warehouse' }, { f: 'uom', l: 'Unit' },
      { f: 'in_qty', l: 'In', t: 'float' }, { f: 'out_qty', l: 'Out', t: 'float' }, { f: 'base_qty', l: 'Base Qty ±', t: 'float' }, { f: 'balance', l: 'Balance (base)', t: 'float' }], rows };
  } });

rep('item_summary', { label: 'Item Movement Summary (Opening / In / Out / Closing)', category: 'Item', doctypes: ['Item'], filters: [F.from, F.to, F.warehouse, F.item_type],
  run(f, user) {
    const w = whFilter(user, 's.');
    const a = [f.from_date || D1, f.from_date || D1, f.to_date || D2, f.from_date || D1, f.to_date || D2, f.to_date || D2];
    let sql = `SELECT s.item, i.item_name, i.stock_uom,
      SUM(CASE WHEN s.posting_date<? THEN s.base_qty ELSE 0 END) opening,
      SUM(CASE WHEN s.posting_date BETWEEN ? AND ? AND s.base_qty>0 THEN s.base_qty ELSE 0 END) inq,
      SUM(CASE WHEN s.posting_date BETWEEN ? AND ? AND s.base_qty<0 THEN -s.base_qty ELSE 0 END) outq,
      SUM(CASE WHEN s.posting_date<=? THEN s.base_qty ELSE 0 END) closing
      FROM sle s JOIN ${tbl('Item')} i ON i.name=s.item WHERE 1=1`;
    if (f.warehouse) { sql += ' AND s.warehouse=?'; a.push(f.warehouse); }
    if (f.item_type) { sql += ' AND i.item_type=?'; a.push(f.item_type); }
    sql += w.sql; a.push(...w.args);
    const rows = all(sql + ' GROUP BY s.item ORDER BY s.item', ...a).map(r => ({ item: r.item, item_name: r.item_name, uom: r.stock_uom, opening: r2(r.opening), in_qty: r2(r.inq), out_qty: r2(r.outq), closing: r2(r.closing), breakdown: breakdown(r.item, r.closing, r.stock_uom) }));
    return { columns: [{ f: 'item', l: 'Item' }, { f: 'item_name', l: 'Item Name' }, { f: 'uom', l: 'Unit' }, { f: 'opening', l: 'Opening', t: 'float' }, { f: 'in_qty', l: 'In', t: 'float' }, { f: 'out_qty', l: 'Out', t: 'float' }, { f: 'closing', l: 'Closing', t: 'float' }, { f: 'breakdown', l: 'Closing in Packages' }], rows, total: ['in_qty', 'out_qty'] };
  } });

rep('reorder', { label: 'Re-order Alert (below minimum)', category: 'Item', doctypes: ['Item'], filters: [F.item_type],
  run(f) {
    let sql = `SELECT i.name item, i.item_name, i.stock_uom, i.reorder_level, COALESCE((SELECT SUM(base_qty) FROM sle WHERE item=i.name),0) qty FROM ${tbl('Item')} i WHERE COALESCE(i.reorder_level,0)>0`;
    const a = []; if (f.item_type) { sql += ' AND i.item_type=?'; a.push(f.item_type); }
    const rows = all(sql, ...a).filter(r => r.qty < r.reorder_level).map(r => ({ item: r.item, item_name: r.item_name, uom: r.stock_uom, qty: r2(r.qty), reorder_level: r.reorder_level, shortage: r2(r.reorder_level - r.qty) }));
    return { columns: [{ f: 'item', l: 'Item' }, { f: 'item_name', l: 'Item Name' }, { f: 'uom', l: 'Unit' }, { f: 'qty', l: 'In Stock', t: 'float' }, { f: 'reorder_level', l: 'Re-order Level', t: 'float' }, { f: 'shortage', l: 'Shortage', t: 'float' }], rows };
  } });

rep('warehouse_summary', { label: 'Warehouse-wise Stock Summary', category: 'Warehouse', doctypes: ['Warehouse'], filters: [F.warehouse, F.to],
  run(f, user) {
    const w = whFilter(user, 's.');
    let sql = `SELECT s.warehouse, wh.warehouse_type, i.item_type, COUNT(DISTINCT s.item) items, SUM(s.base_qty) base, SUM(s.base_qty*s.rate) val
      FROM sle s JOIN ${tbl('Item')} i ON i.name=s.item LEFT JOIN ${tbl('Warehouse')} wh ON wh.name=s.warehouse WHERE s.posting_date<=?`;
    const a = [f.to_date || D2]; if (f.warehouse) { sql += ' AND s.warehouse=?'; a.push(f.warehouse); }
    sql += w.sql; a.push(...w.args);
    const rows = all(sql + ' GROUP BY s.warehouse, i.item_type HAVING ABS(SUM(s.base_qty))>1e-9 ORDER BY s.warehouse', ...a)
      .map(r => ({ warehouse: r.warehouse, warehouse_type: r.warehouse_type, item_type: r.item_type, items: r.items, qty: r2(r.base), value: r2(r.val) }));
    return { columns: [{ f: 'warehouse', l: 'Warehouse' }, { f: 'warehouse_type', l: 'Warehouse Type' }, { f: 'item_type', l: 'Item Type' }, { f: 'items', l: 'No. of Items', t: 'int' }, { f: 'qty', l: 'Total Qty (base)', t: 'float' }, { f: 'value', l: 'Value', t: 'currency' }], rows, total: ['qty', 'value'] };
  } });

rep('warehouse_movement', { label: 'Warehouse Transactions (Receipts / Transfers / Dispatch)', category: 'Warehouse', doctypes: ['Warehouse'], filters: [F.warehouse, F.from, F.to,
  { f: 'voucher_type', t: 'select', l: 'Voucher Type', opts: '\nPurchase Receipt\nStock Transfer\nProduction Order\nDelivery Order\nStock Adjustment' }],
  run(f, user) {
    const w = whFilter(user);
    let sql = `SELECT warehouse, voucher_type, COUNT(DISTINCT voucher_no) vouchers, SUM(CASE WHEN base_qty>0 THEN base_qty ELSE 0 END) inq, SUM(CASE WHEN base_qty<0 THEN -base_qty ELSE 0 END) outq FROM sle WHERE posting_date BETWEEN ? AND ?`;
    const a = [f.from_date || D1, f.to_date || D2];
    if (f.warehouse) { sql += ' AND warehouse=?'; a.push(f.warehouse); }
    if (f.voucher_type) { sql += ' AND voucher_type=?'; a.push(f.voucher_type); }
    sql += w.sql; a.push(...w.args);
    const rows = all(sql + ' GROUP BY warehouse, voucher_type ORDER BY warehouse', ...a).map(r => ({ warehouse: r.warehouse, voucher_type: r.voucher_type, vouchers: r.vouchers, in_qty: r2(r.inq), out_qty: r2(r.outq) }));
    return { columns: [{ f: 'warehouse', l: 'Warehouse' }, { f: 'voucher_type', l: 'Voucher Type' }, { f: 'vouchers', l: 'Vouchers', t: 'int' }, { f: 'in_qty', l: 'In (base)', t: 'float' }, { f: 'out_qty', l: 'Out (base)', t: 'float' }], rows, total: ['in_qty', 'out_qty'] };
  } });

/* -------- PRODUCTION -------- */
rep('production', { label: 'Production Report (input, scrap, finished, achieved)', category: 'Production', doctypes: ['Production Order'], filters: [F.from, F.to, F.item],
  run(f) {
    let sql = `SELECT p.name, p.posting_date, p.bom, p.total_input, p.total_output, p.scrap_qty, p.expected_output, p.process_loss, p.unit_cost FROM ${tbl('Production Order')} p WHERE p.docstatus=1 AND p.posting_date BETWEEN ? AND ?`;
    const a = [f.from_date || D1, f.to_date || D2];
    if (f.item) { sql += ` AND EXISTS(SELECT 1 FROM ${tbl('Production Output')} o WHERE o.parent=p.name AND o.item=?)`; a.push(f.item); }
    const rows = all(sql + ' ORDER BY p.posting_date', ...a).map(r => {
      const outs = all(`SELECT item, qty, uom FROM ${tbl('Production Output')} WHERE parent=?`, r.name).map(o => `${o.qty} × ${o.uom} ${o.item}`).join(', ');
      return { name: r.name, posting_date: r.posting_date, bom: r.bom, output: outs, total_input: r.total_input, scrap_qty: r.scrap_qty || 0, expected_output: r.expected_output, total_output: r.total_output, process_loss: r.process_loss || 0, yield: r.expected_output ? r2(r.total_output / r.expected_output * 100) : null, unit_cost: r.unit_cost };
    });
    return { columns: [{ f: 'name', l: 'Production Order', link: 'Production Order' }, { f: 'posting_date', l: 'Date' }, { f: 'bom', l: 'Recipe' }, { f: 'output', l: 'Finished Packages' }, { f: 'total_input', l: 'Raw Input (base)', t: 'float' }, { f: 'scrap_qty', l: 'Scrap to Recycle', t: 'float' }, { f: 'expected_output', l: 'Expected Finished', t: 'float' }, { f: 'total_output', l: 'Finished (base)', t: 'float' }, { f: 'process_loss', l: 'Short / Loss', t: 'float' }, { f: 'yield', l: 'Achieved %', t: 'float' }, { f: 'unit_cost', l: 'Cost / unit', t: 'currency' }], rows, total: ['total_input', 'scrap_qty', 'expected_output', 'total_output', 'process_loss'] };
  } });

/* -------- DRIVER / FLEET deliveries -------- */
rep('deliveries', { label: 'Deliveries by Driver / Fleet / Customer / Item', category: 'Driver', doctypes: ['Delivery Order'],
  filters: [{ f: 'group_by', t: 'select', l: 'Group By', opts: 'Driver\nFleet\nCustomer\nItem\nDetail (no grouping)', d: 'Driver' }, F.from, F.to, F.fleet, F.driver, F.customer, F.item],
  run(f, user) {
    const df = driverFilter(user, 'Delivery Order', 'd.driver');
    let sql = `SELECT d.name, d.posting_date, d.customer, d.fleet, d.driver, d.destination, d.freight_charges, d.delivery_status, i.item, i.qty, i.uom, i.amount, i.warehouse,
      (SELECT COALESCE(factor,1) FROM sle WHERE voucher_no=d.name AND item=i.item AND uom=i.uom LIMIT 1) factor, i.idx
      FROM ${tbl('Delivery Order')} d JOIN ${tbl('Delivery Item')} i ON i.parent=d.name AND i.parenttype='Delivery Order' WHERE d.docstatus=1 AND d.posting_date BETWEEN ? AND ?`;
    const a = [f.from_date || D1, f.to_date || D2];
    for (const k of ['fleet', 'driver', 'customer']) if (f[k]) { sql += ` AND d.${k}=?`; a.push(f[k]); }
    if (f.item) { sql += ' AND i.item=?'; a.push(f.item); }
    sql += df.sql; a.push(...df.args);
    const raw = all(sql + ' ORDER BY d.posting_date, d.name, i.idx', ...a);
    const g = f.group_by || 'Driver';
    if (g.startsWith('Detail')) {
      const rows = raw.map(r => ({ name: r.name, posting_date: r.posting_date, customer: r.customer, fleet: r.fleet, driver: r.driver, item: r.item, qty: r.qty, uom: r.uom, base_qty: r2(r.qty * (r.factor || 1)), amount: r.amount, freight: r.idx === 1 ? r.freight_charges : null, status: r.delivery_status }));
      return { columns: [{ f: 'name', l: 'Delivery Order', link: 'Delivery Order' }, { f: 'posting_date', l: 'Date' }, { f: 'customer', l: 'Customer' }, { f: 'fleet', l: 'Fleet' }, { f: 'driver', l: 'Driver' }, { f: 'item', l: 'Item' }, { f: 'qty', l: 'Qty', t: 'float' }, { f: 'uom', l: 'Unit' }, { f: 'base_qty', l: 'Base Qty', t: 'float' }, { f: 'amount', l: 'Goods Value', t: 'currency' }, { f: 'freight', l: 'Freight', t: 'currency' }, { f: 'status', l: 'Status' }], rows, total: ['base_qty', 'amount', 'freight'] };
    }
    const key = { Driver: 'driver', Fleet: 'fleet', Customer: 'customer', Item: 'item' }[g];
    const map = {};
    for (const r of raw) {
      const k = r[key] || '-';
      const m = map[k] || (map[k] = { group: k, trips: new Set(), base_qty: 0, amount: 0, freight: 0 });
      if (!m.trips.has(r.name)) { m.trips.add(r.name); m.freight += +r.freight_charges || 0; }
      m.base_qty += r.qty * (r.factor || 1); m.amount += +r.amount || 0;
    }
    const rows = Object.values(map).map(m => ({ group: m.group, trips: m.trips.size, base_qty: r2(m.base_qty), amount: r2(m.amount), freight: key === 'item' ? null : r2(m.freight) }));
    return { columns: [{ f: 'group', l: g }, { f: 'trips', l: 'Trips / Orders', t: 'int' }, { f: 'base_qty', l: 'Qty Delivered (base)', t: 'float' }, { f: 'amount', l: 'Goods Value', t: 'currency' }, { f: 'freight', l: 'Freight Income', t: 'currency' }], rows, total: ['trips', 'base_qty', 'amount', 'freight'] };
  } });

rep('driver_reimbursement', { label: 'Driver Reimbursement Statement (payable)', category: 'Driver', doctypes: ['Driver Reimbursement'], filters: [F.driver, F.from, F.to],
  run(f, user) {
    const df = driverFilter(user, 'Driver Reimbursement');
    const a = [f.from_date || D1, f.to_date || D2];
    if (f.driver) {
      const rows = [];
      const op = get(`SELECT COALESCE(SUM(amount - COALESCE(partner_share,0)),0) v FROM ${tbl('Fleet Expense')} WHERE docstatus=1 AND paid_by='Driver (reimburse)' AND driver=? AND posting_date<?`, f.driver, a[0]).v
        - get(`SELECT COALESCE(SUM(amount),0) v FROM ${tbl('Driver Reimbursement')} WHERE docstatus=1 AND driver=? AND posting_date<?`, f.driver, a[0]).v;
      if (df.sql && !user.drivers.includes(f.driver)) return { columns: [], rows: [] };
      let bal = op;
      rows.push({ posting_date: '', voucher: 'Opening Balance', description: '', expense: null, paid: null, balance: r2(bal) });
      const ex = all(`SELECT posting_date, name, 'Fleet Expense' vt, expense_type||' '||COALESCE(fleet,'')||' '||COALESCE(bill_no,'') d, amount FROM ${tbl('Fleet Expense')} WHERE docstatus=1 AND paid_by='Driver (reimburse)' AND driver=? AND posting_date BETWEEN ? AND ?`, f.driver, ...a);
      const pd = all(`SELECT posting_date, name, 'Driver Reimbursement' vt, payment_mode||' '||COALESCE(reference,'') d, -amount amount FROM ${tbl('Driver Reimbursement')} WHERE docstatus=1 AND driver=? AND posting_date BETWEEN ? AND ?`, f.driver, ...a);
      for (const r of ex.concat(pd).sort((x, y) => x.posting_date.localeCompare(y.posting_date))) {
        bal += r.amount;
        rows.push({ posting_date: r.posting_date, voucher_type: r.vt, voucher: r.name, description: r.d, expense: r.amount > 0 ? r.amount : null, paid: r.amount < 0 ? -r.amount : null, balance: r2(bal) });
      }
      return { columns: [{ f: 'posting_date', l: 'Date' }, { f: 'voucher', l: 'Voucher', link: 'voucher_type' }, { f: 'description', l: 'Description' }, { f: 'expense', l: 'Expense Paid by Driver', t: 'currency' }, { f: 'paid', l: 'Reimbursed', t: 'currency' }, { f: 'balance', l: 'Payable to Driver', t: 'currency' }], rows, total: ['expense', 'paid'] };
    }
    const drivers = all(`SELECT name FROM ${tbl('Driver')} WHERE 1=1 ${df.sql.replace('driver', 'name')}`, ...df.args);
    const rows = drivers.map(d => {
      const e = get(`SELECT COALESCE(SUM(amount - COALESCE(partner_share,0)),0) v FROM ${tbl('Fleet Expense')} WHERE docstatus=1 AND paid_by='Driver (reimburse)' AND driver=? AND posting_date<=?`, d.name, a[1]).v;
      const p = get(`SELECT COALESCE(SUM(amount),0) v FROM ${tbl('Driver Reimbursement')} WHERE docstatus=1 AND driver=? AND posting_date<=?`, d.name, a[1]).v;
      const pend = get(`SELECT COALESCE(SUM(amount - COALESCE(partner_share,0)),0) v FROM ${tbl('Fleet Expense')} WHERE docstatus=0 AND paid_by='Driver (reimburse)' AND driver=?`, d.name).v;
      return { driver: d.name, expense: r2(e), paid: r2(p), outstanding: r2(e - p), pending_approval: r2(pend) };
    }).filter(r => r.expense || r.paid || r.pending_approval);
    return { columns: [{ f: 'driver', l: 'Driver' }, { f: 'expense', l: 'Approved Expenses Paid by Driver', t: 'currency' }, { f: 'paid', l: 'Reimbursed', t: 'currency' }, { f: 'outstanding', l: 'Outstanding Payable', t: 'currency' }, { f: 'pending_approval', l: 'Waiting Approval', t: 'currency' }], rows, total: ['expense', 'paid', 'outstanding', 'pending_approval'] };
  } });

/* -------- FLEET -------- */
rep('fleet_expenses', { label: 'Fleet Expense Report (Oil / Filter / Grease / Tyres...)', category: 'Fleet', doctypes: ['Fleet Expense'],
  filters: [{ f: 'group_by', t: 'select', l: 'Group By', opts: 'Fleet\nExpense Type\nDriver\nMonth\nFleet + Expense Type\nDetail (no grouping)', d: 'Fleet' }, F.from, F.to, F.fleet, F.driver, F.expense_type,
    { f: 'paid_by', t: 'select', l: 'Paid By', opts: '\nCompany\nDriver (reimburse)\nPartner' }, { f: 'approval', t: 'select', l: 'Approval', opts: 'Approved only\nPending only\nApproved + Pending', d: 'Approved only' }],
  run(f, user) {
    const df = driverFilter(user, 'Fleet Expense');
    const st = { 'Approved only': 'docstatus=1', 'Pending only': 'docstatus=0', 'Approved + Pending': 'docstatus IN (0,1)' }[f.approval || 'Approved only'];
    // one row per expense line (a bill with diesel + oil + puncture shows three rows)
    let sql = `SELECT e.name, e.posting_date, e.fleet, e.driver, e.odometer, e.bill_no, e.bill_image, e.paid_by, l.expense_type, COALESCE(l.description, e.description) description, l.qty, l.line_total amount, t.category
      FROM ${tbl('Fleet Expense')} e JOIN ${tbl('Fleet Expense Line')} l ON l.parent=e.name AND l.parenttype='Fleet Expense' LEFT JOIN ${tbl('Expense Type')} t ON t.name=l.expense_type WHERE e.${st} AND e.posting_date BETWEEN ? AND ?`;
    const a = [f.from_date || D1, f.to_date || D2];
    for (const k of ['fleet', 'driver', 'paid_by']) if (f[k]) { sql += ` AND e.${k}=?`; a.push(f[k]); }
    if (f.expense_type) { sql += ' AND l.expense_type=?'; a.push(f.expense_type); }
    sql += df.sql.replace('driver', 'e.driver'); a.push(...df.args);
    const raw = all(sql + ' ORDER BY e.posting_date', ...a);
    const g = f.group_by || 'Fleet';
    if (g.startsWith('Detail')) {
      return { columns: [{ f: 'name', l: 'Voucher', link: 'Fleet Expense' }, { f: 'posting_date', l: 'Date' }, { f: 'fleet', l: 'Fleet' }, { f: 'driver', l: 'Driver' }, { f: 'expense_type', l: 'Expense Type' }, { f: 'description', l: 'Description' }, { f: 'qty', l: 'Qty', t: 'float' }, { f: 'odometer', l: 'Odometer', t: 'float' }, { f: 'bill_no', l: 'Bill No' }, { f: 'bill_image', l: 'Bill', t: 'image' }, { f: 'paid_by', l: 'Paid By' }, { f: 'amount', l: 'Amount', t: 'currency' }],
        rows: raw.map(r => ({ name: r.name, posting_date: r.posting_date, fleet: r.fleet, driver: r.driver, expense_type: r.expense_type, description: r.description, qty: r.qty, odometer: r.odometer, bill_no: r.bill_no, bill_image: r.bill_image, paid_by: r.paid_by, amount: r.amount })), total: ['amount'] };
    }
    const kf = { Fleet: r => r.fleet, 'Expense Type': r => r.expense_type, Driver: r => r.driver || '-', Month: r => r.posting_date.slice(0, 7), 'Fleet + Expense Type': r => r.fleet + '  ›  ' + r.expense_type }[g] || (r => r.fleet);
    const map = {};
    for (const r of raw) { const k = kf(r); const m = map[k] || (map[k] = { group: k, count: 0, qty: 0, amount: 0 }); m.count++; m.qty += +r.qty || 0; m.amount += +r.amount || 0; }
    const tot = raw.reduce((s, r) => s + (+r.amount || 0), 0) || 1;
    const rows = Object.values(map).sort((x, y) => y.amount - x.amount).map(m => ({ group: m.group, count: m.count, qty: r2(m.qty), amount: r2(m.amount), share: r2(m.amount / tot * 100) }));
    return { columns: [{ f: 'group', l: g }, { f: 'count', l: 'Bills', t: 'int' }, { f: 'qty', l: 'Qty (L/Pcs)', t: 'float' }, { f: 'amount', l: 'Amount', t: 'currency' }, { f: 'share', l: '% of Total', t: 'float' }], rows, total: ['count', 'amount'], chart: { label: 'group', value: 'amount' } };
  } });

rep('fleet_profit', { label: 'Fleet Profit & Loss (trips, salaries, expenses)', category: 'Fleet', doctypes: ['Fleet', 'Fleet Expense'], filters: [F.fleet, F.from, F.to],
  run(f) {
    const fleets = f.fleet ? [{ name: f.fleet }] : all(`SELECT name FROM ${tbl('Fleet')} ORDER BY name`);
    const A = [f.from_date || D1, f.to_date || D2];
    const rows = fleets.map(fl => {
      const p = C.fleetProfit(fl.name, f.from_date, f.to_date);
      const od = get(`SELECT MIN(v) mn, MAX(v) mx FROM (SELECT odometer v FROM ${tbl('Fleet Expense')} WHERE docstatus=1 AND fleet=? AND odometer>0 AND posting_date BETWEEN ? AND ?
        UNION ALL SELECT start_odometer FROM ${tbl('Delivery Order')} WHERE docstatus=1 AND fleet=? AND start_odometer>0 AND posting_date BETWEEN ? AND ?
        UNION ALL SELECT end_odometer FROM ${tbl('Delivery Order')} WHERE docstatus=1 AND fleet=? AND end_odometer>0 AND posting_date BETWEEN ? AND ?
        UNION ALL SELECT start_odometer FROM ${tbl('Purchase Receipt')} WHERE docstatus=1 AND fleet=? AND start_odometer>0 AND posting_date BETWEEN ? AND ?
        UNION ALL SELECT end_odometer FROM ${tbl('Purchase Receipt')} WHERE docstatus=1 AND fleet=? AND end_odometer>0 AND posting_date BETWEEN ? AND ?)`,
        fl.name, ...A, fl.name, ...A, fl.name, ...A, fl.name, ...A, fl.name, ...A);
      const km = od && od.mx ? od.mx - od.mn : 0;
      const trips = get(`SELECT (SELECT COUNT(*) FROM ${tbl('Delivery Order')} WHERE docstatus=1 AND fleet=? AND posting_date BETWEEN ? AND ?) + (SELECT COUNT(*) FROM ${tbl('Purchase Receipt')} WHERE docstatus=1 AND fleet=? AND posting_date BETWEEN ? AND ?) c`, fl.name, ...A, fl.name, ...A).c;
      return { fleet: fl.name, trips, km, delivery: p.delivery, receiving: p.receiving, other: p.other, running: r2(p.running - p.depreciation - p.finance), depreciation: p.depreciation, finance: p.finance, salaries: p.salaries, net: p.net, cost_per_km: km ? r2(p.expense / km) : null };
    });
    return { columns: [{ f: 'fleet', l: 'Fleet' }, { f: 'trips', l: 'Trips', t: 'int' }, { f: 'km', l: 'KM', t: 'float' }, { f: 'delivery', l: 'Delivery Freight', t: 'currency' }, { f: 'receiving', l: 'Receiving Trips', t: 'currency' }, { f: 'other', l: 'Other Income', t: 'currency' }, { f: 'depreciation', l: 'Depreciation', t: 'currency' }, { f: 'finance', l: 'Bank Profit', t: 'currency' },
      { f: 'running', l: 'Running Expenses', t: 'currency' }, { f: 'salaries', l: 'Driver Salaries', t: 'currency' }, { f: 'net', l: 'Net Profit', t: 'currency' }, { f: 'cost_per_km', l: 'Cost / KM', t: 'currency' }], rows, total: ['trips', 'delivery', 'receiving', 'other', 'depreciation', 'finance', 'running', 'salaries', 'net'] };
  } });

rep('transport_trips', { label: 'Transport Trips (own fleet & hired vehicles)', category: 'Fleet', doctypes: ['Fleet'],
  filters: [{ f: 'group_by', t: 'select', l: 'Group By', opts: 'Detail (every trip)\nVehicle\nTransport Type\nMonth', d: 'Detail (every trip)' }, F.from, F.to,
    { f: 'transport_type', t: 'select', l: 'Transport', opts: '\nOwn Fleet\nHired Vehicle' }, F.fleet, { f: 'hired_vehicle', t: 'link', o: 'Hired Vehicle', l: 'Hired Vehicle' }],
  run(f) {
    const A = [f.from_date || D1, f.to_date || D2];
    const q = (dt, dir, party, charge) => all(`SELECT '${dt}' vt, name, posting_date, '${dir}' dir, transport_type, fleet, driver, hired_vehicle, hire_driver, ${party} party, COALESCE(${charge},0) charge, COALESCE(hire_rent,0) rent,
      CASE WHEN end_odometer>start_odometer THEN end_odometer-start_odometer ELSE NULL END km FROM ${tbl(dt)} WHERE docstatus=1 AND transport_type IN ('Own Fleet','Hired Vehicle') AND posting_date BETWEEN ? AND ?`, ...A);
    let rows = q('Purchase Receipt', 'In (Receiving)', 'vendor', 'trip_charge').concat(q('Delivery Order', 'Out (Delivery)', 'customer', 'freight_charges'));
    if (f.transport_type) rows = rows.filter(r => r.transport_type === f.transport_type);
    if (f.fleet) rows = rows.filter(r => r.fleet === f.fleet);
    if (f.hired_vehicle) rows = rows.filter(r => r.hired_vehicle === f.hired_vehicle);
    rows.sort((a, b) => a.posting_date.localeCompare(b.posting_date));
    for (const r of rows) { r.vehicle = r.fleet || r.hired_vehicle; r.by = r.driver || r.hire_driver || ''; if (r.hired_vehicle) r.transporter = (get(`SELECT transporter v FROM ${tbl('Hired Vehicle')} WHERE name=?`, r.hired_vehicle) || {}).v || ''; }
    const g = f.group_by || 'Detail';
    if (g.startsWith('Detail')) return { columns: [{ f: 'posting_date', l: 'Date' }, { f: 'name', l: 'Voucher', link: 'vt' }, { f: 'dir', l: 'Direction' }, { f: 'transport_type', l: 'Transport' }, { f: 'vehicle', l: 'Vehicle' }, { f: 'by', l: 'Driver' }, { f: 'party', l: 'Vendor / Customer' },
      { f: 'charge', l: 'Own Fleet Charge', t: 'currency' }, { f: 'rent', l: 'Hired Rent Paid', t: 'currency' }, { f: 'km', l: 'KM', t: 'float' }], rows: rows.map(r => Object.assign(r, { charge: r.transport_type === 'Own Fleet' ? r.charge : null, rent: r.transport_type === 'Hired Vehicle' ? r.rent : null })), total: ['charge', 'rent', 'km'] };
    const kf = { Vehicle: r => r.vehicle + (r.transporter ? ' (' + r.transporter + ')' : ''), 'Transport Type': r => r.transport_type, Month: r => r.posting_date.slice(0, 7) }[g] || (r => r.vehicle);
    const map = {};
    for (const r of rows) { const k = kf(r); const m = map[k] || (map[k] = { group: k, trips: 0, charge: 0, rent: 0, km: 0 }); m.trips++; if (r.transport_type === 'Own Fleet') m.charge += r.charge; else m.rent += r.rent; m.km += r.km || 0; }
    return { columns: [{ f: 'group', l: g }, { f: 'trips', l: 'Trips', t: 'int' }, { f: 'charge', l: 'Own Fleet Charges', t: 'currency' }, { f: 'rent', l: 'Hired Rent Paid', t: 'currency' }, { f: 'km', l: 'KM', t: 'float' }],
      rows: Object.values(map).map(m => ({ group: m.group, trips: m.trips, charge: r2(m.charge), rent: r2(m.rent), km: r2(m.km) })), total: ['trips', 'charge', 'rent', 'km'], chart: { label: 'group', value: 'rent' } };
  } });

rep('driver_salary', { label: 'Driver Salary Register (payroll)', category: 'Driver', doctypes: ['Payroll', 'Driver Salary'], filters: [F.driver, F.from, F.to],
  run(f, user) {
    const a = [f.from_date || D1, f.to_date || D2];
    let sql = `SELECT l.driver, p.salary_month, l.fleet, l.basic, COALESCE(l.allowances,0)+COALESCE(l.overtime,0) allowance, l.commission, l.deductions deduction, l.advance_recovery advance, l.net_pay, p.posting_date, p.name, 'Payroll' vt
      FROM ${tbl('Payroll Line')} l JOIN ${tbl('Payroll')} p ON p.name=l.parent AND l.parenttype='Payroll' WHERE p.docstatus=1 AND p.posting_date BETWEEN ? AND ?`;
    if (f.driver) { sql += ' AND l.driver=?'; a.push(f.driver); }
    const b = [f.from_date || D1, f.to_date || D2];
    let old = `SELECT driver, salary_month, fleet, basic, allowance, 0 commission, deduction, 0 advance, net_pay, posting_date, name, 'Driver Salary' vt FROM ${tbl('Driver Salary')} WHERE docstatus=1 AND posting_date BETWEEN ? AND ?`;
    if (f.driver) { old += ' AND driver=?'; b.push(f.driver); }
    // salary still unpaid from before the From Date is shown too (it is still due)
    let prev = `SELECT l.driver, p.salary_month, l.fleet, l.basic, COALESCE(l.allowances,0)+COALESCE(l.overtime,0) allowance, l.commission, l.deductions deduction, l.advance_recovery advance, l.net_pay, p.posting_date, p.name, 'Payroll' vt
      FROM ${tbl('Payroll Line')} l JOIN ${tbl('Payroll')} p ON p.name=l.parent AND l.parenttype='Payroll' WHERE p.docstatus=1 AND p.posting_date < ?`;
    const c = [f.from_date || D1]; if (f.driver) { prev += ' AND l.driver=?'; c.push(f.driver); }
    const prevDue = all(prev, ...c).filter(x => C.openEntries('Driver', x.driver).some(o => o.voucher_no === x.name));
    let rows = all(sql, ...a).concat(all(old, ...b), prevDue);
    if (user && !user.is_admin && (user.drivers || []).length) rows = rows.filter(x => user.drivers.includes(x.driver));
    rows = rows.map(x => { const due = x.vt === 'Payroll' ? ((C.openEntries('Driver', x.driver).find(o => o.voucher_no === x.name) || {}).outstanding || 0) : 0; return Object.assign(x, { paid: C.r2(x.net_pay - due), due: C.r2(due) }); }).sort((x, y) => (x.driver + x.salary_month).localeCompare(y.driver + y.salary_month));
    return { columns: [{ f: 'driver', l: 'Driver' }, { f: 'salary_month', l: 'Month' }, { f: 'fleet', l: 'Fleet' }, { f: 'basic', l: 'Basic', t: 'currency' }, { f: 'allowance', l: 'Allowances + OT', t: 'currency' }, { f: 'commission', l: 'Commission', t: 'currency' }, { f: 'deduction', l: 'Deductions', t: 'currency' }, { f: 'advance', l: 'Advance Recovered', t: 'currency' }, { f: 'net_pay', l: 'Net Payable', t: 'currency' }, { f: 'paid', l: 'Paid', t: 'currency' }, { f: 'due', l: 'Due', t: 'currency' }, { f: 'name', l: 'Voucher' }],
      rows, total: ['basic', 'allowance', 'commission', 'deduction', 'advance', 'net_pay', 'paid', 'due'] };
  } });
rep('partner_equity', { label: 'Partner Equity & Withdrawals (Shareholders)', category: 'Fleet', doctypes: ['Partner Transaction'], filters: [F.fleet, F.partner, F.from, F.to],
  run(f) {
    let sql = `SELECT fp.parent fleet, fp.partner, fp.share_percent FROM ${tbl('Fleet Partner')} fp WHERE fp.parenttype='Fleet'`;
    const a = []; if (f.fleet) { sql += ' AND fp.parent=?'; a.push(f.fleet); } if (f.partner) { sql += ' AND fp.partner=?'; a.push(f.partner); }
    const rows = all(sql + ' ORDER BY fp.parent, fp.idx', ...a).map(r => {
      const p = C.fleetProfit(r.fleet, f.from_date, f.to_date);
      const sum = t => get(`SELECT COALESCE(SUM(amount),0) v FROM ${tbl('Partner Transaction')} WHERE docstatus=1 AND fleet=? AND partner=? AND transaction_type=? AND posting_date BETWEEN ? AND ?`, r.fleet, r.partner, t, f.from_date || D1, f.to_date || D2).v;
      const paidExp = get(`SELECT COALESCE(SUM(amount),0) v FROM ${tbl('Fleet Expense')} WHERE docstatus=1 AND paid_by='Partner' AND fleet=? AND partner=? AND posting_date BETWEEN ? AND ?`, r.fleet, r.partner, f.from_date || D1, f.to_date || D2).v;
      const pay = t => get(`SELECT COALESCE(SUM(amount),0) v FROM ${tbl('Payment')} WHERE docstatus=1 AND payment_type=? AND partner=? AND fleet=? AND posting_date BETWEEN ? AND ?`, t, r.partner, r.fleet, f.from_date || D1, f.to_date || D2).v;
      const trip = get(`SELECT COALESCE(SUM(l.line_total),0) v FROM ${tbl('Fleet Expense Line')} l JOIN ${tbl('Fleet Expense')} e ON e.name=l.parent AND l.parenttype='Fleet Expense' WHERE e.docstatus=1 AND l.partner=? AND e.fleet=? AND e.posting_date BETWEEN ? AND ?`, r.partner, r.fleet, f.from_date || D1, f.to_date || D2).v;
      const capital = sum('Capital Investment') + pay('Shareholder Capital In'), wd = sum('Withdrawal') + pay('Shareholder Withdrawal');
      const share = r2(p.net * r.share_percent / 100);
      return { fleet: r.fleet, partner: r.partner, share_percent: r.share_percent, net_profit: p.net, profit_share: share, trip_share: r2(trip), capital: r2(capital), expenses_paid: r2(paidExp), withdrawals: r2(wd), balance: r2(capital + paidExp + trip + share - wd) };
    });
    return { columns: [{ f: 'fleet', l: 'Fleet' }, { f: 'partner', l: 'Partner' }, { f: 'share_percent', l: 'Equity %', t: 'float' }, { f: 'net_profit', l: 'Fleet Net Profit', t: 'currency' }, { f: 'profit_share', l: 'Partner Profit Share', t: 'currency' },
      { f: 'trip_share', l: 'Trip Shares', t: 'currency' }, { f: 'capital', l: 'Capital Invested', t: 'currency' }, { f: 'expenses_paid', l: 'Expenses Paid by Partner', t: 'currency' }, { f: 'withdrawals', l: 'Withdrawn', t: 'currency' }, { f: 'balance', l: 'Equity Balance', t: 'currency' }], rows, total: ['profit_share', 'trip_share', 'capital', 'expenses_paid', 'withdrawals', 'balance'] };
  } });

rep('service_due', { label: 'Service Due (Oil / Filter by KM)', category: 'Fleet', doctypes: ['Fleet'], filters: [F.fleet],
  run(f) {
    const fleets = f.fleet ? [{ name: f.fleet }] : all(`SELECT name FROM ${tbl('Fleet')} WHERE status!='Inactive' ORDER BY name`);
    const types = all(`SELECT name, service_interval_km FROM ${tbl('Expense Type')} WHERE service_interval_km>0`);
    const rows = [];
    for (const fl of fleets) {
      const cur = get(`SELECT MAX(v) v FROM (SELECT odometer v FROM ${tbl('Fleet Expense')} WHERE docstatus=1 AND fleet=? UNION ALL SELECT end_odometer FROM ${tbl('Delivery Order')} WHERE docstatus=1 AND fleet=? UNION ALL SELECT opening_odometer FROM ${tbl('Fleet')} WHERE name=?)`, fl.name, fl.name, fl.name).v || 0;
      for (const t of types) {
        const last = get(`SELECT posting_date, odometer FROM ${tbl('Fleet Expense')} WHERE docstatus=1 AND fleet=? AND name IN (SELECT parent FROM ${tbl('Fleet Expense Line')} WHERE expense_type=?) AND odometer>0 ORDER BY odometer DESC LIMIT 1`, fl.name, t.name);
        const next = (last ? last.odometer : 0) + t.service_interval_km;
        rows.push({ fleet: fl.name, service: t.name, last_date: last ? last.posting_date : '', last_km: last ? last.odometer : null, current_km: cur, next_km: next, remaining: r2(next - cur), status: next - cur <= 0 ? 'OVERDUE' : next - cur <= 500 ? 'Due Soon' : 'OK' });
      }
    }
    return { columns: [{ f: 'fleet', l: 'Fleet' }, { f: 'service', l: 'Service' }, { f: 'last_date', l: 'Last Done' }, { f: 'last_km', l: 'At KM', t: 'float' }, { f: 'current_km', l: 'Current KM', t: 'float' }, { f: 'next_km', l: 'Next Due KM', t: 'float' }, { f: 'remaining', l: 'KM Remaining', t: 'float' }, { f: 'status', l: 'Status' }], rows };
  } });


/* -------- SUMMARY: Trial Balance (double entry built from all transactions) -------- */
function trialBalance(asOf) {
  const D = asOf || D2, T = tbl;
  const acc = {}; // name -> {group, dr, cr}
  const post = (name, group, amt) => { if (!amt || Math.abs(amt) < 0.005) return; const a = acc[name] || (acc[name] = { group, v: 0 }); a.v += amt; }; // +dr / -cr
  const sv = (vt) => get(`SELECT COALESCE(SUM(base_qty*rate),0) v FROM sle WHERE voucher_type=? AND posting_date<=?`, vt, D).v;
  // stock by item type
  for (const r of all(`SELECT i.item_type t, COALESCE(SUM(s.base_qty*s.rate),0) v FROM sle s JOIN ${T('Item')} i ON i.name=s.item WHERE s.posting_date<=? GROUP BY i.item_type`, D))
    post('Stock in Hand - ' + (r.t || 'Other'), '1 Assets', r.v);
  post('Vendors (goods received, payable)', '2 Liabilities', -sv('Purchase Receipt'));
  post('Cost of Goods Delivered', '5 Expenses', -sv('Delivery Order'));
  post('Stock Adjustment / Opening Stock', '3 Equity', -sv('Stock Adjustment'));
  post('Production Variance (rounding / loss)', '5 Expenses', -(sv('Production Order') + sv('Stock Transfer')));
  post('Scrap / Write-off Loss', '5 Expenses', -sv('Scrap Entry')); // moves to the scrap warehouse net to 0, write-offs are a loss
  // transport paid for vendors' vehicles (goods receipts, vendor delivered)
  const PAID_BY = dt => `(payment_status LIKE 'Pending%' OR paid_via='Payment' OR name IN (SELECT a.voucher_no FROM ${T('Payment Allocation')} a JOIN ${T('Payment')} p ON p.name=a.parent AND a.parenttype='Payment' WHERE p.docstatus=1))`;
  for (const r of all(`SELECT payment_mode m, CASE WHEN ${PAID_BY()} THEN 1 ELSE 0 END p, COALESCE(SUM(amount),0) v FROM ${T('Transport Payment')} WHERE docstatus=1 AND posting_date<=? GROUP BY m, p`, D)) {
    post('Inward Transport (vendor vehicles)', '5 Expenses', r.v);
    post(r.p ? 'Vendors (transport payable)' : r.m === 'Bank' ? 'Bank' : 'Cash', r.p ? '2 Liabilities' : '1 Assets', -r.v);
  }
  // deliveries
  // rent of deliveries made from 2.2 on goes through its own Fleet Income (verified after the trip), so it is not counted here
  const dv = get(`SELECT COALESCE(SUM(total),0) g, COALESCE(SUM(CASE WHEN name IN (SELECT delivery_order FROM ${T('Fleet Income')} WHERE delivery_order IS NOT NULL AND docstatus<2) THEN 0 ELSE freight_charges END),0) f FROM ${T('Delivery Order')} WHERE docstatus=1 AND posting_date<=?`, D);
  post('Customers (receivable)', '1 Assets', dv.g + dv.f);
  post('Sales - Goods Delivered', '4 Income', -dv.g);
  post('Fleet Freight Income', '4 Income', -dv.f);
  // fleet income
  for (const x of all(`SELECT CASE WHEN ${PAID_BY()} THEN 1 ELSE 0 END p, CASE WHEN delivery_order IS NOT NULL AND delivery_order<>'' THEN 1 ELSE 0 END dl, payment_mode m, COALESCE(SUM(amount),0) v FROM ${T('Fleet Income')} WHERE docstatus=1 AND posting_date<=? GROUP BY p, dl, m`, D)) {
    post(x.p ? 'Customers (rent receivable)' : x.m === 'Bank' ? 'Bank' : 'Cash', '1 Assets', x.v); post(x.dl ? 'Fleet Freight Income' : 'Fleet Other Income', '4 Income', -x.v);
  }
  // own-fleet trip charge on goods receipts: company pays its fleet (partnership) for inward transport
  const inw = get(`SELECT COALESCE(SUM(trip_charge),0) v FROM ${T('Purchase Receipt')} WHERE docstatus=1 AND posting_date<=?`, D).v;
  post('Inward Freight (own fleet trips)', '5 Expenses', inw); post('Fleet Freight Income', '4 Income', -inw);
  // hired vehicles: rent paid per round (receiving + delivery)
  const hr = get(`SELECT COALESCE((SELECT SUM(hire_rent) FROM ${T('Purchase Receipt')} WHERE docstatus=1 AND posting_date<=?),0) + COALESCE((SELECT SUM(hire_rent) FROM ${T('Delivery Order')} WHERE docstatus=1 AND posting_date<=?),0) v`, D, D).v;
  post('Hired Transport Rent', '5 Expenses', hr); post('Cash', '1 Assets', -hr);
  // driver salaries
  const ds = get(`SELECT COALESCE(SUM(net_pay),0) v FROM ${T('Driver Salary')} WHERE docstatus=1 AND posting_date<=?`, D).v;
  // payroll: salaries become payable at month end; advances given to drivers are recovered from it
  const pr = get(`SELECT COALESCE(SUM(total_gross - total_deductions),0) e, COALESCE(SUM(total_net),0) n, COALESCE(SUM(total_advance),0) a FROM ${T('Payroll')} WHERE docstatus=1 AND posting_date<=?`, D);
  if (pr.e) { post('Driver Salaries', '5 Expenses', pr.e); post('Salaries Payable (drivers)', '2 Liabilities', -pr.n); post('Driver Advances', '1 Assets', -pr.a); }
  post('Driver Salaries', '5 Expenses', ds); post('Cash', '1 Assets', -ds);
  // fleet expenses by category
  // fleet expenses: each line goes to its own account head; VAT is recoverable when the company is VAT registered
  const vreg = C.vatRegistered();
  for (const x of all(`SELECT l.expense_type t, SUM(l.amount) n, SUM(COALESCE(l.vat_amount,0)) vt FROM ${T('Fleet Expense Line')} l JOIN ${T('Fleet Expense')} e ON e.name=l.parent AND l.parenttype='Fleet Expense' WHERE e.docstatus=1 AND e.posting_date<=? GROUP BY l.expense_type`, D)) {
    post('Fleet Expense - ' + (x.t || 'Other'), '5 Expenses', vreg ? x.n : x.n + x.vt);
    if (vreg && x.vt) post('VAT Input (recoverable)', '1 Assets', x.vt);
  }
  for (const x of all(`SELECT l.partner pa, SUM(l.line_total) v FROM ${T('Fleet Expense Line')} l JOIN ${T('Fleet Expense')} e ON e.name=l.parent AND l.parenttype='Fleet Expense' WHERE e.docstatus=1 AND e.posting_date<=? AND l.partner IS NOT NULL AND l.partner<>'' GROUP BY l.partner`, D)) post('Partner Capital - ' + x.pa, '3 Equity', -x.v);
  for (const x of all(`SELECT paid_by p, partner pa, payment_mode m, SUM(amount - COALESCE(partner_share,0)) v FROM ${T('Fleet Expense')} WHERE docstatus=1 AND posting_date<=? GROUP BY p, pa, m`, D)) {
    if (x.p === 'Driver (reimburse)') post('Drivers (reimbursement payable)', '2 Liabilities', -x.v);
    else if (x.p === 'Partner') post('Partner Capital - ' + (x.pa || 'Partner'), '3 Equity', -x.v);
    else post(x.m === 'Bank' ? 'Bank' : 'Cash', '1 Assets', -x.v);
  }
  // payments: customers pay their rent, vendors are paid, shareholders take out / put in money
  for (const x of all(`SELECT payment_type t, customer, vendor, partner, mode m, amount a, COALESCE(allocated_total,0) al, COALESCE(advance,0) adv, COALESCE(advance_used,0) au FROM ${T('Payment')} WHERE docstatus=1 AND posting_date<=?`, D)) {
    const cash = x.m === 'Bank' ? 'Bank' : 'Cash';
    if (x.t === 'Receive from Customer') { post(cash, '1 Assets', x.a); post('Customer Advances', '2 Liabilities', x.au - x.adv); post('Customers (rent receivable)', '1 Assets', -x.al); }
    else if (x.t === 'Pay to Vendor') { post(cash, '1 Assets', -x.a); post('Vendor Advances', '1 Assets', x.adv - x.au); post('Vendors (transport payable)', '2 Liabilities', x.al); }
    else if (x.t === 'Pay Driver Salary') { post(cash, '1 Assets', -x.a); post('Salaries Payable (drivers)', '2 Liabilities', x.al); post('Driver Advances', '1 Assets', x.adv); }
    else if (x.t === 'Driver Advance') { post(cash, '1 Assets', -x.a); post('Driver Advances', '1 Assets', x.a); }
    else if (x.t === 'Shareholder Withdrawal') { post(cash, '1 Assets', -x.a); post('Partner Capital - ' + x.partner, '3 Equity', x.a); }
    else if (x.t === 'Shareholder Capital In') { post(cash, '1 Assets', x.a); post('Partner Capital - ' + x.partner, '3 Equity', -x.a); }
  }
  // vehicles bought: cost, paid now, financed by the bank; depreciation up to the date; installments paid
  for (const a of all(`SELECT * FROM ${T('Vehicle Asset')} WHERE docstatus=1 AND purchase_date<=?`, D)) {
    post('Vehicles (fixed assets)', '1 Assets', +a.cost || 0);
    const dp = +a.down_payment || 0;
    if (dp) { if (a.paid_from === 'Partner Capital') post('Partner Capital - ' + (a.partner || 'Partner'), '3 Equity', -dp); else post(a.paid_from === 'Bank' ? 'Bank' : 'Cash', '1 Assets', -dp); }
    if (+a.financed_amount) post('Vehicle Finance Loan (bank)', '2 Liabilities', -a.financed_amount);
    const dep = C.depreciationTo(a, D);
    if (dep) { post('Depreciation - Vehicles', '5 Expenses', dep); post('Accumulated Depreciation - Vehicles', '1 Assets', -dep); }
  }
  for (const x of all(`SELECT paid_from m, SUM(principal) p, SUM(profit) f FROM ${T('Loan Installment')} WHERE docstatus=1 AND posting_date<=? GROUP BY m`, D)) {
    post('Vehicle Finance Loan (bank)', '2 Liabilities', x.p || 0); if (x.f) post('Finance Cost (bank profit)', '5 Expenses', x.f);
    post(x.m === 'Cash' ? 'Cash' : 'Bank', '1 Assets', -((x.p || 0) + (x.f || 0)));
  }
  const dr = get(`SELECT COALESCE(SUM(amount),0) v FROM ${T('Driver Reimbursement')} WHERE docstatus=1 AND posting_date<=?`, D).v;
  post('Drivers (reimbursement payable)', '2 Liabilities', dr); post('Cash', '1 Assets', -dr);
  for (const r of all(`SELECT partner, transaction_type t, SUM(amount) v FROM ${T('Partner Transaction')} WHERE docstatus=1 AND posting_date<=? GROUP BY partner, t`, D)) {
    if (r.t === 'Capital Investment') { post('Partner Capital - ' + r.partner, '3 Equity', -r.v); post('Cash', '1 Assets', r.v); }
    else { post('Partner Capital - ' + r.partner, '3 Equity', r.v); post('Cash', '1 Assets', -r.v); }
  }
  const rows = Object.entries(acc).filter(([, a]) => Math.abs(a.v) >= 0.005).sort((a, b) => (a[1].group + a[0]).localeCompare(b[1].group + b[0]))
    .map(([n, a]) => ({ group: a.group.slice(0, 1) + ' : ' + a.group.slice(2), account: n, debit: a.v > 0 ? r2(a.v) : null, credit: a.v < 0 ? r2(-a.v) : null }));
  return rows;
}
rep('party_balances', { label: 'Customer & Vendor Balances (rent / transport: total, paid, due)', category: 'Summary', doctypes: ['Fleet Income'],
  filters: [{ f: 'kind', t: 'select', l: 'Type', opts: '\nCustomer\nVendor' }, F.customer, { f: 'vendor', t: 'link', o: 'Vendor', l: 'Vendor' }, F.from, F.to, { f: 'only_due', t: 'select', l: 'Show', opts: 'All\nOnly with due' }],
  run(f) {
    const rows = [], from = f.from_date || D1, to = f.to_date || D2;
    for (const [kind, dt, pf] of [['Customer', 'Fleet Income', 'customer'], ['Vendor', 'Transport Payment', 'vendor']]) {
      if (f.kind && f.kind !== kind) continue;
      const one = kind === 'Customer' ? f.customer : f.vendor;
      if ((f.customer || f.vendor) && !one) continue;
      const o = C.openSql(dt);
      const q = `SELECT v.${pf} p, COUNT(*) n, COALESCE(SUM(v.amount),0) t, COALESCE(SUM(${o.sql}),0) d, MIN(CASE WHEN (${o.sql}) > 0.004 THEN v.posting_date END) since
        FROM ${tbl(dt)} v WHERE v.docstatus=1 AND v.${pf} IS NOT NULL AND v.posting_date BETWEEN ? AND ?${one ? ` AND v.${pf}=?` : ''} GROUP BY v.${pf}`;
      for (const x of all(q, ...o.args, ...o.args, from, to, ...(one ? [one] : []))) {
        const adv = C.advanceBalance(kind, x.p);
        if (f.only_due === 'Only with due' && !(x.d > 0.004)) continue;
        rows.push({ kind, party: x.p, docs: x.n, total: r2(x.t), paid: r2(x.t - x.d), due: r2(x.d), since: x.since || '', advance: adv || null });
      }
    }
    rows.sort((a, b) => a.kind.localeCompare(b.kind) || b.due - a.due || a.party.localeCompare(b.party));
    return { columns: [{ f: 'kind', l: 'Type' }, { f: 'party', l: 'Customer / Vendor', link: 'kind' }, { f: 'docs', l: 'Entries', t: 'int' }, { f: 'total', l: 'Total (rent / transport)', t: 'currency' }, { f: 'paid', l: 'Received / Paid', t: 'currency' }, { f: 'due', l: 'Due', t: 'currency' }, { f: 'since', l: 'Oldest Due', t: 'date' }, { f: 'advance', l: 'Advance', t: 'currency' }], rows, total: ['total', 'paid', 'due', 'advance'] };
  } });
// chart of accounts numbers: group digit + 3 digits (1001 Cash, 5003 Fleet Expense - Fuel …); a number once given stays with the account
function coaCodes(rows) {
  const map = C.getSingle('coa_codes', {}) || {}; let changed = false;
  const fixed = { 'Cash': '1001', 'Bank': '1002' };
  for (const r of rows) {
    if (map[r.account]) continue;
    const g = String(r.group).slice(0, 1);
    if (fixed[r.account] && !Object.values(map).includes(fixed[r.account])) { map[r.account] = fixed[r.account]; changed = true; continue; }
    const used = Object.values(map).filter(c => c[0] === g).map(c => +c.slice(1));
    let n = 1; while (used.includes(n) || (g === '1' && n <= 2)) n++;
    map[r.account] = g + String(n).padStart(3, '0'); changed = true;
  }
  if (changed) C.setSingle('coa_codes', map);
  return map;
}
rep('trial_balance', { label: 'Trial Balance (chart of accounts: opening, period, closing)', category: 'Summary', doctypes: [], adminOrAll: 1, filters: [F.from, F.to],
  run(f) {
    const to = f.to_date || D2;
    const prevDay = f.from_date && f.from_date > '0001-01-02' ? new Date(new Date(f.from_date).getTime() - 864e5).toISOString().slice(0, 10) : null;
    const open = prevDay ? trialBalance(prevDay) : [], close = trialBalance(to);
    const val = x => (x.debit || 0) - (x.credit || 0);
    const acc = {};
    for (const x of open) (acc[x.account] = acc[x.account] || { group: x.group, o: 0, c: 0 }).o = val(x);
    for (const x of close) (acc[x.account] = acc[x.account] || { group: x.group, o: 0, c: 0 }).c = val(x);
    const list = Object.entries(acc).map(([account, a]) => ({ account, group: a.group, o: a.o, c: a.c, m: a.c - a.o }));
    const codes = coaCodes(list);
    const dc = (v, k) => ({ [k + '_dr']: v > 0.004 ? r2(v) : null, [k + '_cr']: v < -0.004 ? r2(-v) : null });
    const rows = list.filter(x => Math.abs(x.o) > 0.004 || Math.abs(x.c) > 0.004 || Math.abs(x.m) > 0.004)
      .map(x => Object.assign({ __grp: x.group, code: codes[x.account], account: x.account }, dc(x.o, 'open'), dc(x.m, 'per'), dc(x.c, 'close')))
      .sort((a, b) => a.code.localeCompare(b.code));
    return { tree: 1, columns: [{ f: 'code', l: 'Code' }, { f: 'account', l: 'Account' }, { f: 'open_dr', l: 'Opening Dr', t: 'currency' }, { f: 'open_cr', l: 'Opening Cr', t: 'currency' },
      { f: 'per_dr', l: 'Period Debit', t: 'currency' }, { f: 'per_cr', l: 'Period Credit', t: 'currency' }, { f: 'close_dr', l: 'Closing Dr', t: 'currency' }, { f: 'close_cr', l: 'Closing Cr', t: 'currency' }],
      rows, total: ['open_dr', 'open_cr', 'per_dr', 'per_cr', 'close_dr', 'close_cr'] };
  } });
rep('profit_summary', { label: 'Profit & Loss Summary (income - expenses)', category: 'Summary', doctypes: [], adminOrAll: 1, filters: [F.from, F.to],
  run(f) {
    const a = trialBalance(f.from_date ? new Date(new Date(f.from_date).getTime() - 864e5).toISOString().slice(0, 10) : '0000-01-01');
    const b = trialBalance(f.to_date);
    const val = (rows, n) => { const x = rows.find(r => r.account === n); return x ? (x.debit || 0) - (x.credit || 0) : 0; };
    const names = [...new Set(b.concat(a).filter(r => /Income|Expenses/.test(r.group)).map(r => r.account + '|' + r.group))];
    const rows = names.map(k => { const [n, g] = k.split('|'); const v = val(b, n) - val(a, n); return { group: g, account: n, amount: r2(/Income/.test(g) ? -v : v) }; })
      .filter(r => r.amount).sort((x, y) => (/Income/.test(x.group) ? 0 : 1) - (/Income/.test(y.group) ? 0 : 1) || y.amount - x.amount);
    const inc = rows.filter(r => /Income/.test(r.group)).reduce((s, r) => s + r.amount, 0), exp = rows.filter(r => /Expenses/.test(r.group)).reduce((s, r) => s + r.amount, 0);
    const net = r2(inc - exp);
    rows.push({ group: '', account: net < 0 ? 'LOSS' : 'PROFIT', amount: net, __cls: net < 0 ? 'neg' : 'pos' });
    return { columns: [{ f: 'group', l: 'Group' }, { f: 'account', l: 'Account' }, { f: 'amount', l: 'Amount', t: 'currency' }], rows };
  } });

function stripPrices(out) {
  if (C.modules().prices) return out;
  const money = new Set(['value', 'amount', 'unit_cost', 'rate']);
  const stockReps = ['stock_balance', 'warehouse_summary', 'deliveries', 'production'];
  if (!stockReps.includes(out.__name)) return out;
  out.columns = out.columns.filter(c => !(money.has(c.f)));
  if (out.total) out.total = out.total.filter(k => !money.has(k));
  return out;
}
function allowed(user, r) {
  if (!r.doctypes.every(d => C.doctypeOn(d))) return false;
  if (r.name === 'deliveries' && !C.modules().delivery) return false;
  if (user.is_admin || user.allReports) return true;
  if (r.adminOrAll) return false;
  return r.doctypes.every(d => user.perms[d] && user.perms[d].read);
}
function listReports(user) {
  return Object.values(R).filter(r => allowed(user, r)).map(r => ({ name: r.name, label: r.label, category: r.category, filters: r.filters }));
}
function run(user, name, filters) {
  const r = R[name];
  if (!r) throw new C.UserError('Report not found', 404);
  if (!allowed(user, r)) throw new C.UserError('Not permitted to view this report', 403);
  let out = r.run(filters || {}, user);
  out.__name = name; out = stripPrices(out); delete out.__name;
  out.label = r.label;
  if (out.total) { const t = {}; for (const k of out.total) t[k] = r2(out.rows.reduce((s, x) => s + (+x[k] || 0), 0)); out.totals = t; }
  return out;
}
module.exports = { listReports, run, REPORTS: R, trialBalance };
