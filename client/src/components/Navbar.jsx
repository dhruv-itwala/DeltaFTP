import React from 'react';
import { 
  Wifi, 
  RotateCw, 
  Bookmark, 
  PlusCircle, 
  Radio, 
  Loader2, 
  LogOut, 
  QrCode, 
  Smartphone, 
  HardDrive,
  Columns, 
  X,
  Download
} from 'lucide-react';

export default function Navbar({ 
  networkInfo, 
  isScanning, 
  onStartScan, 
  onOpenSavedDevices, 
  onOpenManualConnect,
  onOpenQrCode,
  sessions = [],
  activeSessionId,
  onSelectSession,
  onCloseSession,
  dualPaneMode,
  onToggleDualPane,
  onGoHome
}) {
  const primary = networkInfo?.primary;
  const hasActiveSessions = sessions.length > 0;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-2xs">
      {/* Primary Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand Logo & Title */}
        <div 
          onClick={onGoHome}
          className="flex items-center gap-3 cursor-pointer group"
          title="Back to Discovery Dashboard"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center shadow-md shadow-indigo-500/20 text-white group-hover:scale-105 transition-transform">
            <Radio className={`w-5 h-5 ${isScanning ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors">
                DeltaFTP
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wide px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                v1.0.0
              </span>
            </div>
            <p className="text-xs text-slate-500 hidden sm:block">
              Engineered by <strong className="text-slate-700 font-semibold">Dhruv Itwala</strong>
            </p>
          </div>
        </div>

        {/* Network Status Badge */}
        <div className="hidden lg:flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-slate-100/80 border border-slate-200 text-xs text-slate-700">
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

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          
          {/* Product Showcase & Download Link */}
          <a
            href="/landing"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100 border border-indigo-200/60 shadow-2xs transition-colors"
            title="Open Product Showcase & Desktop Downloads"
          >
            <Download className="w-4 h-4 text-indigo-600" />
            <span className="hidden sm:inline">Get .EXE</span>
          </a>

          {/* QR Code Instant Pairing Button */}
          <button
            onClick={onOpenQrCode}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-2xs transition-colors"
            title="Scan QR Code to open on phones instantly"
          >
            <QrCode className="w-4 h-4 text-indigo-600" />
            <span className="hidden sm:inline">Phone QR</span>
          </button>

          {/* Dual Pane Mode Toggle (if sessions >= 1) */}
          {hasActiveSessions && (
            <button
              onClick={onToggleDualPane}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                dualPaneMode
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-2xs'
              }`}
              title="Toggle Dual-Pane Commander Mode"
            >
              <Columns className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dual-Pane</span>
            </button>
          )}

          {/* Saved Vault Button */}
          <button
            onClick={onOpenSavedDevices}
            disabled={isScanning}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-2xs transition-colors disabled:opacity-50"
            title="Saved Device Credentials"
          >
            <Bookmark className="w-3.5 h-3.5 text-indigo-600" />
            <span className="hidden sm:inline">Vault</span>
          </button>

          {/* Direct Connect (IP, Hostname or Windows Share) */}
          <button
            onClick={onOpenManualConnect}
            disabled={isScanning}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-2xs transition-colors disabled:opacity-50"
            title="Connect directly to IP, Computer Name, or Windows Shared Drive"
          >
            <PlusCircle className="w-3.5 h-3.5 text-indigo-600" />
            <span className="hidden sm:inline">Connect</span>
          </button>

          {/* Scan Wi-Fi Button */}
          <button
            onClick={onStartScan}
            disabled={isScanning}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white shadow-sm transition-all ${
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

        </div>

      </div>

      {/* Multi-Session Tabs Bar (Appears when 1 or more sessions are active) */}
      {hasActiveSessions && !dualPaneMode && (
        <div className="bg-slate-50/90 border-t border-slate-200/80 px-4 sm:px-6 lg:px-8 py-1.5 flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
            <button
              onClick={onGoHome}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-colors shrink-0"
            >
              + Scanner Hub
            </button>

            <span className="text-slate-300">|</span>

            {sessions.map((session) => {
              const isActive = session.id === activeSessionId;
              const isShare = session.credentials?.isWindowsShare || 
                (typeof session.credentials?.host === 'string' && (session.credentials.host.startsWith('\\') || session.credentials.host.startsWith('//')));
              return (
                <div
                  key={session.id}
                  onClick={() => onSelectSession(session.id)}
                  className={`group flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-semibold cursor-pointer transition-all shrink-0 ${
                    isActive
                      ? 'bg-white text-indigo-700 border border-slate-200 shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-200/60'
                  }`}
                >
                  {isShare ? (
                    <HardDrive className="w-3.5 h-3.5 text-indigo-600" />
                  ) : (
                    <Smartphone className="w-3.5 h-3.5 text-indigo-600" />
                  )}
                  <span className="font-mono">
                    {session.label || (isShare ? session.credentials.host : `${session.credentials.host}:${session.credentials.port}`)}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseSession(session.id);
                    }}
                    className="p-0.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-slate-100 transition-colors"
                    title="Disconnect Session"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </header>
  );
}
