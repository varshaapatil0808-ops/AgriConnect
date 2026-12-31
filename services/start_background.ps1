# AgriConnect - Background Services Launcher
$ErrorActionPreference = "SilentlyContinue"
$proj = Split-Path -Parent $PSScriptRoot
Set-Location $proj

# Clean up existing ports and processes
@(3000, 5001, 5002) | ForEach-Object {
    Get-NetTCPConnection -LocalPort $_ -ErrorAction SilentlyContinue | ForEach-Object {
        Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
    }
}
Get-Process -Name "node", "python", "java" -ErrorAction SilentlyContinue | Where-Object {
    $_.Path -and ($_.Path -like "*AgriConnect\runtime*")
} | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1

# Launch Python Analytics Service (5001)
Start-Process -FilePath "$proj\runtime\python\python.exe" `
    -ArgumentList "$proj\services\python\analytics_server.py" `
    -RedirectStandardOutput "$proj\logs\python_5001.log" `
    -RedirectStandardError "$proj\logs\python_5001_err.log"

# Launch Kotlin Pricing Engine (5002)
$cp = "$proj\services\kotlin\PricingEngine.jar;$proj\runtime\sqlite-jdbc.jar"
Start-Process -FilePath "$proj\runtime\jdk\bin\java.exe" `
    -ArgumentList "-cp `"$cp`" agriconnect.PricingEngine" `
    -RedirectStandardOutput "$proj\logs\kotlin_5002.log" `
    -RedirectStandardError "$proj\logs\kotlin_5002_err.log"

# Launch Node.js Express Gateway (3000)
Start-Process -FilePath "$proj\runtime\node\node.exe" `
    -ArgumentList "--experimental-sqlite `"$proj\server\app.js`"" `
    -RedirectStandardOutput "$proj\logs\node_3000.log" `
    -RedirectStandardError "$proj\logs\node_3000_err.log"

Start-Sleep -Seconds 2

for ($i = 0; $i -lt 15; $i++) {
    try {
        $h = Invoke-RestMethod -Uri "http://127.0.0.1:3000/api/gateway/health" -TimeoutSec 1 -ErrorAction SilentlyContinue
        if ($h.success) {
            Write-Host "ALL SERVICES LIVE AND HEALTHY!"
            $h | ConvertTo-Json
            exit 0
        }
    } catch {}
    Start-Sleep -Milliseconds 600
}
Write-Host "Services did not respond in time"
exit 1
