# DeltaFTP Code Signing Certificate Generator using .NET Cryptography
# Architect & Developer: Dhruv Itwala

$ErrorActionPreference = "Stop"

$workspaceRoot = Split-Path -Parent $PSScriptRoot
$certDir = Join-Path $workspaceRoot "certs"
if (-not (Test-Path $certDir)) {
    New-Item -ItemType Directory -Path $certDir -Force | Out-Null
}

$pfxPath = Join-Path $certDir "DeltaFTP-CodeSign.pfx"
$cerPath = Join-Path $certDir "DeltaFTP-Certificate.cer"

Write-Host "Creating RSA 2048 Key..." -ForegroundColor Cyan
$rsa = [System.Security.Cryptography.RSA]::Create(2048)

$dn = New-Object System.Security.Cryptography.X509Certificates.X500DistinguishedName "CN=Dhruv Itwala, O=DeltaFTP, OU=Engineering, C=IN"
$hashName = [System.Security.Cryptography.HashAlgorithmName]::SHA256
$padding = [System.Security.Cryptography.RSASignaturePadding]::Pkcs1

$req = New-Object System.Security.Cryptography.X509Certificates.CertificateRequest $dn, $rsa, $hashName, $padding

# 1. Code Signing EKU (1.3.6.1.5.5.7.3.3)
$oidCollection = New-Object System.Security.Cryptography.OidCollection
$codeSignOid = New-Object System.Security.Cryptography.Oid "1.3.6.1.5.5.7.3.3", "Code Signing"
$oidCollection.Add($codeSignOid) | Out-Null
$ekuExtension = New-Object System.Security.Cryptography.X509Certificates.X509EnhancedKeyUsageExtension $oidCollection, $false
$req.CertificateExtensions.Add($ekuExtension)

# 2. Key Usage (Digital Signature only)
$keyUsage = [System.Security.Cryptography.X509Certificates.X509KeyUsageFlags]::DigitalSignature
$kuExtension = New-Object System.Security.Cryptography.X509Certificates.X509KeyUsageExtension $keyUsage, $false
$req.CertificateExtensions.Add($kuExtension)

# 3. Subject Key Identifier
$skiExtension = New-Object System.Security.Cryptography.X509Certificates.X509SubjectKeyIdentifierExtension $req.PublicKey, $false
$req.CertificateExtensions.Add($skiExtension)

# Create certificate valid for 5 years
$notBefore = [System.DateTimeOffset]::UtcNow.AddDays(-1)
$notAfter = [System.DateTimeOffset]::UtcNow.AddYears(5)
$cert = $req.CreateSelfSigned($notBefore, $notAfter)

Write-Host "HasPrivateKey: $($cert.HasPrivateKey)" -ForegroundColor Cyan

# Export PFX with secure environment password or default
$certPass = if ($env:CSC_KEY_PASSWORD) { $env:CSC_KEY_PASSWORD } elseif ($env:CERT_PASSWORD) { $env:CERT_PASSWORD } else { "" }
$pfxContentType = [System.Security.Cryptography.X509Certificates.X509ContentType]::Pfx
$pfxBytes = $cert.Export($pfxContentType, $certPass)
[System.IO.File]::WriteAllBytes($pfxPath, $pfxBytes)
Write-Host "Exported PFX: $pfxPath" -ForegroundColor Green

# Export CER (Public certificate)
$cerContentType = [System.Security.Cryptography.X509Certificates.X509ContentType]::Cert
$cerBytes = $cert.Export($cerContentType)
[System.IO.File]::WriteAllBytes($cerPath, $cerBytes)
Write-Host "Exported CER: $cerPath" -ForegroundColor Green

Write-Host "Certificate generated successfully!" -ForegroundColor Green
Write-Host "Subject:    $($cert.Subject)" -ForegroundColor Yellow
Write-Host "Thumbprint: $($cert.Thumbprint)" -ForegroundColor Yellow
Write-Host "Expires:    $($cert.NotAfter)" -ForegroundColor Yellow
