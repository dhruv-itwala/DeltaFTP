import React from 'react';
import { X, Bookmark, Trash2, ArrowRight, ShieldCheck, Smartphone, Laptop } from 'lucide-react';
import { deleteDevice } from '../api/client';

export default function SavedDevicesModal({ 
  isOpen, 
  onClose, 
  devices, 
  onRefresh, 
  onSelectDevice 
}) {
  if (!isOpen) return null;

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (confirm('Delete this saved device and its credentials?')) {
      await deleteDevice(id);
      onRefresh();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Bookmark className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-sm">
                Saved Device Vault
              </h3>
              <p className="text-xs text-slate-400">
                Remembered IDs &amp; passwords for quick auto-connection
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content list */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {devices.length === 0 ? (
            <div className="text-center py-10">
              <Bookmark className="w-10 h-10 text-slate-600 mx-auto mb-2 opacity-50" />
              <p className="text-sm font-medium text-slate-300">No saved devices yet</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                When you connect to an FTP server, check "Save in Credential Vault" to store it here.
              </p>
            </div>
          ) : (
            devices.map((device) => {
              const isMobile = device.lastPort === 2121 || device.lastPort === 2221 || device.lastPort === 8021;
              return (
                <div 
                  key={device.id}
                  onClick={() => {
                    onSelectDevice(device);
                    onClose();
                  }}
                  className="group flex items-center justify-between p-4 rounded-xl bg-slate-950/60 hover:bg-slate-800 border border-slate-800/80 hover:border-indigo-500/40 cursor-pointer transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300 group-hover:text-indigo-400 group-hover:bg-indigo-500/10 transition-colors">
                      {isMobile ? <Smartphone className="w-5 h-5" /> : <Laptop className="w-5 h-5" />}
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-white group-hover:text-indigo-300 transition-colors">
                        {device.label}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-xs text-slate-400">
                          {device.lastIp ? `${device.lastIp}:${device.lastPort}` : `Port: ${device.lastPort}`}
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                          User: <strong className="text-slate-200">{device.username || 'anonymous'}</strong>
                        </span>
                        {device.password && (
                          <>
                            <span className="text-slate-600">•</span>
                            <span className="text-xs text-slate-400">
                              Pass: <span className="font-mono text-emerald-400">••••••</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => handleDelete(device.id, e)}
                      className="p-2 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-700/50 transition-colors"
                      title="Delete saved device"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="p-2 text-slate-400 group-hover:text-indigo-400 transition-colors">
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

      </div>
    </div>
  );
}
