# Trident Agent MVP - Windows one-click repair & start
# Usage: right-click -> "Run with PowerShell", or in PowerShell:
#   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser -Force
#   .\scripts\repair_and_start.ps1

Set-Location $PSScriptRoot\..
$root = Get-Location

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "Trident Agent MVP - Repair and Start" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

if (-not (Test-Path "backend\.env")) {
    Write-Host "[ERROR] backend\.env not found." -ForegroundColor Red
    Write-Host "Please copy .env.example to backend\.env and set OPENROUTER_API_KEY." -ForegroundColor Yellow
    exit 1
}

# 1. Kill stale processes
Write-Host "[1/7] Stopping stale python / node processes..." -ForegroundColor Cyan
Get-CimInstance Win32_Process |
    Where-Object { $_.Name -in @('python.exe','node.exe') -and
                   ($_.CommandLine -match 'Trident_Agent_MVP|start_engine|uvicorn|next') } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Seconds 2

# 2. Pull latest main
Write-Host "[2/7] Pulling latest main..." -ForegroundColor Cyan
git checkout main
git pull origin main
if ($LASTEXITCODE -ne 0) {
    Write-Host "[WARN] git pull failed; continuing with current code." -ForegroundColor Yellow
}

# 3. Init DB
Write-Host "[3/7] Initializing database..." -ForegroundColor Cyan
python backend/init_db.py
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] init_db.py failed." -ForegroundColor Red
    exit 1
}

# 4. Clean and reinstall frontend
Write-Host "[4/7] Cleaning frontend dependencies..." -ForegroundColor Cyan
Remove-Item -Recurse -Force -Path "$root\frontend\node_modules",
                                  "$root\frontend\package-lock.json",
                                  "$root\frontend\.next" -ErrorAction SilentlyContinue

Write-Host "[5/7] Installing frontend dependencies..." -ForegroundColor Cyan
Push-Location "$root\frontend"
Start-Process -FilePath "npm" -ArgumentList "install" -Wait -NoNewWindow
if ($LASTEXITCODE -ne 0) {
    Pop-Location
    Write-Host "[ERROR] npm install failed." -ForegroundColor Red
    exit 1
}
Pop-Location

Write-Host "[6/7] Building frontend (verifies Tailwind/Next.js)..." -ForegroundColor Cyan
Push-Location "$root\frontend"
Start-Process -FilePath "npm" -ArgumentList "run","build" -Wait -NoNewWindow
if ($LASTEXITCODE -ne 0) {
    Pop-Location
    Write-Host "[ERROR] npm run build failed." -ForegroundColor Red
    exit 1
}
Pop-Location

# 5. Start services
Write-Host "[7/7] Starting engine, API and frontend..." -ForegroundColor Cyan
$env:PYTHONIOENCODING = 'utf-8'
$env:PYTHONUNBUFFERED = '1'

Start-Process -FilePath "python" -ArgumentList "-u","start_engine.py" `
    -WorkingDirectory "$root\backend\src_python" `
    -RedirectStandardOutput "$root\engine.log" `
    -RedirectStandardError "$root\engine.err" `
    -WindowStyle Hidden

Start-Process -FilePath "python" -ArgumentList "-m","uvicorn","api_server:app","--host","127.0.0.1","--port","8000" `
    -WorkingDirectory "$root\backend\src_python" `
    -RedirectStandardOutput "$root\api.log" `
    -RedirectStandardError "$root\api.err" `
    -WindowStyle Hidden

Start-Process -FilePath "node" -ArgumentList "node_modules/next/dist/bin/next","dev","--hostname","0.0.0.0" `
    -WorkingDirectory "$root\frontend" `
    -RedirectStandardOutput "$root\frontend.log" `
    -RedirectStandardError "$root\frontend.err" `
    -WindowStyle Hidden

# 6. Wait and verify
Write-Host "Waiting for services to start..." -ForegroundColor Cyan
$retries = 0
$engineOk = $false
$apiOk = $false
$frontOk = $false

while ($retries -lt 30 -and (-not ($engineOk -and $apiOk -and $frontOk))) {
    Start-Sleep -Seconds 2
    $retries++

    if (-not $engineOk) {
        if (Select-String -Path "$root\engine.log" -Pattern 'Webhook server listening' -ErrorAction SilentlyContinue) {
            Write-Host "  Engine listening on 127.0.0.1:9000" -ForegroundColor Green
            $engineOk = $true
        }
    }

    if (-not $apiOk) {
        try {
            $resp = Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/health" -UseBasicParsing -ErrorAction SilentlyContinue
            if ($resp.StatusCode -eq 200) {
                Write-Host "  API healthy at http://127.0.0.1:8000/api/health" -ForegroundColor Green
                $apiOk = $true
            }
        } catch {}
    }

    if (-not $frontOk) {
        try {
            $resp = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -ErrorAction SilentlyContinue
            if ($resp.StatusCode -eq 200) {
                Write-Host "  Frontend ready at http://localhost:3000" -ForegroundColor Green
                $frontOk = $true
            }
        } catch {}
    }
}

Write-Host "================================================" -ForegroundColor Cyan
if ($engineOk -and $apiOk -and $frontOk) {
    Write-Host "All services started successfully." -ForegroundColor Green
    Write-Host "  Engine:   127.0.0.1:9000"
    Write-Host "  API:      http://127.0.0.1:8000/api/health"
    Write-Host "  Frontend: http://localhost:3000"
    Write-Host "Logs: engine.log, api.log, frontend.log in $root"
    # Open Chrome if available
    $chrome = (Get-ItemProperty 'HKLM:\Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe' -ErrorAction SilentlyContinue).'(default)'
    if (-not $chrome) { $chrome = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe' -ErrorAction SilentlyContinue).'(default)' }
    if ($chrome) { Start-Process $chrome "http://localhost:3000" }
} else {
    Write-Host "Some services did not start in time." -ForegroundColor Red
    Write-Host "  Engine: $engineOk, API: $apiOk, Frontend: $frontOk"
    Write-Host "Check engine.log, api.log, frontend.log"
}
