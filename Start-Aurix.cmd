@echo off
setlocal
pushd "%~dp0" || goto folderError
if not exist "package.json" goto folderError
where node.exe >nul 2>nul || goto nodeError
where npm.cmd >nul 2>nul || goto nodeError
if exist "node_modules\.bin\next.cmd" if exist "node_modules\next\package.json" goto launch
echo Installing Aurix dependencies. Please keep this window open.
call npm.cmd install --include=dev --package-lock=true --no-audit --no-fund
if errorlevel 1 goto installError
if not exist "node_modules\.bin\next.cmd" goto installError
:launch
echo Opening http://localhost:3000
start "" /b powershell.exe -NoProfile -Command "for ($i=0;$i -lt 60;$i++){try{if((Invoke-WebRequest -UseBasicParsing http://localhost:3000 -TimeoutSec 2).StatusCode -eq 200){Start-Process http://localhost:3000;break}}catch{};Start-Sleep 1}"
call npm.cmd run dev -- --hostname localhost --port 3000
pause

exit /b
:folderError
echo Extract the entire ZIP with Extract All, then run Start-Aurix.cmd beside package.json.
goto failed
:nodeError
echo Install Node.js 24 with npm and reopen this file.
goto failed
:installError
echo Installation failed. Check the first npm error above.
:failed
pause
exit /b 1
