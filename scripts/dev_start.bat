@echo off
chcp 65001 >nul
REM ============================================================
REM Trident Agent MVP - Windows one-click development startup
REM Launches: engine / api_server / frontend
REM ============================================================

cd /d "%~dp0.."

if not exist "backend\.env" (
    echo [ERROR] backend\.env not found
    echo.
    echo Please copy the template first:
    echo     copy .env.example backend\.env
    echo Then edit backend\.env and add at least OPENROUTER_API_KEY
    echo.
    pause
    exit /b 1
)

python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Please install Python 3.11+
    pause
    exit /b 1
)

npm --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm not found. Please install Node.js 18+
    pause
    exit /b 1
)

echo Starting Trident development stack...
echo   engine      - WebSocket ingest + AI worker + forward verification
echo   api_server  - FastAPI + SSE: http://127.0.0.1:8000
echo   frontend    - Next.js:      http://localhost:3000
echo.

start "Trident Engine" cmd /k "cd /d %CD%\backend\src_python && set PYTHONIOENCODING=utf-8 && python start_engine.py"
start "Trident API" cmd /k "cd /d %CD%\backend\src_python && set PYTHONIOENCODING=utf-8 && uvicorn api_server:app --host 127.0.0.1 --port 8000"
start "Trident Frontend" cmd /k "cd /d %CD%\frontend && npm run dev"

echo All processes started. Close this window when finished.
pause
