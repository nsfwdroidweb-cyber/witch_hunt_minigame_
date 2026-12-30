@echo off
REM One-time Reddit app registration (build dist/client entrypoints, then devvit init --force).
cd /d "%~dp0\.."
call npm run register-app