import React from 'react';
import { 
  Smartphone, 
  Laptop, 
  Server, 
  Key, 
  CheckCircle2, 
  Zap, 
  ArrowRight,
  ShieldCheck,
  Settings2
} from 'lucide-react';

export default function ServerCard({ server, onConnect, onConfigure }) {
  const isMobile = server.port === 2026 ||
                   server.port === 2121 || 
                   server.port === 2221 || 
                   server.port === 8021 || 
                   (server.detectedName && server.detectedName.toLowerCase().includes('phone')) ||
                   (server.detectedName && server.detectedName.toLowerCase().includes('mobile'));

  const displayName = server.savedDevice?.label || server.detectedName || 'FTP Server';
  const hasSaved = server.hasSavedCredential && server.savedDevice;

  return (
    <div className="group relative bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-indigo-500/50 rounded-2xl p-5 transition-all duration-200 shadow-lg hover:shadow-indigo-500/10 flex flex-col justify-between">
      
      {/* Top Header */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              isMobile 
                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' 
                : 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400'
            }`}>
              {isMobile ? <Smartphone className="w-6 h-6" /> : <Laptop className="w-6 h-6" />}
            </div>
            <div>
              <h3 className="font-semibold text-base text-white group-hover:text-indigo-300 transition-colors">
                {displayName}
              </h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-mono text-xs text-slate-400">
                  {server.ip}:{server.port}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                  <Zap className="w-3 h-3" />
                  {server.latencyMs}ms
                </span>
              </div>
            </div>
          </div>

          {/* Quick config button */}
          <button
            onClick={() => onConfigure(server)}
            className="p-1.5 text-slate-500 hover:text-slate-300 rounded-lg hover:bg-slate-800 transition-colors"
            title="Configure Credentials"
          >
            <Settings2 className="w-4 h-4" />
          </button>
        </div>

        {/* Banner Details */}
        {server.banner && (
          <div className="bg-slate-950/60 rounded-lg px-2.5 py-1.5 border border-slate-800/80 mb-4">
            <p className="text-[11px] font-mono text-slate-400 truncate" title={server.banner}>
              {server.banner}
            </p>
          </div>
        )}

        {/* Credentials Status */}
        <div className="flex items-center gap-2 mb-4">
          {hasSaved ? (
            <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-950/40 border border-emerald-800/50 px-2.5 py-1 rounded-md">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Saved login: <strong className="text-emerald-300">{server.savedDevice.username || 'anonymous'}</strong></span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 text-xs text-amber-400/90 bg-amber-950/30 border border-amber-800/40 px-2.5 py-1 rounded-md">
              <Key className="w-3.5 h-3.5" />
              <span>No credentials saved</span>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
        <button
          onClick={() => onConnect(server, hasSaved ? server.savedDevice : null)}
          className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-medium text-xs py-2.5 px-4 rounded-xl shadow-md shadow-indigo-600/20 transition-all"
        >
          <span>{hasSaved ? '1-Click Connect' : 'Connect'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

    </div>
  );
}
