import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import ServerCard from './components/ServerCard';
import ConnectModal from './components/ConnectModal';
import SavedDevicesModal from './components/SavedDevicesModal';
import FileExplorer from './components/FileExplorer';
import FilePreviewModal from './components/FilePreviewModal';
import UploadModal from './components/UploadModal';
import NewFolderModal from './components/NewFolderModal';

import { 
  getNetworkInfo, 
  scanNetwork, 
  getSavedDevices,
  probeHost 
} from './api/client';

import { 
  Radio, 
  Wifi, 
  RotateCw, 
  Smartphone, 
  Laptop, 
  CheckCircle2, 
  AlertCircle, 
  Search, 
  ShieldCheck,
  HelpCircle,
  PlusCircle,
  ExternalLink
} from 'lucide-react';

export default function App() {
  const [networkInfo, setNetworkInfo] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [discoveredServers, setDiscoveredServers] = useState([]);
  const [savedDevices, setSavedDevices] = useState([]);
  const [activeConnection, setActiveConnection] = useState(null);

  // Modals state
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [selectedServerForConnect, setSelectedServerForConnect] = useState(null);
  const [initialCredsForConnect, setInitialCredsForConnect] = useState(null);

  const [savedDevicesModalOpen, setSavedDevicesModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadPath, setUploadPath] = useState('/');
  const [newFolderModalOpen, setNewFolderModalOpen] = useState(false);
  const [newFolderPath, setNewFolderPath] = useState('/');

  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [previewPath, setPreviewPath] = useState('/');

  // Manual search / direct connect input
  const [manualIp, setManualIp] = useState('');
  const [manualPort, setManualPort] = useState(2026);
  const [manualProbing, setManualProbing] = useState(false);
  const [manualError, setManualError] = useState(null);

  // Scanned ports list
  const [portsInput, setPortsInput] = useState(() => {
    return localStorage.getItem('deltaftp_ports') || '2026, 2121, 21, 2221, 8021';
  });

  const getParsedPorts = () => {
    const list = portsInput
      .split(',')
      .map(p => Number(p.trim()))
      .filter(p => !isNaN(p) && p > 0 && p <= 65535);
    return list.length > 0 ? list : [2026, 2121, 21, 2221, 8021];
  };

  const handlePortsChange = (newVal) => {
    setPortsInput(newVal);
    localStorage.setItem('deltaftp_ports', newVal);
  };

  // Initial load
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const net = await getNetworkInfo();
      setNetworkInfo(net);

      const devs = await getSavedDevices();
      setSavedDevices(devs);

      // Perform initial quick scan including port 2026
      handleScan(net?.primary?.subnetPrefix);
    } catch (err) {
      console.error('Error loading initial data:', err);
    }
  };

  const refreshSavedDevices = async () => {
    try {
      const devs = await getSavedDevices();
      setSavedDevices(devs);
    } catch (err) {
      console.error('Error loading saved devices:', err);
    }
  };

  const handleScan = async (overrideSubnet, customPorts) => {
    setIsScanning(true);
    try {
      const prefix = overrideSubnet || networkInfo?.primary?.subnetPrefix;
      const ports = customPorts || getParsedPorts();
      const res = await scanNetwork({ subnetPrefix: prefix, ports });
      setScanResult(res);
      setDiscoveredServers(res.servers || []);
    } catch (err) {
      console.error('Scan failed:', err);
    } finally {
      setIsScanning(false);
    }
  };

  const getEnrichedServer = (server) => {
    if (!server) return server;
    const match = savedDevices.find(d => 
      (d.lastIp === server.ip && Number(d.lastPort) === Number(server.port)) ||
      (d.bannerSignature && server.banner && server.banner.toLowerCase().includes(d.bannerSignature.toLowerCase()))
    );
    return {
      ...server,
      hasSavedCredential: !!match,
      savedDevice: match || server.savedDevice || null
    };
  };

  const handleManualProbe = async (e) => {
    e.preventDefault();
    if (!manualIp) return;
    setManualProbing(true);
    setManualError(null);

    try {
      const res = await probeHost(manualIp.trim(), Number(manualPort));
      if (res.found && res.server) {
        const enriched = getEnrichedServer(res.server);
        setSelectedServerForConnect(enriched);
        setInitialCredsForConnect(enriched.savedDevice || null);
        setConnectModalOpen(true);
      } else {
        setManualError(`No active FTP server found on ${manualIp}:${manualPort}`);
      }
    } catch (err) {
      setManualError(err.response?.data?.error || err.message || 'Probe failed');
    } finally {
      setManualProbing(false);
    }
  };

  const handleConnectClick = (server, savedCreds) => {
    const creds = savedCreds || getEnrichedServer(server).savedDevice;
    if (creds) {
      // 1-Click Connect directly!
      setActiveConnection({
        host: server.ip,
        port: server.port,
        user: creds.username || 'anonymous',
        password: creds.password || ''
      });
    } else {
      // Prompt modal for credentials
      setSelectedServerForConnect(server);
      setInitialCredsForConnect(null);
      setConnectModalOpen(true);
    }
  };

  const handleConfigureClick = (server) => {
    const enriched = getEnrichedServer(server);
    setSelectedServerForConnect(enriched);
    setInitialCredsForConnect(enriched.savedDevice || null);
    setConnectModalOpen(true);
  };

  const handleSelectSavedDevice = (device) => {
    if (device.lastIp) {
      setActiveConnection({
        host: device.lastIp,
        port: device.lastPort || 2121,
        user: device.username || 'anonymous',
        password: device.password || ''
      });
    } else {
      setSelectedServerForConnect(null);
      setInitialCredsForConnect(device);
      setConnectModalOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100">
      
      {/* Top Navbar */}
      <Navbar
        networkInfo={networkInfo}
        isScanning={isScanning}
        onStartScan={() => handleScan()}
        onOpenSavedDevices={() => setSavedDevicesModalOpen(true)}
        onOpenManualConnect={() => {
          setSelectedServerForConnect(null);
          setInitialCredsForConnect(null);
          setConnectModalOpen(true);
        }}
        activeConnection={activeConnection}
        onDisconnect={() => setActiveConnection(null)}
      />

      {/* Main View Area */}
      <main className="flex-1">
        {activeConnection ? (
          
          /* Active File Explorer */
          <FileExplorer
            credentials={activeConnection}
            onDisconnect={() => setActiveConnection(null)}
            onPreviewFile={(file, path) => {
              setPreviewFile(file);
              setPreviewPath(path);
              setPreviewModalOpen(true);
            }}
            onOpenUpload={(path) => {
              setUploadPath(path);
              setUploadModalOpen(true);
            }}
            onOpenNewFolder={(path) => {
              setNewFolderPath(path);
              setNewFolderModalOpen(true);
            }}
          />

        ) : (

          /* Scanner & Discovery Dashboard */
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
            
            {/* Hero / Banner */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-950/80 via-slate-900 to-slate-900 border border-indigo-900/40 p-6 sm:p-8 shadow-2xl">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-4">
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  <span>Wi-Fi Network Scanner Active</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2">
                  Cross-Device LAN FTP Hub
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed mb-6">
                  Automatically detects your 3 phones and 2 laptops on the Wi-Fi network even when DHCP changes their IP address. 1-click connect, browse, stream videos, view photos, and share files.
                </p>

                {/* Subnet quick info & Scan button */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => handleScan()}
                    disabled={isScanning}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg shadow-indigo-600/30 transition-all disabled:opacity-60"
                  >
                    <RotateCw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
                    <span>{isScanning ? 'Scanning Subnet...' : 'Scan Subnet Now'}</span>
                  </button>

                  <div className="flex items-center gap-2 bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-1.5 text-xs">
                    <span className="text-slate-400">Subnet:</span>
                    <strong className="text-slate-200 font-mono">{networkInfo?.primary?.subnetPrefix || '192.168.0'}.0/24</strong>
                  </div>

                  <div className="flex items-center gap-2 bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-1.5 text-xs">
                    <span className="text-slate-400">Ports to Scan:</span>
                    <input
                      type="text"
                      value={portsInput}
                      onChange={(e) => handlePortsChange(e.target.value)}
                      placeholder="2026, 2121, 21..."
                      className="bg-transparent border-none text-indigo-300 font-mono focus:outline-none w-48 text-xs font-semibold"
                      title="Edit ports to scan separated by commas"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Direct IP Quick Probe Bar */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
              <form onSubmit={handleManualProbe} className="flex flex-col sm:flex-row items-center gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-400 shrink-0">
                  <PlusCircle className="w-4 h-4 text-indigo-400" />
                  <span className="font-medium text-slate-300">Quick Probe Host:</span>
                </div>
                <input
                  type="text"
                  value={manualIp}
                  onChange={(e) => setManualIp(e.target.value)}
                  placeholder="e.g. 192.168.0.45"
                  className="bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs font-mono text-slate-100 flex-1 focus:outline-none w-full sm:w-auto"
                />
                <input
                  type="number"
                  value={manualPort}
                  onChange={(e) => setManualPort(e.target.value)}
                  placeholder="Port (2121)"
                  className="bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs font-mono text-slate-100 w-24 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={manualProbing || !manualIp}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition-colors disabled:opacity-50"
                >
                  {manualProbing ? 'Probing...' : 'Probe & Connect'}
                </button>
              </form>
              {manualError && (
                <p className="text-xs text-rose-400 mt-2">{manualError}</p>
              )}
            </div>

            {/* Discovered FTP Servers Grid */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-white">Discovered FTP Servers</h2>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    {discoveredServers.length} online
                  </span>
                </div>
                {scanResult && (
                  <span className="text-xs text-slate-500">
                    Probed {scanResult.totalProbed} target sockets in {scanResult.scannedSubnet}
                  </span>
                )}
              </div>

              {discoveredServers.length === 0 ? (
                /* Empty state with helpful setup instructions */
                <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-8 text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center mx-auto">
                    <Smartphone className="w-8 h-8" />
                  </div>
                  <div className="max-w-md mx-auto">
                    <h3 className="text-base font-semibold text-white mb-1">
                      No FTP Servers Detected on {networkInfo?.primary?.subnetPrefix || '192.168.0'}.0/24
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-6">
                      Make sure your phones or laptops have their FTP server app turned on and are connected to this Wi-Fi network.
                    </p>

                    <div className="text-left bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 space-y-3 text-xs">
                      <div className="flex items-center gap-2 text-indigo-300 font-semibold">
                        <HelpCircle className="w-4 h-4" />
                        <span>Recommended Mobile FTP Apps:</span>
                      </div>
                      <ul className="space-y-2 text-slate-300">
                        <li className="flex items-start gap-2">
                          <span className="text-indigo-400 font-bold">•</span>
                          <span><strong>WiFi FTP Server</strong> (by Medha Apps) — default port 2121, lightweight, 1-tap start.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-indigo-400 font-bold">•</span>
                          <span><strong>Solid Explorer</strong> — Built-in FTP Server under Toolbox (port 2121).</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-indigo-400 font-bold">•</span>
                          <span><strong>Primitive FTPd</strong> (F-Droid) — Open source, ports 21 or 2221.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-indigo-400 font-bold">•</span>
                          <span><strong>ShareMe / Mi File Manager</strong> — Tap "Share to PC" (port 2121).</span>
                        </li>
                      </ul>
                    </div>

                    <div className="pt-4">
                      <button
                        onClick={() => handleScan()}
                        className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all"
                      >
                        Scan Again
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {discoveredServers.map((server, idx) => {
                    const enriched = getEnrichedServer(server);
                    return (
                      <ServerCard
                        key={idx}
                        server={enriched}
                        onConnect={handleConnectClick}
                        onConfigure={handleConfigureClick}
                      />
                    );
                  })}
                </div>
              )}
            </div>

          </div>

        )}
      </main>

      {/* Modals */}
      <ConnectModal
        isOpen={connectModalOpen}
        onClose={() => setConnectModalOpen(false)}
        server={selectedServerForConnect}
        initialCredentials={initialCredsForConnect}
        onDeviceSaved={refreshSavedDevices}
        onConnectSuccess={(creds) => {
          setActiveConnection(creds);
          refreshSavedDevices();
        }}
      />

      <SavedDevicesModal
        isOpen={savedDevicesModalOpen}
        onClose={() => setSavedDevicesModalOpen(false)}
        devices={savedDevices}
        onRefresh={refreshSavedDevices}
        onSelectDevice={handleSelectSavedDevice}
      />

      <FilePreviewModal
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        file={previewFile}
        currentPath={previewPath}
        credentials={activeConnection}
      />

      <UploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        currentPath={uploadPath}
        credentials={activeConnection}
        onUploadSuccess={() => {
          // File explorer re-renders on upload
        }}
      />

      <NewFolderModal
        isOpen={newFolderModalOpen}
        onClose={() => setNewFolderModalOpen(false)}
        currentPath={newFolderPath}
        credentials={activeConnection}
        onSuccess={() => {
          // Folder created
        }}
      />

    </div>
  );
}
