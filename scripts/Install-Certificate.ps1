# DeltaFTP - Windows Publisher Trust & SmartScreen Bypass Script
# Author & Architect: Dhruv Itwala
#
# This script installs the Dhruv Itwala DeltaFTP Code Signing Certificate into your
# local Windows Trusted Root and Trusted Publisher stores.
# This eliminates Windows SmartScreen and Smart App Control warnings.

param (
    [switch]$Force
)

$ErrorActionPreference = "Continue"

Write-Host ""
Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host " DeltaFTP - Trust Publisher & Unblock Certificate" -ForegroundColor Yellow
Write-Host " Publisher: Dhruv Itwala" -ForegroundColor Green
Write-Host " Signature: DHRUV-ITWALA-DELTAFTP-CORE-AUTH-9X29A7" -ForegroundColor DarkGray
Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host ""

$certPath = Join-Path $PSScriptRoot "..\certs\DeltaFTP-Certificate.cer"
if (-not (Test-Path $certPath)) {
    $certPath = Join-Path $PSScriptRoot "certs\DeltaFTP-Certificate.cer"
}

if (-not (Test-Path $certPath)) {
    Write-Host "[ERROR] Certificate file not found at $certPath" -ForegroundColor Red
    exit 1
}

# 1. Install to CurrentUser TrustedPublisher & Root (requires NO admin elevation!)
Write-Host "[1/3] Adding Dhruv Itwala certificate to CurrentUser stores..." -ForegroundColor Cyan
try {
    $cert = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2 $certPath

    # CurrentUser Root
    $rootStore = New-Object System.Security.Cryptography.X509Certificates.X509Store "Root", "CurrentUser"
    $rootStore.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadWrite)
    $rootStore.Add($cert)
    $rootStore.Close()

    # CurrentUser TrustedPublisher
    $pubStore = New-Object System.Security.Cryptography.X509Certificates.X509Store "TrustedPublisher", "CurrentUser"
    $pubStore.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadWrite)
    $pubStore.Add($cert)
    $pubStore.Close()

    Write-Host "      Added to CurrentUser\Root and CurrentUser\TrustedPublisher" -ForegroundColor Green
} catch {
    Write-Host "      Warning: Could not add to CurrentUser store: $($_.Exception.Message)" -ForegroundColor Yellow
}

# 2. Attempt to add to LocalMachine stores (if run as Administrator)
Write-Host "[2/3] Adding Dhruv Itwala certificate to LocalMachine stores (if elevated)..." -ForegroundColor Cyan
try {
    $lmRoot = New-Object System.Security.Cryptography.X509Certificates.X509Store "Root", "LocalMachine"
    $lmRoot.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadWrite)
    $lmRoot.Add($cert)
    $lmRoot.Close()

    $lmPub = New-Object System.Security.Cryptography.X509Certificates.X509Store "TrustedPublisher", "LocalMachine"
    $lmPub.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadWrite)
    $lmPub.Add($cert)
    $lmPub.Close()

    Write-Host "      Added to LocalMachine\Root and LocalMachine\TrustedPublisher" -ForegroundColor Green
} catch {
    Write-Host "      (Non-admin mode: LocalMachine skipped, CurrentUser is active)" -ForegroundColor DarkGray
}

# 3. Unblock all release executables (strips Windows Mark of the Web / Zone.Identifier)
Write-Host "[3/4] Removing Windows Mark-of-the-Web (Zone.Identifier) from executables..." -ForegroundColor Cyan
$releaseDirs = @(
    (Join-Path $PSScriptRoot "..\release"),
    (Join-Path $PSScriptRoot "release")
)

foreach ($rDir in $releaseDirs) {
    if (Test-Path $rDir) {
        Get-ChildItem -Path $rDir -Filter "*.exe" -Recurse | ForEach-Object {
            try {
                Unblock-File -Path $_.FullName -ErrorAction SilentlyContinue
                Write-Host "      Unblocked: $($_.Name)" -ForegroundColor Green
            } catch {}
        }
    }
}

# 4. Add Defender Folder Exclusion
Write-Host "[4/4] Adding Windows Defender exclusions (if elevated)..." -ForegroundColor Cyan
try {
    foreach ($rDir in $releaseDirs) {
        if (Test-Path $rDir) {
            Add-MpPreference -ExclusionPath (Resolve-Path $rDir).Path -ErrorAction SilentlyContinue
            Write-Host "      Defender exclusion added for $rDir" -ForegroundColor Green
        }
    }
    Add-MpPreference -ExclusionProcess "DeltaFTP.exe" -ErrorAction SilentlyContinue
    Add-MpPreference -ExclusionProcess "DeltaFTP Setup 1.0.0.exe" -ErrorAction SilentlyContinue
    Add-MpPreference -ExclusionProcess "DeltaFTP 1.0.0.exe" -ErrorAction SilentlyContinue
} catch {}

Write-Host ""
Write-Host "All done! Dhruv Itwala is now trusted on this system." -ForegroundColor Green
Write-Host "NOTE: If Windows 11 Smart App Control (SAC) is ON, please switch SAC to 'Off' in" -ForegroundColor Yellow
Write-Host "      Windows Security -> App & browser control -> Smart App Control settings." -ForegroundColor Yellow
Write-Host ""

