@echo off
setlocal enabledelayedexpansion

title AgriConnect - Platform Shutdown

cd /d "%~dp0"

echo ==============================================================================
echo   AgriConnect Platform Graceful Shutdown
echo   Developed by: Varsha Patil
echo ==============================================================================
echo.

echo [*] Terminating services running on ports 3000, 5001, and 5002...

powershell -ExecutionPolicy Bypass -Command "& {
    $ports = @(3000, 5001, 5002)
    foreach ($port in $ports) {
        $conns = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
        if ($conns) {
            foreach ($conn in $conns) {
                $pidToKill = $conn.OwningProcess
                if ($pidToKill -gt 0) {
                    Write-Host ('Stopping process on port ' + $port + ' (PID ' + $pidToKill + ')...') -ForegroundColor Yellow
                    Stop-Process -Id $pidToKill -Force -ErrorAction SilentlyContinue
                }
            }
        } else {
            Write-Host ('Port ' + $port + ' is already clear.') -ForegroundColor DarkGray
        }
    }
    Get-Process -Name node, python, java -ErrorAction SilentlyContinue | Where-Object { $_.Path -and ($_.Path -like '*AgriConnect\runtime*') } | Stop-Process -Force -ErrorAction SilentlyContinue
}"

echo.
echo [OK] All AgriConnect microservices (Node.js, Python, Kotlin) have been stopped.
echo [*] You may now close this window safely.
echo.
ping 127.0.0.1 -n 4 >nul
