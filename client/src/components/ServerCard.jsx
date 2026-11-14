import React from 'react';
import { 
  Smartphone, 
  Laptop, 
  Key, 
  Zap, 
  ArrowRight,
  ShieldCheck,
  Settings2,
  Loader2,
  Moon,
  Activity
} from 'lucide-react';

export default function ServerCard({ server, onConnect, onConfigure, isConnecting, heartbeat }) {
  const isMobile = server.port === 2026 ||
                   server.port === 2121 || 
                   server.port === 2221 || 
                   server.port === 8021 || 
                   (server.detectedName && server.detectedName.toLowerCase().includes('phone')) ||
                   (server.detectedName && server.detectedName.toLowerCase().includes('mobile'));

  const displayName = server.savedDevice?.label || server.detectedName || 'FTP Server';
  const hasSaved = server.hasSavedCredential && server.savedDevice;

  // Heartbeat status calculation
  const isSleeping = heartbeat?.status === 'sleeping';
  const isHeartbeatActive = heartbeat?.status === 'active';
  const latency = heartbeat?.latencyMs || server.latencyMs;

  return (
    <div className={`group relative bg-white hover:bg-slate-50/50 border rounded-2xl p-5 transition-all duration-200 shadow-xs hover:shadow-md flex flex-col justify-between ${
      isSleeping ? 'border-amber-200/90 bg-amber-50/10' : 'border-slate-200/80 hover:border-indigo-300'
    }`}>
      
      {/* Top Header */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 duration-200 ${
              isMobile 
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-600' 
                : 'bg-indigo-50 border border-indigo-200 text-indigo-600'
            }`}>
              {isMobile ? <Smartphone className="w-6 h-6" /> : <Laptop className="w-6 h-6" />}
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 group-hover:text-indigo-600 transition-colors">
                {displayName}
              </h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-mono text-xs font-medium text-slate-600">
                  {server.ip}:{server.port}
                </span>

                {isSleeping ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-medium" title="Device unresponsive - likely phone screen off or background sleep">
                    <Moon className="w-3 h-3 text-amber-500 animate-pulse" />
                    Sleep Mode
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-medium">
                    <Zap className="w-3 h-3 text-emerald-500" />
                    {latency}ms
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick config button */}
          <button
            onClick={() => onConfigure(server)}
            disabled={isConnecting}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50"
            title="Configure Credentials"
          >
            <Settings2 className="w-4 h-4" />
          </button>
        </div>

        {/* Banner Details */}
        {server.banner && (
          <div className="bg-slate-50 rounded-xl px-3 py-1.5 border border-slate-200/70 mb-4">
            <p className="text-[11px] font-mono text-slate-600 truncate" title={server.banner}>
              {server.banner}
            </p>
          </div>
        )}

        {/* Credentials Status */}
        <div className="flex items-center gap-2 mb-4">
          {hasSaved ? (
            <div className="inline-flex items-center gap-1.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-lg">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Saved login: <strong className="text-emerald-950 font-semibold">{server.savedDevice.username || 'anonymous'}</strong></span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 text-xs text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded-lg">
              <Key className="w-3.5 h-3.5 text-amber-600" />
              <span>No credentials saved</span>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
        <button
          onClick={() => onConnect(server, hasSaved ? server.savedDevice : null)}
          disabled={isConnecting}
          className={`flex-1 flex items-center justify-center gap-2 font-semibold text-xs py-2.5 px-4 rounded-xl shadow-xs transition-all duration-150 ${
            isConnecting
              ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
              : hasSaved
                ? 'bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-emerald-600/20'
                : 'bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white shadow-indigo-600/20'
          }`}
        >
          {isConnecting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Connecting...</span>
            </>
          ) : (
            <>
              <span>{hasSaved ? '1-Click Connect' : 'Connect'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>

    </div>
  );
}
