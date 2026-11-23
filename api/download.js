// api/download.js - Vercel Serverless Function
module.exports = function handler(req, res) {
  const file = (req.query.file || req.query.type || '').toString().toLowerCase();
  const GITHUB_RELEASE_BASE = process.env.DELTAFTP_RELEASE_BASE_URL || 'https://github.com/dhruv-itwala/DeltaFTP/releases/latest/download';
  const GITHUB_RELEASES_PAGE = 'https://github.com/dhruv-itwala/DeltaFTP/releases';

  const downloadTargets = {
    installer: process.env.DELTAFTP_INSTALLER_URL || `${GITHUB_RELEASE_BASE}/DeltaFTP%20Setup%201.0.0.exe`,
    setup: process.env.DELTAFTP_INSTALLER_URL || `${GITHUB_RELEASE_BASE}/DeltaFTP%20Setup%201.0.0.exe`,
    portable: process.env.DELTAFTP_PORTABLE_URL || `${GITHUB_RELEASE_BASE}/DeltaFTP%201.0.0.exe`,
    cert: '/download/cert',
    'trust-script': '/download/trust-script',
    releases: GITHUB_RELEASES_PAGE
  };

  res.setHeader('X-Author', 'Dhruv Itwala');
  res.setHeader('X-Owner', 'Dhruv Itwala');
  res.setHeader('X-Creator', 'Dhruv Itwala');
  res.setHeader('X-DeltaFTP-Signature', 'DHRUV-ITWALA-DELTAFTP-CORE-AUTH-9X29A7');

  if (file === 'installer' || file === 'setup' || file === 'exe') {
    return res.redirect(307, downloadTargets.installer);
  }
  if (file === 'portable') {
    return res.redirect(307, downloadTargets.portable);
  }
  if (file === 'cert' || file === 'certificate') {
    return res.redirect(307, downloadTargets.cert);
  }
  if (file === 'trust-script' || file === 'trust' || file === 'bat') {
    return res.redirect(307, downloadTargets['trust-script']);
  }
  if (file === 'releases') {
    return res.redirect(307, downloadTargets.releases);
  }

  // Fallback: Return complete download metadata JSON
  res.setHeader('Content-Type', 'application/json');
  return res.status(200).json({
    app: 'DeltaFTP',
    version: '1.0.0',
    tagline: 'Cross-Device LAN FTP Hub & Auto-Scanner',
    author: 'Dhruv Itwala',
    signature: 'DHRUV-ITWALA-DELTAFTP-CORE-AUTH-9X29A7',
    copyright: '© 2026 Dhruv Itwala. All Rights Reserved.',
    downloads: {
      installer: {
        title: 'Windows Setup Installer (.exe)',
        size: '119 MB',
        fileName: 'DeltaFTP Setup 1.0.0.exe',
        url: downloadTargets.installer
      },
      portable: {
        title: 'Portable Standalone Executable (.exe)',
        size: '107 MB',
        fileName: 'DeltaFTP 1.0.0.exe',
        url: downloadTargets.portable
      },
      certificate: {
        title: 'Public Code-Signing Certificate (.cer)',
        fileName: 'DeltaFTP-Certificate.cer',
        url: downloadTargets.cert
      },
      trustScript: {
        title: '1-Click Certificate Trust Script (.bat)',
        fileName: 'Trust-Certificate.bat',
        url: downloadTargets['trust-script']
      }
    },
    mirrors: {
      githubReleases: GITHUB_RELEASES_PAGE,
      sourceRepo: 'https://github.com/dhruv-itwala/DeltaFTP'
    }
  });
};
