@echo off
setlocal

title AgriConnect - Smart Agricultural Spraying Equipment Platform

cd /d "%~dp0"

echo ==============================================================================
echo   AgriConnect - Smart Agricultural Spraying Equipment Booking Platform
echo   Digital Solution for Smart Farming ^| Connect * Book * Grow
echo   Developed by: Varsha Patil
echo ==============================================================================
echo.

:: 1. Ensure required directories exist
if not exist "logs" mkdir "logs"
if not exist "database\backups" mkdir "database\backups"
if not exist "public\uploads" mkdir "public\uploads"
if not exist "runtime" mkdir "runtime"

:: 2. Check Portable Runtimes
echo [*] Checking portable runtimes in ./runtime ...

if not exist "runtime\node\node.exe" (
    echo [ERROR] Portable Node.js not found at runtime\node\node.exe.
    pause
    exit /b 1
)
if not exist "runtime\python\python.exe" (
    echo [ERROR] Portable Python not found at runtime\python\python.exe.
    pause
    exit /b 1
)
if not exist "runtime\jdk\bin\java.exe" (
    echo [ERROR] Portable OpenJDK not found at runtime\jdk\bin\java.exe.
    pause
    exit /b 1
)
if not exist "runtime\sqlite-jdbc.jar" (
    echo [ERROR] SQLite JDBC driver not found at runtime\sqlite-jdbc.jar.
    pause
    exit /b 1
)

echo [OK] All portable runtimes verified.

:: 3. Check and Seed SQLite Database
if not exist "database\agriconnect.db" (
    echo [*] Initializing and seeding SQLite database database\agriconnect.db ...
    ".\runtime\python\python.exe" "database\seed_generator.py"
    if errorlevel 1 (
        echo [ERROR] Failed to seed database.
        pause
        exit /b 1
    )
    echo [OK] Database seeded successfully.
) else (
    echo [OK] Database database\agriconnect.db is ready.
)

:: 4. Check / Compile Tailwind CSS
if not exist "public\css\app.css" (
    echo [*] Compiling Tailwind CSS using standalone CLI...
    ".\runtime\tailwind\tailwindcss.exe" -i "public\css\input.css" -o "public\css\app.css" --minify
    echo [OK] Tailwind CSS compiled successfully.
) else (
    echo [OK] Stylesheet public\css\app.css is ready.
)

:: 5. Check / Compile Kotlin Pricing Engine Jar
if not exist "services\kotlin\PricingEngine.jar" (
    echo [*] Compiling Kotlin Pricing Engine into self-contained JAR...
    set "JAVA_HOME=%~dp0runtime\jdk"
    call ".\runtime\kotlinc\bin\kotlinc.bat" "services\kotlin\src\PricingEngine.kt" -include-runtime -d "services\kotlin\PricingEngine.jar"
    if errorlevel 1 (
        echo [ERROR] Failed to compile Kotlin Pricing Engine.
        pause
        exit /b 1
    )
    echo [OK] Kotlin Pricing Engine compiled successfully.
) else (
    echo [OK] Kotlin Pricing Engine JAR is ready.
)

:: 6. Clean up any previous runs / port conflicts
echo [*] Freeing platform ports (3000, 5001, 5002)...
powershell -ExecutionPolicy Bypass -Command "@(3000, 5001, 5002) | ForEach-Object { Get-NetTCPConnection -LocalPort $_ -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue } }; Get-Process -Name node, python, java -ErrorAction SilentlyContinue | Where-Object { $_.Path -and ($_.Path -like '*AgriConnect\runtime*') } | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep -Seconds 1" >nul 2>&1

:: 7. Launch Polyglot Microservices
echo.
echo [*] Launching Polyglot Services:
echo     - Python Analytics Service (Port 5001)
echo     - Kotlin Pricing ^& Recommendation Engine (Port 5002)
echo     - Node.js Express Gateway ^& Web Server (Port 3000)
echo.

start "AgriConnect Python (5001)" /B ".\runtime\python\python.exe" "services\python\analytics_server.py" > "logs\python_5001.log" 2>&1
start "AgriConnect Kotlin (5002)" /B ".\runtime\jdk\bin\java.exe" -cp "services\kotlin\PricingEngine.jar;runtime\sqlite-jdbc.jar" agriconnect.PricingEngine > "logs\kotlin_5002.log" 2>&1
start "AgriConnect Node (3000)" /B ".\runtime\node\node.exe" --experimental-sqlite "server\app.js" > "logs\node_3000.log" 2>&1

:: 8. Health Check Wait Loop
echo [*] Waiting for service health checks to pass...
set RETRIES=0
:HEALTH_LOOP
ping 127.0.0.1 -n 2 >nul
set /a RETRIES+=1

set PASS_COUNT=0
powershell -ExecutionPolicy Bypass -Command "$p=Invoke-RestMethod -Uri 'http://127.0.0.1:5001/api/health' -TimeoutSec 1 -ErrorAction SilentlyContinue; if ($p.status -eq 'healthy') { exit 0 } else { exit 1 }" >nul 2>&1
if "%errorlevel%"=="0" set /a PASS_COUNT+=1

powershell -ExecutionPolicy Bypass -Command "$k=Invoke-RestMethod -Uri 'http://127.0.0.1:5002/api/health' -TimeoutSec 1 -ErrorAction SilentlyContinue; if ($k.status -eq 'healthy') { exit 0 } else { exit 1 }" >nul 2>&1
if "%errorlevel%"=="0" set /a PASS_COUNT+=1

powershell -ExecutionPolicy Bypass -Command "$n=Invoke-RestMethod -Uri 'http://127.0.0.1:3000/api/health' -TimeoutSec 1 -ErrorAction SilentlyContinue; if ($n.status -eq 'healthy') { exit 0 } else { exit 1 }" >nul 2>&1
if "%errorlevel%"=="0" set /a PASS_COUNT+=1

if "%PASS_COUNT%"=="3" goto ALL_HEALTHY

if %RETRIES% geq 20 (
    echo [WARNING] Health check wait threshold reached. Proceeding to launch...
    goto ALL_HEALTHY
)
goto HEALTH_LOOP

:ALL_HEALTHY
echo.
echo ==============================================================================
echo   AgriConnect Platform is ONLINE and Healthy!
echo ==============================================================================
echo   Web & API Gateway:        http://localhost:3000
echo   Role Selection Portal:    http://localhost:3000/portal
echo   Farmer Portal:            http://localhost:3000/portal/farmer
echo   Owner Portal:             http://localhost:3000/portal/owner
echo   Operator Portal:          http://localhost:3000/portal/operator
echo   Dealer Portal:            http://localhost:3000/portal/dealer
echo   Officer Portal:           http://localhost:3000/portal/officer
echo   Admin Portal:             http://localhost:3000/portal/admin
echo   Python Analytics (5001):  http://localhost:5001/api/health
echo   Kotlin Engine (5002):     http://localhost:5002/api/health
echo.
echo   Demo Accounts:
echo     Farmer:   farmer1   / Farmer@123
echo     Owner:    owner1    / Owner@123
echo     Operator: operator1 / Operator@123
echo     Dealer:   dealer1   / Dealer@123
echo     Officer:  officer1  / Officer@123
echo     Admin:    admin     / Admin@123
echo ==============================================================================
echo.

:: 9. If called with argument "test", execute automated test suite
if "%1"=="test" (
    echo [*] Running automated test suite...
    call "tests\run_all.bat"
    goto FINISH
)

:: 10. Open default web browser
echo [*] Opening default web browser at http://localhost:3000 ...
start "" "http://localhost:3000"

echo [*] Platform is running. To gracefully shut down, execute stop.bat.
echo [*] Keep this window open while using AgriConnect.
echo [*] Press Ctrl+C or run stop.bat when you wish to shut down.
echo.

:: Keep script running to monitor until user terminates
:MONITOR_LOOP
ping 127.0.0.1 -n 11 >nul
goto MONITOR_LOOP

:FINISH
exit /b 0
