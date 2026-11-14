const ftp = require('basic-ftp');
const mime = require('mime-types');
const path = require('path');
const fs = require('fs');
const os = require('os');
const archiver = require('archiver');
const { Readable, PassThrough } = require('stream');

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
 * Connects to the remote FTP server.
 */
async function connectClient(client, { host, port = 21, user = 'anonymous', password = '', secure = false }) {
  await client.access({
    host,
    port: Number(port),
    user: user || 'anonymous',
    password: password || '',
    secure: secure === true
  });
}

/**
 * Test connectivity and authentication to an FTP server.
 */
async function testConnection(credentials) {
  const client = createFtpClient();
  try {
    await connectClient(client, credentials);
    client.close();
    return { success: true, message: 'Connected successfully' };
  } catch (err) {
    client.close();
    throw new Error(`FTP Connection failed: ${err.message}`);
  }
}

/**
 * Lists files and directories at the specified path.
 */
async function listDirectory(credentials, remotePath = '/') {
  const client = createFtpClient();
  try {
    await connectClient(client, credentials);
    
    // Ensure clean absolute path
    const normalizedPath = remotePath.startsWith('/') ? remotePath : `/${remotePath}`;
    
    const items = await client.list(normalizedPath);
    client.close();

    // Map into clean structured objects for frontend
    const mapped = items.map(item => {
      const isDir = item.isDirectory;
      const ext = isDir ? '' : path.extname(item.name).toLowerCase().replace('.', '');
      
      return {
        name: item.name,
        type: item.type, // 1: file, 2: dir, 3: symlink
        isDirectory: isDir,
        size: item.size || 0,
        modifiedAt: item.rawModifiedAt || null,
        extension: ext,
        mimeType: isDir ? 'directory' : (mime.lookup(item.name) || 'application/octet-stream')
      };
    });

    // Sort directories first, then alphabetically
    mapped.sort((a, b) => {
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });

    return {
      path: normalizedPath,
      items: mapped,
      totalCount: mapped.length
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
  const client = createFtpClient();
  try {
    await connectClient(client, credentials);

    const fileName = path.basename(remoteFilePath);
    const contentType = mime.lookup(fileName) || 'application/octet-stream';

    // Set appropriate headers for preview vs download attachment
    res.setHeader('Content-Type', contentType);
    if (!inline) {
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
    } else {
      res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(fileName)}"`);
    }

    // Pipe download stream to Express response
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
 * Upload a local file (from multer temp) to the remote FTP server with real-time byte tracking.
 */
async function uploadFile(credentials, remoteDirPath, localFilePath, targetFileName, onProgress) {
  const client = createFtpClient();
  try {
    await connectClient(client, credentials);

    const totalBytes = fs.existsSync(localFilePath) ? fs.statSync(localFilePath).size : 0;

    if (onProgress) {
      client.trackProgress((info) => {
        const transferred = info.bytes;
        const percent = totalBytes > 0 ? Math.min(100, Math.round((transferred / totalBytes) * 100)) : 0;
        onProgress({
          transferred,
          total: totalBytes,
          percent
        });
      });
    }

    const destination = path.posix.join(remoteDirPath, targetFileName);
    await client.uploadFrom(localFilePath, destination);

    if (onProgress) {
      onProgress({
        transferred: totalBytes,
        total: totalBytes,
        percent: 100
      });
    }

    client.trackProgress(); // unregister handler
    client.close();

    return { success: true, destination };
  } catch (err) {
    client.trackProgress();
    client.close();
    throw err;
  }
}

/**
 * Save text/code content directly to a remote FTP file using a Readable stream.
 */
async function saveTextFile(credentials, remoteFilePath, content) {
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
  const client = createFtpClient();
  const tempDir = path.join(os.tmpdir(), `deltaftp-zip-${Date.now()}`);

  try {
    await connectClient(client, credentials);
    fs.mkdirSync(tempDir, { recursive: true });

    // Download requested items into tempDir
    for (const rPath of remotePaths) {
      const baseName = path.basename(rPath);
      const targetLocal = path.join(tempDir, baseName);
      
      try {
        // Try downloading as directory first
        await client.downloadToDir(targetLocal, rPath);
      } catch (dirErr) {
        // If not directory, download as single file
        await client.downloadTo(targetLocal, rPath);
      }
    }
    client.close();

    // Stream zip to response
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(zipName)}"`);

    const archive = archiver('zip', { zlib: { level: 5 } });
    archive.pipe(res);
    archive.directory(tempDir, false);

    archive.on('end', () => {
      // Cleanup tempDir after response completes
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch (e) {
        // ignore cleanup error
      }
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
 * Direct Phone-to-Phone streaming file transfer.
 * Streams data from Source FTP -> Destination FTP without touching host disk!
 */
async function directTransfer(srcCredentials, srcPath, destCredentials, destPath, onProgress) {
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

    // Get file size from source for progress
    let fileSize = 0;
    try {
      fileSize = await srcClient.size(srcPath);
    } catch (e) {
      // some mobile FTP servers don't support SIZE, fallback to 0
    }

    const pipeStream = new PassThrough();

    if (onProgress) {
      destClient.trackProgress((info) => {
        const transferred = info.bytes;
        const percent = fileSize > 0 ? Math.min(100, Math.round((transferred / fileSize) * 100)) : 0;
        onProgress({
          transferred,
          total: fileSize,
          percent
        });
      });
    }

    // Run download from source into pipe, and upload from pipe to destination concurrently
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
 * Create a new remote directory.
 */
async function createDirectory(credentials, remoteDirPath) {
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
 * Delete a remote file or directory.
 */
async function deleteItem(credentials, remotePath, isDirectory = false) {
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
 * Rename or move a remote file / directory.
 */
async function renameItem(credentials, oldPath, newPath) {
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
