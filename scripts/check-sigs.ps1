Get-ChildItem -Path release -Filter *.exe | ForEach-Object {
    $sig = Get-AuthenticodeSignature $_.FullName
    Write-Host "================================================="
    Write-Host "File:      $($_.Name)" -ForegroundColor Cyan
    Write-Host "Signer:    $($sig.SignerCertificate.Subject)" -ForegroundColor Green
    Write-Host "Issuer:    $($sig.SignerCertificate.Issuer)" -ForegroundColor Green
    Write-Host "Status:    $($sig.Status)" -ForegroundColor Yellow
    Write-Host "Algorithm: $($sig.SignerCertificate.SignatureAlgorithm.FriendlyName)" -ForegroundColor DarkGray
}
Write-Host "================================================="

