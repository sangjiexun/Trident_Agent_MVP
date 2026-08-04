---
name: Trident MVP local end-to-end testing
description: How to start the Trident Agent MVP backend engine, FastAPI, and Next.js frontend from a fresh state on Windows, verify health endpoints, and look for CSS parse / module errors.
---

## When to use

Use this skill when you need to validate local setup changes for the Trident Agent MVP repo on a Windows Devin box — e.g., after the engine entry script is renamed, Next.js/Tailwind is upgraded, or PostCSS config changes.

## Devin Secrets Needed

- `OPENROUTER_API_KEY` (must be present in `backend/.env`)

## Preconditions

- Python 3.12+ and Node 20+ are on `PATH`.
- `backend/.env` exists and is populated. A valid `OPENROUTER_API_KEY` is required for the engine to actually process news, but the stack can start and pass health checks without live data.

## Fresh start checklist

1. Stop any running processes to free ports `9000`, `8000`, `3000`:
   ```powershell
   Get-CimInstance Win32_Process |
     Where-Object { $_.Name -in @('python.exe','node.exe') -and
                    ($_.CommandLine -match 'Trident_Agent_MVP|start_engine|uvicorn|next') } |
     ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
   ```

2. Initialize the SQLite event bus:
   ```powershell
   python backend/init_db.py
   ```

3. Start the engine in the background so `sys.path` insertion is exercised:
   ```powershell
   $env:PYTHONIOENCODING='utf-8'
   $env:PYTHONUNBUFFERED='1'
   $p = Start-Process -FilePath python -ArgumentList '-u','start_engine.py' `
        -WorkingDirectory 'backend/src_python' `
        -RedirectStandardOutput 'engine.log' `
        -RedirectStandardError 'engine.err' `
        -WindowStyle Hidden -PassThru
   $p.Id | Out-File 'engine.pid' -NoNewline
   ```
   - Verify: `Get-NetTCPConnection -LocalPort 9000 -ErrorAction SilentlyContinue` shows `Listen` on the engine PID.
   - Verify: `Select-String -Path 'backend/src_python/engine.log' -Pattern 'Webhook server listening on 127.0.0.1:9000'`.

4. Start the FastAPI backend:
   ```powershell
   $env:PYTHONIOENCODING='utf-8'
   $env:PYTHONUNBUFFERED='1'
   $p = Start-Process -FilePath python -ArgumentList '-m','uvicorn','api_server:app','--host','127.0.0.1','--port','8000' `
        -WorkingDirectory 'backend/src_python' `
        -RedirectStandardOutput 'api.log' `
        -RedirectStandardError 'api.err' `
        -WindowStyle Hidden -PassThru
   $p.Id | Out-File 'api.pid' -NoNewline
   ```
   - Verify: `curl.exe -s http://127.0.0.1:8000/api/health` returns `{"status":"ok","db_exists":true,...}`.

5. Reinstall and build the frontend from a clean slate:
   ```powershell
   cd frontend
   Remove-Item -Recurse -Force node_modules, package-lock.json, .next -ErrorAction SilentlyContinue
   cmd /c "set NEXT_PUBLIC_API_URL=http://127.0.0.1:8000 && npm install --no-audit --no-fund > install.log 2>&1 && npm run build > build.log 2>&1 && echo BUILD_OK"
   ```
   - Verify `BUILD_OK` and that `build.log` does NOT contain `Module parse failed` or `Unexpected character`.

6. Start the Next.js dev server in the background:
   ```powershell
   $env:NEXT_PUBLIC_API_URL='http://127.0.0.1:8000'
   $p = Start-Process -FilePath node -ArgumentList 'node_modules/next/dist/bin/next','dev','--hostname','0.0.0.0' `
        -WorkingDirectory 'frontend' `
        -RedirectStandardOutput 'dev.log' `
        -RedirectStandardError 'dev.err' `
        -WindowStyle Hidden -PassThru
   $p.Id | Out-File 'dev.pid' -NoNewline
   ```
   - Verify: `curl.exe -s http://localhost:3000` returns HTTP `200` and `<!DOCTYPE html>`.
   - Open a maximized Chrome window to `http://localhost:3000` and confirm the dashboard renders with no full-screen error overlay, especially no `Module parse failed: Unexpected character '@'`.

## Cleanup

```powershell
Stop-Process -Id (Get-Content engine.pid),(Get-Content api.pid),(Get-Content frontend/dev.pid) -Force -ErrorAction SilentlyContinue
```

## Known Windows / encoding quirks

- Without `PYTHONUNBUFFERED=1`, Python output redirected to files can be heavily buffered, making it hard to confirm startup lines in a timely way.
- `Start-Process -RedirectStandardOutput` creates the log file relative to the calling PowerShell location, not `-WorkingDirectory`. Keep the repo root as your current location or use absolute log paths.
- `npm run build` ANSI color codes render as `�` in `Get-Content`; this is a display artifact, not a build error.
- The engine may log Kimi K3 / OpenRouter 404 errors if the configured model or provider is unavailable, but the process stays up and continues to listen on `9000`. That is a runtime API-provider issue, not a startup issue.
