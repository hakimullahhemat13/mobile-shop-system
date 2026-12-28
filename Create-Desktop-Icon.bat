@echo off
cd /d %~dp0
echo Creating Mobile Shop desktop icon...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $desktop = [Environment]::GetFolderPath('Desktop'); $link = $ws.CreateShortcut((Join-Path $desktop 'Mobile Shop.lnk')); $link.TargetPath = Join-Path '%~dp0' 'Start-Mobile-Shop.bat'; $link.WorkingDirectory = '%~dp0'; $link.IconLocation = Join-Path '%~dp0' 'mobile-shop-icon.ico'; $link.Description = 'Hemat Mobile Shop System'; $link.Save()"
if errorlevel 1 goto FAILED
echo.
echo Done. The "Mobile Shop" icon is now on your Desktop.
echo Double-click it to start the system.
pause
exit /b 0
:FAILED
echo Could not create the desktop icon.
pause
exit /b 1
