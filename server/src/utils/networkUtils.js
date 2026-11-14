const os = require('os');

/**
 * Returns all active IPv4 network interfaces on this machine.
 * Skips loopback (127.0.0.1) and internal interfaces.
 */
function getActiveInterfaces() {
  const interfaces = os.networkInterfaces();
  const results = [];

  for (const [name, addrs] of Object.entries(interfaces)) {
    for (const addr of addrs) {
      if (addr.family === 'IPv4' && !addr.internal) {
        // Derive /24 subnet prefix e.g. "192.168.1"
        const parts = addr.address.split('.');
        const subnetPrefix = `${parts[0]}.${parts[1]}.${parts[2]}`;

        results.push({
          interfaceName: name,
          ip: addr.address,
          netmask: addr.netmask,
          subnetPrefix: subnetPrefix,
          mac: addr.mac,
          isWifi: /wi-?fi|wlan|wireless|802\.11/i.test(name),
          isHotspot: parts[0] === '192' && parts[1] === '168' && parts[2] === '43'
        });
      }
    }
  }

  return results;
}

/**
 * Picks the most probable active Wi-Fi / LAN interface for default scanning.
 */
function getPrimaryInterface() {
  const interfaces = getActiveInterfaces();
  if (interfaces.length === 0) {
    return {
      interfaceName: 'fallback',
      ip: '192.168.1.1',
      subnetPrefix: '192.168.1',
      isWifi: true
    };
  }

  // Priority 1: Mobile Hotspot (192.168.43.x)
  const hotspot = interfaces.find(i => i.isHotspot);
  if (hotspot) return hotspot;

  // Priority 2: Wi-Fi interface
  const wifi = interfaces.find(i => i.isWifi);
  if (wifi) return wifi;

  // Priority 3: Common private class C (192.168.x.x)
  const lan192 = interfaces.find(i => i.ip.startsWith('192.168.'));
  if (lan192) return lan192;

  // Priority 4: First available non-internal
  return interfaces[0];
}

module.exports = {
  getActiveInterfaces,
  getPrimaryInterface
};
