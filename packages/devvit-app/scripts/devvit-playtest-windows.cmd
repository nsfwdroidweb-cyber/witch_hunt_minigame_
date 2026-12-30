@echo off
setlocal
cd /d "%~dp0\.."

echo === Witch Hunt Devvit playtest (Windows) ===
echo This uploads to Reddit; play in the browser URL it prints.
echo Website test (no CMD): https://witchhunt.duckdns.org/
echo Full CMD steps: FRESH_START_WINDOWS.md in this folder
echo.
pushd "%~dp0\..\.."
echo --- git (expect branch cursor/witch-hunt-docs-4676) ---
git rev-parse --abbrev-ref HEAD
git log -1 --oneline
git rev-parse --short HEAD
popd
echo.

where node >nul 2>&1 || (echo ERROR: Node not on PATH. Install Node 22+.& pause& exit /b 1)
node -v

echo.
echo --- devvit whoami ---
call npx devvit whoami
if errorlevel 1 (
  echo ERROR: Not logged in. Run: npx devvit login
  pause
  exit /b 1
)

echo.
echo --- npm run build (look for [WH-DEBUG-BUILD] All checks passed) ---
call npm run build
if errorlevel 1 (
  echo ERROR: build/verify failed. Read [WH-DEBUG-BUILD] ERR lines above.
  pause
  exit /b 1
)

echo.
echo --- npm run dev (playtest on r/PlayWitchHuntOnline) ---
echo First time only: npm run register-app
echo Keep this window open. Open the playtest URL in Reddit when it appears.
call npm run dev
pause