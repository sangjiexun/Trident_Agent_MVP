@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0.."

if not exist ".env" (
  echo [WARN] .env not found. Copy .env.example to .env before enabling upstreams.
)
node --version >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js 20 is required.
  pause
  exit /b 1
)
npm --version >nul 2>&1
if errorlevel 1 (
  echo [ERROR] npm is required.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies...
  call npm ci
  if errorlevel 1 exit /b 1
)

echo Starting the single Nuxt/Nitro process at http://127.0.0.1:3000
call npm run dev -- --host 127.0.0.1 --port 3000
