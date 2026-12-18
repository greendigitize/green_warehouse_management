// Green Warehouse Management - doctype definitions (metadata driven, ERPNext style)
// Field types: data, text, int, float, currency, date, select, link, check, image, table, readonly
'use strict';

const M = {};
function dt(name, def) { M[name] = Object.assign({ name, fields: [], list: [] }, def); }

/* ---------------- Child tables ---------------- */
dt('Item UoM', { child: true, fields: [
  { f: 'uom', t: 'link', o: 'UoM', l: 'Unit / Package', req: 1 },
  { f: 'factor', t: 'float', l: 'Base Qty per Unit (e.g. 5 for 5kg)', req: 1 },
] });
dt('BOM Item', { child: true, fields: [
  { f: 'item', t: 'link', o: 'Item', l: 'Raw Material', req: 1 },
  { f: 'qty', t: 'float', l: 'Qty', req: 1 },
  { f: 'uom', t: 'link', o: 'UoM', l: 'Unit' },
] });
dt('Fleet Partner', { child: true, fields: [
  { f: 'partner', t: 'link', o: 'Partner', l: 'Partner', req: 1 },
  { f: 'share_percent', t: 'float', l: 'Equity Share %', req: 1 },
] });
dt('Purchase Item', { child: true, fields: [
  { f: 'item', t: 'link', o: 'Item', l: 'Item', req: 1 },
  { f: 'warehouse', t: 'link', o: 'Warehouse', l: 'Receive in Warehouse', req: 1 },
  { f: 'qty', t: 'float', l: 'Qty', req: 1 },
  { f: 'uom', t: 'link', o: 'UoM', l: 'Unit' },
  { f: 'rate', t: 'currency', l: 'Rate' },
  { f: 'amount', t: 'currency', l: 'Amount', ro: 1 },
] });
dt('Transfer Item', { child: true, fields: [
  { f: 'item', t: 'link', o: 'Item', l: 'Item', req: 1 },
  { f: 's_warehouse', t: 'link', o: 'Warehouse', l: 'From Warehouse', req: 1 },
  { f: 't_warehouse', t: 'link', o: 'Warehouse', l: 'To Warehouse', req: 1 },
  { f: 'qty', t: 'float', l: 'Qty', req: 1 },
  { f: 'uom', t: 'link', o: 'UoM', l: 'Unit' },
] });
dt('Production Raw', { child: true, fields: [
  { f: 'item', t: 'link', o: 'Item', l: 'Raw Material', req: 1 },
  { f: 's_warehouse', t: 'link', o: 'Warehouse', l: 'From Warehouse', req: 1 },
  { f: 'qty', t: 'float', l: 'Qty', req: 1 },
  { f: 'uom', t: 'link', o: 'UoM', l: 'Unit' },
] });
dt('Production Output', { child: true, fields: [
  { f: 'item', t: 'link', o: 'Item', l: 'Finished Product', req: 1 },
  { f: 't_warehouse', t: 'link', o: 'Warehouse', l: 'To Finished Warehouse', req: 1 },
  { f: 'qty', t: 'float', l: 'Qty (packages)', req: 1 },
  { f: 'uom', t: 'link', o: 'UoM', l: 'Package (1kg/5kg/Drum/Pallet)' },
] });
dt('Delivery Item', { child: true, fields: [
  { f: 'item', t: 'link', o: 'Item', l: 'Item', req: 1 },
  { f: 'warehouse', t: 'link', o: 'Warehouse', l: 'From Warehouse', req: 1 },
  { f: 'qty', t: 'float', l: 'Qty', req: 1 },
  { f: 'uom', t: 'link', o: 'UoM', l: 'Package / Unit' },
  { f: 'rate', t: 'currency', l: 'Rate' },
  { f: 'amount', t: 'currency', l: 'Amount', ro: 1 },
] });
dt('Adjust Item', { child: true, fields: [
  { f: 'item', t: 'link', o: 'Item', l: 'Item', req: 1 },
  { f: 'warehouse', t: 'link', o: 'Warehouse', l: 'Warehouse', req: 1 },
  { f: 'qty', t: 'float', l: 'Qty (+ add / - remove)', req: 1 },
  { f: 'uom', t: 'link', o: 'UoM', l: 'Unit' },
  { f: 'rate', t: 'currency', l: 'Rate' },
] });
dt('Role Permission', { child: true, fields: [
  { f: 'doctype', t: 'select', l: 'Document', req: 1, opts: '__DOCTYPES__' },
  { f: 'p_read', t: 'check', l: 'Read' },
  { f: 'p_create', t: 'check', l: 'Create' },
  { f: 'p_write', t: 'check', l: 'Edit' },
  { f: 'p_submit', t: 'check', l: 'Submit / Approve' },
  { f: 'p_cancel', t: 'check', l: 'Cancel' },
  { f: 'p_delete', t: 'check', l: 'Delete' },
  { f: 'own_only', t: 'check', l: 'Only Own Records' },
] });
dt('User Role', { child: true, fields: [{ f: 'role', t: 'link', o: 'Role', l: 'Role', req: 1 }] });
dt('User Warehouse', { child: true, fields: [{ f: 'warehouse', t: 'link', o: 'Warehouse', l: 'Allowed Warehouse', req: 1 }] });

/* ---------------- Masters ---------------- */
dt('UoM', { module: 'Inventory', label: 'Units / Packages', key: 'uom_name', fields: [
  { f: 'uom_name', t: 'data', l: 'Unit Name (kg, 5kg Bag, Drum, Pallet)', req: 1 },
  { f: 'description', t: 'data', l: 'Description' },
], list: ['uom_name', 'description'] });
dt('Item Group', { module: 'Inventory', label: 'Item Groups', key: 'group_name', fields: [
  { f: 'group_name', t: 'data', l: 'Group Name', req: 1 },
], list: ['group_name'] });
dt('Item', { module: 'Inventory', label: 'Items', key: 'item_code', title: 'item_name', fields: [
  { f: 'item_code', t: 'data', l: 'Item Code', req: 1 },
  { f: 'item_name', t: 'data', l: 'Item Name', req: 1 },
  { f: 'item_type', t: 'select', l: 'Item Type', opts: 'Raw Material\nFinished Good\nPacking Material\nScrap / Recycle\nOther', req: 1, d: 'Raw Material' },
  { f: 'item_group', t: 'link', o: 'Item Group', l: 'Item Group' },
  { f: 'stock_uom', t: 'link', o: 'UoM', l: 'Base Unit (Stock UoM)', req: 1, d: 'kg' },
  { f: 'standard_rate', t: 'currency', l: 'Standard Rate (per base unit)' },
  { f: 'reorder_level', t: 'float', l: 'Re-order Level (base unit)' },
  { f: 'track_packages', t: 'check', l: 'Track stock by package (5kg bags, drums, pallets kept separate)' },
  { f: 'disabled', t: 'check', l: 'Disabled' },
  { f: 'image', t: 'image', l: 'Image' },
  { f: 'uoms', t: 'table', o: 'Item UoM', l: 'Multi Units / Packages (Bag 50kg, Roll 100m, Drum, Pallet...)' },
], list: ['item_code', 'item_name', 'item_type', 'stock_uom'] });
dt('Warehouse', { module: 'Inventory', label: 'Warehouses', key: 'warehouse_name', fields: [
  { f: 'warehouse_name', t: 'data', l: 'Warehouse Name', req: 1 },
  { f: 'warehouse_type', t: 'select', l: 'Type', opts: 'Raw Material\nProduction\nFinished Goods\nScrap / Recycle\nTransit\nOther', req: 1 },
  { f: 'location', t: 'data', l: 'Location' },
  { f: 'disabled', t: 'check', l: 'Disabled' },
], list: ['warehouse_name', 'warehouse_type', 'location'] });
dt('Vendor', { module: 'Purchase', label: 'Vendors', key: 'vendor_name', fields: [
  { f: 'vendor_name', t: 'data', l: 'Vendor Name', req: 1 },
  { f: 'phone', t: 'data', l: 'Phone' }, { f: 'email', t: 'data', l: 'Email' },
  { f: 'tax_id', t: 'data', l: 'VAT / Tax No' }, { f: 'address', t: 'text', l: 'Address' },
], list: ['vendor_name', 'phone', 'tax_id'] });
dt('Customer', { module: 'Sales', label: 'Customers', key: 'customer_name', fields: [
  { f: 'customer_name', t: 'data', l: 'Customer Name', req: 1 },
  { f: 'phone', t: 'data', l: 'Phone' }, { f: 'email', t: 'data', l: 'Email' },
  { f: 'tax_id', t: 'data', l: 'VAT / Tax No' }, { f: 'address', t: 'text', l: 'Address' },
], list: ['customer_name', 'phone', 'tax_id'] });
dt('Partner', { module: 'Fleet', label: 'Partners / Shareholders', key: 'partner_name', fields: [
  { f: 'partner_name', t: 'data', l: 'Partner Name', req: 1 },
  { f: 'phone', t: 'data', l: 'Phone' }, { f: 'email', t: 'data', l: 'Email' }, { f: 'notes', t: 'text', l: 'Notes' },
], list: ['partner_name', 'phone'] });
dt('Fleet', { module: 'Fleet', label: 'Fleets / Vehicles', key: 'fleet_name', fields: [
  { f: 'fleet_name', t: 'data', l: 'Fleet Name (e.g. Fleet1)', req: 1 },
  { f: 'plate_no', t: 'data', l: 'Plate No', req: 1 },
  { f: 'vehicle_model', t: 'data', l: 'Make / Model' },
  { f: 'vehicle_type', t: 'select', l: 'Vehicle Type', opts: 'Truck\nPickup\nVan\nTrailer\nCar\nOther' },
  { f: 'capacity', t: 'data', l: 'Capacity (e.g. 10 Ton)' },
  { f: 'opening_odometer', t: 'float', l: 'Opening Odometer (KM)' },
  { f: 'default_driver', t: 'link', o: 'Driver', l: 'Default Driver' },
  { f: 'status', t: 'select', l: 'Status', opts: 'Active\nIn Maintenance\nInactive', d: 'Active' },
  { f: 'istimara_expiry', t: 'date', l: 'Registration Expiry' },
  { f: 'insurance_expiry', t: 'date', l: 'Insurance Expiry' },
  { f: 'image', t: 'image', l: 'Vehicle Photo' },
  { f: 'partners', t: 'table', o: 'Fleet Partner', l: 'Partnership / Equity (total should be 100%)' },
  { f: 'notes', t: 'text', l: 'Notes' },
], list: ['fleet_name', 'plate_no', 'vehicle_model', 'status'] });
dt('Driver', { module: 'Fleet', label: 'Drivers', key: 'driver_name', fields: [
  { f: 'driver_name', t: 'data', l: 'Driver Name', req: 1 },
  { f: 'phone', t: 'data', l: 'Phone' },
  { f: 'license_no', t: 'data', l: 'License No' },
  { f: 'license_expiry', t: 'date', l: 'License Expiry' },
  { f: 'default_fleet', t: 'link', o: 'Fleet', l: 'Default Fleet' },
  { f: 'monthly_salary', t: 'currency', l: 'Monthly Salary' },
  { f: 'user', t: 'link', o: 'User', l: 'Login User (driver self-service)' },
  { f: 'status', t: 'select', l: 'Status', opts: 'Active\nInactive', d: 'Active' },
], list: ['driver_name', 'phone', 'default_fleet', 'monthly_salary', 'status'] });
dt('Hired Vehicle', { module: 'Fleet', label: 'Hired Vehicles (outside / rent)', key: 'vehicle_no', fields: [
  { f: 'vehicle_no', t: 'data', l: 'Vehicle / Plate No', req: 1 },
  { f: 'transporter', t: 'data', l: 'Transporter / Owner' },
  { f: 'phone', t: 'data', l: 'Phone' },
  { f: 'vehicle_type', t: 'select', l: 'Vehicle Type', opts: 'Truck\nPickup\nVan\nTrailer\nContainer\nOther' },
  { f: 'notes', t: 'text', l: 'Notes' },
], list: ['vehicle_no', 'transporter', 'phone', 'vehicle_type'] });
dt('Expense Type', { module: 'Fleet', label: 'Expense Types', key: 'expense_type', fields: [
  { f: 'expense_type', t: 'data', l: 'Expense Type', req: 1 },
  { f: 'category', t: 'select', l: 'Category', opts: 'Fuel\nOil & Lubricants\nFilters\nTyres\nMaintenance\nTrip\nDocuments\nOther' },
  { f: 'service_interval_km', t: 'float', l: 'Service Interval (KM, optional)' },
], list: ['expense_type', 'category', 'service_interval_km'] });
dt('BOM', { module: 'Manufacturing', label: 'Bill of Materials (Recipe with scrap)', key: 'bom_name', fields: [
  { f: 'bom_name', t: 'data', l: 'Recipe Name', req: 1 },
  { f: 'item', t: 'link', o: 'Item', l: 'Finished Product', req: 1 },
  { f: 'qty', t: 'float', l: 'Batch Output (finished base unit, before scrap)', req: 1, d: 1000 },
  { f: 'is_active', t: 'check', l: 'Active', d: 1 },
  { f: 'items', t: 'table', o: 'BOM Item', l: 'Raw Materials (RM1 + RM2 + RM3 + recycled scrap)' },
  { f: 'scrap_type', t: 'select', l: 'Scrap Method', opts: 'None\nPercentage\nFixed Qty', d: 'None' },
  { f: 'scrap_value', t: 'float', l: 'Scrap % of raw input, or Fixed Qty per batch' },
  { f: 'scrap_item', t: 'link', o: 'Item', l: 'Scrap Item (goes to Recycle)' },
  { f: 'scrap_warehouse', t: 'link', o: 'Warehouse', l: 'Scrap / Recycle Warehouse' },
], list: ['bom_name', 'item', 'qty', 'scrap_type', 'scrap_value'] });

/* ---------------- Transactions ---------------- */
dt('Purchase Receipt', { module: 'Purchase', label: 'Goods Receipts (stock in from vendor)', dname: 'Goods Receipt', submittable: 1, series: 'PR-', print: 1, own: 'driver', fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'vendor', t: 'link', o: 'Vendor', l: 'Vendor', req: 1 },
  { f: 'bill_no', t: 'data', l: 'Vendor Bill No' },
  { f: 'default_warehouse', t: 'link', o: 'Warehouse', l: 'Receive in Warehouse (fills rows)' },
  { f: 'items', t: 'table', o: 'Purchase Item', l: 'Items' },
  { f: 'total', t: 'currency', l: 'Total', ro: 1 },
  { f: 'transport_type', t: 'select', l: 'Transport', opts: 'Vendor Delivered\nOwn Fleet\nHired Vehicle', d: 'Vendor Delivered', req: 1 },
  { f: 'fleet', t: 'link', o: 'Fleet', l: 'Own Fleet / Vehicle' },
  { f: 'driver', t: 'link', o: 'Driver', l: 'Driver' },
  { f: 'trip_charge', t: 'currency', l: 'Trip Charge (own fleet, per round)' },
  { f: 'hired_vehicle', t: 'link', o: 'Hired Vehicle', l: 'Hired Vehicle' },
  { f: 'hire_driver', t: 'data', l: 'Hired Driver Name / Phone' },
  { f: 'hire_rent', t: 'currency', l: 'Rent Paid (per round)' },
  { f: 'start_odometer', t: 'float', l: 'Start Odometer' },
  { f: 'end_odometer', t: 'float', l: 'End Odometer' },
  { f: 'attachment', t: 'image', l: 'Bill Image' },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'posting_date', 'vendor', 'transport_type', 'total', 'status'] });
dt('Stock Transfer', { module: 'Inventory', label: 'Stock Transfers', submittable: 1, series: 'ST-', print: 1, fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'purpose', t: 'select', l: 'Purpose', opts: 'Material Transfer\nTransfer to Production\nTransfer between Finished Warehouses\nRecycle back to Raw Store', d: 'Material Transfer' },
  { f: 'items', t: 'table', o: 'Transfer Item', l: 'Items' },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'posting_date', 'purpose', 'status'] });
dt('Production Order', { module: 'Manufacturing', label: 'Production Orders', submittable: 1, series: 'MO-', print: 1, fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'bom', t: 'link', o: 'BOM', l: 'Recipe / BOM (fills raw materials + scrap)' },
  { f: 'batch_qty', t: 'float', l: 'Planned Output (finished base unit, before scrap)' },
  { f: 'raw_items', t: 'table', o: 'Production Raw', l: 'Raw Materials Consumed (from any raw / production / recycle warehouse)' },
  { f: 'scrap_type', t: 'select', l: 'Scrap Method', opts: 'None\nPercentage\nFixed Qty', d: 'None' },
  { f: 'scrap_value', t: 'float', l: 'Scrap % or Fixed Qty' },
  { f: 'scrap_item', t: 'link', o: 'Item', l: 'Scrap Item' },
  { f: 'scrap_warehouse', t: 'link', o: 'Warehouse', l: 'Scrap goes to (Recycle Warehouse)' },
  { f: 'total_input', t: 'float', l: 'Total Raw Input (base)', ro: 1 },
  { f: 'scrap_qty', t: 'float', l: 'Scrap Qty (base)', ro: 1 },
  { f: 'expected_output', t: 'float', l: 'Expected Finished (after scrap)', ro: 1 },
  { f: 'finished_items', t: 'table', o: 'Production Output', l: 'Finished Output (any package: Roll, Bag, Drum, Pallet...)' },
  { f: 'total_output', t: 'float', l: 'Actual Finished (base)', ro: 1 },
  { f: 'process_loss', t: 'float', l: 'Difference / Process Loss (base)', ro: 1 },
  { f: 'unit_cost', t: 'currency', l: 'Finished Cost per base unit', ro: 1 },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'posting_date', 'bom', 'total_input', 'scrap_qty', 'total_output', 'status'] });
dt('Delivery Order', { module: 'Sales', label: 'Delivery Orders', submittable: 1, series: 'DO-', print: 1, own: 'driver', fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'customer', t: 'link', o: 'Customer', l: 'Customer', req: 1 },
  { f: 'default_warehouse', t: 'link', o: 'Warehouse', l: 'From Warehouse (fills rows)' },
  { f: 'destination', t: 'data', l: 'Destination / Route' },
  { f: 'items', t: 'table', o: 'Delivery Item', l: 'Items' },
  { f: 'total', t: 'currency', l: 'Goods Value', ro: 1 },
  { f: 'transport_type', t: 'select', l: 'Transport', opts: 'Own Fleet\nHired Vehicle\nCustomer Pickup', d: 'Own Fleet', req: 1 },
  { f: 'fleet', t: 'link', o: 'Fleet', l: 'Own Fleet / Vehicle' },
  { f: 'driver', t: 'link', o: 'Driver', l: 'Driver' },
  { f: 'freight_charges', t: 'currency', l: 'Freight / Rent Received (per round)' },
  { f: 'hired_vehicle', t: 'link', o: 'Hired Vehicle', l: 'Hired Vehicle' },
  { f: 'hire_driver', t: 'data', l: 'Hired Driver Name / Phone' },
  { f: 'hire_rent', t: 'currency', l: 'Rent Paid (per round)' },
  { f: 'start_odometer', t: 'float', l: 'Start Odometer' },
  { f: 'end_odometer', t: 'float', l: 'End Odometer' },
  { f: 'delivery_status', t: 'select', l: 'Delivery Status', opts: 'Pending\nOn the Way\nDelivered', d: 'Pending' },
  { f: 'receiver_name', t: 'data', l: 'Received By' },
  { f: 'pod_image', t: 'image', l: 'Proof of Delivery' },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'posting_date', 'customer', 'transport_type', 'fleet', 'delivery_status', 'status'] });
dt('Stock Adjustment', { module: 'Inventory', label: 'Stock Adjustment / Opening Stock', submittable: 1, series: 'SA-', fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'purpose', t: 'select', l: 'Purpose', opts: 'Opening Stock\nStock Count Correction\nDamage / Wastage', d: 'Opening Stock' },
  { f: 'items', t: 'table', o: 'Adjust Item', l: 'Items' },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'posting_date', 'purpose', 'status'] });
dt('Fleet Expense', { module: 'Fleet', label: 'Fleet Expenses (Oil, Filter, Grease, Tyres...)', submittable: 1, series: 'FE-', print: 1, own: 'driver', approve: 1, fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'fleet', t: 'link', o: 'Fleet', l: 'Fleet / Vehicle', req: 1 },
  { f: 'driver', t: 'link', o: 'Driver', l: 'Driver' },
  { f: 'expense_type', t: 'link', o: 'Expense Type', l: 'Expense Type', req: 1 },
  { f: 'description', t: 'data', l: 'Description / Workshop' },
  { f: 'qty', t: 'float', l: 'Qty (Liters / Pcs)' },
  { f: 'amount', t: 'currency', l: 'Amount', req: 1 },
  { f: 'odometer', t: 'float', l: 'Odometer / Meter Reading (KM)' },
  { f: 'bill_no', t: 'data', l: 'Bill No' },
  { f: 'bill_image', t: 'image', l: 'Bill Image Upload' },
  { f: 'paid_by', t: 'select', l: 'Paid By', opts: 'Company\nDriver (reimburse)\nPartner', d: 'Company', req: 1 },
  { f: 'partner', t: 'link', o: 'Partner', l: 'Partner (if paid by partner)' },
], list: ['name', 'posting_date', 'fleet', 'expense_type', 'amount', 'paid_by', 'status'] });
dt('Driver Reimbursement', { module: 'Fleet', label: 'Driver Reimbursements', submittable: 1, series: 'DR-', print: 1, own: 'driver', fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'driver', t: 'link', o: 'Driver', l: 'Driver', req: 1 },
  { f: 'amount', t: 'currency', l: 'Amount Paid to Driver', req: 1 },
  { f: 'payment_mode', t: 'select', l: 'Payment Mode', opts: 'Cash\nBank Transfer\nCheque', d: 'Cash' },
  { f: 'reference', t: 'data', l: 'Reference No' },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'posting_date', 'driver', 'amount', 'status'] });
dt('Driver Salary', { module: 'Fleet', label: 'Driver Salaries', submittable: 1, series: 'DS-', print: 1, own: 'driver', fields: [
  { f: 'posting_date', t: 'date', l: 'Payment Date', req: 1, d: '@today' },
  { f: 'driver', t: 'link', o: 'Driver', l: 'Driver', req: 1 },
  { f: 'salary_month', t: 'data', l: 'Salary Month (e.g. 2026-12)', req: 1 },
  { f: 'fleet', t: 'link', o: 'Fleet', l: 'Fleet (cost goes to this vehicle)' },
  { f: 'basic', t: 'currency', l: 'Basic Salary', req: 1 },
  { f: 'allowance', t: 'currency', l: 'Allowances / Overtime' },
  { f: 'deduction', t: 'currency', l: 'Deductions / Advance' },
  { f: 'net_pay', t: 'currency', l: 'Net Paid', ro: 1 },
  { f: 'payment_mode', t: 'select', l: 'Payment Mode', opts: 'Cash\nBank Transfer\nCheque', d: 'Cash' },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'posting_date', 'driver', 'salary_month', 'net_pay', 'status'] });
dt('Fleet Income', { module: 'Fleet', label: 'Fleet Income (other trips / rent)', submittable: 1, series: 'FI-', fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'fleet', t: 'link', o: 'Fleet', l: 'Fleet', req: 1 },
  { f: 'driver', t: 'link', o: 'Driver', l: 'Driver' },
  { f: 'customer', t: 'link', o: 'Customer', l: 'Customer' },
  { f: 'description', t: 'data', l: 'Description / Route' },
  { f: 'amount', t: 'currency', l: 'Amount', req: 1 },
], list: ['name', 'posting_date', 'fleet', 'amount', 'status'] });
dt('Partner Transaction', { module: 'Fleet', label: 'Partner Capital & Withdrawals', submittable: 1, series: 'PT-', print: 1, fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'fleet', t: 'link', o: 'Fleet', l: 'Fleet', req: 1 },
  { f: 'partner', t: 'link', o: 'Partner', l: 'Partner / Shareholder', req: 1 },
  { f: 'transaction_type', t: 'select', l: 'Type', opts: 'Withdrawal\nCapital Investment', d: 'Withdrawal', req: 1 },
  { f: 'basis', t: 'select', l: 'Withdrawal Basis', opts: 'Fixed Amount\nPercentage of Profit Share', d: 'Fixed Amount' },
  { f: 'percentage', t: 'float', l: 'Percentage of partner profit share (%)' },
  { f: 'from_date', t: 'date', l: 'Profit Period From' },
  { f: 'to_date', t: 'date', l: 'Profit Period To' },
  { f: 'amount', t: 'currency', l: 'Amount (auto for percentage)', req: 1 },
  { f: 'payment_mode', t: 'select', l: 'Payment Mode', opts: 'Cash\nBank Transfer\nCheque', d: 'Cash' },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'posting_date', 'fleet', 'partner', 'transaction_type', 'amount', 'status'] });

/* ---------------- Setup ---------------- */
dt('Role', { module: 'Settings', label: 'Roles & Permissions', key: 'role_name', fields: [
  { f: 'role_name', t: 'data', l: 'Role Name', req: 1 },
  { f: 'all_reports', t: 'check', l: 'Can see all Reports' },
  { f: 'network_access', t: 'check', l: 'Can see Network settings (LAN / World Wide links)' },
  { f: 'permissions', t: 'table', o: 'Role Permission', l: 'Permissions' },
], list: ['role_name'] });
dt('User', { module: 'Settings', label: 'Users', key: 'username', fields: [
  { f: 'username', t: 'data', l: 'Username', req: 1 },
  { f: 'full_name', t: 'data', l: 'Full Name', req: 1 },
  { f: 'new_password', t: 'password', l: 'Set Password' },
  { f: 'is_admin', t: 'check', l: 'System Administrator (full access)' },
  { f: 'enabled', t: 'check', l: 'Enabled', d: 1 },
  { f: 'roles', t: 'table', o: 'User Role', l: 'Roles' },
  { f: 'warehouses', t: 'table', o: 'User Warehouse', l: 'Restrict to Warehouses (empty = all)' },
], list: ['username', 'full_name', 'enabled'] });

const TX = Object.keys(M).filter(k => M[k].submittable);
const DOCTYPES = Object.keys(M).filter(k => !M[k].child);
M['Role Permission'].fields[0].opts = DOCTYPES.join('\n');

module.exports = { META: M, TX, DOCTYPES };
