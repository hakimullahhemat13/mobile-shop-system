@echo off
cd /d %~dp0
if not exist server\.env goto NOENV
echo Starting Mobile Shop backend on port 5001...
start "Mobile Shop Backend" cmd /k "cd /d %~dp0server && npm.cmd start"
echo Starting Mobile Shop frontend on port 5174...
start "Mobile Shop Frontend" cmd /k "cd /d %~dp0client && npm.cmd run dev"
timeout /t 4 >nul
start http://localhost:5174
echo.
echo Leave the two server windows open while you use the system.
exit /b 0
:NOENV
echo server\.env is missing. Run Setup-Mobile-Shop.bat first.
pause
exit /b 1
