@echo off
setlocal

title AgriConnect Automated Verification Suite

cd /d "%~dp0\.."

echo ==============================================================================
echo   AgriConnect - Running Automated Verification Test Suite
echo   Developed by: Varsha Patil
echo ==============================================================================
echo.

".\runtime\node\node.exe" tests\api.test.js

if errorlevel 1 (
    echo.
    echo [FAIL] Automated tests encountered failures. Check logs above.
    exit /b 1
) else (
    echo.
    echo [SUCCESS] 100%% of automated tests passed successfully!
    exit /b 0
)
