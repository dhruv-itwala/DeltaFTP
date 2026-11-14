import React from 'react';
import { 
  Wifi, 
  RotateCw, 
  Smartphone, 
  Bookmark, 
  PlusCircle, 
  HardDrive,
  Radio
} from 'lucide-react';

export default function Navbar({ 
  networkInfo, 
  isScanning, 
  onStartScan, 
  onOpenSavedDevices, 
  onOpenManualConnect,
  activeConnection,
  onDisconnect
}) {
  const primary = networkInfo?.primary;

  return (
    <header className="sticky top-0 z-40 bg-slate-900/80 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-400 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Radio className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-white">DeltaFTP</span>
              <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                LAN Hub
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Auto-discover &amp; manage mobile &amp; laptop FTP servers
            </p>
          </div>
        </div>

        {/* Network Status Badge */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/60 text-xs text-slate-300">
          <Wifi className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-slate-400">{primary?.interfaceName || 'LAN'}:</span>
          <span className="font-mono text-emerald-300 font-medium">{primary?.ip || 'Detecting...'}</span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-400">Subnet:</span>
          <span className="font-mono text-slate-200">{primary ? `${primary.subnetPrefix}.0/24` : '...'}</span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {activeConnection ? (
            <div className="flex items-center gap-2 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1.5 rounded-lg">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-xs text-emerald-300 font-mono hidden sm:inline">
                {activeConnection.host}:{activeConnection.port}
              </span>
              <button
                onClick={onDisconnect}
                className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded transition-colors"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <>
              <button
                onClick={onOpenSavedDevices}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 transition-colors"
                title="Saved Devices & Passwords"
              >
                <Bookmark className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden sm:inline">Saved Vault</span>
              </button>

              <button
                onClick={onOpenManualConnect}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 transition-colors"
                title="Direct Connect to IP"
              >
                <PlusCircle className="w-3.5 h-3.5 text-slate-400" />
                <span className="hidden sm:inline">Direct IP</span>
              </button>

              <button
                onClick={onStartScan}
                disabled={isScanning}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white shadow-md transition-all ${
                  isScanning 
                    ? 'bg-indigo-600/60 cursor-not-allowed' 
                    : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/25 active:scale-95'
                }`}
              >
                <RotateCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                <span>{isScanning ? 'Scanning...' : 'Scan Wi-Fi'}</span>
              </button>
            </>
          )}
        </div>

      </div>
    </header>
  );
}
