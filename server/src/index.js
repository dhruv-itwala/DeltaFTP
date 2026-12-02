const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const os = require('os');
const multer = require('multer');

const { getActiveInterfaces, getPrimaryInterface } = require('./utils/networkUtils');
const { scanSubnet, probeFtpPort, DEFAULT_FTP_PORTS } = require('./scanner');
const {
  getAllDevices,
  upsertDevice,
  deleteDevice,
  findMatchingSavedDevice
} = require('./storage');
const ftpManager = require('./ftpManager');

const app = express();
const PORT = process.env.PORT || 5000;

// Active FTP upload progress tracker map (uploadId -> progress object)
const activeUploads = new Map();

// Setup multer for temporary uploads
const uploadDir = path.join(os.tmpdir(), 'deltaftp-uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
const upload = multer({ dest: uploadDir });

app.use(cors());
app.use(express.json());

// Ownership & Creator Metadata Headers for Dhruv Itwala
app.use((req, res, next) => {
  res.setHeader('X-Author', 'Dhruv Itwala');
  res.setHeader('X-Owner', 'Dhruv Itwala');
  res.setHeader('X-Creator', 'Dhruv Itwala');
  res.setHeader('X-Powered-By', 'DeltaFTP - Engineered by Dhruv Itwala');
  res.setHeader('X-DeltaFTP-Signature', 'DHRUV-ITWALA-DELTAFTP-CORE-AUTH-9X29A7');
  next();
});

// App Info & Creator Verification endpoint
app.get('/api/info', (req, res) => {
  res.json({
    app: 'DeltaFTP',
    version: '1.0.0',
    tagline: 'Cross-Device LAN FTP Hub & Auto-Scanner',
    author: 'Dhruv Itwala',
    owner: 'Dhruv Itwala',
    signature: 'DHRUV-ITWALA-DELTAFTP-CORE-AUTH-9X29A7',
    copyright: '© 2026 Dhruv Itwala. All Rights Reserved.',
    builtWith: ['React', 'Node.js', 'Express', 'TailwindCSS', 'Electron', 'basic-ftp']
  });
});

// Direct Executable & Security Download Endpoints
const releaseDir = path.join(__dirname, '..', '..', 'release');
const certsDir = path.join(__dirname, '..', '..', 'certs');
const projectRootDir = path.join(__dirname, '..', '..');

const GITHUB_RELEASE_BASE = process.env.DELTAFTP_RELEASE_BASE_URL || 'https://github.com/dhruv-itwala/DeltaFTP/releases/latest/download';
const GITHUB_RELEASES_PAGE = 'https://github.com/dhruv-itwala/DeltaFTP/releases';
const GITHUB_REPO_URL = 'https://github.com/dhruv-itwala/DeltaFTP';

app.get(['/download/installer', '/download/setup', '/download/exe'], (req, res) => {
  const filePath = path.join(releaseDir, 'DeltaFTP Setup 1.0.0.exe');
  if (fs.existsSync(filePath)) {
    return res.download(filePath, 'DeltaFTP Setup 1.0.0.exe');
  }
  const remoteUrl = process.env.DELTAFTP_INSTALLER_URL || `${GITHUB_RELEASE_BASE}/DeltaFTP%20Setup%201.0.0.exe`;
  return res.redirect(remoteUrl);
});

app.get('/download/portable', (req, res) => {
  const filePath = path.join(releaseDir, 'DeltaFTP 1.0.0.exe');
  if (fs.existsSync(filePath)) {
    return res.download(filePath, 'DeltaFTP 1.0.0.exe');
  }
  const remoteUrl = process.env.DELTAFTP_PORTABLE_URL || `${GITHUB_RELEASE_BASE}/DeltaFTP%201.0.0.exe`;
  return res.redirect(remoteUrl);
});

app.get('/download/cert', (req, res) => {
  const possiblePaths = [
    path.join(certsDir, 'DeltaFTP-Certificate.cer'),
    path.join(projectRootDir, 'launcher', 'DeltaFTP-Certificate.cer'),
    path.join(projectRootDir, 'landing', 'DeltaFTP-Certificate.cer'),
    path.join(projectRootDir, 'DeltaFTP-Certificate.cer')
  ];
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      return res.download(p, 'DeltaFTP-Certificate.cer');
    }
  }
  return res.redirect('https://raw.githubusercontent.com/dhruv-itwala/DeltaFTP/master/certs/DeltaFTP-Certificate.cer');
});

app.get('/download/trust-script', (req, res) => {
  const possiblePaths = [
    path.join(projectRootDir, 'Trust-Certificate.bat'),
    path.join(projectRootDir, 'launcher', 'Trust-Certificate.bat'),
    path.join(projectRootDir, 'landing', 'Trust-Certificate.bat')
  ];
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      return res.download(p, 'Trust-Certificate.bat');
    }
  }
  return res.redirect('https://raw.githubusercontent.com/dhruv-itwala/DeltaFTP/master/Trust-Certificate.bat');
});

app.get('/releases', (req, res) => res.redirect(GITHUB_RELEASES_PAGE));
app.get('/github', (req, res) => res.redirect(GITHUB_REPO_URL));

// API download routing & JSON metadata
app.get('/api/download', (req, res) => {
  const file = (req.query.file || req.query.type || '').toString().toLowerCase();
  if (file === 'installer' || file === 'setup' || file === 'exe') {
    return res.redirect('/download/installer');
  }
  if (file === 'portable') {
    return res.redirect('/download/portable');
  }
  if (file === 'cert' || file === 'certificate') {
    return res.redirect('/download/cert');
  }
  if (file === 'trust-script' || file === 'trust' || file === 'bat') {
    return res.redirect('/download/trust-script');
  }
  if (file === 'releases') {
    return res.redirect(GITHUB_RELEASES_PAGE);
  }

  res.json({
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
        path: '/download/installer',
        mirror: `${GITHUB_RELEASE_BASE}/DeltaFTP%20Setup%201.0.0.exe`
      },
      portable: {
        title: 'Portable Standalone Executable (.exe)',
        size: '107 MB',
        path: '/download/portable',
        mirror: `${GITHUB_RELEASE_BASE}/DeltaFTP%201.0.0.exe`
      },
      certificate: {
        title: 'Public Code-Signing Certificate (.cer)',
        path: '/download/cert'
      },
      trustScript: {
        title: '1-Click Certificate Trust Script (.bat)',
        path: '/download/trust-script'
      }
    },
    mirrors: {
      githubReleases: GITHUB_RELEASES_PAGE,
      sourceRepo: GITHUB_REPO_URL
    }
  });
});

// Serve animated product landing page at /landing and /launcher
const landingDir = path.join(__dirname, '..', '..', 'landing');
if (fs.existsSync(landingDir)) {
  app.use('/landing', express.static(landingDir));
}
const launcherDir = path.join(__dirname, '..', '..', 'launcher');
if (fs.existsSync(launcherDir)) {
  app.use('/launcher', express.static(launcherDir));
}
app.get('/showcase', (req, res) => res.redirect('/landing'));

// ==========================================
// 1. Network & Subnet Discovery Routes
// ==========================================

// Get current network interfaces
app.get('/api/network', (req, res) => {
  try {
    const interfaces = getActiveInterfaces();
    const primary = getPrimaryInterface();
    res.json({
      interfaces,
      primary,
      defaultPorts: DEFAULT_FTP_PORTS
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Scan subnet for FTP servers
app.post('/api/scan', async (req, res) => {
  try {
    const { subnetPrefix, ports, timeoutMs, concurrency } = req.body;
    const result = await scanSubnet({
      subnetPrefix,
      ports,
      timeoutMs,
      concurrency
    });

    // Cross-reference found servers with saved device credentials
    const enrichedServers = result.servers.map(server => {
      const match = findMatchingSavedDevice(server);
      return {
        ...server,
        hasSavedCredential: !!match,
        savedDevice: match || null
      };
    });

    res.json({
      ...result,
      servers: enrichedServers
    });
  } catch (err) {
    console.error('Scan error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Probe a single specific IP & Port
app.post('/api/probe', async (req, res) => {
  try {
    const { ip, port, timeoutMs } = req.body;
    if (!ip || !port) {
      return res.status(400).json({ error: 'IP and Port are required' });
    }

    const result = await probeFtpPort(ip, Number(port), timeoutMs || 1000);
    if (!result) {
      return res.json({ found: false, message: 'No FTP service detected at this host/port' });
    }

    const match = findMatchingSavedDevice(result);
    res.json({
      found: true,
      server: {
        ...result,
        hasSavedCredential: !!match,
        savedDevice: match || null
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. Saved Device & Credential Routes
// ==========================================

app.get('/api/devices', (req, res) => {
  try {
    const devices = getAllDevices();
    res.json({ devices });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/devices', (req, res) => {
  try {
    const device = upsertDevice(req.body);
    res.json({ success: true, device });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/devices/:id', (req, res) => {
  try {
    const result = deleteDevice(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. FTP Operations Gateway
// ==========================================

// Helper to extract credentials from query or body
function parseCredentials(req) {
  const src = req.method === 'GET' ? req.query : req.body;
  return {
    host: src.host,
    port: Number(src.port) || 21,
    user: src.user || 'anonymous',
    password: src.password || '',
    secure: src.secure === 'true' || src.secure === true
  };
}

// Test FTP Connection
app.post('/api/ftp/test', async (req, res) => {
  try {
    const credentials = parseCredentials(req);
    const result = await ftpManager.testConnection(credentials);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// List Directory
app.post('/api/ftp/list', async (req, res) => {
  try {
    const credentials = parseCredentials(req);
    const remotePath = req.body.path || '/';
    const result = await ftpManager.listDirectory(credentials, remotePath);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// File Preview Stream (inline image, audio, video, text)
app.get('/api/ftp/preview', async (req, res) => {
  try {
    const credentials = parseCredentials(req);
    const filePath = req.query.path;
    if (!filePath) {
      return res.status(400).json({ error: 'File path required' });
    }
    await ftpManager.streamFile(credentials, filePath, res, true);
  } catch (err) {
    if (!res.headersSent) {
      res.status(500).json({ error: err.message });
    }
  }
});

// File Download Stream (attachment)
app.get('/api/ftp/download', async (req, res) => {
  try {
    const credentials = parseCredentials(req);
    const filePath = req.query.path;
    if (!filePath) {
      return res.status(400).json({ error: 'File path required' });
    }
    await ftpManager.streamFile(credentials, filePath, res, false);
  } catch (err) {
    if (!res.headersSent) {
      res.status(500).json({ error: err.message });
    }
  }
});

// Query live upload progress for a transfer
app.get('/api/ftp/upload-progress/:uploadId', (req, res) => {
  const progress = activeUploads.get(req.params.uploadId);
  if (!progress) {
    return res.json({ status: 'unknown', percent: 0, transferred: 0, total: 0 });
  }
  res.json(progress);
});

// File Upload with real-time progress tracking
app.post('/api/ftp/upload', upload.single('file'), async (req, res) => {
  let tempFilePath = null;
  const uploadId = req.body.uploadId;
  const startTime = Date.now();

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    tempFilePath = req.file.path;
    const totalBytes = fs.existsSync(tempFilePath) ? fs.statSync(tempFilePath).size : 0;
    const credentials = parseCredentials(req);
    const baseRemoteDir = req.body.targetPath || '/';
    const rawRelativePath = (req.body.relativePath || '').toString().replace(/\\/g, '/').trim();

    let remoteDirPath = baseRemoteDir;
    let targetFileName = req.body.fileName || req.file.originalname;

    if (rawRelativePath) {
      // Strip leading slashes and any '..' path traversal segments
      const safeParts = rawRelativePath.split('/').filter((p) => p && p !== '.' && p !== '..');
      if (safeParts.length > 1) {
        const subDir = safeParts.slice(0, -1).join('/');
        remoteDirPath = path.posix.join(baseRemoteDir, subDir);
        targetFileName = safeParts[safeParts.length - 1];
      } else if (safeParts.length === 1) {
        targetFileName = safeParts[0];
      }
    }

    if (uploadId) {
      activeUploads.set(uploadId, {
        status: 'transferring',
        transferred: 0,
        total: totalBytes,
        percent: 0,
        speed: 0,
        startTime
      });
    }

    const result = await ftpManager.uploadFile(
      credentials,
      remoteDirPath,
      tempFilePath,
      targetFileName,
      (info) => {
        if (uploadId) {
          const elapsedSec = (Date.now() - startTime) / 1000;
          const speed = elapsedSec > 0 ? Math.round(info.transferred / elapsedSec) : 0;
          activeUploads.set(uploadId, {
            status: 'transferring',
            transferred: info.transferred,
            total: info.total,
            percent: info.percent,
            speed,
            startTime
          });
        }
      }
    );

    if (uploadId) {
      activeUploads.set(uploadId, {
        status: 'completed',
        transferred: totalBytes,
        total: totalBytes,
        percent: 100,
        speed: 0
      });
      setTimeout(() => activeUploads.delete(uploadId), 15000);
    }

    res.json(result);
  } catch (err) {
    if (uploadId) {
      activeUploads.set(uploadId, {
        status: 'error',
        error: err.message
      });
      setTimeout(() => activeUploads.delete(uploadId), 15000);
    }
    res.status(500).json({ error: err.message });
  } finally {
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch (e) {
        // cleanup ignore
      }
    }
  }
});

// Save Text / Code File Content
app.post('/api/ftp/save-text', async (req, res) => {
  try {
    const credentials = parseCredentials(req);
    const { path: remotePath, content } = req.body;
    if (!remotePath || content === undefined) {
      return res.status(400).json({ error: 'path and content are required' });
    }
    const result = await ftpManager.saveTextFile(credentials, remotePath, content);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create Directory
app.post('/api/ftp/mkdir', async (req, res) => {
  try {
    const credentials = parseCredentials(req);
    const remotePath = req.body.path;
    if (!remotePath) return res.status(400).json({ error: 'Path required' });
    const result = await ftpManager.createDirectory(credentials, remotePath);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete Item
app.post('/api/ftp/delete', async (req, res) => {
  try {
    const credentials = parseCredentials(req);
    const { path: remotePath, isDirectory } = req.body;
    if (!remotePath) return res.status(400).json({ error: 'Path required' });
    const result = await ftpManager.deleteItem(credentials, remotePath, isDirectory);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Download multiple items or directories as a ZIP
app.post('/api/ftp/download-zip', async (req, res) => {
  try {
    const credentials = parseCredentials(req);
    const { paths, zipName } = req.body;
    if (!paths || !Array.isArray(paths) || paths.length === 0) {
      return res.status(400).json({ error: 'Array of remote paths required' });
    }
    await ftpManager.downloadAsZip(credentials, paths, res, zipName || 'DeltaFTP_Archive.zip');
  } catch (err) {
    if (!res.headersSent) {
      res.status(500).json({ error: err.message });
    }
  }
});

// Direct Phone-to-Phone File Transfer
app.post('/api/ftp/transfer-direct', async (req, res) => {
  try {
    const { srcCredentials, srcPath, destCredentials, destPath, transferId } = req.body;
    if (!srcCredentials || !srcPath || !destCredentials || !destPath) {
      return res.status(400).json({ error: 'Source and Destination credentials and paths required' });
    }

    const startTime = Date.now();
    if (transferId) {
      activeUploads.set(transferId, {
        status: 'transferring',
        transferred: 0,
        total: 0,
        percent: 0,
        speed: 0,
        startTime
      });
    }

    const result = await ftpManager.directTransfer(
      srcCredentials,
      srcPath,
      destCredentials,
      destPath,
      (info) => {
        if (transferId) {
          const elapsedSec = (Date.now() - startTime) / 1000;
          const speed = elapsedSec > 0 ? Math.round(info.transferred / elapsedSec) : 0;
          activeUploads.set(transferId, {
            status: 'transferring',
            transferred: info.transferred,
            total: info.total,
            percent: info.percent,
            speed,
            startTime
          });
        }
      }
    );

    if (transferId) {
      activeUploads.set(transferId, {
        status: 'completed',
        percent: 100,
        speed: 0
      });
      setTimeout(() => activeUploads.delete(transferId), 15000);
    }

    res.json(result);
  } catch (err) {
    if (req.body.transferId) {
      activeUploads.set(req.body.transferId, { status: 'error', error: err.message });
      setTimeout(() => activeUploads.delete(req.body.transferId), 15000);
    }
    res.status(500).json({ error: err.message });
  }
});

// Live Heartbeat check for discovered devices
app.post('/api/heartbeat', async (req, res) => {
  try {
    const { devices } = req.body;
    if (!devices || !Array.isArray(devices)) {
      return res.json({ statuses: {} });
    }

    const results = {};
    const probes = devices.map(async (dev) => {
      const key = `${dev.ip}:${dev.port}`;
      try {
        const probed = await probeFtpPort(dev.ip, Number(dev.port), 1200);
        if (probed) {
          results[key] = { status: 'active', latencyMs: probed.latencyMs };
        } else {
          results[key] = { status: 'sleeping' };
        }
      } catch (e) {
        results[key] = { status: 'offline' };
      }
    });

    await Promise.all(probes);
    res.json({ statuses: results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Rename Item
app.post('/api/ftp/rename', async (req, res) => {
  try {
    const credentials = parseCredentials(req);
    const { oldPath, newPath } = req.body;
    if (!oldPath || !newPath) return res.status(400).json({ error: 'Both oldPath and newPath required' });
    const result = await ftpManager.renameItem(credentials, oldPath, newPath);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. Production Static Frontend Serving
// ==========================================

// Check multiple candidate locations for client/dist (dev vs packaged Electron)
const candidateDistDirs = [
  process.env.DELTAFTP_STATIC_DIR,
  path.join(__dirname, '..', '..', 'client', 'dist'),
  path.join(__dirname, '..', 'client', 'dist'),
  process.resourcesPath ? path.join(process.resourcesPath, 'client', 'dist') : null,
  process.resourcesPath ? path.join(process.resourcesPath, 'app', 'client', 'dist') : null
].filter(Boolean);

let clientDist = candidateDistDirs.find(d => fs.existsSync(d) && fs.existsSync(path.join(d, 'index.html')));

if (clientDist) {
  console.log(`[DeltaFTP] Serving static frontend from: ${clientDist}`);
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Start Server listening on 0.0.0.0 so all LAN devices can reach it!
function startServer(port = PORT) {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, '0.0.0.0', () => {
      const primary = getPrimaryInterface();
      console.log(`\n======================================================`);
      console.log(`[DeltaFTP] Server running on http://localhost:${port}`);
      console.log(`[DeltaFTP] LAN Access URL: http://${primary.ip}:${port}`);
      console.log(`[DeltaFTP] Primary Subnet: ${primary.subnetPrefix}.0/24`);
      console.log(`======================================================\n`);
      resolve({ server, port, primary, app });
    });
    server.on('error', (err) => {
      reject(err);
    });
  });
}

if (require.main === module) {
  startServer(PORT).catch(err => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { app, startServer };
