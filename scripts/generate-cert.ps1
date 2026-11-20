# DeltaFTP Code Signing Certificate Generator
# Architect & Developer: Dhruv Itwala

$certDir = Join-Path $PSScriptRoot "..\certs"
if (-not (Test-Path $certDir)) {
    New-Item -ItemType Directory -Path $certDir -Force | Out-Null
}

$pfxPath = Join-Path $certDir "DeltaFTP-CodeSign.pfx"
$cerPath = Join-Path $certDir "DeltaFTP-Certificate.cer"
$password = ConvertTo-SecureString -String "DeltaFTP2026!" -Force -AsPlainText

Write-Host "Generating Code Signing Certificate for 'Dhruv Itwala'..." -ForegroundColor Cyan

# Create Self-Signed Code Signing Certificate
$cert = New-SelfSignedCertificate `
    -Type CodeSigningCert `
    -Subject "CN=Dhruv Itwala, O=DeltaFTP, OU=Engineering, C=IN" `
    -FriendlyName "Dhruv Itwala Code Signing Certificate (DeltaFTP)" `
    -KeyUsage DigitalSignature `
    -KeySpec Signature `
    -KeyLength 2048 `
    -KeyAlgorithm RSA `
    -HashAlgorithm SHA256 `
    -CertStoreLocation "Cert:\CurrentUser\My" `
    -NotAfter (Get-Date).AddYears(5)

Write-Host "Certificate thumbprint: $($cert.Thumbprint)" -ForegroundColor Green

# Export to PFX (with private key for signing)
Export-PfxCertificate -Cert $cert -FilePath $pfxPath -Password $password | Out-Null
Write-Host "Exported PFX to $pfxPath" -ForegroundColor Green

# Export to CER (public cert for installation/trust)
Export-Certificate -Cert $cert -FilePath $cerPath | Out-Null
Write-Host "Exported CER to $cerPath" -ForegroundColor Green

# Install into CurrentUser TrustedPublisher and Root so current machine trusts it immediately
Write-Host "Trusting certificate in CurrentUser store..." -ForegroundColor Cyan
$rootStore = New-Object System.Security.Cryptography.X509Certificates.X509Store "Root", "CurrentUser"
$rootStore.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadWrite)
$rootStore.Add($cert)
$rootStore.Close()

$pubStore = New-Object System.Security.Cryptography.X509Certificates.X509Store "TrustedPublisher", "CurrentUser"
$pubStore.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadWrite)
$pubStore.Add($cert)
$pubStore.Close()

Write-Host "Certificate installed and trusted in CurrentUser store!" -ForegroundColor Green

