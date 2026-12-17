// Green Warehouse Management - demo data (load / remove). Every demo record is tracked so it can be removed cleanly.
'use strict';
const C = require('./core');

const SYS = { username: 'admin', full_name: 'Demo', is_admin: 1, warehouses: [], drivers: [], perms: new Proxy({}, { get: () => ({ read: 1, create: 1, write: 1, submit: 1, cancel: 1, delete: 1, own: 0 }) }) };
const day = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };

function status() {
  const n = C.db.prepare('SELECT COUNT(*) c FROM demo_docs').get().c;
  const tx = C.TX.reduce((s, dt) => s + C.db.prepare(`SELECT COUNT(*) c FROM ${C.tbl(dt)}`).get().c, 0);
  return { loaded: n > 0, demo_records: n, total_transactions: tx, info: C.getSingle('demo_info', {}) };
}

function load(opts) {
  try { return loadInner(opts); } catch (e) { try { if (status().loaded) remove(); } catch (x) {} throw e; }
}
function loadInner(opts) {
  if (status().loaded) throw new C.UserError('Demo data is already loaded. Remove it first.');
  const track = (dt, name) => C.db.prepare('INSERT INTO demo_docs(doctype,name) VALUES(?,?)').run(dt, name);
  const company = C.getSingle('company');
  C.setSingle('demo_info', { loaded_on: C.now(), company_before: company, company: opts.company_name || company.company_name });
  if (opts.company_name) C.setSingle('company', Object.assign({}, company, { company_name: opts.company_name }));
  const M = (dt, d) => { const key = C.META[dt].key; if (key && C.exists(dt, d[key])) return d[key]; const r = C.save(SYS, dt, d); track(dt, r.name); return r.name; };
  const T = (dt, d, submit = true) => { const r = C.save(SYS, dt, d); track(dt, r.name); if (submit) C.submit(SYS, dt, r.name); return r.name; };

  // masters
  M('Item', { item_code: 'RM-001', item_name: 'Polymer Resin', item_type: 'Raw Material', item_group: 'Raw Material', stock_uom: 'kg', standard_rate: 6.5, reorder_level: 500, uoms: [{ uom: '25kg Bag', factor: 25 }] });
  M('Item', { item_code: 'RM-002', item_name: 'Calcium Powder', item_type: 'Raw Material', item_group: 'Raw Material', stock_uom: 'kg', standard_rate: 1.2, reorder_level: 800, uoms: [{ uom: '50kg Bag', factor: 50 }] });
  M('Item', { item_code: 'RM-003', item_name: 'Pigment Blue', item_type: 'Raw Material', item_group: 'Raw Material', stock_uom: 'kg', standard_rate: 14, uoms: [{ uom: '25kg Bag', factor: 25 }] });
  M('Item', { item_code: 'SCRAP-001', item_name: 'Recycle Scrap', item_type: 'Scrap / Recycle', stock_uom: 'kg', standard_rate: 2 });
  M('Item', { item_code: 'FG-001', item_name: 'Premium Paint', item_type: 'Finished Good', item_group: 'Finished Goods', stock_uom: 'kg', standard_rate: 9, track_packages: 1,
    uoms: [{ uom: '1kg Pack', factor: 1 }, { uom: '5kg Bag', factor: 5 }, { uom: '10kg Bag', factor: 10 }, { uom: '20kg Bag', factor: 20 }, { uom: 'Drum', factor: 200 }, { uom: 'Pallet', factor: 1000 }] });
  M('Item', { item_code: 'FG-002', item_name: 'Wall Putty', item_type: 'Finished Good', item_group: 'Finished Goods', stock_uom: 'kg', standard_rate: 3, track_packages: 1, uoms: [{ uom: '20kg Bag', factor: 20 }, { uom: 'Pallet', factor: 1000 }] });
  M('Vendor', { vendor_name: 'Gulf Chemicals Co.', phone: '+966 11 000 1111', tax_id: '300000000000003' });
  M('Vendor', { vendor_name: 'Al Riyadh Minerals', phone: '+966 11 000 2222' });
  M('Vendor', { vendor_name: 'City Scrap Traders', phone: '+966 11 000 3333' });
  M('Customer', { customer_name: 'Al Noor Building Materials', phone: '+966 50 111 0001', address: 'Riyadh' });
  M('Customer', { customer_name: 'Jeddah Paint House', phone: '+966 50 111 0002', address: 'Jeddah' });
  M('Customer', { customer_name: 'Dammam Construction', phone: '+966 50 111 0003', address: 'Dammam' });
  for (const p of ['Hafiz Saqib', 'Ahmed Ali', 'Usman Khan']) M('Partner', { partner_name: p });
  M('Driver', { driver_name: 'Imran Driver', phone: '+966 55 000 0001', license_no: 'L-1001', status: 'Active' });
  M('Driver', { driver_name: 'Bilal Driver', phone: '+966 55 000 0002', license_no: 'L-1002', status: 'Active' });
  M('Fleet', { fleet_name: 'Fleet1', plate_no: 'RUH 1234', vehicle_model: 'Isuzu NPR 2022', vehicle_type: 'Truck', capacity: '5 Ton', opening_odometer: 85000, default_driver: 'Imran Driver', status: 'Active',
    partners: [{ partner: 'Hafiz Saqib', share_percent: 60 }, { partner: 'Ahmed Ali', share_percent: 40 }] });
  M('Fleet', { fleet_name: 'Fleet2', plate_no: 'RUH 5678', vehicle_model: 'Hino 300 2023', vehicle_type: 'Truck', capacity: '7 Ton', opening_odometer: 42000, default_driver: 'Bilal Driver', status: 'Active',
    partners: [{ partner: 'Hafiz Saqib', share_percent: 50 }, { partner: 'Ahmed Ali', share_percent: 30 }, { partner: 'Usman Khan', share_percent: 20 }] });
  C.db.prepare(`UPDATE ${C.tbl('Driver')} SET default_fleet=? WHERE name=?`).run('Fleet1', 'Imran Driver');
  C.db.prepare(`UPDATE ${C.tbl('Driver')} SET default_fleet=? WHERE name=?`).run('Fleet2', 'Bilal Driver');
  M('BOM', { bom_name: 'Premium Paint - Standard', item: 'FG-001', qty: 1000, is_active: 1, scrap_type: 'Percentage', scrap_value: 12, scrap_item: 'SCRAP-001', scrap_warehouse: 'Recycle / Scrap',
    items: [{ item: 'RM-001', qty: 560, uom: 'kg' }, { item: 'RM-002', qty: 330, uom: 'kg' }, { item: 'RM-003', qty: 60, uom: 'kg' }, { item: 'SCRAP-001', qty: 50, uom: 'kg' }] });
  M('BOM', { bom_name: 'Wall Putty - Standard', item: 'FG-002', qty: 1000, is_active: 1, scrap_type: 'Fixed Qty', scrap_value: 40, scrap_item: 'SCRAP-001', scrap_warehouse: 'Recycle / Scrap',
    items: [{ item: 'RM-002', qty: 900, uom: 'kg' }, { item: 'RM-001', qty: 100, uom: 'kg' }] });

  // purchases (vendor -> Warehouse1 / Warehouse2, scrap from outside -> Recycle)
  T('Purchase Receipt', { posting_date: day(58), vendor: 'Gulf Chemicals Co.', bill_no: 'GC-5501', items: [{ item: 'RM-001', warehouse: 'Warehouse1', qty: 120, uom: '25kg Bag', rate: 160 }, { item: 'RM-003', warehouse: 'Warehouse1', qty: 10, uom: '25kg Bag', rate: 350 }] });
  T('Purchase Receipt', { posting_date: day(57), vendor: 'Al Riyadh Minerals', bill_no: 'ARM-778', items: [{ item: 'RM-002', warehouse: 'Warehouse2', qty: 120, uom: '50kg Bag', rate: 60 }] });
  T('Purchase Receipt', { posting_date: day(56), vendor: 'City Scrap Traders', bill_no: 'CS-91', items: [{ item: 'SCRAP-001', warehouse: 'Recycle / Scrap', qty: 300, uom: 'kg', rate: 2 }] });
  T('Purchase Receipt', { posting_date: day(20), vendor: 'Gulf Chemicals Co.', bill_no: 'GC-5620', items: [{ item: 'RM-001', warehouse: 'Warehouse1', qty: 80, uom: '25kg Bag', rate: 165 }] });
  // transfer RM to production
  T('Stock Transfer', { posting_date: day(55), purpose: 'Transfer to Production', items: [{ item: 'RM-001', s_warehouse: 'Warehouse1', t_warehouse: 'Production', qty: 1200, uom: 'kg' }, { item: 'RM-002', s_warehouse: 'Warehouse2', t_warehouse: 'Production', qty: 700, uom: 'kg' }] });
  // production with 12% scrap -> recycle, recycled scrap back into BOM
  T('Production Order', { posting_date: day(54), bom: 'Premium Paint - Standard', batch_qty: 1000, scrap_type: 'Percentage', scrap_value: 12, scrap_item: 'SCRAP-001', scrap_warehouse: 'Recycle / Scrap',
    raw_items: [{ item: 'RM-001', s_warehouse: 'Production', qty: 560, uom: 'kg' }, { item: 'RM-002', s_warehouse: 'Production', qty: 330, uom: 'kg' }, { item: 'RM-003', s_warehouse: 'Warehouse1', qty: 60, uom: 'kg' }, { item: 'SCRAP-001', s_warehouse: 'Recycle / Scrap', qty: 50, uom: 'kg' }],
    finished_items: [{ item: 'FG-001', t_warehouse: 'Finished Warehouse1', qty: 60, uom: '5kg Bag' }, { item: 'FG-001', t_warehouse: 'Finished Warehouse1', qty: 10, uom: '20kg Bag' }, { item: 'FG-001', t_warehouse: 'Finished Warehouse2', qty: 1, uom: 'Drum' }, { item: 'FG-001', t_warehouse: 'Finished Warehouse2', qty: 180, uom: '1kg Pack' }] });
  T('Production Order', { posting_date: day(25), bom: 'Wall Putty - Standard', batch_qty: 1000, scrap_type: 'Fixed Qty', scrap_value: 40, scrap_item: 'SCRAP-001', scrap_warehouse: 'Recycle / Scrap',
    raw_items: [{ item: 'RM-002', s_warehouse: 'Warehouse2', qty: 900, uom: 'kg' }, { item: 'RM-001', s_warehouse: 'Production', qty: 100, uom: 'kg' }],
    finished_items: [{ item: 'FG-002', t_warehouse: 'Finished Warehouse2', qty: 48, uom: '20kg Bag' }] });
  T('Production Order', { posting_date: day(8), bom: 'Premium Paint - Standard', batch_qty: 1000, scrap_type: 'Percentage', scrap_value: 12, scrap_item: 'SCRAP-001', scrap_warehouse: 'Recycle / Scrap',
    raw_items: [{ item: 'RM-001', s_warehouse: 'Warehouse1', qty: 560, uom: 'kg' }, { item: 'RM-002', s_warehouse: 'Warehouse2', qty: 330, uom: 'kg' }, { item: 'RM-003', s_warehouse: 'Warehouse1', qty: 60, uom: 'kg' }, { item: 'SCRAP-001', s_warehouse: 'Recycle / Scrap', qty: 50, uom: 'kg' }],
    finished_items: [{ item: 'FG-001', t_warehouse: 'Finished Warehouse1', qty: 100, uom: '5kg Bag' }, { item: 'FG-001', t_warehouse: 'Finished Warehouse1', qty: 1, uom: 'Drum' }, { item: 'FG-001', t_warehouse: 'Finished Warehouse2', qty: 180, uom: '1kg Pack' }] });

  // deliveries by fleets
  const DO = (n, cust, fleet, driver, wh, items, freight, od, st) => T('Delivery Order', { posting_date: day(n), customer: cust, fleet, driver, default_warehouse: wh, destination: { 'Jeddah Paint House': 'Riyadh → Jeddah', 'Dammam Construction': 'Riyadh → Dammam' }[cust] || 'Riyadh city',
    items, freight_charges: freight, start_odometer: od, end_odometer: od + ({ 'Jeddah Paint House': 950, 'Dammam Construction': 410 }[cust] || 60), delivery_status: st || 'Delivered' });
  DO(50, 'Al Noor Building Materials', 'Fleet1', 'Imran Driver', 'Finished Warehouse1', [{ item: 'FG-001', warehouse: 'Finished Warehouse1', qty: 20, uom: '5kg Bag', rate: 50 }, { item: 'FG-001', warehouse: 'Finished Warehouse1', qty: 4, uom: '20kg Bag', rate: 190 }], 300, 85100);
  DO(45, 'Jeddah Paint House', 'Fleet2', 'Bilal Driver', 'Finished Warehouse2', [{ item: 'FG-001', warehouse: 'Finished Warehouse2', qty: 1, uom: 'Drum', rate: 1800 }, { item: 'FG-001', warehouse: 'Finished Warehouse2', qty: 40, uom: '1kg Pack', rate: 11 }], 1800, 42100);
  DO(22, 'Dammam Construction', 'Fleet2', 'Bilal Driver', 'Finished Warehouse2', [{ item: 'FG-002', warehouse: 'Finished Warehouse2', qty: 25, uom: '20kg Bag', rate: 65 }], 900, 43200);
  DO(6, 'Al Noor Building Materials', 'Fleet1', 'Imran Driver', 'Finished Warehouse1', [{ item: 'FG-001', warehouse: 'Finished Warehouse1', qty: 50, uom: '5kg Bag', rate: 50 }], 300, 86400);
  DO(2, 'Jeddah Paint House', 'Fleet1', 'Imran Driver', 'Finished Warehouse1', [{ item: 'FG-001', warehouse: 'Finished Warehouse1', qty: 1, uom: 'Drum', rate: 1800 }, { item: 'FG-001', warehouse: 'Finished Warehouse1', qty: 30, uom: '5kg Bag', rate: 50 }], 1800, 86600, 'On the Way');

  // fleet expenses (bill no, odometer, paid by company / driver / partner)
  const FE = (n, fleet, driver, type, amount, od, paid, extra, submit = true) => T('Fleet Expense', Object.assign({ posting_date: day(n), fleet, driver, expense_type: type, amount, odometer: od, paid_by: paid, bill_no: 'B-' + (1000 + n) }, extra || {}), submit);
  FE(49, 'Fleet1', 'Imran Driver', 'Fuel', 420, 85150, 'Driver (reimburse)', { qty: 190, description: 'Aldrees station' });
  FE(44, 'Fleet2', 'Bilal Driver', 'Fuel', 680, 42150, 'Company', { qty: 310 });
  FE(40, 'Fleet1', 'Imran Driver', 'Engine Oil', 260, 85300, 'Company', { qty: 9, description: 'Petromin Express' });
  FE(40, 'Fleet1', 'Imran Driver', 'Oil Filter', 45, 85300, 'Company');
  FE(39, 'Fleet1', 'Imran Driver', 'Grease', 35, 85300, 'Driver (reimburse)');
  FE(30, 'Fleet2', 'Bilal Driver', 'Tyres', 2400, 42900, 'Partner', { qty: 4, partner: 'Hafiz Saqib', description: '4 tyres Bridgestone' });
  FE(21, 'Fleet2', 'Bilal Driver', 'Toll / Parking', 60, 43250, 'Driver (reimburse)');
  FE(12, 'Fleet2', 'Bilal Driver', 'Meter / Odometer Repair', 150, 43600, 'Company');
  FE(5, 'Fleet1', 'Imran Driver', 'Fuel', 450, 86450, 'Driver (reimburse)', { qty: 200 });
  FE(1, 'Fleet1', 'Imran Driver', 'Workshop / Repair', 320, 86610, 'Driver (reimburse)', { description: 'Brake pads - waiting approval' }, false);
  T('Driver Reimbursement', { posting_date: day(35), driver: 'Imran Driver', amount: 455, payment_mode: 'Cash', reference: 'Cash voucher 12' });
  T('Fleet Income', { posting_date: day(15), fleet: 'Fleet2', driver: 'Bilal Driver', customer: 'Dammam Construction', description: 'Rent trip for customer goods', amount: 700 });
  T('Partner Transaction', { posting_date: day(59), fleet: 'Fleet1', partner: 'Hafiz Saqib', transaction_type: 'Capital Investment', amount: 60000, payment_mode: 'Bank Transfer' });
  T('Partner Transaction', { posting_date: day(59), fleet: 'Fleet1', partner: 'Ahmed Ali', transaction_type: 'Capital Investment', amount: 40000, payment_mode: 'Bank Transfer' });
  T('Partner Transaction', { posting_date: day(3), fleet: 'Fleet1', partner: 'Ahmed Ali', transaction_type: 'Withdrawal', basis: 'Fixed Amount', amount: 500, payment_mode: 'Cash' });
  T('Partner Transaction', { posting_date: day(1), fleet: 'Fleet2', partner: 'Hafiz Saqib', transaction_type: 'Withdrawal', basis: 'Percentage of Profit Share', percentage: 50, from_date: day(60), to_date: day(0), amount: 0, payment_mode: 'Cash' });
  return status();
}

function remove() {
  const rows = C.db.prepare('SELECT * FROM demo_docs ORDER BY seq DESC').all();
  if (!rows.length) throw new C.UserError('No demo data loaded');
  C.db.exec('BEGIN IMMEDIATE');
  try {
    for (const r of rows) {
      const m = C.META[r.doctype]; if (!m) continue;
      C.db.prepare('DELETE FROM sle WHERE voucher_type=? AND voucher_no=?').run(r.doctype, r.name);
      for (const f of m.fields.filter(f => f.t === 'table')) C.db.prepare(`DELETE FROM ${C.tbl(f.o)} WHERE parent=? AND parenttype=?`).run(r.name, r.doctype);
      C.db.prepare(`DELETE FROM ${C.tbl(r.doctype)} WHERE name=?`).run(r.name);
    }
    // reset numbering if nothing else uses it
    for (const s of C.db.prepare('SELECT prefix FROM series').all()) {
      const dt = Object.keys(C.META).find(k => C.META[k].series && s.prefix.startsWith(C.META[k].series));
      if (!dt) continue;
      const last = C.db.prepare(`SELECT name FROM ${C.tbl(dt)} WHERE name LIKE ? ORDER BY name DESC LIMIT 1`).get(s.prefix + '%');
      C.db.prepare('UPDATE series SET current=? WHERE prefix=?').run(last ? +last.name.slice(s.prefix.length) : 0, s.prefix);
    }
    C.db.prepare('DELETE FROM demo_docs').run();
    const info = C.getSingle('demo_info', {});
    if (info.company_before) C.setSingle('company', info.company_before);
    C.db.prepare("DELETE FROM singles WHERE key='demo_info'").run();
    C.db.exec('COMMIT');
  } catch (e) { C.db.exec('ROLLBACK'); throw e; }
  return status();
}
module.exports = { status, load, remove };
