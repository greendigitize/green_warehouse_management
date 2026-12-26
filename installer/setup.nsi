; Green Warehouse - one click Windows setup (Manufacturing + Inventory + Fleet)
; Re-running this setup on the same folder = UPGRADE / REPAIR (data folder is never touched)
Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "x64.nsh"

!define APP "Green Warehouse Management"
!ifndef VER
  !define VER "1.4.0"
!endif
!define TASK "GreenWarehouse Server"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\GreenWarehouse"

Name "${APP} ${VER}"
OutFile "out\GreenWarehouse-Setup-${VER}.exe"
InstallDir "D:\GreenWarehouse"
RequestExecutionLevel admin
BrandingText "Green Digitize  -  Made with love from Pakistan"
SetCompressor /SOLID lzma
ShowInstDetails show

VIProductVersion "${VER}.0"
VIAddVersionKey "ProductName" "${APP}"
VIAddVersionKey "CompanyName" "Green Digitize"
VIAddVersionKey "FileDescription" "${APP} Setup"
VIAddVersionKey "FileVersion" "${VER}"
VIAddVersionKey "LegalCopyright" "Green Digitize"

!define MUI_ICON "green.ico"
!define MUI_UNICON "green.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Welcome to ${APP} ${VER}"
!define MUI_WELCOMEPAGE_TEXT "Manufacturing + Inventory + Fleet for your company.$\r$\n$\r$\n- Built-in database (no MySQL / PostgreSQL install needed)$\r$\n- Works in any web browser: PC, tablet, mobile$\r$\n- Auto backup to Local / USB / Google Drive / MEGA$\r$\n$\r$\nInstall on drive D: (recommended). If Windows is re-installed later, just run this setup again on the same folder: all your data is kept and the software starts again (upgrade / repair).$\r$\n$\r$\nFirst login:  admin / admin  (change it after login)"
!define MUI_FINISHPAGE_RUN "$INSTDIR\GreenWarehouse.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Open Green Warehouse now"
!define MUI_FINISHPAGE_TEXT "Green Warehouse is installed and running in the background (starts automatically with Windows).$\r$\n$\r$\nOpen on this PC:  http://localhost:8090$\r$\nOther PCs / mobiles:  http://THIS-PC-IP:8090$\r$\n$\r$\nLogin: admin / admin"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Green Warehouse needs 64-bit Windows 10 / 11 / Server 2016 or newer."
    Abort
  ${EndIf}
  SetRegView 64
  ; when the setup is run from inside an existing install folder (repair after Windows crash) use that folder
  ${If} ${FileExists} "$EXEDIR\app\server.js"
    StrCpy $INSTDIR "$EXEDIR"
  ${ElseIf} ${FileExists} "D:\GreenWarehouse\data\green.db"
    StrCpy $INSTDIR "D:\GreenWarehouse"
  ${ElseIfNot} ${FileExists} "D:\*.*"
    StrCpy $INSTDIR "C:\GreenWarehouse"
  ${EndIf}
FunctionEnd

Function WriteTaskXml
  ; Windows scheduled task (runs as SYSTEM at boot, no time limit, hidden)
  FileOpen $0 "$INSTDIR\data\task.xml" w
  FileWriteWord $0 0xFEFF
  FileWriteUTF16LE $0 '<?xml version="1.0" encoding="UTF-16"?>$\r$\n'
  FileWriteUTF16LE $0 '<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">$\r$\n'
  FileWriteUTF16LE $0 '<RegistrationInfo><Author>Green Digitize</Author><Description>Green Warehouse web server</Description></RegistrationInfo>$\r$\n'
  FileWriteUTF16LE $0 '<Triggers><BootTrigger><Enabled>true</Enabled></BootTrigger></Triggers>$\r$\n'
  FileWriteUTF16LE $0 '<Principals><Principal id="Author"><UserId>S-1-5-18</UserId><RunLevel>HighestAvailable</RunLevel></Principal></Principals>$\r$\n'
  FileWriteUTF16LE $0 '<Settings><MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy><DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries><StopIfGoingOnBatteries>false</StopIfGoingOnBatteries><AllowHardTerminate>true</AllowHardTerminate><StartWhenAvailable>true</StartWhenAvailable><RunOnlyIfNetworkAvailable>false</RunOnlyIfNetworkAvailable><IdleSettings><StopOnIdleEnd>false</StopOnIdleEnd><RestartOnIdle>false</RestartOnIdle></IdleSettings><AllowStartOnDemand>true</AllowStartOnDemand><Enabled>true</Enabled><Hidden>false</Hidden><RunOnlyIfIdle>false</RunOnlyIfIdle><WakeToRun>false</WakeToRun><ExecutionTimeLimit>PT0S</ExecutionTimeLimit><Priority>5</Priority><RestartOnFailure><Interval>PT1M</Interval><Count>999</Count></RestartOnFailure></Settings>$\r$\n'
  FileWriteUTF16LE $0 '<Actions Context="Author"><Exec><Command>$INSTDIR\node\GreenWarehouse-Server.exe</Command><Arguments>--no-warnings "$INSTDIR\app\run.js"</Arguments><WorkingDirectory>$INSTDIR\app</WorkingDirectory></Exec></Actions>$\r$\n'
  FileWriteUTF16LE $0 '</Task>$\r$\n'
  FileClose $0
FunctionEnd

Section "Install"
  SetRegView 64
  SetShellVarContext all

  DetailPrint "Stopping old Green Warehouse server (if running)..."
  nsExec::ExecToLog 'schtasks /End /TN "${TASK}"'
  nsExec::ExecToLog 'taskkill /F /T /IM GreenWarehouse-Server.exe'
  Sleep 1500

  ; ---- migrate test installs of the old name (D:\GreenERP) ----
  ${If} ${FileExists} "D:\GreenERP\data\green.db"
  ${AndIfNot} ${FileExists} "$INSTDIR\data\green.db"
    DetailPrint "Moving data from old test install D:\GreenERP ..."
    nsExec::ExecToLog 'schtasks /End /TN "GreenERP Server"'
    nsExec::ExecToLog 'schtasks /Delete /F /TN "GreenERP Server"'
    nsExec::ExecToLog 'taskkill /F /T /IM GreenERP-Server.exe'
    nsExec::ExecToLog 'netsh advfirewall firewall delete rule name="Green ERP"'
    Sleep 1500
    CreateDirectory "$INSTDIR\data"
    CopyFiles /SILENT "D:\GreenERP\data\*.*" "$INSTDIR\data"
    Delete "$DESKTOP\Green ERP.lnk"
    RMDir /r "$SMPROGRAMS\Green ERP"
    DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\GreenERP"
    Rename "D:\GreenERP" "D:\GreenERP_old_test"
    DetailPrint "Old folder renamed to D:\GreenERP_old_test (you can delete it)."
  ${EndIf}

  ${If} ${FileExists} "$INSTDIR\data\green.db"
    DetailPrint "Existing data found in $INSTDIR\data  -> UPGRADE mode, data is kept."
  ${EndIf}

  ; replace program files only (never the data folder)
  RMDir /r "$INSTDIR\app"
  RMDir /r "$INSTDIR\node"
  RMDir /r "$INSTDIR\bin"
  SetOutPath "$INSTDIR\app"
  File /r "dist\app\*.*"
  SetOutPath "$INSTDIR\node"
  File "dist\node\GreenWarehouse-Server.exe"
  !if /FileExists "dist\bin\cloudflared.exe"
    SetOutPath "$INSTDIR\bin"
    File "dist\bin\cloudflared.exe"
  !endif
  SetOutPath "$INSTDIR"
  File "dist\GreenWarehouse.exe"
  File "green.ico"
  File "dist\README.txt"
  CreateDirectory "$INSTDIR\data"
  CreateDirectory "$INSTDIR\data\backups"

  ; keep a copy of this setup inside the folder (repair after Windows crash)
  ${If} "$EXEPATH" != "$INSTDIR\GreenWarehouse-Setup.exe"
    CopyFiles /SILENT "$EXEPATH" "$INSTDIR\GreenWarehouse-Setup.exe"
  ${EndIf}

  DetailPrint "Registering background service (scheduled task)..."
  Call WriteTaskXml
  nsExec::ExecToLog 'schtasks /Delete /F /TN "${TASK}"'
  nsExec::ExecToLog 'schtasks /Create /F /TN "${TASK}" /XML "$INSTDIR\data\task.xml"'
  Pop $0
  ${If} $0 != 0
    DetailPrint "XML task failed ($0), using simple task..."
    nsExec::ExecToLog 'schtasks /Create /F /TN "${TASK}" /SC ONSTART /RU SYSTEM /RL HIGHEST /TR "\"$INSTDIR\node\GreenWarehouse-Server.exe\" --no-warnings \"$INSTDIR\app\run.js\""'
  ${EndIf}

  DetailPrint "Opening firewall port 8090 for LAN / mobile access..."
  nsExec::ExecToLog 'netsh advfirewall firewall delete rule name="Green Warehouse"'
  nsExec::ExecToLog 'netsh advfirewall firewall add rule name="Green Warehouse" dir=in action=allow protocol=TCP localport=8090 profile=any'

  DetailPrint "Starting Green Warehouse..."
  nsExec::ExecToLog 'schtasks /Run /TN "${TASK}"'

  ; shortcuts
  CreateShortCut "$DESKTOP\Green Warehouse.lnk" "$INSTDIR\GreenWarehouse.exe" "" "$INSTDIR\green.ico"
  CreateDirectory "$SMPROGRAMS\Green Warehouse"
  CreateShortCut "$SMPROGRAMS\Green Warehouse\Green Warehouse.lnk" "$INSTDIR\GreenWarehouse.exe" "" "$INSTDIR\green.ico"
  CreateShortCut "$SMPROGRAMS\Green Warehouse\Data Folder.lnk" "$INSTDIR\data"
  CreateShortCut "$SMPROGRAMS\Green Warehouse\Repair - Upgrade.lnk" "$INSTDIR\GreenWarehouse-Setup.exe"
  CreateShortCut "$SMPROGRAMS\Green Warehouse\Uninstall.lnk" "$INSTDIR\Uninstall.exe"

  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKLM "${UNKEY}" "DisplayName" "${APP}"
  WriteRegStr HKLM "${UNKEY}" "DisplayVersion" "${VER}"
  WriteRegStr HKLM "${UNKEY}" "Publisher" "Green Digitize"
  WriteRegStr HKLM "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKLM "${UNKEY}" "DisplayIcon" "$INSTDIR\green.ico"
  WriteRegStr HKLM "${UNKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKLM "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKLM "${UNKEY}" "NoRepair" 1
  Sleep 2500
SectionEnd

Section "Uninstall"
  SetRegView 64
  SetShellVarContext all
  nsExec::ExecToLog 'schtasks /End /TN "${TASK}"'
  nsExec::ExecToLog 'schtasks /Delete /F /TN "${TASK}"'
  nsExec::ExecToLog 'taskkill /F /T /IM GreenWarehouse-Server.exe'
  nsExec::ExecToLog 'netsh advfirewall firewall delete rule name="Green Warehouse"'
  Sleep 1000
  Delete "$DESKTOP\Green Warehouse.lnk"
  RMDir /r "$SMPROGRAMS\Green Warehouse"
  RMDir /r "$INSTDIR\app"
  RMDir /r "$INSTDIR\node"
  RMDir /r "$INSTDIR\bin"
  nsExec::ExecToLog 'taskkill /F /IM cloudflared.exe'
  Delete "$INSTDIR\GreenWarehouse.exe"
  Delete "$INSTDIR\green.ico"
  Delete "$INSTDIR\README.txt"
  Delete "$INSTDIR\GreenWarehouse-Setup.exe"
  Delete "$INSTDIR\Uninstall.exe"
  MessageBox MB_YESNO|MB_ICONEXCLAMATION|MB_DEFBUTTON2 "Also DELETE all data (database, bill images, backups) in $INSTDIR\data ?$\r$\n$\r$\nChoose NO to keep your data (recommended)." IDNO keep
    RMDir /r "$INSTDIR\data"
  keep:
  RMDir "$INSTDIR"
  DeleteRegKey HKLM "${UNKEY}"
SectionEnd
