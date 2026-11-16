const fs = require('fs');
const path = require('path');
const os = require('os');

// In packaged desktop apps, store persistent user data in %APPDATA%/DeltaFTP
// In local dev, store in server/data
const defaultAppDir = process.env.APPDATA 
  ? path.join(process.env.APPDATA, 'DeltaFTP')
  : path.join(os.homedir(), '.deltaftp');

const DATA_DIR = process.env.DELTAFTP_DATA_DIR || 
  (process.env.NODE_ENV === 'production' || process.versions.electron 
    ? path.join(defaultAppDir, 'data') 
    : path.join(__dirname, '..', 'data'));

const DEVICES_FILE = path.join(DATA_DIR, 'devices.json');

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function loadDevices() {
  if (!fs.existsSync(DEVICES_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(DEVICES_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading devices.json:', err.message);
    return [];
  }
}

function saveDevices(devices) {
  try {
    fs.writeFileSync(DEVICES_FILE, JSON.stringify(devices, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing devices.json:', err.message);
  }
}

/**
 * Get all saved devices with credentials.
 */
function getAllDevices() {
  return loadDevices();
}

/**
 * Add or update a saved device credential profile.
 */
function upsertDevice(deviceData) {
  const devices = loadDevices();
  const id = deviceData.id || `${deviceData.lastIp || 'device'}_${deviceData.lastPort || 21}_${Date.now()}`;
  
  const existingIndex = devices.findIndex(d => 
    d.id === id || 
    (deviceData.label && d.label.toLowerCase() === deviceData.label.toLowerCase()) ||
    (deviceData.lastIp && d.lastIp === deviceData.lastIp && d.lastPort === deviceData.lastPort)
  );

  const device = {
    id,
    label: deviceData.label || 'Saved FTP Device',
    username: deviceData.username !== undefined ? deviceData.username : 'anonymous',
    password: deviceData.password || '',
    lastIp: deviceData.lastIp || '',
    lastPort: Number(deviceData.lastPort) || 2121,
    bannerSignature: deviceData.bannerSignature || '',
    notes: deviceData.notes || '',
    updatedAt: new Date().toISOString()
  };

  if (existingIndex >= 0) {
    devices[existingIndex] = { ...devices[existingIndex], ...device };
  } else {
    device.createdAt = new Date().toISOString();
    devices.push(device);
  }

  saveDevices(devices);
  return device;
}

/**
 * Delete a saved device by ID.
 */
function deleteDevice(id) {
  const devices = loadDevices();
  const filtered = devices.filter(d => d.id !== id);
  saveDevices(filtered);
  return { success: true, count: filtered.length };
}

/**
 * Matches an actively scanned server to saved devices.
 * Matches by exact IP:port first, then by matching banner signature or label.
 */
function findMatchingSavedDevice(server) {
  const devices = loadDevices();
  
  // 1. Check exact last IP and port
  const exact = devices.find(d => d.lastIp === server.ip && d.lastPort === server.port);
  if (exact) return exact;

  // 2. Check banner signature match (useful when IP shifted!)
  if (server.banner) {
    const bannerMatch = devices.find(d => 
      d.bannerSignature && 
      server.banner.toLowerCase().includes(d.bannerSignature.toLowerCase())
    );
    if (bannerMatch) return bannerMatch;
  }

  return null;
}

module.exports = {
  getAllDevices,
  upsertDevice,
  deleteDevice,
  findMatchingSavedDevice
};
