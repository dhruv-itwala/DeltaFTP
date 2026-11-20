@echo off
setlocal
echo =================================================================
echo   DeltaFTP - Trust Publisher & Unblock Installer
echo   Publisher: Dhruv Itwala
echo   Signature: DHRUV-ITWALA-DELTAFTP-CORE-AUTH-9X29A7
echo =================================================================
echo.

set CERT_FILE=%~dp0certs\DeltaFTP-Certificate.cer
if not exist "%CERT_FILE%" (
    set CERT_FILE=%~dp0DeltaFTP-Certificate.cer
)

if not exist "%CERT_FILE%" (
    echo [ERROR] Certificate file not found: %CERT_FILE%
    pause
    exit /b 1
)

:: 1. Install certificate into Root and TrustedPublisher stores
echo [1/4] Adding certificate to Root and TrustedPublisher stores...
certutil -addstore -user -f "Root" "%CERT_FILE%" >nul 2>&1
certutil -addstore -user -f "TrustedPublisher" "%CERT_FILE%" >nul 2>&1
certutil -addstore -f "Root" "%CERT_FILE%" >nul 2>&1
certutil -addstore -f "TrustedPublisher" "%CERT_FILE%" >nul 2>&1

:: 2. Unblock files (remove Zone.Identifier)
echo [2/4] Removing Windows Mark-of-the-Web (Zone.Identifier)...
powershell -ExecutionPolicy Bypass -Command "Get-ChildItem -Path '%~dp0' -Filter '*.exe' -Recurse -ErrorAction SilentlyContinue | ForEach-Object { Unblock-File -Path $_.FullName -ErrorAction SilentlyContinue }"

:: 3. Add Windows Defender Folder Exclusion (if run as Administrator)
echo [3/4] Adding Defender Exclusion for release directory...
powershell -ExecutionPolicy Bypass -Command "Add-MpPreference -ExclusionPath '%~dp0release' -ErrorAction SilentlyContinue; Add-MpPreference -ExclusionProcess 'DeltaFTP.exe' -ErrorAction SilentlyContinue; Add-MpPreference -ExclusionProcess 'DeltaFTP Setup 1.0.0.exe' -ErrorAction SilentlyContinue; Add-MpPreference -ExclusionProcess 'DeltaFTP 1.0.0.exe' -ErrorAction SilentlyContinue" >nul 2>&1

:: 4. Status and Windows 11 Smart App Control guidance
echo [4/4] Security Status Configured!
echo.
echo =================================================================
echo  IMPORTANT WINDOWS 11 SMART APP CONTROL (SAC) NOTICE:
echo.
echo  If your Windows 11 has "Smart App Control" turned ON:
echo  Microsoft's cloud AI blocks ALL custom or indie software
echo  unless signed with a paid $400/yr corporate enterprise cert.
echo.
echo  To permanently allow running DeltaFTP:
echo  1. Open Windows Security (Search in Start Menu)
echo  2. Click "App & browser control"
echo  3. Click "Smart App Control settings"
echo  4. Switch Smart App Control to "Off"
echo =================================================================
echo.
pause

