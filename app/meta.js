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
dt('Fleet Trip Share', { child: true, fields: [
  { f: 'partner', t: 'link', o: 'Partner', l: 'Shareholder', req: 1 },
  { f: 'basis', t: 'select', l: 'Basis', opts: 'Fixed per round trip\n% of rent', d: 'Fixed per round trip', req: 1 },
  { f: 'value', t: 'float', l: 'Amount or %', req: 1 },
] });
dt('Payroll Line', { child: true, fields: [
  { f: 'driver', t: 'link', o: 'Driver', l: 'Driver', req: 1 },
  { f: 'fleet', t: 'link', o: 'Fleet', l: 'Vehicle (cost goes here)' },
  { f: 'basic', t: 'currency', l: 'Basic' },
  { f: 'allowances', t: 'currency', l: 'Allowances' },
  { f: 'commission', t: 'currency', l: 'Commission' },
  { f: 'overtime', t: 'currency', l: 'Overtime' },
  { f: 'deductions', t: 'currency', l: 'Deductions' },
  { f: 'advance_recovery', t: 'currency', l: 'Advance Recovery' },
  { f: 'net_pay', t: 'currency', l: 'Net Payable', ro: 1 },
] });
dt('Payment Allocation', { child: true, fields: [
  { f: 'voucher_type', t: 'data', l: 'Type', ro: 1 },
  { f: 'voucher_no', t: 'data', l: 'Document', ro: 1 },
  { f: 'party', t: 'data', l: 'Driver', ro: 1 },
  { f: 'voucher_date', t: 'date', l: 'Date', ro: 1 },
  { f: 'outstanding', t: 'currency', l: 'Open Amount', ro: 1 },
  { f: 'allocated', t: 'currency', l: 'Pay / Clear Now' },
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
  { f: 'uom', t: 'link', o: 'UoM', l: 'Unit' },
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
dt('Unit Profile Row', { child: true, fields: [
  { f: 'uom', t: 'data', l: 'Unit / Package name (e.g. 2Kg, Ton, Pallet1.5)', req: 1 },
  { f: 'factor', t: 'float', l: 'Base units in it (e.g. 2, 1000, 1500)', req: 1 },
] });
// Odoo-style unit category: define the conversions once, give the profile to many items
dt('Unit Profile', { module: 'Inventory', label: 'Unit Profiles (Weight, Length…)', key: 'profile_name', fields: [
  { f: 'profile_name', t: 'data', l: 'Profile Name (e.g. Weight, Length, Volume)', req: 1 },
  { f: 'base_uom', t: 'data', l: 'Base Unit (stock is counted in this, e.g. kg, Meter, Liter, Nos)', req: 1, d: 'kg' },
  { f: 'description', t: 'text', l: 'Description' },
  { f: 'units', t: 'table', o: 'Unit Profile Row', l: 'Units / Packages of this profile' },
], list: ['profile_name', 'base_uom', 'description'] });
dt('Item', { module: 'Inventory', label: 'Items', key: 'item_code', title: 'item_name', fields: [
  { f: 'item_code', t: 'data', l: 'Item Code' },
  { f: 'item_name', t: 'data', l: 'Item Name', req: 1 },
  { f: 'description', t: 'text', l: 'Description' },
  { f: 'item_type', t: 'select', l: 'Item Type', opts: 'Raw Material\nFinished Good\nPacking Material\nRecycle\nScrap\nOther', req: 1, d: 'Raw Material' },
  { f: 'item_group', t: 'link', o: 'Item Group', l: 'Item Group' },
  { f: 'unit_profile', t: 'link', o: 'Unit Profile', l: 'Unit Profile (Weight, Length, Volume… gives all units)' },
  { f: 'stock_uom', t: 'data', l: 'Base Unit (from the Unit Profile)', req: 1, d: 'kg', ro: 1 },
  { f: 'standard_rate', t: 'currency', l: 'Standard Rate (per base unit)' },
  { f: 'reorder_level', t: 'float', l: 'Re-order Level (base unit)' },
  { f: 'track_packages', t: 'check', l: 'Track stock by package (5kg bags, drums, pallets kept separate)' },
  { f: 'disabled', t: 'check', l: 'Disabled' },
  { f: 'image', t: 'image', l: 'Image' },
  { f: 'uoms', t: 'table', o: 'Item UoM', l: 'Extra Units only for this item (optional, the profile already gives its units)' },
], list: ['item_code', 'item_name', 'item_type', 'unit_profile', 'stock_uom', 'cur_stock'] });
dt('Warehouse', { module: 'Inventory', label: 'Warehouses', key: 'warehouse_name', fields: [
  { f: 'warehouse_name', t: 'data', l: 'Warehouse Name', req: 1 },
  { f: 'warehouse_type', t: 'select', l: 'Type', opts: 'Raw Material\nProduction\nFinished Goods\nRecycle\nScrap\nTransit\nOther', req: 1 },
  { f: 'location', t: 'data', l: 'Location' },
  { f: 'disabled', t: 'check', l: 'Disabled' },
], list: ['warehouse_name', 'warehouse_type', 'location'] });
dt('Vendor', { module: 'Purchase', label: 'Vendors', key: 'vendor_name', fields: [
  { f: 'vendor_name', t: 'data', l: 'Vendor Name', req: 1 },
  { f: 'name_local', t: 'data', l: 'Name in Arabic / local language' },
  { f: 'phone', t: 'data', l: 'Phone' }, { f: 'email', t: 'data', l: 'Email' },
  { f: 'tax_id', t: 'data', l: 'VAT No' }, { f: 'cr_no', t: 'data', l: 'CR No (Commercial Registration)' },
  { f: 'building_no', t: 'data', l: 'Building No' }, { f: 'street', t: 'data', l: 'Street' },
  { f: 'secondary_no', t: 'data', l: 'Secondary / Additional No' }, { f: 'district', t: 'data', l: 'District' },
  { f: 'postal_code', t: 'data', l: 'Postal Code' }, { f: 'city', t: 'data', l: 'City' },
  { f: 'country', t: 'data', l: 'Country', d: 'Saudi Arabia' }, { f: 'short_address', t: 'data', l: 'Short Address (National Address code, e.g. RBGB7578)' },
  { f: 'address', t: 'text', l: 'Other Address / Notes' },
], list: ['vendor_name', 'phone', 'tax_id', 'city', 'bal_total', 'bal_paid', 'bal_due'] });
dt('Customer', { module: 'Sales', label: 'Customers', key: 'customer_name', fields: [
  { f: 'customer_name', t: 'data', l: 'Customer Name', req: 1 },
  { f: 'name_local', t: 'data', l: 'Name in Arabic / local language' },
  { f: 'phone', t: 'data', l: 'Phone' }, { f: 'email', t: 'data', l: 'Email' },
  { f: 'tax_id', t: 'data', l: 'VAT No' }, { f: 'cr_no', t: 'data', l: 'CR No (Commercial Registration)' },
  { f: 'building_no', t: 'data', l: 'Building No' }, { f: 'street', t: 'data', l: 'Street' },
  { f: 'secondary_no', t: 'data', l: 'Secondary / Additional No' }, { f: 'district', t: 'data', l: 'District' },
  { f: 'postal_code', t: 'data', l: 'Postal Code' }, { f: 'city', t: 'data', l: 'City' },
  { f: 'country', t: 'data', l: 'Country', d: 'Saudi Arabia' }, { f: 'short_address', t: 'data', l: 'Short Address (National Address code, e.g. RBGB7578)' },
  { f: 'address', t: 'text', l: 'Other Address / Notes' },
], list: ['customer_name', 'phone', 'tax_id', 'city', 'bal_total', 'bal_paid', 'bal_due'] });
dt('Partner', { module: 'Fleet', label: 'Partners / Shareholders', key: 'partner_name', fields: [
  { f: 'partner_name', t: 'data', l: 'Partner Name', req: 1 },
  { f: 'phone', t: 'data', l: 'Phone' }, { f: 'email', t: 'data', l: 'Email' }, { f: 'notes', t: 'text', l: 'Notes' },
], list: ['partner_name', 'phone'] });
dt('Fleet', { module: 'Fleet', label: 'Fleets / Vehicles', key: 'fleet_name', fields: [
  { f: 'fleet_name', t: 'data', l: 'Vehicle Name (your own name, e.g. Isuzu 2996 / Fleet1)', req: 1 },
  { f: 'status', t: 'select', l: 'Status', opts: 'Active\nIn Maintenance\nInactive\nSold', d: 'Active' },
  { f: 'plate_no', t: 'data', l: 'Plate No (e.g. UHA 6996)', req: 1 },
  { f: 'plate_no_local', t: 'data', l: 'Plate No in local script (e.g. أ ه و ٦٩٩٦)' },
  { f: 'make', t: 'data', l: 'Make (Isuzu, Hino, Toyota…)' },
  { f: 'vehicle_model', t: 'data', l: 'Model / Body (e.g. Pickup half-ton, NPR)' },
  { f: 'year', t: 'int', l: 'Year of Manufacture' },
  { f: 'color', t: 'data', l: 'Colour' },
  { f: 'vehicle_type', t: 'select', l: 'Vehicle Type', opts: 'Pickup\nTruck\nTrailer\nVan\nLifter / Forklift\nCar\nBus\nOther', d: 'Truck' },
  { f: 'registration_type', t: 'select', l: 'Registration Type', opts: 'Private Transport\nPublic Transport\nPrivate Car\nRent / Taxi\nHeavy Equipment\nOther', d: 'Private Transport' },
  { f: 'chassis_no', t: 'data', l: 'Chassis / VIN No' },
  { f: 'registration_serial', t: 'data', l: 'Registration Serial No (on the card)' },
  { f: 'vehicle_weight', t: 'float', l: 'Vehicle Weight (kg)' },
  { f: 'capacity', t: 'data', l: 'Load Capacity (e.g. 3 Ton)' },
  { f: 'seats', t: 'int', l: 'Seats / Passengers' },
  { f: 'opening_odometer', t: 'float', l: 'Opening Odometer (KM)' },
  { f: 'owner_name', t: 'data', l: 'Owner (as on the registration card)' },
  { f: 'owner_id', t: 'data', l: 'Owner ID / CR No' },
  { f: 'user_name', t: 'data', l: 'User (if different from the owner)' },
  { f: 'user_id', t: 'data', l: 'User ID / Iqama No' },
  { f: 'default_driver', t: 'link', o: 'Driver', l: 'Default Driver' },
  { f: 'istimara_expiry', t: 'date', l: 'Registration Expiry (Istimara)' },
  { f: 'insurance_company', t: 'data', l: 'Insurance Company' },
  { f: 'insurance_policy', t: 'data', l: 'Insurance Policy No' },
  { f: 'insurance_expiry', t: 'date', l: 'Insurance Expiry' },
  { f: 'inspection_expiry', t: 'date', l: 'Periodic Inspection Expiry (Fahas / MOT)' },
  { f: 'image', t: 'image', l: 'Vehicle Photo' },
  { f: 'registration_card', t: 'image', l: 'Registration Card (scan / photo)' },
  { f: 'partners', t: 'table', o: 'Fleet Partner', l: 'Partnership / Equity (total should be 100%)' },
  { f: 'trip_shares', t: 'table', o: 'Fleet Trip Share', l: 'Shareholder share on every round trip (fixed amount or % of the rent; added to the trip expense, can be changed there)' },
  { f: 'notes', t: 'text', l: 'Notes' },
], list: ['fleet_name', 'plate_no', 'make', 'vehicle_model', 'year', 'status'] });
dt('Driver', { module: 'Fleet', label: 'Drivers', key: 'driver_name', fields: [
  { f: 'driver_name', t: 'data', l: 'Driver Name', req: 1 },
  { f: 'phone', t: 'data', l: 'Phone' },
  { f: 'license_no', t: 'data', l: 'License No' },
  { f: 'license_expiry', t: 'date', l: 'License Expiry' },
  { f: 'default_fleet', t: 'link', o: 'Fleet', l: 'Default Fleet' },
  { f: 'monthly_salary', t: 'currency', l: 'Monthly Salary' },
  { f: 'user', t: 'link', o: 'User', l: 'Login User (driver self-service)' },
  { f: 'status', t: 'select', l: 'Status', opts: 'Active\nInactive', d: 'Active' },
], list: ['driver_name', 'phone', 'default_fleet', 'monthly_salary', 'bal_total', 'bal_paid', 'bal_due', 'status'] });
dt('Hired Vehicle', { module: 'Fleet', label: 'Hired Vehicles (outside / rent)', key: 'vehicle_no', fields: [
  { f: 'vehicle_no', t: 'data', l: 'Vehicle / Plate No', req: 1 },
  { f: 'transporter', t: 'data', l: 'Transporter / Owner' },
  { f: 'phone', t: 'data', l: 'Phone' },
  { f: 'vehicle_type', t: 'select', l: 'Vehicle Type', opts: 'Truck\nPickup\nVan\nTrailer\nContainer\nOther' },
  { f: 'notes', t: 'text', l: 'Notes' },
], list: ['vehicle_no', 'transporter', 'phone', 'vehicle_type'] });
dt('Expense Type', { module: 'Fleet', label: 'Expense Items / Account Heads', key: 'expense_type', fields: [
  { f: 'expense_type', t: 'data', l: 'Expense Item (account head)', req: 1 },
  { f: 'category', t: 'select', l: 'Category', opts: 'Fuel\nOil & Lubricants\nFilters\nTyres\nMaintenance\nTrip\nDocuments\nOther' },
  { f: 'service_interval_km', t: 'float', l: 'Service Interval (KM, optional)' },
], list: ['expense_type', 'category', 'service_interval_km'] });
dt('BOM', { module: 'Manufacturing', label: 'Bill of Materials (Recipe with scrap)', key: 'bom_name', fields: [
  { f: 'bom_name', t: 'data', l: 'Recipe Name (made from the product name if left empty)' },
  { f: 'item', t: 'link', o: 'Item', l: 'Finished Product', req: 1 },
  { f: 'qty', t: 'float', l: 'Batch Output (finished base unit, before scrap)', req: 1, d: 1000 },
  { f: 'is_active', t: 'check', l: 'Active', d: 1 },
  { f: 'items', t: 'table', o: 'BOM Item', l: 'Raw Materials (RM1 + RM2 + RM3 + recycled scrap)' },
  { f: 'scrap_type', t: 'select', l: 'Scrap Method', opts: 'None\nPercentage\nFixed Qty', d: 'None' },
  { f: 'scrap_value', t: 'float', l: 'Scrap % of raw input, or Fixed Qty per batch' },
  { f: 'scrap_item', t: 'link', o: 'Item', l: 'Scrap Item (goes to Recycle)' },
  { f: 'scrap_warehouse', t: 'link', o: 'Warehouse', l: 'Recycle Warehouse (production scrap goes here)' },
], list: ['bom_name', 'item', 'qty', 'scrap_type', 'scrap_value'] });

/* ---------------- Transactions ---------------- */
dt('Purchase Receipt', { module: 'Purchase', label: 'Goods Receipts (stock in from vendor)', dname: 'Goods Receipt', submittable: 1, series: 'PR-', print: 1, own: 'driver', fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'vendor', t: 'link', o: 'Vendor', l: 'Vendor', req: 1 },
  { f: 'reference_no', t: 'data', l: 'Reference No (DN-4330 delivery note, PI-6520 invoice…)', req: 1 },
  { f: 'default_warehouse', t: 'link', o: 'Warehouse', l: 'Receive in Warehouse (fills rows)' },
  { f: 'items', t: 'table', o: 'Purchase Item', l: 'Items' },
  { f: 'total', t: 'currency', l: 'Total', ro: 1 },
  { f: 'transport_type', t: 'select', l: 'Transport', opts: 'Vendor Delivered\nOwn Fleet\nHired Vehicle', d: 'Vendor Delivered', req: 1 },
  { f: 'vendor_transport_paid', t: 'currency', l: 'Transportation Expense (paid for the vendor\'s vehicle)' },
  { f: 'vendor_vehicle_type', t: 'select', l: 'Vehicle Type', opts: 'Truck\nTrailer\nLifter\nPickup\nOther', d: 'Truck' },
  { f: 'vendor_transport_mode', t: 'select', l: 'Paid From', opts: 'Cash\nBank', d: 'Cash' },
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
], list: ['name', 'posting_date', 'vendor', 'reference_no', 'transport_type', 'total', 'status'] });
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
  { f: 'freight_charges', t: 'currency', l: 'Rent Commitment (agreed with the customer → Fleet Income draft)' },
  { f: 'trip_expense', t: 'currency', l: 'Round Trip Expense (fuel, driver allowance → Fleet Expense draft)' },
  { f: 'other_kind', t: 'select', l: 'Other Amount is', opts: '\nIncome (charged to the customer)\nExpense (paid on this trip)' },
  { f: 'other_desc', t: 'data', l: 'Other (description, e.g. loading, toll, waiting)' },
  { f: 'other_amount', t: 'currency', l: 'Other Amount' },
  { f: 'hired_vehicle', t: 'link', o: 'Hired Vehicle', l: 'Hired Vehicle' },
  { f: 'hire_driver', t: 'data', l: 'Hired Driver Name / Phone' },
  { f: 'hire_rent', t: 'currency', l: 'Rent Paid (per round)' },
  { f: 'start_odometer', t: 'float', l: 'Start Odometer' },
  { f: 'end_odometer', t: 'float', l: 'End Odometer' },
  { f: 'delivery_status', t: 'select', l: 'Delivery Status (Pending → Dispatched by the store → Delivered)', opts: 'Pending\nDispatched\nDelivered', d: 'Pending', ro: 1 },
  { f: 'receiver_name', t: 'data', l: 'Received By' },
  { f: 'pod_image', t: 'image', l: 'Proof of Delivery' },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'posting_date', 'customer', 'transport_type', 'fleet', 'delivery_status', 'status'] });
dt('Stock Adjustment', { module: 'Inventory', label: 'Stock Adjustment', submittable: 1, series: 'SA-', fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'purpose', t: 'select', l: 'Purpose', opts: 'Opening Stock\nStock Count Correction\nDamage / Wastage\nManufacture (raw material out = finished goods in)', d: 'Opening Stock' },
  { f: 'items', t: 'table', o: 'Adjust Item', l: 'Items' },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'posting_date', 'purpose', 'adj_qty', 'status'] });
dt('Fleet Expense Line', { child: true, fields: [
  { f: 'expense_type', t: 'link', o: 'Expense Type', l: 'Expense Item (its own account head)', req: 1 },
  { f: 'description', t: 'data', l: 'Description' },
  { f: 'qty', t: 'float', l: 'Qty', d: 1 },
  { f: 'rate', t: 'currency', l: 'Rate (VAT included)' },
  { f: 'amount', t: 'currency', l: 'Amount', ro: 1 },
  { f: 'vat_rate', t: 'float', l: 'VAT %', hide: 1 },
  { f: 'vat_amount', t: 'currency', l: 'VAT', ro: 1, hide: 1 },
  { f: 'line_total', t: 'currency', l: 'Total', ro: 1, hide: 1 },
  { f: 'partner', t: 'link', o: 'Partner', l: 'Shareholder (credited, not paid in cash)' },
] });
dt('Fleet Expense', { module: 'Fleet', label: 'Fleet Expenses (Diesel, Oil, Filter, Tyres...)', submittable: 1, series: 'FE-', print: 1, own: 'driver', approve: 1, fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'fleet', t: 'link', o: 'Fleet', l: 'Fleet / Vehicle', req: 1 },
  { f: 'driver', t: 'link', o: 'Driver', l: 'Driver' },
  { f: 'delivery_order', t: 'link', o: 'Delivery Order', l: 'Delivery Order (round trip)', ro: 1 },
  { f: 'description', t: 'data', l: 'Workshop / Station / Remarks' },
  { f: 'odometer', t: 'float', l: 'Odometer / Meter Reading (KM)' },
  { f: 'lines', t: 'table', o: 'Fleet Expense Line', l: 'Expenses (one line per item: Diesel, Oil Change, Filter, Puncture, Tyre…)' },
  { f: 'net_amount', t: 'currency', l: 'Amount without VAT', ro: 1, hide: 1 },
  { f: 'vat_total', t: 'currency', l: 'VAT', ro: 1, hide: 1 },
  { f: 'amount', t: 'currency', l: 'Total Amount (VAT included, all is expense)', ro: 1 },
  { f: 'partner_share', t: 'currency', l: 'Credited to Shareholders (not paid now)', ro: 1 },
  { f: 'bill_no', t: 'data', l: 'Bill No' },
  { f: 'bill_image', t: 'image', l: 'Bill Image Upload' },
  { f: 'paid_by', t: 'select', l: 'Paid By', opts: 'Company\nDriver (reimburse)\nPartner', d: 'Company', req: 1 },
  { f: 'payment_mode', t: 'select', l: 'Paid From', opts: 'Cash\nBank', d: 'Cash' },
  { f: 'partner', t: 'link', o: 'Partner', l: 'Partner (if paid by partner)' },
  { f: 'expense_type', t: 'link', o: 'Expense Type', l: 'Main Expense Item', ro: 1 },
], list: ['name', 'posting_date', 'fleet', 'expense_type', 'amount', 'paid_by', 'status'] });
dt('Driver Reimbursement', { module: 'Fleet', label: 'Driver Reimbursements', submittable: 1, series: 'DR-', print: 1, own: 'driver', fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'driver', t: 'link', o: 'Driver', l: 'Driver', req: 1 },
  { f: 'amount', t: 'currency', l: 'Amount Paid to Driver', req: 1 },
  { f: 'payment_mode', t: 'select', l: 'Payment Mode', opts: 'Cash\nBank Transfer\nCheque', d: 'Cash' },
  { f: 'reference', t: 'data', l: 'Reference No' },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'posting_date', 'driver', 'amount', 'status'] });
dt('Scrap Item', { child: true, fields: [
  { f: 'item', t: 'link', o: 'Item', l: 'Item', req: 1 },
  { f: 'warehouse', t: 'link', o: 'Warehouse', l: 'From Warehouse', req: 1 },
  { f: 'qty', t: 'float', l: 'Qty', req: 1 },
  { f: 'uom', t: 'link', o: 'UoM', l: 'Unit' },
  { f: 'reason', t: 'data', l: 'Reason (damaged, expired, spill…)' },
] });
dt('Scrap Entry', { module: 'Inventory', label: 'Scrap (damaged / write-off)', dname: 'Scrap Entry', submittable: 1, series: 'SCR-', print: 1, fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'action', t: 'select', l: 'Action', opts: 'Move to Scrap Warehouse\nWrite Off (remove from stock)', d: 'Move to Scrap Warehouse', req: 1 },
  { f: 'scrap_warehouse', t: 'link', o: 'Warehouse', l: 'Scrap Warehouse' },
  { f: 'default_warehouse', t: 'link', o: 'Warehouse', l: 'From Warehouse (fills rows)' },
  { f: 'items', t: 'table', o: 'Scrap Item', l: 'Items' },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'posting_date', 'action', 'scrap_warehouse', 'status'] });
dt('Transport Payment', { module: 'Fleet', label: 'Transportation Expenses (vendor / outside vehicles)', dname: 'Transportation Expense', submittable: 1, series: 'TP-', print: 1, fields: [
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'goods_receipt', t: 'link', o: 'Purchase Receipt', l: 'Goods Receipt' },
  { f: 'vendor', t: 'link', o: 'Vendor', l: 'Vendor' },
  { f: 'amount', t: 'currency', l: 'Amount Paid', req: 1 },
  { f: 'payment_mode', t: 'select', l: 'Paid From', opts: 'Cash\nBank', d: 'Cash', req: 1 },
  { f: 'payment_status', t: 'select', l: 'Payment', opts: 'Paid\nPending (to pay)', d: 'Paid' },
  { f: 'paid_via', t: 'data', l: 'Settled through', ro: 1 },
  { f: 'vehicle_type', t: 'select', l: 'Vehicle Type', opts: 'Truck\nTrailer\nLifter\nPickup\nOther', d: 'Truck' },
  { f: 'driver_name', t: 'data', l: 'Driver Name / Phone' },
  { f: 'vehicle_no', t: 'data', l: 'Vehicle / Plate No' },
  { f: 'reference', t: 'data', l: 'Receipt / Bank Reference' },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'posting_date', 'vendor', 'vehicle_type', 'amount', 'payment_mode', 'status'] });
dt('Payroll', { module: 'Fleet', label: 'Payroll (driver salaries, monthly)', submittable: 1, series: 'SAL-', print: 1, fields: [
  { f: 'salary_month', t: 'data', l: 'Salary Month (e.g. 2026-12)', req: 1 },
  { f: 'posting_date', t: 'date', l: 'Posting Date (month end)', req: 1, d: '@today' },
  { f: 'lines', t: 'table', o: 'Payroll Line', l: 'Drivers (basic comes from the driver; advance recovery from his open advance)' },
  { f: 'total_gross', t: 'currency', l: 'Total Earnings', ro: 1 },
  { f: 'total_deductions', t: 'currency', l: 'Total Deductions', ro: 1 },
  { f: 'total_advance', t: 'currency', l: 'Advance Recovered', ro: 1 },
  { f: 'total_net', t: 'currency', l: 'Net Payable (salaries payable)', ro: 1 },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'salary_month', 'posting_date', 'total_gross', 'total_net', 'status'] });
dt('Driver Salary', { module: 'Fleet', label: 'Driver Salaries (old, before Payroll)', submittable: 1, series: 'DS-', print: 1, own: 'driver', fields: [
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
  { f: 'payment_status', t: 'select', l: 'Payment', opts: 'Received\nPending (customer to pay)', d: 'Received', req: 1 },
  { f: 'payment_mode', t: 'select', l: 'Received In', opts: 'Cash\nBank', d: 'Cash' },
  { f: 'delivery_order', t: 'link', o: 'Delivery Order', l: 'Delivery Order', ro: 1 },
  { f: 'paid_via', t: 'data', l: 'Settled through', ro: 1 },
], list: ['name', 'posting_date', 'fleet', 'customer', 'amount', 'payment_status', 'status'] });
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
dt('Vehicle Asset', { module: 'Fleet', label: 'Vehicle Assets (cost, depreciation, bank finance)', submittable: 1, series: 'VA-', fields: [
  { f: 'fleet', t: 'link', o: 'Fleet', l: 'Fleet / Vehicle', req: 1 },
  { f: 'purchase_date', t: 'date', l: 'Purchase Date', req: 1, d: '@today' },
  { f: 'cost', t: 'currency', l: 'Vehicle Cost', req: 1 },
  { f: 'salvage_value', t: 'currency', l: 'Value at the End (salvage)' },
  { f: 'useful_life_months', t: 'int', l: 'Useful Life (months, e.g. 60 = 5 years)', req: 1, d: 60 },
  { f: 'depreciation_method', t: 'select', l: 'Depreciation', opts: 'Monthly (month end)\nDaily', d: 'Monthly (month end)', req: 1 },
  { f: 'down_payment', t: 'currency', l: 'Paid Now (down payment, full cost if no finance)' },
  { f: 'paid_from', t: 'select', l: 'Paid From', opts: 'Cash\nBank\nPartner Capital', d: 'Bank', req: 1 },
  { f: 'partner', t: 'link', o: 'Partner', l: 'Partner (if partner capital)' },
  { f: 'financed_amount', t: 'currency', l: 'Financed by Bank (cost − paid now)', ro: 1 },
  { f: 'lender', t: 'data', l: 'Bank / Finance Company' },
  { f: 'profit_amount', t: 'currency', l: 'Bank Profit / Markup (total)' },
  { f: 'installments', t: 'int', l: 'Number of Installments (months)' },
  { f: 'first_due_date', t: 'date', l: 'First Installment Date' },
  { f: 'monthly_installment', t: 'currency', l: 'Monthly Installment', ro: 1 },
  { f: 'notes', t: 'text', l: 'Notes' },
], list: ['name', 'fleet', 'purchase_date', 'cost', 'financed_amount', 'monthly_installment', 'status'] });
dt('Loan Installment', { module: 'Fleet', label: 'Installments Paid (vehicle finance)', submittable: 1, series: 'LI-', print: 1, fields: [
  { f: 'vehicle_asset', t: 'link', o: 'Vehicle Asset', l: 'Vehicle Asset', req: 1 },
  { f: 'posting_date', t: 'date', l: 'Paid On', req: 1, d: '@today' },
  { f: 'installment_no', t: 'int', l: 'Installment No (next unpaid if empty)' },
  { f: 'due_date', t: 'date', l: 'Due Date', ro: 1 },
  { f: 'principal', t: 'currency', l: 'Principal (reduces the loan)' },
  { f: 'profit', t: 'currency', l: 'Bank Profit (finance cost)' },
  { f: 'amount', t: 'currency', l: 'Total Paid', ro: 1 },
  { f: 'paid_from', t: 'select', l: 'Paid From', opts: 'Bank\nCash', d: 'Bank', req: 1 },
  { f: 'reference', t: 'data', l: 'Bank Reference' },
], list: ['name', 'vehicle_asset', 'installment_no', 'due_date', 'posting_date', 'amount', 'status'] });
dt('Payment', { module: 'Fleet', label: 'Payments (customers, vendors, shareholders)', submittable: 1, series: 'PAY-', print: 1, fields: [
  { f: 'payment_type', t: 'select', l: 'Type', opts: 'Receive from Customer\nPay to Vendor\nPay Driver Salary\nDriver Advance\nShareholder Withdrawal\nShareholder Capital In', d: 'Receive from Customer', req: 1 },
  { f: 'posting_date', t: 'date', l: 'Date', req: 1, d: '@today' },
  { f: 'customer', t: 'link', o: 'Customer', l: 'Customer' },
  { f: 'vendor', t: 'link', o: 'Vendor', l: 'Vendor' },
  { f: 'partner', t: 'link', o: 'Partner', l: 'Shareholder' },
  { f: 'payroll', t: 'link', o: 'Payroll', l: 'Payroll (submitted salary sheet)' },
  { f: 'driver', t: 'link', o: 'Driver', l: 'Driver' },
  { f: 'fleet', t: 'link', o: 'Fleet', l: 'Vehicle (for the shareholder report, optional)' },
  { f: 'amount', t: 'currency', l: 'Amount Received / Paid', req: 1 },
  { f: 'mode', t: 'select', l: 'Cash / Bank', opts: 'Cash\nBank', d: 'Cash', req: 1 },
  { f: 'reference', t: 'data', l: 'Reference (cheque / transfer no)' },
  { f: 'allocations', t: 'table', o: 'Payment Allocation', l: 'Open entries cleared by this payment' },
  { f: 'allocated_total', t: 'currency', l: 'Cleared', ro: 1 },
  { f: 'advance_used', t: 'currency', l: 'Taken from earlier advance', ro: 1 },
  { f: 'advance', t: 'currency', l: 'Left as advance', ro: 1 },
  { f: 'remarks', t: 'text', l: 'Remarks' },
], list: ['name', 'posting_date', 'payment_type', 'pay_party', 'pay_details', 'amount', 'mode', 'status'] });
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
