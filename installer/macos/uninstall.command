#!/bin/sh
# double-click (or run with sudo) to remove Green Warehouse. Data in /Library/Application Support/Green Warehouse is KEPT.
sudo launchctl bootout system/com.greendigitize.warehouse 2>/dev/null || sudo launchctl unload /Library/LaunchDaemons/com.greendigitize.warehouse.plist 2>/dev/null
sudo rm -f /Library/LaunchDaemons/com.greendigitize.warehouse.plist
sudo rm -rf "/Applications/Green Warehouse"
sudo pkgutil --forget com.greendigitize.warehouse 2>/dev/null
echo "Removed. Data kept in /Library/Application Support/Green Warehouse"
