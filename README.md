# Green Warehouse Management

**Inventory · Receiving · Manufacturing · Delivery · Fleet**, in one free software for **Windows, Linux and macOS** that works in any browser.

<p align="center">
  <a href="https://github.com/greendigitize/green_warehouse_management/releases/latest"><b>⬇ Download the latest Setup (Windows · Linux · macOS)</b></a>
</p>

<p align="center">
  <img src="assets/01-home.png" alt="Home dashboard" width="100%">
  <br><sub><b>Home</b>: KPI cards, production vs deliveries chart, trial balance at a glance</sub>
</p>

<table>
  <tr>
    <td width="50%" align="center"><img src="assets/02-inventory.png" alt="Inventory" width="100%"><br><sub><b>Inventory</b>: items, multi-unit packages, warehouses</sub></td>
    <td width="50%" align="center"><img src="assets/03-receiving.png" alt="Receiving" width="100%"><br><sub><b>Receiving</b>: goods receipt (stock in) from vendors</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="assets/04-manufacturing.png" alt="Manufacturing" width="100%"><br><sub><b>Manufacturing</b>: BOM with scrap → recycle cycle</sub></td>
    <td width="50%" align="center"><img src="assets/05-delivery.png" alt="Delivery" width="100%"><br><sub><b>Delivery</b>: orders by fleet and driver</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="assets/06-fleet.png" alt="Fleet" width="100%"><br><sub><b>Fleet</b>: expenses, drivers, partner equity</sub></td>
    <td width="50%" align="center"><img src="assets/07-report.png" alt="Reports" width="100%"><br><sub><b>Reports</b>: trial balance, profit & loss, stock, fleet</sub></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="assets/08-settings.png" alt="Settings" width="80%"><br><sub><b>Settings</b>: modules on/off, users & roles, Excel print templates, backup, LAN + World Wide access</sub></td>
  </tr>
</table>

---

A complete, self-hosted business system for factories and distributors that run their own trucks.
It installs with **one click on Windows, Linux or macOS**, keeps your data in one place, and runs in **any web browser** on PCs, tablets and mobiles across your LAN or the internet.

---

## Features

**Modern neumorphic design**
- Soft neumorphic theme on every screen: raised cards and buttons, pressed-in fields, soft shadows
- Calibri font by default (screen and print)
- Odoo-style main menu: opens when the app starts, and with the apps button; every app as a big three-colour icon, the same icons in the left panel
- Appearance per user (user menu › Appearance): Light, Dark or Auto (system) theme, menu as Left panel or Ribbon (top), 3D tilt of cards on mouse hover on/off, top bar colour and selected menu colour (default green #00B050)
- Ctrl + K opens a quick search for any list, form or report
- Clean addresses like `localhost:8090/green/inventory/item` and `/green/receiving/purchase-receipt/PR-26-00001` (bookmark or share any page)
- Every module page: 6-month line graph with the Top 5 beside it (items, vendors, products, customers, vehicles), then its documents
- Every list: filter row under the headers, click a header to sort, drag headers to reorder, drag the edge to resize, gear icon to choose columns (saved per user)

**First-run setup (like ERPNext)**
- On a fresh install the setup wizard asks: set up my company (single company, currency, modules, warehouses — nothing else is added) or explore with demo data
- Re-installing or upgrading on existing data skips the wizard and simply continues with your data

**Dashboard (follows the module level, like Odoo)**
- Level 1: Stock In vs Stock Out chart; cards for items in stock, finished / raw stock, re-order alerts, transfers
- Level 2: Received vs Delivered chart + fleet expenses trend; cards for goods received, deliveries, fleet expenses, stock value
- Level 3: Received · Produced · Delivered chart; cards for production, deliveries, fleet expenses, finished stock
- Stock by Warehouse panel (value or quantity) and Recent Activity on every level; the Trial Balance stays in Reports

**Modules (each one independent)**
- Inventory is the base and always on
- Receiving, Delivery, Fleet and Manufacturing are switched on or off one by one; transport fields on receipts and deliveries appear only when Fleet is on
- Prices & Stock Value is optional (store keeper mode). Fleet rent per round, salaries and expenses always stay
- Modules that are off disappear everywhere; their data is kept

**Inventory**
- Unit Profiles ready on install: Weight (base kg: 2Kg to 20Kg, 25Kg, 50Kg, Ton = 1000, Pallet 1.375T = 1375, Pallet 1.5T = 1500), Volume (base Liter: Gallon = 3.785, 5Gallon, 10Gallon, 15Gallon, 20Gallon, Can 5L, Can 20L, Drum 200L), Length (base Meter: Roll 50m, Roll 100m, Bale 500m) and Count (Nos, Dozen, Carton 24). Give a profile to many items; the base unit comes from it and is locked
- On receipts, transfers and deliveries only the units of that item are offered, searchable by name or size
- Item code filled in automatically from the type (RM-0001 Raw Material, FG-0001 Finished Good, PM-0001 Packing, RC-0001 Recycle, SC-0001 Scrap); type your own pattern once (e.g. YRN-0005) and the next code follows it (YRN-0006)
- Scrap entry: move finished or damaged goods to the Scrap warehouse, or write them off as a loss
- Stock Adjustment: opening stock, count correction, and quick Manufacture (raw material out = finished goods in, equal quantity, finished goods take the raw material value)
- Multi-warehouse: raw stores, production, finished stores, Recycle, Scrap (any number); Recycle and Scrap are separate warehouse types
- Optional package-level tracking (rolls, bags and drums kept as separate stock)
- Stock transfers (incl. Recycle back to Raw Store), opening stock, stock count corrections, negative-stock protection
- Stock kept in packages (e.g. 13Kg bags) can also be taken out in the base unit: whole bags are opened and the rest stays loose, with the total always shown
- Live "Available" stock shown on every row while entering

**Receiving (Stock In)**
- Goods Receipt: which material was placed in which warehouse, with bill image and a required, unique Reference No (DN / invoice no; warns before a duplicate)
- Vendor Delivered with a Transportation Expense (Truck, Trailer, Lifter, Pickup…): paid from Cash or Bank and recorded in Fleet automatically
- Transport per round: Vendor Delivered, Own Fleet (vehicle, driver, odometer, trip charge) or Hired Vehicle (rent paid)

**Manufacturing**
- Recipes (BOM): batch output in the finished unit (e.g. 1000 Meter) from raw materials in kg
- Scrap as a % of raw input (e.g. 12% / 15%) or a fixed quantity. Expected finished output is reduced by the same share; scrap goes to the Recycle warehouse
- Recycle material also comes in by Goods Receipt; from the Recycle warehouse: reuse in the next BOM, sell with a Delivery Order, or transfer back to a raw store at its book value
- Moving-average costing, so each finished batch carries its real cost after scrap
- Production report: raw input, scrap, expected vs finished, achieved %, cost per unit

**Delivery**
- Delivery Orders from any warehouse to customers: issued by the accountant / loader manager, then the store keeper marks them Dispatched and Delivered (who received it, proof-of-delivery photo)
- Own fleet: the Rent Commitment becomes a Fleet Income draft and the Round Trip Expense a Fleet Expense draft; after the trip an authorised user checks the amounts and posts them. Rent still to be received shows in Customer & Vendor Balances
- Items list with current stock; Stock Adjustment list shows what went out (red) and came in (green)
- Customer & Vendor Balances report: total, received / paid and due by period (this month, last month, this year, custom)
- Customers and vendors with VAT, CR and the National Address (building, street, district, postal code, short address), printed on the documents with a barcode of the document number, total quantity and total weight
- Transport per round: Own Fleet (freight / rent received), Hired Vehicle (rent paid) or Customer Pickup

**Fleet**
- Own vehicles with registration and insurance expiry dates
- Hired (outside) vehicles master: every repeated hire of the same vehicle / transporter is tracked, rent goes to Hired Transport Rent
- Payroll: one monthly sheet for all drivers (basic fetched from the driver, allowances, commission, overtime, deductions, advance recovery); a draft is prepared by itself at month end, net becomes Salaries Payable and is charged to each vehicle
- Salary paid later by one Payment voucher against the Payroll number (SAL-…): all drivers of that sheet are paid and the liability is cleared; driver advances through Payment vouchers are recovered automatically in the next payroll
- Drivers list shows this year's Salary, Paid and Due
- Partnership: two or more shareholders per vehicle, each with an equity %
- Shareholder share on every round trip (fixed amount or % of the rent), set once on the vehicle: added to the trip expense (can be changed there) and credited to the shareholder's capital, withdrawn later in cash or bank
- Payments: receive from customers and pay vendors against their open entries (oldest first), advances kept and used later, shareholder withdrawals and capital — all double entry
- Customer and vendor lists show Total, Received / Paid and Due Balance
- Partner capital and withdrawals, as a fixed amount or as a % of the partner's profit share for a period
- Fleet expenses as bills with lines (Diesel, Oil Change, Filter, Grease, Puncture, Tyre…), each item its own account head; the amount paid (VAT included) is the expense; bill photo, odometer and a print to sign
- Approval workflow: driver enters → manager approves
- Vehicle assets: cost, depreciation posted by itself (month end or day by day), bank finance with an installment plan, each installment entered with one click; book value and loan balance on the vehicle
- Driver reimbursement: expenses paid by the driver become payable, and are settled with Driver Reimbursement
- Service-due alerts by KM (oil change and filter intervals)

**Reports** (Summary, Item, Warehouse, Production, Driver, Fleet), with Excel export and print / PDF
- Trial Balance (all business in debit / credit) and Profit & Loss Summary (Reports menu)
- Stock Balance in single unit or multi-unit (packages breakdown)
- Stock Ledger, Item Movement Summary, Re-order Alert
- Warehouse Summary and Warehouse Transactions
- Deliveries by Driver / Fleet / Customer / Item
- Fleet Expenses by Fleet / Type / Driver / Month, with a chart
- Fleet Profit & Loss (delivery freight, receiving trips, other income, running expenses, driver salaries, cost per KM)
- Transport Trips: own fleet and hired vehicles, by vehicle / transporter / month
- Driver Salary Register (payroll, recovered advances, paid)
- Partner Equity & Withdrawals
- Driver Reimbursement Statement
- Reports live only under the Reports menu and open on the current month

**Lists**
- Search plus a Filters button: date range, status and any number of conditions (item, group, vendor, warehouse…), shown as removable chips
- Choose, drag, resize and sort columns (incl. Last Modified); saved per user

**Overview**
- Alerts for trips whose rent is not verified, expenses waiting approval, deliveries not dispatched and installments due
- Rent received vs pending (donut), top 5 customers with rent due, last deliveries with their status

**Safe records**
- Submitted documents are edited in place by authorised users with a reason (same number); every change is logged field by field ("Rent: 800 → 850") in the History panel at the end of the document
- Customers and vendors show their due balance and open entries on their own form
- Trial Balance as a chart of accounts: groups 1 Assets, 2 Liabilities, 3 Equity, 4 Income, 5 Expenses with account codes (1001 Cash, 5001 …), groups expand / collapse, opening, period and closing columns for any dates (this week, month, year or custom)
- Other users (e.g. Store Keeper) send an Edit Request with a reason; the manager gets a 🔔 notification and approves or rejects it. Stock does not change until approved
- Only the admin deletes, and deleted records go to the Recycle Bin, from where they can be restored
- Removing a record for good asks for the admin's password

**Security**
- Users, Roles and per-document permissions: Read, Create, Edit, Submit/Approve, Cancel, Delete
- Ready roles: Store Keeper (stock work, no cancel / delete), Store Manager, Production Manager, Dispatch, Fleet Manager, Accountant, Driver, Viewer
- Users can be added at every module level (Fleet on or off)
- "Only own records" option, for example for drivers
- Restrict users to selected warehouses
- Audit log of every create, update, approve, cancel and delete
- Company › Date Format: Auto (same as the PC's short date) or a fixed format such as DD-MM-YYYY, DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD or DD MMM YYYY, used on screens, reports and prints
- Registration: saving the company registers the copy with Green Digitize (company name, e-mail, mobile, country, version) for support and password reset; the e-mail and mobile are filled in the Forgot password window by themselves
- Forgot password? on the login page of the computer where it is installed (not from LAN / World Wide): it makes a request code with the Machine ID and Licence ID; e-mail it to Green Digitize, who sends back a one-time key (valid 7 days, only for that computer) that opens the new password window for an admin user
- On password change, choose to log out other devices, yourself, or all users
- Reset Data (transactions only, or everything) with an automatic backup first

**Printing**
- Every printable document uses an **Excel (.xlsx) template**. Download it, design it in Excel (logo, colours, fonts, borders, merged cells) and upload it again
- Placeholders such as `{{customer}}`, `{{company.logo}}` and `{{items.item}}`. A row with `{{items.…}}` repeats once per line item
- Modern built-in templates. Store documents print without prices by default; add `{{items.rate}}` in Excel if you want them
- Print / Save as PDF from the browser

**Demo Data**
- "Green Digitize" fabric factory: Raw Store 1 / 2, Production 1, Finished Store 1 / 2 / 3, Recycle, Scrap; cotton and polyester yarn, indigo dye, denim and shirting in rolls; BOMs with 12% and 15% scrap; own and hired transport; driver salaries; partners
- Demo is read-only (explore every screen and report). Remove it from Settings › Demo Data: the system is empty again and the setup wizard opens for your real company

**Backup**
- Automatic every N hours, keeping the last 3 copies in each place: Local folder, a second folder or USB, Google Drive and MEGA
- One-click Backup Now, and Restore from a list or from an uploaded .zip

---

## Benefits
- **One setup on every system:** Windows EXE, Linux .deb / .tar.gz and macOS .pkg. No MySQL, PostgreSQL or Python needed; the database is built in
- **Survives Windows crashes:** program and data live in `D:\GreenWarehouse`. Re-run the setup and work continues from the same data
- **Any device:** a modern tile interface on desktop, tablet and mobile. You can add it to the phone's home screen like an app
- **LAN + World Wide:** other PCs and mobiles connect over the local network. With the World Wide option, a secure https link through Cloudflare Tunnel (like ngrok) opens it from anywhere, with no router settings

---

## Installation

All setups are on the [Releases](https://github.com/greendigitize/green_warehouse_management/releases/latest) page. Each one has the runtime and Cloudflare Tunnel inside, so nothing else needs to be installed. Installing a newer version over an old one keeps all data.

### Windows
1. Download **`GreenWarehouse-Setup-x.y.z.exe`**
2. Run it as Administrator and keep the folder `D:\GreenWarehouse`
3. Click **Finish**. The browser opens at `http://localhost:8090`

Requirements: Windows 10 / 11 / Server 2016 or newer, 64-bit.

### Linux (Ubuntu, Debian, Linux Mint, Fedora, Rocky…)

Debian / Ubuntu family, with the `.deb` (`amd64` for normal PCs and servers, `arm64` for ARM servers and Raspberry Pi 4/5):
```bash
sudo apt install ./green-warehouse_x.y.z_amd64.deb
```
Any other distribution, with the `.tar.gz`:
```bash
tar -xzf GreenWarehouse-x.y.z-linux-x64.tar.gz
cd GreenWarehouse-x.y.z-linux-x64
sudo ./install.sh
```
It runs as the `green-warehouse` systemd service (starts at boot) and opens port 8090 in ufw / firewalld. The program is in `/opt/green-warehouse` and your data in `/var/lib/green-warehouse`.
Use `sudo systemctl restart green-warehouse` to restart it, and `sudo apt remove green-warehouse` to remove it; the data stays.

### macOS (Intel and Apple Silicon)
1. Download **`GreenWarehouse-x.y.z-macos-apple-silicon.pkg`** (M1 / M2 / M3 / M4) or **`…-macos-intel.pkg`**
2. The package is not signed by Apple, so **right-click › Open** the file (a normal double-click is blocked the first time). On newer macOS: System Settings › Privacy & Security › **Open Anyway**
3. Finish the installer. It starts by itself at every boot and the browser opens at `http://localhost:8090`

The program is in `/Applications/Green Warehouse` and your data in `/Library/Application Support/Green Warehouse`. To remove it, double-click `uninstall.command` in the program folder; the data stays.

### First login
Log in with **admin / admin** and change the password right away. Other PCs and mobiles open `http://<server-IP>:8090`; **Settings › Network: LAN + World Wide** shows the exact address.

The app shows a notice on the Overview page when a new version is released.

---

## Contact
**Green Digitize** — greendigitize@gmail.com
GitHub: [greendigitize](https://github.com/greendigitize)

Made with 💝 from Pakistan
