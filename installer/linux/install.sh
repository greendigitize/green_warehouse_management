#!/bin/sh
# Green Warehouse Management - Linux installer (tar.gz).  Run:  sudo ./install.sh
# Installs to /opt/green-warehouse, data in /var/lib/green-warehouse (kept on reinstall), starts as a systemd service.
set -e
[ "$(id -u)" = "0" ] || { echo "Run with sudo:  sudo ./install.sh"; exit 1; }
HERE=$(cd "$(dirname "$0")" && pwd)
[ -d /run/systemd/system ] || echo "Note: systemd not found - the app will be installed but not started automatically."
systemctl stop green-warehouse 2>/dev/null || true
mkdir -p /opt/green-warehouse
rm -rf /opt/green-warehouse/app /opt/green-warehouse/node /opt/green-warehouse/bin
cp -R "$HERE/app" "$HERE/node" "$HERE/bin" /opt/green-warehouse/
cp "$HERE/green-warehouse.service" "$HERE/uninstall.sh" "$HERE/README.txt" /opt/green-warehouse/ 2>/dev/null || true
chmod 755 /opt/green-warehouse/uninstall.sh 2>/dev/null || true
sh "$HERE/postinst" configure
