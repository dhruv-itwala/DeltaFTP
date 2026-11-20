import React, { useState, useEffect, useRef } from 'react';
import Navbar from './components/Navbar';
import ServerCard from './components/ServerCard';
import ConnectModal from './components/ConnectModal';
import SavedDevicesModal from './components/SavedDevicesModal';
import FileExplorer from './components/FileExplorer';
import FilePreviewModal from './components/FilePreviewModal';
import UploadModal from './components/UploadModal';
import NewFolderModal from './components/NewFolderModal';
import QrCodeModal from './components/QrCodeModal';
import LightboxModal from './components/LightboxModal';
import AudioPlayerBar from './components/AudioPlayerBar';
import DualPaneExplorer from './components/DualPaneExplorer';

import { 
  getNetworkInfo, 
  scanNetwork, 
  getSavedDevices,
  probeHost,
  checkDeviceHeartbeat
} from './api/client';

import { 
  Radio, 
  RotateCw, 
  Smartphone, 
  HelpCircle,
  PlusCircle,
  Loader2,
  CheckCircle2,
  Wifi,
  Columns
} from 'lucide-react';

export default function App() {
  const [networkInfo, setNetworkInfo] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [discoveredServers, setDiscoveredServers] = useState([]);
  const [savedDevices, setSavedDevices] = useState([]);
  const [connectingServerKey, setConnectingServerKey] = useState(null);

  // Heartbeat statuses: { "ip:port": { status: 'active' | 'sleeping' | 'offline', latencyMs } }
  const [heartbeats, setHeartbeats] = useState({});

  // Multi-Session Connections state (persisted across page reloads)
  const [sessions, setSessions] = useState(() => {
    try {
      const saved = localStorage.getItem('deltaftp_sessions');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [activeSessionId, setActiveSessionId] = useState(() => {
    try {
      return localStorage.getItem('deltaftp_active_session_id') || null;
    } catch {
      return null;
    }
  });

  const [dualPaneMode, setDualPaneMode] = useState(() => {
    try {
      return localStorage.getItem('deltaftp_dual_pane') === 'true';
    } catch {
      return false;
    }
  });

  // Modals state
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [selectedServerForConnect, setSelectedServerForConnect] = useState(null);
  const [initialCredsForConnect, setInitialCredsForConnect] = useState(null);

  const [savedDevicesModalOpen, setSavedDevicesModalOpen] = useState(false);
  const [qrCodeModalOpen, setQrCodeModalOpen] = useState(false);

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadPath, setUploadPath] = useState('/');
  const [newFolderModalOpen, setNewFolderModalOpen] = useState(false);
  const [newFolderPath, setNewFolderPath] = useState('/');

  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [previewPath, setPreviewPath] = useState('/');

  // Lightbox Modal state
  const [lightboxData, setLightboxData] = useState({
    isOpen: false,
    images: [],
    index: 0,
    path: '/'
  });

  // Sticky Background Audio Player state
  const [audioTrack, setAudioTrack] = useState(null);
  const [audioPlaylist, setAudioPlaylist] = useState([]);

  // Manual search / direct connect input
  const [manualIp, setManualIp] = useState('');
  const [manualPort, setManualPort] = useState(2026);
  const [manualProbing, setManualProbing] = useState(false);
  const [manualError, setManualError] = useState(null);

  // Scanned ports list
  const [portsInput, setPortsInput] = useState(() => {
    return localStorage.getItem('deltaftp_ports') || '2026, 2121, 21, 2221, 8021';
  });

  // Persist sessions and activeSessionId to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('deltaftp_sessions', JSON.stringify(sessions));
    } catch (e) {
      console.error('Failed to save sessions:', e);
    }
  }, [sessions]);

  useEffect(() => {
    try {
      if (activeSessionId) {
        localStorage.setItem('deltaftp_active_session_id', activeSessionId);
      } else {
        localStorage.removeItem('deltaftp_active_session_id');
      }
    } catch (e) {
      console.error('Failed to save active session id:', e);
    }
  }, [activeSessionId]);

  useEffect(() => {
    try {
      localStorage.setItem('deltaftp_dual_pane', dualPaneMode ? 'true' : 'false');
    } catch (e) {
      console.error('Failed to save dual pane mode:', e);
    }
  }, [dualPaneMode]);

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

  // Initial load: fast cached restore + deferred background subnet scan
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      // 1. Immediately restore cached servers from previous session for 0ms delay
      try {
        const cached = localStorage.getItem('deltaftp_cached_servers');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setDiscoveredServers(parsed);
          }
        }
      } catch (e) {}

      // 2. Fetch network info and saved credentials concurrently
      const [net, devs] = await Promise.all([
        getNetworkInfo().catch(() => null),
        getSavedDevices().catch(() => [])
      ]);
      
      if (net) setNetworkInfo(net);
      if (devs) setSavedDevices(devs);

      // 3. Defer subnet scan slightly so initial UI renders at 60fps with zero socket lag
      setTimeout(() => {
        handleScan(net?.primary?.subnetPrefix);
      }, 700);
    } catch (err) {
      console.error('Error loading initial data:', err);
    }
  };

  // Cache discovered servers for instant restore on subsequent reloads
  useEffect(() => {
    try {
      if (discoveredServers && discoveredServers.length > 0) {
        localStorage.setItem('deltaftp_cached_servers', JSON.stringify(discoveredServers));
      }
    } catch (e) {}
  }, [discoveredServers]);

  const refreshSavedDevices = async () => {
    try {
      const devs = await getSavedDevices();
      setSavedDevices(devs);
    } catch (err) {
      console.error('Error loading saved devices:', err);
    }
  };

  const handleScan = async (overrideSubnet, customPorts) => {
    if (isScanning) return;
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

  // Heartbeat & Sleep Detector Periodic Loop
  useEffect(() => {
    if (discoveredServers.length === 0) return;

    const runHeartbeats = async () => {
      try {
        const statuses = await checkDeviceHeartbeat(discoveredServers);
        setHeartbeats(statuses || {});
      } catch (err) {
        // Silently handle heartbeat polling error
      }
    };

    runHeartbeats();
    const interval = setInterval(runHeartbeats, 14000);
    return () => clearInterval(interval);
  }, [discoveredServers]);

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
    if (manualProbing || !manualIp) return;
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

  // Connect & Session Management
  const addOrSwitchSession = (creds, label, initialPath = '/') => {
    const sessionId = `${creds.host}:${creds.port}`;
    setSessions(prev => {
      const existing = prev.find(s => s.id === sessionId);
      if (existing) {
        return prev.map(s => s.id === sessionId ? { ...s, credentials: creds, label: label || s.label } : s);
      }
      return [
        ...prev,
        {
          id: sessionId,
          label: label || `${creds.host}:${creds.port}`,
          credentials: creds,
          currentPath: initialPath
        }
      ];
    });
    setActiveSessionId(sessionId);
    setDualPaneMode(false);
  };

  const handleConnectClick = async (server, savedCreds) => {
    const creds = savedCreds || getEnrichedServer(server).savedDevice;
    if (creds) {
      // 1-Click Connect directly!
      const key = `${server.ip}:${server.port}`;
      setConnectingServerKey(key);
      try {
        const fullCreds = {
          host: server.ip,
          port: server.port,
          user: creds.username || 'anonymous',
          password: creds.password || ''
        };
        addOrSwitchSession(fullCreds, creds.label || server.detectedName);
      } finally {
        setConnectingServerKey(null);
      }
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
      const fullCreds = {
        host: device.lastIp,
        port: device.lastPort || 2026,
        user: device.username || 'anonymous',
        password: device.password || ''
      };
      addOrSwitchSession(fullCreds, device.label);
      setSavedDevicesModalOpen(false);
    } else {
      setSelectedServerForConnect(null);
      setInitialCredsForConnect(device);
      setConnectModalOpen(true);
    }
  };

  const handleCloseSession = (sessionId) => {
    setSessions(prev => {
      const remaining = prev.filter(s => s.id !== sessionId);
      if (activeSessionId === sessionId) {
        setActiveSessionId(remaining.length > 0 ? remaining[0].id : null);
      }
      return remaining;
    });
  };

  const handleUpdateSessionPath = (sessionId, newPath) => {
    setSessions(prev => 
      prev.map(s => s.id === sessionId ? { ...s, currentPath: newPath } : s)
    );
  };

  // Find active session
  const activeSession = sessions.find(s => s.id === activeSessionId) || null;

  // Pairing QR URL (points to current laptop on local LAN)
  const qrPairingUrl = networkInfo?.primary?.ip 
    ? `http://${networkInfo.primary.ip}:${window.location.port || '5000'}`
    : window.location.origin;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-900 transition-colors pb-16">
      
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
        onOpenQrCode={() => setQrCodeModalOpen(true)}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={(id) => {
          setActiveSessionId(id);
          setDualPaneMode(false);
        }}
        onCloseSession={handleCloseSession}
        dualPaneMode={dualPaneMode}
        onToggleDualPane={() => setDualPaneMode(prev => !prev)}
        onGoHome={() => {
          setActiveSessionId(null);
          setDualPaneMode(false);
        }}
      />

      {/* Main View Area */}
      <main className="flex-1">
        {dualPaneMode && sessions.length > 0 ? (
          
          /* Dual-Pane Commander Mode (Direct Phone-to-Phone Transfer) */
          <DualPaneExplorer
            sessions={sessions}
            onCloseDualPane={() => setDualPaneMode(false)}
          />

        ) : activeSession ? (
          
          /* Active Single-Server File Explorer */
          <FileExplorer
            key={activeSession.id}
            credentials={activeSession.credentials}
            initialPath={activeSession.currentPath || '/'}
            onPathChange={(newPath) => handleUpdateSessionPath(activeSession.id, newPath)}
            onDisconnect={() => handleCloseSession(activeSession.id)}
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
            onPlayAudio={(track, playlist) => {
              setAudioTrack(track);
              setAudioPlaylist(playlist);
            }}
            onOpenGalleryLightbox={(images, index, path) => {
              setLightboxData({
                isOpen: true,
                images,
                index,
                path
              });
            }}
          />

        ) : (

          /* Scanner & Discovery Dashboard */
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-200">
            
            {/* Hero / Banner with Light Theme Craft */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-50/90 via-white to-slate-50 border border-slate-200/90 p-6 sm:p-8 shadow-xs">
              
              {/* Subtle Animated Radar Pulse Background when Scanning */}
              {isScanning && (
                <div className="absolute top-1/2 right-12 -translate-y-1/2 pointer-events-none hidden lg:block">
                  <div className="relative w-48 h-48 flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border-2 border-indigo-200 animate-pulse-ring" />
                    <div className="absolute w-32 h-32 rounded-full border border-indigo-300 animate-pulse-ring" style={{ animationDelay: '0.6s' }} />
                    <div className="w-16 h-16 rounded-full bg-indigo-50 border border-indigo-400 flex items-center justify-center text-indigo-600">
                      <Radio className="w-8 h-8 animate-spin" />
                    </div>
                  </div>
                </div>
              )}

              <div className="max-w-2xl relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold mb-4">
                  <Radio className={`w-3.5 h-3.5 ${isScanning ? 'animate-pulse text-indigo-600' : 'text-indigo-500'}`} />
                  <span>Wi-Fi Network Scanner Active</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 mb-2">
                  Cross-Device LAN FTP Hub
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed mb-6 font-normal">
                  Automatically detects your 3 phones and 2 laptops on the Wi-Fi network even when DHCP changes their IP address. 1-click connect, browse, stream videos, view photos, dual-pane transfer, and share files.
                </p>

                {/* Subnet quick info & Scan button */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => handleScan()}
                    disabled={isScanning}
                    className={`flex items-center gap-2 text-xs font-semibold px-5 py-2.5 rounded-xl shadow-xs transition-all duration-150 ${
                      isScanning 
                        ? 'bg-indigo-400 text-white cursor-not-allowed' 
                        : 'bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white shadow-indigo-600/20'
                    }`}
                  >
                    {isScanning ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RotateCw className="w-4 h-4" />
                    )}
                    <span>{isScanning ? 'Scanning Subnet...' : 'Scan Subnet Now'}</span>
                  </button>

                  <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs shadow-2xs">
                    <span className="text-slate-500 font-medium">Subnet:</span>
                    <strong className="text-slate-900 font-mono font-semibold">{networkInfo?.primary?.subnetPrefix || '192.168.0'}.0/24</strong>
                  </div>

                  <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs shadow-2xs">
                    <span className="text-slate-500 font-medium">Ports:</span>
                    <input
                      type="text"
                      disabled={isScanning}
                      value={portsInput}
                      onChange={(e) => handlePortsChange(e.target.value)}
                      placeholder="2026, 2121, 21..."
                      className="bg-transparent border-none text-indigo-700 font-mono focus:outline-none w-44 text-xs font-semibold disabled:opacity-50"
                      title="Edit ports to scan separated by commas"
                    />
                  </div>

                  {sessions.length > 0 && (
                    <button
                      onClick={() => setDualPaneMode(true)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold shadow-2xs transition-all"
                    >
                      <Columns className="w-3.5 h-3.5" />
                      <span>Open Dual-Pane ({sessions.length})</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Direct IP Quick Probe Bar */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
              <form onSubmit={handleManualProbe} className="flex flex-col sm:flex-row items-center gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-600 shrink-0 font-medium">
                  <PlusCircle className="w-4 h-4 text-indigo-600" />
                  <span className="font-semibold text-slate-800">Quick Probe Host:</span>
                </div>
                <input
                  type="text"
                  disabled={manualProbing}
                  value={manualIp}
                  onChange={(e) => setManualIp(e.target.value)}
                  placeholder="e.g. 192.168.0.159"
                  className="bg-slate-50 border border-slate-300 focus:border-indigo-600 focus:bg-white rounded-xl px-3 py-2 text-xs font-mono text-slate-900 flex-1 focus:outline-none w-full sm:w-auto transition-colors disabled:opacity-50"
                />
                <input
                  type="number"
                  disabled={manualProbing}
                  value={manualPort}
                  onChange={(e) => setManualPort(e.target.value)}
                  placeholder="Port (2026)"
                  className="bg-slate-50 border border-slate-300 focus:border-indigo-600 focus:bg-white rounded-xl px-3 py-2 text-xs font-mono text-slate-900 w-24 focus:outline-none transition-colors disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={manualProbing || !manualIp}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 border border-slate-200/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 shadow-2xs"
                >
                  {manualProbing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                      <span>Probing...</span>
                    </>
                  ) : (
                    <span>Probe &amp; Connect</span>
                  )}
                </button>
              </form>
              {manualError && (
                <p className="text-xs text-rose-600 font-medium mt-2">{manualError}</p>
              )}
            </div>

            {/* Discovered FTP Servers Grid */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">Discovered FTP Servers</h2>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {discoveredServers.length} online
                  </span>
                </div>
                {scanResult && (
                  <span className="text-xs text-slate-500 font-medium">
                    Probed {scanResult.totalProbed} sockets in {scanResult.scannedSubnet}
                  </span>
                )}
              </div>

              {discoveredServers.length === 0 ? (
                /* Empty state with helpful setup instructions */
                <div className="bg-white border border-slate-200/90 rounded-2xl p-8 text-center space-y-4 shadow-xs">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200/80 flex items-center justify-center mx-auto shadow-2xs">
                    <Smartphone className="w-8 h-8" />
                  </div>
                  <div className="max-w-md mx-auto">
                    <h3 className="text-base font-bold text-slate-900 mb-1">
                      No FTP Servers Detected on {networkInfo?.primary?.subnetPrefix || '192.168.0'}.0/24
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed mb-6 font-medium">
                      Make sure your phones or laptops have their FTP server app turned on and are connected to this Wi-Fi network.
                    </p>

                    <div className="text-left bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                      <div className="flex items-center gap-2 text-indigo-800 font-bold">
                        <HelpCircle className="w-4 h-4 text-indigo-600" />
                        <span>Recommended Mobile FTP Apps:</span>
                      </div>
                      <ul className="space-y-2 text-slate-700 font-medium">
                        <li className="flex items-start gap-2">
                          <span className="text-indigo-600 font-bold">•</span>
                          <span><strong>Xiaomi / Redmi / POCO File Manager</strong> — Tap "Share to PC" / "Start" (port 2026 / 2121).</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-indigo-600 font-bold">•</span>
                          <span><strong>WiFi FTP Server</strong> (by Medha Apps) — lightweight, 1-tap start.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-indigo-600 font-bold">•</span>
                          <span><strong>Solid Explorer</strong> — Built-in FTP Server under Toolbox (port 2121).</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-indigo-600 font-bold">•</span>
                          <span><strong>Primitive FTPd</strong> (F-Droid) — Open source, ports 21 or 2221.</span>
                        </li>
                      </ul>
                    </div>

                    <div className="pt-4">
                      <button
                        onClick={() => handleScan()}
                        disabled={isScanning}
                        className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm shadow-indigo-600/20 transition-all disabled:opacity-50"
                      >
                        {isScanning ? 'Scanning...' : 'Scan Again'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {discoveredServers.map((server, idx) => {
                    const enriched = getEnrichedServer(server);
                    const key = `${server.ip}:${server.port}`;
                    return (
                      <ServerCard
                        key={idx}
                        server={enriched}
                        heartbeat={heartbeats[key]}
                        isConnecting={connectingServerKey === key}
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

      {/* Sticky Bottom Audio Player Bar */}
      {audioTrack && (
        <AudioPlayerBar
          track={audioTrack}
          playlist={audioPlaylist}
          onTrackChange={(newTrack) => setAudioTrack(newTrack)}
          onClose={() => setAudioTrack(null)}
        />
      )}

      {/* Modals */}
      <ConnectModal
        isOpen={connectModalOpen}
        onClose={() => setConnectModalOpen(false)}
        server={selectedServerForConnect}
        initialCredentials={initialCredsForConnect}
        onDeviceSaved={refreshSavedDevices}
        onConnectSuccess={(creds) => {
          addOrSwitchSession(creds, selectedServerForConnect?.detectedName);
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

      <QrCodeModal
        isOpen={qrCodeModalOpen}
        onClose={() => setQrCodeModalOpen(false)}
        url={qrPairingUrl}
      />

      <FilePreviewModal
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        file={previewFile}
        currentPath={previewPath}
        credentials={activeSession?.credentials}
      />

      <LightboxModal
        isOpen={lightboxData.isOpen}
        onClose={() => setLightboxData(prev => ({ ...prev, isOpen: false }))}
        images={lightboxData.images}
        initialIndex={lightboxData.index}
        currentPath={lightboxData.path}
        credentials={activeSession?.credentials}
      />

      <UploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        currentPath={uploadPath}
        credentials={activeSession?.credentials}
        onUploadSuccess={() => {
          // File explorer reloads automatically
        }}
      />

      <NewFolderModal
        isOpen={newFolderModalOpen}
        onClose={() => setNewFolderModalOpen(false)}
        currentPath={newFolderPath}
        credentials={activeSession?.credentials}
        onSuccess={() => {
          // Folder created
        }}
      />

      {/* Version Watermark & Creator Info */}
      <footer className="mt-auto py-4 border-t border-slate-200/60 bg-white/60 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800">DeltaFTP v1.0.0</span>
            <span className="text-slate-300">•</span>
            <span>Engineered by <strong className="text-slate-700">Dhruv Itwala</strong></span>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <a href="/landing" target="_blank" rel="noopener noreferrer" className="hover:text-indigo-600 font-medium transition-colors">
              Product Showcase &amp; Downloads
            </a>
            <span>•</span>
            <span>© 2026 Dhruv Itwala. All Rights Reserved.</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
