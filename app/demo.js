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
  C.setDemoWrite(true);
  try { return loadInner(opts); } catch (e) { try { if (status().loaded) remove(); } catch (x) {} throw e; } finally { C.setDemoWrite(false); }
}
function loadInner(opts) {
  if (status().loaded) throw new C.UserError('Demo data is already loaded. Remove it first.');
  const used = C.TX.reduce((s, dt) => s + C.db.prepare(`SELECT COUNT(*) c FROM ${C.tbl(dt)}`).get().c, 0) + C.db.prepare(`SELECT COUNT(*) c FROM ${C.tbl('Item')}`).get().c;
  if (used) throw new C.UserError('Demo can only be loaded into an empty system (items or transactions already exist).');
  opts = Object.assign({ company_name: 'Green Digitize', currency: 'PKR' }, opts || {});
  const track = (dt, name) => C.db.prepare('INSERT INTO demo_docs(doctype,name) VALUES(?,?)').run(dt, name);
  const company = C.getSingle('company');
  C.setSingle('demo_info', { loaded_on: C.now(), company_before: company, company: opts.company_name || company.company_name });
  C.setSingle('company', Object.assign({}, company, { company_name: opts.company_name, currency: opts.currency, address: 'Faisalabad, Pakistan' }));
  C.setSingle('modules_before_demo', C.modules());
  C.setSingle('modules', C.normModules({ inventory: 1, manufacturing: 1, prices: 1 }));
  const M = (dt, d) => { const key = C.META[dt].key; if (key && C.exists(dt, d[key])) return d[key]; const r = C.save(SYS, dt, d); track(dt, r.name); return r.name; };
  const T = (dt, d, submit = true) => { const r = C.save(SYS, dt, d); track(dt, r.name); if (submit) C.submit(SYS, dt, r.name); return r.name; };

  // ---- Green Digitize: fabric factory (base unit of fabric = Meter, yarn/dye = kg) ----
  for (const u of ['kg', 'Meter', 'Bag 50kg', 'Cone 2kg', 'Drum 25kg', 'Roll 50m', 'Roll 100m', 'Bale 500m']) M('UoM', { uom_name: u });
  const WH = [['Raw Store 1', 'Raw Material'], ['Raw Store 2', 'Raw Material'], ['Production 1', 'Production'], ['Finished Store 1', 'Finished Goods'], ['Finished Store 2', 'Finished Goods'], ['Finished Store 3', 'Finished Goods'], ['Scrap / Recycle', 'Scrap / Recycle']];
  for (const [w, t] of WH) M('Warehouse', { warehouse_name: w, warehouse_type: t, location: 'Faisalabad' });
  M('Item', { item_code: 'YRN-CT', item_name: 'Cotton Yarn 20s', item_type: 'Raw Material', item_group: 'Raw Material', stock_uom: 'kg', standard_rate: 850, reorder_level: 800, uoms: [{ uom: 'Bag 50kg', factor: 50 }] });
  M('Item', { item_code: 'YRN-PL', item_name: 'Polyester Yarn 150D', item_type: 'Raw Material', item_group: 'Raw Material', stock_uom: 'kg', standard_rate: 600, reorder_level: 200, uoms: [{ uom: 'Cone 2kg', factor: 2 }] });
  M('Item', { item_code: 'DYE-IND', item_name: 'Indigo Dye', item_type: 'Raw Material', item_group: 'Raw Material', stock_uom: 'kg', standard_rate: 2500, reorder_level: 50, uoms: [{ uom: 'Drum 25kg', factor: 25 }] });
  M('Item', { item_code: 'SCR-FAB', item_name: 'Fabric Waste (Recycle)', item_type: 'Scrap / Recycle', stock_uom: 'kg', standard_rate: 120 });
  M('Item', { item_code: 'FAB-DNM', item_name: 'Denim Fabric 10oz', item_type: 'Finished Good', item_group: 'Finished Goods', stock_uom: 'Meter', standard_rate: 550, track_packages: 1,
    uoms: [{ uom: 'Roll 50m', factor: 50 }, { uom: 'Roll 100m', factor: 100 }, { uom: 'Bale 500m', factor: 500 }] });
  M('Item', { item_code: 'FAB-CTN', item_name: 'Cotton Shirting 60s', item_type: 'Finished Good', item_group: 'Finished Goods', stock_uom: 'Meter', standard_rate: 400, track_packages: 1,
    uoms: [{ uom: 'Roll 50m', factor: 50 }, { uom: 'Roll 100m', factor: 100 }] });
  M('Vendor', { vendor_name: 'Faisalabad Yarn Mills', phone: '+92 41 000 1111', tax_id: 'NTN 1234567-8' });
  M('Vendor', { vendor_name: 'Lahore Poly Fibres', phone: '+92 42 000 2222' });
  M('Vendor', { vendor_name: 'Karachi Dye Chem', phone: '+92 21 000 3333' });
  M('Vendor', { vendor_name: 'City Waste Traders', phone: '+92 41 000 4444' });
  M('Customer', { customer_name: 'Lahore Garments', phone: '+92 300 111 0001', address: 'Lahore' });
  M('Customer', { customer_name: 'Karachi Textiles', phone: '+92 300 111 0002', address: 'Karachi' });
  M('Customer', { customer_name: 'Karachi Recyclers', phone: '+92 300 111 0003', address: 'Karachi' });
  for (const p of ['Hafiz Saqib', 'Ahmed Ali', 'Usman Khan']) M('Partner', { partner_name: p });
  M('Driver', { driver_name: 'Imran Driver', phone: '+92 301 000 0001', license_no: 'LHR-1001', status: 'Active', monthly_salary: 45000 });
  M('Driver', { driver_name: 'Bilal Driver', phone: '+92 301 000 0002', license_no: 'FSD-1002', status: 'Active', monthly_salary: 42000 });
  M('Fleet', { fleet_name: 'Fleet1', plate_no: 'FDA 1234', vehicle_model: 'Isuzu NPR 2022', vehicle_type: 'Truck', capacity: '5 Ton', opening_odometer: 85000, default_driver: 'Imran Driver', status: 'Active',
    partners: [{ partner: 'Hafiz Saqib', share_percent: 60 }, { partner: 'Ahmed Ali', share_percent: 40 }] });
  M('Fleet', { fleet_name: 'Fleet2', plate_no: 'FDB 5678', vehicle_model: 'Hino 300 2023', vehicle_type: 'Truck', capacity: '7 Ton', opening_odometer: 42000, default_driver: 'Bilal Driver', status: 'Active',
    partners: [{ partner: 'Hafiz Saqib', share_percent: 50 }, { partner: 'Ahmed Ali', share_percent: 30 }, { partner: 'Usman Khan', share_percent: 20 }] });
  C.db.prepare(`UPDATE ${C.tbl('Driver')} SET default_fleet=? WHERE name=?`).run('Fleet1', 'Imran Driver');
  C.db.prepare(`UPDATE ${C.tbl('Driver')} SET default_fleet=? WHERE name=?`).run('Fleet2', 'Bilal Driver');
  M('Hired Vehicle', { vehicle_no: 'LES-4521', transporter: 'Sialkot Goods Transport', phone: '+92 52 000 5555', vehicle_type: 'Truck', notes: 'Hired when own fleet is busy' });
  // BOM: qty = finished meters per batch; scrap % is taken on the raw input and goes to Scrap / Recycle
  M('BOM', { bom_name: 'Denim 10oz - 1000 m', item: 'FAB-DNM', qty: 1000, is_active: 1, scrap_type: 'Percentage', scrap_value: 12, scrap_item: 'SCR-FAB', scrap_warehouse: 'Scrap / Recycle',
    items: [{ item: 'YRN-CT', qty: 320, uom: 'kg' }, { item: 'YRN-PL', qty: 60, uom: 'kg' }, { item: 'DYE-IND', qty: 20, uom: 'kg' }, { item: 'SCR-FAB', qty: 30, uom: 'kg' }] });
  M('BOM', { bom_name: 'Shirting 60s - 1000 m', item: 'FAB-CTN', qty: 1000, is_active: 1, scrap_type: 'Percentage', scrap_value: 15, scrap_item: 'SCR-FAB', scrap_warehouse: 'Scrap / Recycle',
    items: [{ item: 'YRN-CT', qty: 150, uom: 'kg' }, { item: 'YRN-PL', qty: 50, uom: 'kg' }] });

  // ---- receiving (vendor delivered / own fleet with trip charge / hired vehicle with rent) ----
  T('Purchase Receipt', { posting_date: day(59), vendor: 'City Waste Traders', bill_no: 'CW-77', transport_type: 'Vendor Delivered', items: [{ item: 'SCR-FAB', warehouse: 'Scrap / Recycle', qty: 100, uom: 'kg', rate: 120 }] });
  T('Purchase Receipt', { posting_date: day(58), vendor: 'Faisalabad Yarn Mills', bill_no: 'FYM-5501', transport_type: 'Own Fleet', fleet: 'Fleet1', driver: 'Imran Driver', trip_charge: 30000, start_odometer: 85000, end_odometer: 85090,
    items: [{ item: 'YRN-CT', warehouse: 'Raw Store 1', qty: 40, uom: 'Bag 50kg', rate: 42500 }] });
  T('Purchase Receipt', { posting_date: day(57), vendor: 'Lahore Poly Fibres', bill_no: 'LPF-778', transport_type: 'Hired Vehicle', hired_vehicle: 'LES-4521', hire_driver: 'Aslam 0300-1234567', hire_rent: 35000,
    items: [{ item: 'YRN-PL', warehouse: 'Raw Store 2', qty: 300, uom: 'Cone 2kg', rate: 1200 }] });
  T('Purchase Receipt', { posting_date: day(57), vendor: 'Karachi Dye Chem', bill_no: 'KDC-91', transport_type: 'Vendor Delivered', items: [{ item: 'DYE-IND', warehouse: 'Raw Store 1', qty: 8, uom: 'Drum 25kg', rate: 62500 }] });
  T('Stock Transfer', { posting_date: day(56), purpose: 'Transfer to Production', items: [{ item: 'YRN-CT', s_warehouse: 'Raw Store 1', t_warehouse: 'Production 1', qty: 640, uom: 'kg' },
    { item: 'DYE-IND', s_warehouse: 'Raw Store 1', t_warehouse: 'Production 1', qty: 40, uom: 'kg' }, { item: 'YRN-PL', s_warehouse: 'Raw Store 2', t_warehouse: 'Production 1', qty: 120, uom: 'kg' }] });

  // ---- production: 12% / 15% scrap goes to Scrap / Recycle; recycled waste is used again in the denim BOM ----
  const SC = (pct) => ({ scrap_type: 'Percentage', scrap_value: pct, scrap_item: 'SCR-FAB', scrap_warehouse: 'Scrap / Recycle' });
  T('Production Order', Object.assign({ posting_date: day(55), bom: 'Denim 10oz - 1000 m', batch_qty: 1000 }, SC(12), {
    raw_items: [{ item: 'YRN-CT', s_warehouse: 'Production 1', qty: 320, uom: 'kg' }, { item: 'YRN-PL', s_warehouse: 'Production 1', qty: 60, uom: 'kg' }, { item: 'DYE-IND', s_warehouse: 'Production 1', qty: 20, uom: 'kg' }, { item: 'SCR-FAB', s_warehouse: 'Scrap / Recycle', qty: 30, uom: 'kg' }],
    finished_items: [{ item: 'FAB-DNM', t_warehouse: 'Finished Store 1', qty: 6, uom: 'Roll 100m' }, { item: 'FAB-DNM', t_warehouse: 'Finished Store 2', qty: 4, uom: 'Roll 50m' }, { item: 'FAB-DNM', t_warehouse: 'Finished Store 3', qty: 80, uom: 'Meter' }] }));
  T('Production Order', Object.assign({ posting_date: day(48), bom: 'Shirting 60s - 1000 m', batch_qty: 1000 }, SC(15), {
    raw_items: [{ item: 'YRN-CT', s_warehouse: 'Production 1', qty: 150, uom: 'kg' }, { item: 'YRN-PL', s_warehouse: 'Production 1', qty: 50, uom: 'kg' }],
    finished_items: [{ item: 'FAB-CTN', t_warehouse: 'Finished Store 1', qty: 8, uom: 'Roll 100m' }, { item: 'FAB-CTN', t_warehouse: 'Finished Store 2', qty: 50, uom: 'Meter' }] }));

  // ---- deliveries (own fleet with freight / hired vehicle with rent / customer pickup) ----
  const DO = (n, cust, wh, items, tr, st) => T('Delivery Order', Object.assign({ posting_date: day(n), customer: cust, default_warehouse: wh, destination: 'Faisalabad → ' + (cust.startsWith('Karachi') ? 'Karachi' : 'Lahore'), items, delivery_status: st || 'Delivered' }, tr));
  const OWN = (fleet, driver, fr, od, km) => ({ transport_type: 'Own Fleet', fleet, driver, freight_charges: fr, start_odometer: od, end_odometer: od + km });
  DO(52, 'Lahore Garments', 'Finished Store 1', [{ item: 'FAB-DNM', warehouse: 'Finished Store 1', qty: 3, uom: 'Roll 100m', rate: 55000 }], OWN('Fleet1', 'Imran Driver', 55000, 85100, 360));
  DO(45, 'Karachi Textiles', 'Finished Store 2', [{ item: 'FAB-DNM', warehouse: 'Finished Store 2', qty: 3, uom: 'Roll 50m', rate: 27500 }, { item: 'FAB-CTN', warehouse: 'Finished Store 2', qty: 50, uom: 'Meter', rate: 400 }], OWN('Fleet2', 'Bilal Driver', 120000, 42000, 2300));
  DO(40, 'Lahore Garments', 'Finished Store 1', [{ item: 'FAB-CTN', warehouse: 'Finished Store 1', qty: 4, uom: 'Roll 100m', rate: 40000 }], { transport_type: 'Hired Vehicle', hired_vehicle: 'LES-4521', hire_driver: 'Aslam 0300-1234567', hire_rent: 28000 });

  T('Production Order', Object.assign({ posting_date: day(20), bom: 'Denim 10oz - 1000 m', batch_qty: 1000 }, SC(12), {
    raw_items: [{ item: 'YRN-CT', s_warehouse: 'Raw Store 1', qty: 320, uom: 'kg' }, { item: 'YRN-PL', s_warehouse: 'Raw Store 2', qty: 60, uom: 'kg' }, { item: 'DYE-IND', s_warehouse: 'Production 1', qty: 20, uom: 'kg' }, { item: 'SCR-FAB', s_warehouse: 'Scrap / Recycle', qty: 30, uom: 'kg' }],
    finished_items: [{ item: 'FAB-DNM', t_warehouse: 'Finished Store 1', qty: 5, uom: 'Roll 100m' }, { item: 'FAB-DNM', t_warehouse: 'Finished Store 3', qty: 3, uom: 'Roll 100m' }, { item: 'FAB-DNM', t_warehouse: 'Finished Store 3', qty: 80, uom: 'Meter' }] }));
  // scrap: part sold (customer pickup), part recycled back to the raw store at its book (BOM based) value
  DO(15, 'Karachi Recyclers', 'Scrap / Recycle', [{ item: 'SCR-FAB', warehouse: 'Scrap / Recycle', qty: 60, uom: 'kg', rate: 150 }], { transport_type: 'Customer Pickup' });
  T('Stock Transfer', { posting_date: day(14), purpose: 'Recycle back to Raw Store', items: [{ item: 'SCR-FAB', s_warehouse: 'Scrap / Recycle', t_warehouse: 'Raw Store 1', qty: 40, uom: 'kg' }] });
  DO(10, 'Lahore Garments', 'Finished Store 1', [{ item: 'FAB-DNM', warehouse: 'Finished Store 1', qty: 4, uom: 'Roll 100m', rate: 55000 }], OWN('Fleet1', 'Imran Driver', 55000, 86300, 360));
  DO(2, 'Karachi Textiles', 'Finished Store 3', [{ item: 'FAB-DNM', warehouse: 'Finished Store 3', qty: 2, uom: 'Roll 100m', rate: 55000 }], OWN('Fleet2', 'Bilal Driver', 120000, 46700, 1150), 'On the Way');

  // ---- fleet running expenses ----
  const FE = (n, fleet, driver, type, amount, od, paid, extra, submit = true) => T('Fleet Expense', Object.assign({ posting_date: day(n), fleet, driver, expense_type: type, amount, odometer: od, paid_by: paid, bill_no: 'B-' + (1000 + n) }, extra || {}), submit);
  FE(52, 'Fleet1', 'Imran Driver', 'Fuel', 18000, 85150, 'Driver (reimburse)', { qty: 65, description: 'PSO Sheikhupura' });
  FE(45, 'Fleet2', 'Bilal Driver', 'Fuel', 52000, 43200, 'Company', { qty: 190 });
  FE(38, 'Fleet1', 'Imran Driver', 'Engine Oil', 9500, 85600, 'Company', { qty: 9, description: 'Shell Rimula' });
  FE(38, 'Fleet1', 'Imran Driver', 'Oil Filter', 2200, 85600, 'Company');
  FE(37, 'Fleet1', 'Imran Driver', 'Grease', 1500, 85600, 'Driver (reimburse)');
  FE(30, 'Fleet2', 'Bilal Driver', 'Tyres', 60000, 44400, 'Partner', { qty: 2, partner: 'Hafiz Saqib', description: '2 tyres' });
  FE(44, 'Fleet2', 'Bilal Driver', 'Toll / Parking', 3200, 44300, 'Driver (reimburse)', { description: 'Motorway M-3 / M-4' });
  FE(12, 'Fleet2', 'Bilal Driver', 'Meter / Odometer Repair', 4500, 46600, 'Company');
  FE(10, 'Fleet1', 'Imran Driver', 'Fuel', 19000, 86320, 'Driver (reimburse)', { qty: 68 });
  FE(1, 'Fleet1', 'Imran Driver', 'Workshop / Repair', 7500, 86700, 'Driver (reimburse)', { description: 'Brake pads - waiting approval' }, false);
  T('Driver Reimbursement', { posting_date: day(35), driver: 'Imran Driver', amount: 19500, payment_mode: 'Cash', reference: 'Cash voucher 12' });
  T('Fleet Income', { posting_date: day(25), fleet: 'Fleet2', driver: 'Bilal Driver', customer: 'Karachi Textiles', description: 'Return load rent Karachi → Faisalabad', amount: 70000 });
  T('Fleet Income', { posting_date: day(33), fleet: 'Fleet1', driver: 'Imran Driver', customer: 'Lahore Garments', description: 'Return load rent Lahore → Faisalabad', amount: 25000 });
  // ---- driver salaries (two months) ----
  const mon = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return d.toISOString().slice(0, 7); };
  for (const [n, pd] of [[2, 31], [1, 1]]) {
    T('Driver Salary', { posting_date: day(pd), driver: 'Imran Driver', salary_month: mon(n), fleet: 'Fleet1', basic: 45000, allowance: n === 1 ? 3000 : 0, deduction: 0, payment_mode: 'Cash' });
    T('Driver Salary', { posting_date: day(pd), driver: 'Bilal Driver', salary_month: mon(n), fleet: 'Fleet2', basic: 42000, allowance: 5000, deduction: n === 1 ? 2000 : 0, payment_mode: 'Bank Transfer', remarks: n === 1 ? 'Advance adjusted' : '' });
  }
  // ---- partners ----
  T('Partner Transaction', { posting_date: day(59), fleet: 'Fleet1', partner: 'Hafiz Saqib', transaction_type: 'Capital Investment', amount: 1800000, payment_mode: 'Bank Transfer' });
  T('Partner Transaction', { posting_date: day(59), fleet: 'Fleet1', partner: 'Ahmed Ali', transaction_type: 'Capital Investment', amount: 1200000, payment_mode: 'Bank Transfer' });
  T('Partner Transaction', { posting_date: day(59), fleet: 'Fleet2', partner: 'Hafiz Saqib', transaction_type: 'Capital Investment', amount: 2000000, payment_mode: 'Bank Transfer' });
  T('Partner Transaction', { posting_date: day(59), fleet: 'Fleet2', partner: 'Ahmed Ali', transaction_type: 'Capital Investment', amount: 1200000, payment_mode: 'Bank Transfer' });
  T('Partner Transaction', { posting_date: day(59), fleet: 'Fleet2', partner: 'Usman Khan', transaction_type: 'Capital Investment', amount: 800000, payment_mode: 'Bank Transfer' });
  T('Partner Transaction', { posting_date: day(3), fleet: 'Fleet1', partner: 'Ahmed Ali', transaction_type: 'Withdrawal', basis: 'Fixed Amount', amount: 5000, payment_mode: 'Cash' });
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
    const mb = C.db.prepare("SELECT value FROM singles WHERE key='modules_before_demo'").get();
    if (mb) { C.setSingle('modules', JSON.parse(mb.value)); C.db.prepare("DELETE FROM singles WHERE key='modules_before_demo'").run(); }
    // back to an empty system → show the first-run setup again so the real company can be entered
    const left = C.db.prepare(`SELECT COUNT(*) c FROM ${C.tbl('Item')}`).get().c + C.db.prepare(`SELECT COUNT(*) c FROM ${C.tbl('Warehouse')}`).get().c + C.TX.reduce((s, dt) => s + C.db.prepare(`SELECT COUNT(*) c FROM ${C.tbl(dt)}`).get().c, 0);
    if (!left) C.setSingle('setup', { done: 0, after_demo: 1 });
    C.db.prepare("DELETE FROM singles WHERE key='demo_info'").run();
    C.db.exec('COMMIT');
  } catch (e) { C.db.exec('ROLLBACK'); throw e; }
  return status();
}
module.exports = { status, load, remove };
