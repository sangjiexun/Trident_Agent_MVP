$ErrorActionPreference = 'Stop'

$port = 3137
$root = Split-Path -Parent $PSScriptRoot
$tmp = Join-Path ([IO.Path]::GetTempPath()) ("trident-sse-smoke-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tmp | Out-Null
$stdout = Join-Path $tmp 'stdout.log'
$stderr = Join-Path $tmp 'stderr.log'
$db = Join-Path $tmp 'engine.db'

$env:TRIDENT_ENGINE_ENABLED = 'true'
$env:TRIDENT_DB_PATH = $db
$env:NUXT_IGNORE_LOCK = '1'
$server = Start-Process -FilePath 'npm.cmd' -ArgumentList "run", "dev", "--", "--host", "127.0.0.1", "--port", $port -WorkingDirectory $root -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru
$sse = @()
try {
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Milliseconds 500
    try {
      $health = Invoke-RestMethod "http://127.0.0.1:$port/api/health"
      if ($health.engine.running) { break }
    } catch { }
  }
  if (-not $health.engine.running) { throw 'Engine did not start within 15 seconds' }

  for ($i = 0; $i -lt 5; $i++) {
    $out = Join-Path $tmp "sse-$i.log"
    $sse += Start-Process -FilePath 'curl.exe' -ArgumentList '-N', "http://127.0.0.1:$port/api/events/stream" -RedirectStandardOutput $out -NoNewWindow -PassThru
  }
  Start-Sleep -Seconds 10
} finally {
  foreach ($process in $sse) {
    if (-not $process.HasExited) { Stop-Process -Id $process.Id -Force }
  }
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force }
}

$warning = Select-String -Path $stderr -Pattern 'MaxListenersExceededWarning'
if ($warning) {
  Write-Error ($warning | Out-String)
  exit 1
}
Write-Output "SSE listener smoke passed; logs: $tmp"
