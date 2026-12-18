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

**Inventory**
- Items with a base unit plus unlimited packages: 1kg, 5kg, 10kg, 20kg, 25kg bags, Drum, Pallet, Carton…
- Multi-warehouse: Warehouse1, Warehouse2, Production, Finished Warehouse1, Finished Warehouse2 (add more)
- Optional package-level tracking (5kg bags, drums and pallets kept as separate stock)
- Stock transfers, opening stock, stock count corrections, negative-stock protection
- Live "Available" stock shown on every row while entering

**Receiving (Stock In)**
- Goods Receipt (GRN): raw material from vendor straight into Warehouse1 / Warehouse2, with bill image

**Manufacturing**
- Recipes (BOM): RM1 + RM2 + RM3 → Finished product
- Scrap as a fixed quantity or a percentage (for example 12%). Scrap goes to the Recycle warehouse and returns into the next BOM as recycled raw material. Scrap bought from outside is received into the same warehouse
- Moving-average costing, so each finished batch carries its real cost after scrap
- Production Orders consume raw material from several warehouses and put finished goods into the finished warehouses in any package mix
- Input / output / yield report

**Delivery**
- Delivery Orders from Finished Warehouse1 / 2 to customers via Fleet1, Fleet2… with driver, route, odometer, freight income, delivery status and proof-of-delivery photo

**Fleet**
- Vehicles with registration and insurance expiry dates
- Partnership: two or more shareholders per vehicle, each with an equity %
- Partner capital and withdrawals, as a fixed amount or as a % of the partner's profit share for a period
- Fleet expenses: fuel, engine oil, gear oil, grease, oil / air / fuel filters, tyres, meter, battery, workshop, toll and more, each with a bill number, a bill photo (camera on mobile) and an odometer reading
- Approval workflow: driver enters → manager approves
- Driver reimbursement: expenses paid by the driver become payable, and are settled with Driver Reimbursement
- Service-due alerts by KM (oil change and filter intervals)

**Reports** (Summary, Item, Warehouse, Production, Driver, Fleet), with Excel export and print / PDF
- Trial Balance (all business in debit / credit) and Profit & Loss Summary, also shown as a chart on the dashboard
- Stock Balance in single unit or multi-unit (packages breakdown)
- Stock Ledger, Item Movement Summary, Re-order Alert
- Warehouse Summary and Warehouse Transactions
- Deliveries by Driver / Fleet / Customer / Item
- Fleet Expenses by Fleet / Type / Driver / Month, with a chart
- Fleet Profit & Loss with cost per KM
- Partner Equity & Withdrawals
- Driver Reimbursement Statement

**Modules On / Off**
- A Prices & Stock Value switch: turn it off for a quantities-only store keeper mode (fleet amounts always stay)
- The admin chooses what the company uses: Inventory only, Manufacturing + Inventory, Fleet only, or everything. Modules that are switched off disappear everywhere, and their data is kept

**Security**
- Users, Roles and per-document permissions: Read, Create, Edit, Submit/Approve, Cancel, Delete
- "Only own records" option, for example for drivers
- Restrict users to selected warehouses
- Audit log of every create, update, approve, cancel and delete
- Forgotten password: on the login page press Shift + Ctrl + Alt and type 8187, then enter the Recovery Key (saved on the server drive)
- On password change, choose to log out other devices, yourself, or all users
- Reset Data (transactions only, or everything) with an automatic backup first

**Printing**
- Every printable document uses an **Excel (.xlsx) template**. Download it, design it in Excel (logo, colours, fonts, borders, merged cells) and upload it again
- Placeholders such as `{{customer}}`, `{{company.logo}}` and `{{items.item}}`. A row with `{{items.…}}` repeats once per line item
- Modern built-in templates. Store documents print without prices by default; add `{{items.rate}}` in Excel if you want them
- Print / Save as PDF from the browser

**Demo Data**
- One-click sample company (items, recipes with 12% scrap, fleets, partners, deliveries, expenses) for training. Remove it again from Settings, and the company is clean and new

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
