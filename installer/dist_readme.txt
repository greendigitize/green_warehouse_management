GREEN WAREHOUSE MANAGEMENT  -  Inventory + Manufacturing + Fleet
==================================================================
Green Digitize  |  greendigitize@gmail.com  |  Made with love from Pakistan

OPEN
  On this PC ............ double-click "Green Warehouse" on the Desktop  (http://localhost:8090)
  Other PC / mobile ..... http://THIS-PC-IP:8090   (Settings > LAN / Mobile Access shows the exact address)
  First login ........... admin / admin   -> change it: user menu > Change Password

FOLDERS (everything is inside this folder)
  app\      program (replaced on every upgrade)
  node\     built-in runtime (GreenWarehouse-Server.exe)
  data\     YOUR DATA: green.db database, files\ (bill images), templates\ (Excel print templates),
            backups\, logs\server.log, config.json (port)

WINDOWS CRASHED / NEW WINDOWS?
  Keep drive D:. After installing Windows again, run  D:\GreenWarehouse\GreenWarehouse-Setup.exe
  -> it detects the old data and starts exactly where you stopped (upgrade / repair mode).

UPGRADE
  Run the new GreenWarehouse-Setup-x.y.z.exe and keep the same folder. Data is never touched.

BACKUP
  Settings > Backup: every N hours, keeps the last 3 copies in Local folder, 2nd folder/USB,
  Google Drive and MEGA. "Backup Now" and "Restore" are on the same page.

CHANGE PORT
  Edit data\config.json  {"port": 8090}  then restart the PC (or Task Scheduler > "GreenWarehouse Server" > End + Run).
  Also allow the new port in Windows Firewall.
