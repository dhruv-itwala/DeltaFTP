const ftp = require('basic-ftp');
const mime = require('mime-types');
const path = require('path');
const fs = require('fs');
const os = require('os');
const archiver = require('archiver');
const { Readable, PassThrough } = require('stream');

/**
 * Detects whether the host represents a Windows Network Share (UNC path)
 * e.g. \\Vidya\_Shared_Drive or //Vidya/_Shared_Drive or local drive D:\Share
 */
function isUncOrLocalPath(host) {
  if (!host || typeof host !== 'string') return false;
  const trimmed = host.trim();
  return trimmed.startsWith('\\\\') || trimmed.startsWith('//') || /^[a-zA-Z]:[\\/]/.test(trimmed);
}

/**
 * Resolves a UNC or local path with subPath safely on Windows.
 */
function resolveUncPath(uncRoot, subPath = '/') {
  let root = (uncRoot || '').trim().replace(/\//g, '\\');
  if (root.startsWith('\\') && !root.startsWith('\\\\') && !root.startsWith('\\?\\')) {
    root = '\\' + root;
  }
  const cleanSubPath = (subPath || '/').replace(/^\/+/, '').replace(/\//g, '\\');
  if (!cleanSubPath || cleanSubPath === '.') return root;
  return path.win32.join(root, cleanSubPath);
}

/**
 * Creates and configures a basic-ftp Client instance with reasonable timeouts.
 */
function createFtpClient() {
  const client = new ftp.Client();
  client.ftp.verbose = false;
  client.ftp.timeout = 10000; // 10s timeout
  return client;
}

/**
 * Connects to the remote FTP server. Supports IP addresses and hostnames (e.g. 'Vidya', 'Vidya.local').
 */
async function connectClient(client, { host, port = 21, user = 'anonymous', password = '', secure = false }) {
  await client.access({
    host: host.trim(),
    port: Number(port) || 21,
    user: user || 'anonymous',
    password: password || '',
    secure: secure === true
  });
}

/**
 * Test connectivity to an FTP server OR a Windows Network Share (UNC path).
 */
async function testConnection(credentials) {
  if (isUncOrLocalPath(credentials.host)) {
    const targetPath = resolveUncPath(credentials.host, '/');
    try {
      if (!fs.existsSync(targetPath)) {
        throw new Error(`Windows Network Share not found: ${targetPath}. Check that the PC is turned on and file sharing is enabled.`);
      }
      await fs.promises.access(targetPath, fs.constants.R_OK);
      return { success: true, message: `Connected to Windows Share: ${targetPath}` };
    } catch (err) {
      throw new Error(`Windows Share Connection failed: ${err.message}`);
    }
  }

  const client = createFtpClient();
  try {
    await connectClient(client, credentials);
    client.close();
    return { success: true, message: 'Connected successfully to FTP server' };
  } catch (err) {
    client.close();
    throw new Error(`FTP Connection failed: ${err.message}`);
  }
}

/**
 * Lists files and directories at the specified path (FTP or Windows Network Share).
 */
async function listDirectory(credentials, remotePath = '/') {
  // 1. Windows Network Share (UNC / SMB path)
  if (isUncOrLocalPath(credentials.host)) {
    const fullPath = resolveUncPath(credentials.host, remotePath);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Path does not exist on share: ${fullPath}`);
    }

    const entries = await fs.promises.readdir(fullPath, { withFileTypes: true });
    const mapped = await Promise.all(entries.map(async (entry) => {
      const itemPath = path.win32.join(fullPath, entry.name);
      let size = 0;
      let modifiedAt = null;
      try {
        const stat = await fs.promises.stat(itemPath);
        size = stat.size;
        modifiedAt = stat.mtime;
      } catch {}

      const isDir = entry.isDirectory();
      const ext = isDir ? '' : path.extname(entry.name).toLowerCase().replace('.', '');
      return {
        name: entry.name,
        type: isDir ? 2 : 1,
        isDirectory: isDir,
        size,
        modifiedAt,
        extension: ext,
        mimeType: isDir ? 'directory' : (mime.lookup(entry.name) || 'application/octet-stream')
      };
    }));

    mapped.sort((a, b) => {
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });

    const normalizedPosixPath = remotePath.startsWith('/') ? remotePath : `/${remotePath}`;
    return {
      path: normalizedPosixPath,
      items: mapped,
      totalCount: mapped.length,
      isWindowsShare: true,
      uncRoot: resolveUncPath(credentials.host, '/')
    };
  }

  // 2. Standard FTP Client (IP or Computer Hostname)
  const client = createFtpClient();
  try {
    await connectClient(client, credentials);
    const normalizedPath = remotePath.startsWith('/') ? remotePath : `/${remotePath}`;
    const items = await client.list(normalizedPath);
    client.close();

    const mapped = items.map(item => {
      const isDir = item.isDirectory;
      const ext = isDir ? '' : path.extname(item.name).toLowerCase().replace('.', '');
      return {
        name: item.name,
        type: item.type,
        isDirectory: isDir,
        size: item.size || 0,
        modifiedAt: item.rawModifiedAt || null,
        extension: ext,
        mimeType: isDir ? 'directory' : (mime.lookup(item.name) || 'application/octet-stream')
      };
    });

    mapped.sort((a, b) => {
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });

    return {
      path: normalizedPath,
      items: mapped,
      totalCount: mapped.length,
      isWindowsShare: false
    };
  } catch (err) {
    client.close();
    throw err;
  }
}

/**
 * Stream a remote file directly to the HTTP response for inline preview or download.
 */
async function streamFile(credentials, remoteFilePath, res, inline = true) {
  // Windows Network Share
  if (isUncOrLocalPath(credentials.host)) {
    const fullPath = resolveUncPath(credentials.host, remoteFilePath);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: `File not found on share: ${fullPath}` });
    }
    const fileName = path.basename(fullPath);
    const contentType = mime.lookup(fileName) || 'application/octet-stream';
    const stat = await fs.promises.stat(fullPath);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', stat.size);
    if (!inline) {
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
    } else {
      res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(fileName)}"`);
    }

    const stream = fs.createReadStream(fullPath);
    stream.pipe(res);
    return;
  }

  // FTP Server
  const client = createFtpClient();
  try {
    await connectClient(client, credentials);
    const fileName = path.basename(remoteFilePath);
    const contentType = mime.lookup(fileName) || 'application/octet-stream';

    res.setHeader('Content-Type', contentType);
    if (!inline) {
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
    } else {
      res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(fileName)}"`);
    }

    await client.downloadTo(res, remoteFilePath);
    client.close();
  } catch (err) {
    client.close();
    if (!res.headersSent) {
      res.status(500).json({ error: `Failed to stream file: ${err.message}` });
    }
  }
}

/**
 * Upload a local file (from multer temp) to the remote target with real-time byte tracking.
 */
async function uploadFile(credentials, remoteDirPath, localFilePath, targetFileName, onProgress) {
  // Windows Network Share
  if (isUncOrLocalPath(credentials.host)) {
    const fullTargetDir = resolveUncPath(credentials.host, remoteDirPath);
    const destination = path.win32.join(fullTargetDir, targetFileName);
    await fs.promises.mkdir(fullTargetDir, { recursive: true });

    const totalBytes = fs.existsSync(localFilePath) ? fs.statSync(localFilePath).size : 0;
    await new Promise((resolve, reject) => {
      const readStream = fs.createReadStream(localFilePath);
      const writeStream = fs.createWriteStream(destination);
      let transferred = 0;
      readStream.on('data', (chunk) => {
        transferred += chunk.length;
        if (onProgress) {
          const percent = totalBytes > 0 ? Math.min(100, Math.round((transferred / totalBytes) * 100)) : 0;
          onProgress({ transferred, total: totalBytes, percent });
        }
      });
      writeStream.on('finish', () => {
        if (onProgress) onProgress({ transferred: totalBytes, total: totalBytes, percent: 100 });
        resolve();
      });
      writeStream.on('error', reject);
      readStream.on('error', reject);
      readStream.pipe(writeStream);
    });
    return { success: true, destination };
  }

  // FTP Server
  const client = createFtpClient();
  try {
    await connectClient(client, credentials);
    const totalBytes = fs.existsSync(localFilePath) ? fs.statSync(localFilePath).size : 0;

    if (onProgress) {
      client.trackProgress((info) => {
        const transferred = info.bytes;
        const percent = totalBytes > 0 ? Math.min(100, Math.round((transferred / totalBytes) * 100)) : 0;
        onProgress({ transferred, total: totalBytes, percent });
      });
    }

    const normalizedDir = remoteDirPath ? remoteDirPath.replace(/\\/g, '/') : '/';
    if (normalizedDir && normalizedDir !== '/') {
      await client.ensureDir(normalizedDir);
      await client.uploadFrom(localFilePath, targetFileName);
    } else {
      const destination = path.posix.join('/', targetFileName);
      await client.uploadFrom(localFilePath, destination);
    }

    if (onProgress) {
      onProgress({ transferred: totalBytes, total: totalBytes, percent: 100 });
    }

    client.trackProgress();
    client.close();
    return { success: true, destination };
  } catch (err) {
    client.trackProgress();
    client.close();
    throw err;
  }
}

/**
 * Save text/code content directly to a remote file.
 */
async function saveTextFile(credentials, remoteFilePath, content) {
  if (isUncOrLocalPath(credentials.host)) {
    const fullPath = resolveUncPath(credentials.host, remoteFilePath);
    await fs.promises.writeFile(fullPath, content, 'utf8');
    return { success: true, path: remoteFilePath };
  }

  const client = createFtpClient();
  try {
    await connectClient(client, credentials);
    const stream = Readable.from([Buffer.from(content, 'utf-8')]);
    await client.uploadFrom(stream, remoteFilePath);
    client.close();
    return { success: true, path: remoteFilePath };
  } catch (err) {
    client.close();
    throw err;
  }
}

/**
 * Download multiple files or directories as a ZIP archive on-the-fly.
 */
async function downloadAsZip(credentials, remotePaths, res, zipName = 'download.zip') {
  // Windows Network Share
  if (isUncOrLocalPath(credentials.host)) {
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(zipName)}"`);
    const archive = archiver('zip', { zlib: { level: 5 } });
    archive.pipe(res);
    for (const rPath of remotePaths) {
      const fullPath = resolveUncPath(credentials.host, rPath);
      if (fs.existsSync(fullPath)) {
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
          archive.directory(fullPath, path.basename(fullPath));
        } else {
          archive.file(fullPath, { name: path.basename(fullPath) });
        }
      }
    }
    await archive.finalize();
    return;
  }

  // FTP Server
  const client = createFtpClient();
  const tempDir = path.join(os.tmpdir(), `deltaftp-zip-${Date.now()}`);

  try {
    await connectClient(client, credentials);
    fs.mkdirSync(tempDir, { recursive: true });

    for (const rPath of remotePaths) {
      const baseName = path.basename(rPath);
      const targetLocal = path.join(tempDir, baseName);
      try {
        await client.downloadToDir(targetLocal, rPath);
      } catch (dirErr) {
        await client.downloadTo(targetLocal, rPath);
      }
    }
    client.close();

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(zipName)}"`);

    const archive = archiver('zip', { zlib: { level: 5 } });
    archive.pipe(res);
    archive.directory(tempDir, false);

    archive.on('end', () => {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch (e) {}
    });

    await archive.finalize();
  } catch (err) {
    client.close();
    try {
      if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
    } catch (e) {}
    if (!res.headersSent) {
      res.status(500).json({ error: `Zip creation failed: ${err.message}` });
    }
  }
}

/**
 * Direct Commander Mode file transfer (Phone <-> Phone, Phone <-> Windows Share, Share <-> Share).
 */
async function directTransfer(srcCredentials, srcPath, destCredentials, destPath, onProgress) {
  const isSrcUnc = isUncOrLocalPath(srcCredentials.host);
  const isDestUnc = isUncOrLocalPath(destCredentials.host);

  // Case 1: Windows Share -> Windows Share
  if (isSrcUnc && isDestUnc) {
    const fullSrc = resolveUncPath(srcCredentials.host, srcPath);
    const fileName = path.basename(fullSrc);
    const fullDestDir = resolveUncPath(destCredentials.host, destPath);
    const destFile = destPath.endsWith('/') ? path.win32.join(fullDestDir, fileName) : fullDestDir;
    await fs.promises.mkdir(path.dirname(destFile), { recursive: true });

    const totalSize = fs.existsSync(fullSrc) ? fs.statSync(fullSrc).size : 0;
    await new Promise((resolve, reject) => {
      const r = fs.createReadStream(fullSrc);
      const w = fs.createWriteStream(destFile);
      let transferred = 0;
      r.on('data', chunk => {
        transferred += chunk.length;
        if (onProgress) {
          const percent = totalSize > 0 ? Math.min(100, Math.round((transferred / totalSize) * 100)) : 0;
          onProgress({ transferred, total: totalSize, percent });
        }
      });
      w.on('finish', resolve);
      w.on('error', reject);
      r.on('error', reject);
      r.pipe(w);
    });
    return { success: true, destination: destFile };
  }

  // Case 2: FTP Phone -> Windows Share
  if (!isSrcUnc && isDestUnc) {
    const srcClient = createFtpClient();
    await connectClient(srcClient, srcCredentials);
    const fileName = path.basename(srcPath);
    const fullDestDir = resolveUncPath(destCredentials.host, destPath);
    const destFile = destPath.endsWith('/') ? path.win32.join(fullDestDir, fileName) : fullDestDir;
    await fs.promises.mkdir(path.dirname(destFile), { recursive: true });

    let fileSize = 0;
    try { fileSize = await srcClient.size(srcPath); } catch {}

    const writeStream = fs.createWriteStream(destFile);
    if (onProgress) {
      srcClient.trackProgress((info) => {
        const transferred = info.bytes;
        const percent = fileSize > 0 ? Math.min(100, Math.round((transferred / fileSize) * 100)) : 0;
        onProgress({ transferred, total: fileSize, percent });
      });
    }

    await srcClient.downloadTo(writeStream, srcPath);
    srcClient.trackProgress();
    srcClient.close();
    return { success: true, destination: destFile };
  }

  // Case 3: Windows Share -> FTP Phone
  if (isSrcUnc && !isDestUnc) {
    const destClient = createFtpClient();
    await connectClient(destClient, destCredentials);
    const fullSrc = resolveUncPath(srcCredentials.host, srcPath);
    const fileName = path.basename(fullSrc);
    const destFile = destPath.endsWith('/') ? path.posix.join(destPath, fileName) : destPath;
    const totalSize = fs.existsSync(fullSrc) ? fs.statSync(fullSrc).size : 0;

    if (onProgress) {
      destClient.trackProgress((info) => {
        const transferred = info.bytes;
        const percent = totalSize > 0 ? Math.min(100, Math.round((transferred / totalSize) * 100)) : 0;
        onProgress({ transferred, total: totalSize, percent });
      });
    }

    await destClient.uploadFrom(fullSrc, destFile);
    destClient.trackProgress();
    destClient.close();
    return { success: true, destination: destFile };
  }

  // Case 4: FTP Phone -> FTP Phone (Stream Pipe)
  const srcClient = createFtpClient();
  const destClient = createFtpClient();

  try {
    await Promise.all([
      connectClient(srcClient, srcCredentials),
      connectClient(destClient, destCredentials)
    ]);

    const fileName = path.basename(srcPath);
    const destinationFile = destPath.endsWith('/') 
      ? path.posix.join(destPath, fileName) 
      : destPath;

    let fileSize = 0;
    try {
      fileSize = await srcClient.size(srcPath);
    } catch (e) {}

    const pipeStream = new PassThrough();

    if (onProgress) {
      destClient.trackProgress((info) => {
        const transferred = info.bytes;
        const percent = fileSize > 0 ? Math.min(100, Math.round((transferred / fileSize) * 100)) : 0;
        onProgress({ transferred, total: fileSize, percent });
      });
    }

    await Promise.all([
      srcClient.downloadTo(pipeStream, srcPath),
      destClient.uploadFrom(pipeStream, destinationFile)
    ]);

    destClient.trackProgress();
    srcClient.close();
    destClient.close();

    return { success: true, destination: destinationFile };
  } catch (err) {
    srcClient.close();
    destClient.close();
    throw err;
  }
}

/**
 * Create a new directory.
 */
async function createDirectory(credentials, remoteDirPath) {
  if (isUncOrLocalPath(credentials.host)) {
    const fullPath = resolveUncPath(credentials.host, remoteDirPath);
    await fs.promises.mkdir(fullPath, { recursive: true });
    return { success: true, path: remoteDirPath };
  }

  const client = createFtpClient();
  try {
    await connectClient(client, credentials);
    await client.ensureDir(remoteDirPath);
    client.close();
    return { success: true, path: remoteDirPath };
  } catch (err) {
    client.close();
    throw err;
  }
}

/**
 * Delete a file or directory.
 */
async function deleteItem(credentials, remotePath, isDirectory = false) {
  if (isUncOrLocalPath(credentials.host)) {
    const fullPath = resolveUncPath(credentials.host, remotePath);
    await fs.promises.rm(fullPath, { recursive: true, force: true });
    return { success: true, path: remotePath };
  }

  const client = createFtpClient();
  try {
    await connectClient(client, credentials);
    if (isDirectory) {
      await client.removeDir(remotePath);
    } else {
      await client.remove(remotePath);
    }
    client.close();
    return { success: true, path: remotePath };
  } catch (err) {
    client.close();
    throw err;
  }
}

/**
 * Rename or move a file / directory.
 */
async function renameItem(credentials, oldPath, newPath) {
  if (isUncOrLocalPath(credentials.host)) {
    const oldFullPath = resolveUncPath(credentials.host, oldPath);
    const newFullPath = resolveUncPath(credentials.host, newPath);
    await fs.promises.rename(oldFullPath, newFullPath);
    return { success: true, oldPath, newPath };
  }

  const client = createFtpClient();
  try {
    await connectClient(client, credentials);
    await client.rename(oldPath, newPath);
    client.close();
    return { success: true, oldPath, newPath };
  } catch (err) {
    client.close();
    throw err;
  }
}

module.exports = {
  isUncOrLocalPath,
  resolveUncPath,
  testConnection,
  listDirectory,
  streamFile,
  uploadFile,
  saveTextFile,
  downloadAsZip,
  directTransfer,
  createDirectory,
  deleteItem,
  renameItem
};
