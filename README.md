# Green Warehouse Management

**Inventory · Receiving · Manufacturing · Delivery · Fleet**, in one free Windows software that works in any browser.

<p align="center">
  <a href="https://github.com/greendigitize/green_warehouse_management/releases/latest"><b>⬇ Download the latest Setup (Windows)</b></a>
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
It installs with **one click on Windows**, keeps everything in one folder on drive **D:**, and runs in **any web browser** on PCs, tablets and mobiles across your LAN or the internet.

---

## Features

**First-run setup (like ERPNext)**
- On a fresh install the setup wizard asks: set up my company (single company, currency, modules, warehouses — nothing else is added) or explore with demo data
- Re-installing or upgrading on existing data skips the wizard and simply continues with your data

**Dashboard (follows the module level, like Odoo)**
- Level 1: Stock In vs Stock Out chart; cards for items in stock, finished / raw stock, re-order alerts, transfers
- Level 2: Received vs Delivered chart + fleet expenses trend; cards for goods received, deliveries, fleet expenses, stock value
- Level 3: Received · Produced · Delivered chart; cards for production, deliveries, fleet expenses, finished stock
- Stock by Warehouse panel (value or quantity) and Recent Activity on every level; the Trial Balance stays in Reports

**Module levels**
- Level 1 · Inventory alone: only inventory records
- Level 2 · Receiving + Delivery + Fleet (they always work together)
- Level 3 · Manufacturing: start to end, turns on everything
- Prices & Stock Value is optional (store keeper mode). Fleet rent per round, salaries and expenses always stay
- Modules that are off disappear everywhere; their data is kept

**Inventory**
- Items with a base unit (kg, Meter…) plus unlimited packages: Bag 50kg, Cone 2kg, Drum, Roll 50m, Roll 100m, Bale 500m, Pallet…
- Multi-warehouse: raw stores, production, finished stores, Scrap / Recycle (any number)
- Optional package-level tracking (rolls, bags and drums kept as separate stock)
- Stock transfers (incl. Recycle back to Raw Store), opening stock, stock count corrections, negative-stock protection
- Live "Available" stock shown on every row while entering

**Receiving (Stock In)**
- Goods Receipt: which material was placed in which warehouse, with bill image
- Transport per round: Vendor Delivered, Own Fleet (vehicle, driver, odometer, trip charge) or Hired Vehicle (rent paid)

**Manufacturing**
- Recipes (BOM): batch output in the finished unit (e.g. 1000 Meter) from raw materials in kg
- Scrap as a % of raw input (e.g. 12% / 15%) or a fixed quantity. Expected finished output is reduced by the same share; scrap goes to the Scrap / Recycle warehouse
- From Scrap / Recycle: reuse in the next BOM, sell with a Delivery Order, or transfer back to a raw store at its book value
- Moving-average costing, so each finished batch carries its real cost after scrap
- Production report: raw input, scrap, expected vs finished, achieved %, cost per unit

**Delivery**
- Delivery Orders from any warehouse to customers with route, delivery status and proof-of-delivery photo
- Transport per round: Own Fleet (freight / rent received), Hired Vehicle (rent paid) or Customer Pickup

**Fleet**
- Own vehicles with registration and insurance expiry dates
- Hired (outside) vehicles master: every repeated hire of the same vehicle / transporter is tracked, rent goes to Hired Transport Rent
- Drivers with monthly salary; Driver Salary voucher per month (basic, allowances, deductions, net paid), charged to the vehicle
- Partnership: two or more shareholders per vehicle, each with an equity %
- Partner capital and withdrawals, as a fixed amount or as a % of the partner's profit share for a period
- Fleet expenses: fuel, oils, grease, filters, tyres, meter, battery, workshop, toll and more, each with a bill number, a bill photo (camera on mobile) and an odometer reading
- Approval workflow: driver enters → manager approves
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
- Driver Salary Register
- Partner Equity & Withdrawals
- Driver Reimbursement Statement
- Reports live only under the Reports menu (no duplicates inside modules)

**Security**
- Users, Roles and per-document permissions: Read, Create, Edit, Submit/Approve, Cancel, Delete
- Ready roles: Store Keeper (stock work, no cancel / delete), Store Manager, Production Manager, Dispatch, Fleet Manager, Accountant, Driver, Viewer
- Users can be added at every module level (Fleet on or off)
- "Only own records" option, for example for drivers
- Restrict users to selected warehouses
- Audit log of every create, update, approve, cancel and delete
- Forgotten password: on the login page press Shift + Ctrl + Alt and type 8187, then enter the Recovery Key. The key is in `data\recovery-key.txt` on the server drive and in Settings › Security & Recovery Key (only the admin sees it). Without the key the shortcut does nothing, so keep the key safe
- On password change, choose to log out other devices, yourself, or all users
- Reset Data (transactions only, or everything) with an automatic backup first

**Printing**
- Every printable document uses an **Excel (.xlsx) template**. Download it, design it in Excel (logo, colours, fonts, borders, merged cells) and upload it again
- Placeholders such as `{{customer}}`, `{{company.logo}}` and `{{items.item}}`. A row with `{{items.…}}` repeats once per line item
- Modern built-in templates. Store documents print without prices by default; add `{{items.rate}}` in Excel if you want them
- Print / Save as PDF from the browser

**Demo Data**
- "Green Digitize" fabric factory: Raw Store 1 / 2, Production 1, Finished Store 1 / 2 / 3, Scrap / Recycle; cotton and polyester yarn, indigo dye, denim and shirting in rolls; BOMs with 12% and 15% scrap; own and hired transport; driver salaries; partners
- Demo is read-only (explore every screen and report). Remove it from Settings › Demo Data: the system is empty again and the setup wizard opens for your real company

**Backup**
- Automatic every N hours, keeping the last 3 copies in each place: Local folder, a second folder or USB, Google Drive and MEGA
- One-click Backup Now, and Restore from a list or from an uploaded .zip

---

## Benefits
- **One EXE:** no MySQL, PostgreSQL, Python or internet download needed. The database is built in
- **Survives Windows crashes:** program and data live in `D:\GreenWarehouse`. Re-run the setup and work continues from the same data
- **Any device:** a modern tile interface on desktop, tablet and mobile. You can add it to the phone's home screen like an app
- **LAN + World Wide:** other PCs and mobiles connect over the local network. With the World Wide option, a secure https link through Cloudflare Tunnel (like ngrok) opens it from anywhere, with no router settings

---

## Installation

1. Download the latest **`GreenWarehouse-Setup-x.y.z.exe`** from [Releases](https://github.com/greendigitize/green_warehouse_management/releases/latest)
2. Run it as Administrator and keep the folder `D:\GreenWarehouse`
3. Click **Finish**. The browser opens at `http://localhost:8090`
4. Log in with **admin / admin** and change the password right away
5. Other PCs and mobiles can then open `http://<server-PC-IP>:8090`. **Settings › Network: LAN + World Wide** shows the exact address

**Requirements:** Windows 10 / 11 / Server 2016 or newer, 64-bit.

The app shows a notice on the Home page when a new version is released. Run the new setup on the same folder and all data stays.

---

## Contact
**Green Digitize** — greendigitize@gmail.com
GitHub: [greendigitize](https://github.com/greendigitize)

Made with 💝 from Pakistan
