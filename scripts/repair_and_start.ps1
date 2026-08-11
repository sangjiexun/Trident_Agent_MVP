Set-Location (Join-Path $PSScriptRoot '..')
$root = Get-Location

Write-Host 'Trident Agent MVP - Repair and Start' -ForegroundColor Cyan
if (-not (Test-Path '.env')) {
  Write-Host '[WARN] .env not found; copying the template.' -ForegroundColor Yellow
  Copy-Item '.env.example' '.env'
  Write-Host '[WARN] Edit .env before enabling upstream credentials.' -ForegroundColor Yellow
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js 20 is required.' }
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) { throw 'npm is required.' }

Write-Host '[1/3] Installing locked dependencies...' -ForegroundColor Cyan
npm ci
if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }

Write-Host '[2/3] Checking the Nuxt application...' -ForegroundColor Cyan
npm run typecheck
if ($LASTEXITCODE -ne 0) { throw 'typecheck failed.' }
npm run lint
if ($LASTEXITCODE -ne 0) { throw 'lint failed.' }

Write-Host '[3/3] Starting the single Nuxt/Nitro process...' -ForegroundColor Cyan
Write-Host 'http://127.0.0.1:3000' -ForegroundColor Green
npm run dev -- --host 127.0.0.1 --port 3000
