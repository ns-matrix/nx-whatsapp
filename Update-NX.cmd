@echo off
setlocal
title NX Agent Desktop - upgrade
set "ROOT=%USERPROFILE%\Downloads\NX-Agent-Desktop"
if not exist "%ROOT%\frontend\src\App.tsx" (
  echo Your NX project was not found in Downloads. See README.md for a custom path.
  pause
  exit /b 1
)
echo Close NX Agent Desktop before continuing. Your project is %ROOT%
pause
cd /d "%~dp0" || exit /b 1
node test.cjs || goto failed
node test-desktop.cjs || goto failed
node test-v4.cjs || goto failed
node test-provider.cjs || goto failed
cd /d "%ROOT%" || goto failed
node "%~dp0install.cjs" || goto failed
call npm start
if errorlevel 1 goto failed
exit /b 0
:failed
echo Update or startup failed. Please keep the error output above.
pause
exit /b 1
