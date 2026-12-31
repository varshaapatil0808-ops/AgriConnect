# AgriConnect - Automated Test Harness
# Launches all 3 microservices, executes tests, and reports outcomes
param(
    [string]$TestScript = "tests\verify_all_options.js"
)

$ErrorActionPreference = "Stop"
$projectRoot = (Resolve-Path "$PSScriptRoot\..").Path
Set-Location $projectRoot

Write-Host "================================================================" -ForegroundColor Cyan
Write-Host " AgriConnect Automated Verification Harness" -ForegroundColor Cyan
Write-Host " Developer: Varsha Patil" -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan

# 1. Kill any existing processes on ports 3000, 5001, 5002 and lingering AgriConnect runtime processes
@(3000, 5001, 5002) | ForEach-Object {
    $port = $_
    Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | ForEach-Object {
        Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
    }
}
Get-Process -Name "node", "python", "java" -ErrorAction SilentlyContinue | Where-Object {
    $_.Path -and ($_.Path -like "*AgriConnect\runtime*")
} | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# 2. Launch Python Service (Port 5001)
Write-Host "[*] Launching Python Analytics Service on port 5001..." -ForegroundColor Yellow
$pyProc = Start-Process -FilePath "$projectRoot\runtime\python\python.exe" `
    -ArgumentList "$projectRoot\services\python\analytics_server.py" `
    -RedirectStandardOutput "$projectRoot\logs\python_5001.log" `
    -RedirectStandardError "$projectRoot\logs\python_5001_err.log" `
    -PassThru

# 3. Launch Kotlin Engine (Port 5002)
Write-Host "[*] Launching Kotlin Pricing Engine on port 5002..." -ForegroundColor Yellow
$ktProc = Start-Process -FilePath "$projectRoot\runtime\jdk\bin\java.exe" `
    -ArgumentList "-cp `"$projectRoot\services\kotlin\PricingEngine.jar;$projectRoot\runtime\sqlite-jdbc.jar`" agriconnect.PricingEngine" `
    -RedirectStandardOutput "$projectRoot\logs\kotlin_5002.log" `
    -RedirectStandardError "$projectRoot\logs\kotlin_5002_err.log" `
    -PassThru

# 4. Launch Node.js Gateway (Port 3000)
Write-Host "[*] Launching Node.js Express Gateway on port 3000..." -ForegroundColor Yellow
$nodeProc = Start-Process -FilePath "$projectRoot\runtime\node\node.exe" `
    -ArgumentList "--experimental-sqlite `"$projectRoot\server\app.js`"" `
    -RedirectStandardOutput "$projectRoot\logs\node_3000.log" `
    -RedirectStandardError "$projectRoot\logs\node_3000_err.log" `
    -PassThru

# 5. Wait for services to become healthy
Write-Host "[*] Waiting for microservices health checks..." -ForegroundColor Yellow
$allHealthy = $false
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Milliseconds 800
    try {
        $p = Invoke-RestMethod -Uri "http://127.0.0.1:5001/api/health" -TimeoutSec 1 -ErrorAction SilentlyContinue
        $k = Invoke-RestMethod -Uri "http://127.0.0.1:5002/api/health" -TimeoutSec 1 -ErrorAction SilentlyContinue
        $n = Invoke-RestMethod -Uri "http://127.0.0.1:3000/api/health" -TimeoutSec 1 -ErrorAction SilentlyContinue

        if ($p.status -eq "healthy" -and $k.status -eq "healthy" -and $n.status -eq "healthy") {
            $allHealthy = $true
            Write-Host "[OK] All 3 microservices are healthy and responsive!" -ForegroundColor Green
            break
        }
    } catch {}
}

if (-not $allHealthy) {
    Write-Host "[ERROR] Services failed to reach healthy state within 24s. Logs:" -ForegroundColor Red
    if (Test-Path "$projectRoot\logs\python_5001_err.log") { Get-Content "$projectRoot\logs\python_5001_err.log" -Tail 15 }
    if (Test-Path "$projectRoot\logs\kotlin_5002_err.log") { Get-Content "$projectRoot\logs\kotlin_5002_err.log" -Tail 15 }
    if (Test-Path "$projectRoot\logs\node_3000_err.log") { Get-Content "$projectRoot\logs\node_3000_err.log" -Tail 15 }
}

# 6. Execute Test Suite
Write-Host "[*] Executing $TestScript..." -ForegroundColor Yellow
$testExitCode = 0
try {
    & "$projectRoot\runtime\node\node.exe" "$projectRoot\$TestScript"
    $testExitCode = $LASTEXITCODE
} catch {
    Write-Host "Test execution threw exception: $_" -ForegroundColor Red
    $testExitCode = 1
}

# 7. Cleanup
Write-Host "[*] Tearing down test background processes..." -ForegroundColor DarkGray
Stop-Process -Id $pyProc.Id -Force -ErrorAction SilentlyContinue
Stop-Process -Id $ktProc.Id -Force -ErrorAction SilentlyContinue
Stop-Process -Id $nodeProc.Id -Force -ErrorAction SilentlyContinue

@(3000, 5001, 5002) | ForEach-Object {
    Get-NetTCPConnection -LocalPort $_ -ErrorAction SilentlyContinue | ForEach-Object {
        Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
    }
}
Get-Process -Name "node", "python", "java" -ErrorAction SilentlyContinue | Where-Object {
    $_.Path -and ($_.Path -like "*AgriConnect\runtime*")
} | Stop-Process -Force -ErrorAction SilentlyContinue

if ($testExitCode -eq 0) {
    Write-Host "`n[SUCCESS] All verification tests passed completely!" -ForegroundColor Green
    exit 0
} else {
    Write-Host "`n[FAILED] Verification tests failed with code $testExitCode" -ForegroundColor Red
    exit $testExitCode
}
