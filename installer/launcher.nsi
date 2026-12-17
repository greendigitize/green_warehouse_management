; Green Warehouse Management launcher - starts server (if stopped) and opens the browser
Unicode true
Name "Green Warehouse Management"
OutFile "dist\GreenWarehouse.exe"
Icon "green.ico"
RequestExecutionLevel user
SilentInstall silent
!ifndef VER
  !define VER "1.4.0"
!endif
VIProductVersion "${VER}.0"
VIAddVersionKey "ProductName" "Green Warehouse Management"
VIAddVersionKey "CompanyName" "Green Digitize"
VIAddVersionKey "FileDescription" "Green Warehouse Management Launcher"
VIAddVersionKey "FileVersion" "${VER}"
VIAddVersionKey "LegalCopyright" "Green Digitize"

Section
  nsExec::Exec 'schtasks /Run /TN "GreenWarehouse Server"'
  Pop $0
  Sleep 1200
  IfFileExists "$EXEDIR\data\open.url" 0 +3
    ExecShell "open" "$EXEDIR\data\open.url"
    Goto done
  ExecShell "open" "http://localhost:8090/"
  done:
SectionEnd
