import React from 'react';
import { 
  Wifi, 
  RotateCw, 
  Bookmark, 
  PlusCircle, 
  Radio,
  Loader2,
  LogOut
} from 'lucide-react';

export default function Navbar({ 
  networkInfo, 
  isScanning, 
  onStartScan, 
  onOpenSavedDevices, 
  onOpenManualConnect,
  activeConnection,
  onDisconnect,
  isDisconnecting
}) {
  const primary = networkInfo?.primary;

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 transition-colors shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center shadow-md shadow-indigo-500/20 text-white">
            <Radio className={`w-5 h-5 ${isScanning ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-slate-900">DeltaFTP</span>
              <span className="text-[10px] uppercase font-bold tracking-wide px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                LAN Hub
              </span>
            </div>
            <p className="text-xs text-slate-500 hidden sm:block">
              Cross-device auto-scanner &amp; web file manager
            </p>
          </div>
        </div>

        {/* Network Status Badge */}
        <div className="hidden md:flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-slate-100/80 border border-slate-200 text-xs text-slate-700">
          <div className="flex items-center gap-1.5 font-medium">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <Wifi className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-slate-600">{primary?.interfaceName || 'LAN'}:</span>
            <span className="font-mono text-emerald-700 font-semibold">{primary?.ip || 'Detecting...'}</span>
          </div>
          <span className="text-slate-300">|</span>
          <div className="text-slate-500">
            <span>Subnet: </span>
            <span className="font-mono text-slate-700 font-semibold">{primary ? `${primary.subnetPrefix}.0/24` : '...'}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {activeConnection ? (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl shadow-xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
              </span>
              <span className="text-xs text-emerald-900 font-mono font-medium hidden sm:inline">
                {activeConnection.host}:{activeConnection.port}
              </span>
              <button
                onClick={onDisconnect}
                disabled={isDisconnecting}
                className="flex items-center gap-1 text-xs bg-white hover:bg-slate-100 text-slate-700 font-medium px-2.5 py-1 rounded-lg border border-slate-200 transition-colors shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
                title="Disconnect from FTP"
              >
                {isDisconnecting ? <Loader2 className="w-3 h-3 animate-spin" /> : <LogOut className="w-3 h-3" />}
                <span>Disconnect</span>
              </button>
            </div>
          ) : (
            <>
              <button
                onClick={onOpenSavedDevices}
                disabled={isScanning}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                title="Saved Devices & Passwords"
              >
                <Bookmark className="w-3.5 h-3.5 text-indigo-600" />
                <span className="hidden sm:inline">Saved Vault</span>
              </button>

              <button
                onClick={onOpenManualConnect}
                disabled={isScanning}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                title="Direct Connect to IP"
              >
                <PlusCircle className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden sm:inline">Direct IP</span>
              </button>

              <button
                onClick={onStartScan}
                disabled={isScanning}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white shadow-sm transition-all duration-150 ${
                  isScanning 
                    ? 'bg-indigo-400 cursor-not-allowed shadow-none' 
                    : 'bg-indigo-600 hover:bg-indigo-700 active:scale-95 shadow-indigo-600/20'
                }`}
              >
                {isScanning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RotateCw className="w-3.5 h-3.5" />
                )}
                <span>{isScanning ? 'Scanning...' : 'Scan Wi-Fi'}</span>
              </button>
            </>
          )}
        </div>

      </div>
    </header>
  );
}
