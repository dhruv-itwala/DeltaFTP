import React, { useState } from 'react';
import { X, Bookmark, Trash2, ArrowRight, ShieldCheck, Smartphone, Laptop, Loader2 } from 'lucide-react';
import { deleteDevice } from '../api/client';

export default function SavedDevicesModal({ 
  isOpen, 
  onClose, 
  devices, 
  onRefresh, 
  onSelectDevice 
}) {
  if (!isOpen) return null;

  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (confirm('Delete this saved device and its credentials from the vault?')) {
      setDeletingId(id);
      try {
        await deleteDevice(id);
        await onRefresh();
      } finally {
        setDeletingId(null);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white border border-slate-200/90 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/60">
              <Bookmark className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Saved Device Vault
              </h3>
              <p className="text-xs text-slate-500">
                Remembered IDs &amp; passwords for quick 1-click access
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content list */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {devices.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 border border-slate-200 flex items-center justify-center mx-auto mb-3">
                <Bookmark className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-800">No saved devices yet</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                When you connect to an FTP server, check "Save in Credential Vault" to store it here.
              </p>
            </div>
          ) : (
            devices.map((device) => {
              const isMobile = device.lastPort === 2026 || device.lastPort === 2121 || device.lastPort === 2221 || device.lastPort === 8021;
              const isDeleting = deletingId === device.id;

              return (
                <div 
                  key={device.id}
                  onClick={() => {
                    if (!isDeleting) {
                      onSelectDevice(device);
                      onClose();
                    }
                  }}
                  className={`group flex items-center justify-between p-4 rounded-xl bg-slate-50 hover:bg-indigo-50/40 border border-slate-200 hover:border-indigo-300 cursor-pointer transition-all shadow-2xs ${isDeleting ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 group-hover:text-indigo-600 group-hover:border-indigo-200 transition-colors shadow-2xs">
                      {isMobile ? <Smartphone className="w-5 h-5" /> : <Laptop className="w-5 h-5" />}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                        {device.label}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-xs text-slate-600">
                          {device.lastIp ? `${device.lastIp}:${device.lastPort}` : `Port: ${device.lastPort}`}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-xs text-slate-600 flex items-center gap-1 font-medium">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          User: <strong className="text-slate-900 font-semibold">{device.username || 'anonymous'}</strong>
                        </span>
                        {device.password && (
                          <>
                            <span className="text-slate-300">•</span>
                            <span className="text-xs text-slate-500 font-medium">
                              Pass: <span className="font-mono text-emerald-700">••••••</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => handleDelete(device.id, e)}
                      disabled={isDeleting}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors disabled:opacity-50"
                      title="Delete saved device"
                    >
                      {isDeleting ? <Loader2 className="w-4 h-4 animate-spin text-rose-600" /> : <Trash2 className="w-4 h-4" />}
                    </button>
                    <div className="p-2 text-slate-400 group-hover:text-indigo-600 transition-colors">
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
