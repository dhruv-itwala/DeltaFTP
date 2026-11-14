const net = require('net');
const { getPrimaryInterface, getActiveInterfaces } = require('./utils/networkUtils');

// Ports commonly used by mobile phone FTP apps and desktop servers
const DEFAULT_FTP_PORTS = [2026, 2121, 21, 2221, 8021, 21212];

/**
 * Probes a single host & port for an active FTP service with banner extraction.
 * @param {string} ip
 * @param {number} port
 * @param {number} timeoutMs
 * @returns {Promise<object|null>}
 */
function probeFtpPort(ip, port, timeoutMs = 600) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const socket = new net.Socket();
    let banner = '';
    let connected = false;
    let resolved = false;

    function finish(result) {
      if (resolved) return;
      resolved = true;
      try {
        socket.destroy();
      } catch (e) {
        // ignore
      }
      resolve(result);
    }

    socket.setTimeout(timeoutMs);

    socket.on('connect', () => {
      connected = true;
      const latencyMs = Date.now() - startTime;
      
      // Wait briefly for the server's 220 greeting banner
      const bannerTimeout = setTimeout(() => {
        finish({
          ip,
          port,
          latencyMs,
          banner: banner.trim() || 'FTP Service (No Banner)',
          detectedName: inferDeviceName(banner, port),
          ftpUrl: `ftp://${ip}:${port}`
        });
      }, 700);

      socket.on('data', (chunk) => {
        clearTimeout(bannerTimeout);
        banner += chunk.toString('utf-8');
        finish({
          ip,
          port,
          latencyMs,
          banner: banner.trim(),
          detectedName: inferDeviceName(banner, port),
          ftpUrl: `ftp://${ip}:${port}`
        });
      });
    });

    socket.on('timeout', () => {
      finish(null);
    });

    socket.on('error', () => {
      finish(null);
    });

    try {
      socket.connect(port, ip);
    } catch (err) {
      finish(null);
    }
  });
}

/**
 * Attempts to parse a human-readable name from the FTP greeting banner.
 */
function inferDeviceName(banner, port) {
  const lower = (banner || '').toLowerCase();
  if (lower.includes('wifi ftp')) return 'Android Phone (WiFi FTP Server)';
  if (lower.includes('solid explorer')) return 'Android Phone (Solid Explorer)';
  if (lower.includes('primitive')) return 'Android Phone (Primitive FTPd)';
  if (lower.includes('file manager')) return 'Mobile Phone (File Manager)';
  if (lower.includes('mi ') || lower.includes('xiaomi') || lower.includes('shareme')) return 'Xiaomi Phone (ShareMe / Mi)';
  if (lower.includes('pyftpdlib')) return 'Python FTP Server';
  if (lower.includes('filezilla')) return 'Desktop PC (FileZilla Server)';
  if (lower.includes('microsoft') || lower.includes('iis')) return 'Windows PC (IIS FTP)';
  if (lower.includes('pure-ftpd') || lower.includes('vsftpd')) return 'Linux PC / NAS (FTP)';
  
  if (port === 2026 || port === 2121 || port === 2221) return `Mobile Phone FTP (${port})`;
  if (port === 21) return 'Standard FTP Server (Port 21)';
  return `FTP Server (${port})`;
}

/**
 * Concurrently scans an entire subnet prefix (e.g. "192.168.1") across specified ports.
 * Uses a controlled concurrency worker pool to avoid socket exhaustion.
 */
async function scanSubnet(options = {}) {
  const subnetPrefix = options.subnetPrefix || getPrimaryInterface().subnetPrefix;
  const ports = options.ports && options.ports.length > 0 ? options.ports : DEFAULT_FTP_PORTS;
  const concurrency = options.concurrency || 80;
  const timeoutMs = options.timeoutMs || 500;

  // Build target list
  const targets = [];
  for (let i = 1; i <= 254; i++) {
    const ip = `${subnetPrefix}.${i}`;
    for (const port of ports) {
      targets.push({ ip, port });
    }
  }

  const foundServers = [];
  let index = 0;

  // Worker function consuming from the shared target queue
  async function worker() {
    while (index < targets.length) {
      const current = targets[index++];
      if (!current) break;
      const res = await probeFtpPort(current.ip, current.port, timeoutMs);
      if (res) {
        foundServers.push(res);
      }
    }
  }

  const workers = [];
  const workerCount = Math.min(concurrency, targets.length);
  for (let w = 0; w < workerCount; w++) {
    workers.push(worker());
  }

  await Promise.all(workers);

  // Sort by IP and port
  foundServers.sort((a, b) => {
    const ipCompare = a.ip.localeCompare(b.ip, undefined, { numeric: true });
    return ipCompare !== 0 ? ipCompare : a.port - b.port;
  });

  return {
    scannedSubnet: `${subnetPrefix}.0/24`,
    portsScanned: ports,
    totalProbed: targets.length,
    foundCount: foundServers.length,
    servers: foundServers
  };
}

module.exports = {
  DEFAULT_FTP_PORTS,
  probeFtpPort,
  scanSubnet
};
