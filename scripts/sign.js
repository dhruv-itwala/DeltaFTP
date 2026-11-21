// Custom Code Signing Hook for Electron-Builder using Windows Authenticode
// Author & Architect: Dhruv Itwala

const { execFileSync } = require('child_process');
const path = require('path');

exports.default = async function(configuration) {
  const filePath = configuration.path;
  const pfxPath = path.resolve(__dirname, '../certs/DeltaFTP-CodeSign.pfx');
  const password = process.env.CSC_KEY_PASSWORD || process.env.CERT_PASSWORD || '';

  console.log(`[DeltaFTP Signer] Signing: ${filePath}`);

  // Escape Windows backslashes for PowerShell single-quoted strings
  const cleanFilePath = filePath.replace(/'/g, "''");
  const cleanPfxPath = pfxPath.replace(/'/g, "''");

  const psScript = `
    $ErrorActionPreference = 'Stop'
    $pfx = '${cleanPfxPath}'
    $target = '${cleanFilePath}'
    $cert = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2($pfx, '${password}')
    $sig = Set-AuthenticodeSignature -FilePath $target -Certificate $cert -HashAlgorithm SHA256
    Write-Host "[DeltaFTP Signer] Signed by: $($sig.SignerCertificate.Subject) (Status: $($sig.Status))"
  `;

  try {
    execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psScript], {
      stdio: 'inherit'
    });
  } catch (err) {
    console.error(`[DeltaFTP Signer] Failed to sign ${filePath}:`, err.message);
    throw err;
  }
};

