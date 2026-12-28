@echo off
cd /d %~dp0
echo Hemat Mobile Shop System - Setup
echo.
where node >nul 2>nul
if errorlevel 1 goto NONODE
echo Installing server packages...
cd server
call npm.cmd install
if errorlevel 1 goto FAILED
cd ..
echo Installing client packages...
cd client
call npm.cmd install
if errorlevel 1 goto FAILED
cd ..
if exist server\.env goto ENVEXISTS
copy server\.env.example server\.env >nul
echo server\.env was created from the example.
goto ENVCHECK
:ENVEXISTS
echo server\.env already exists and was not changed.
:ENVCHECK
echo.
echo IMPORTANT: open server\.env and set DB_PASSWORD to your MySQL password.
echo Also set JWT_SECRET to a long random text.
echo Then run Start-Mobile-Shop.bat
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $desktop = [Environment]::GetFolderPath('Desktop'); $link = $ws.CreateShortcut((Join-Path $desktop 'Mobile Shop.lnk')); $link.TargetPath = Join-Path '%~dp0' 'Start-Mobile-Shop.bat'; $link.WorkingDirectory = '%~dp0'; $link.IconLocation = Join-Path '%~dp0' 'mobile-shop-icon.ico'; $link.Description = 'Hemat Mobile Shop System'; $link.Save()"
echo Desktop icon "Mobile Shop" created.
echo.
pause
exit /b 0
:NONODE
echo Node.js was not found. Install Node.js LTS first.
pause
exit /b 1
:FAILED
echo Package installation failed. Check the messages above.
pause
exit /b 1
