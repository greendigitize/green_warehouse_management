#!/bin/sh
# removes the program; your data in /var/lib/green-warehouse is KEPT (delete it yourself only if you are sure)
[ "$(id -u)" = "0" ] || { echo "Run with sudo:  sudo /opt/green-warehouse/uninstall.sh"; exit 1; }
systemctl stop green-warehouse 2>/dev/null; systemctl disable green-warehouse 2>/dev/null
rm -f /etc/systemd/system/green-warehouse.service; systemctl daemon-reload
rm -rf /opt/green-warehouse
echo "Removed. Data kept in /var/lib/green-warehouse"
