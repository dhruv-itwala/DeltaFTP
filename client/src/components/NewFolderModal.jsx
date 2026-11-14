import React, { useState } from 'react';
import { X, FolderPlus, Loader2 } from 'lucide-react';
import { createFtpDir } from '../api/client';

export default function NewFolderModal({ 
  isOpen, 
  onClose, 
  currentPath, 
  credentials, 
  onSuccess 
}) {
  if (!isOpen) return null;

  const [folderName, setFolderName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!folderName.trim() || loading) return;

    setLoading(true);
    setError(null);

    const fullPath = currentPath === '/' 
      ? `/${folderName.trim()}` 
      : `${currentPath}/${folderName.trim()}`;

    try {
      await createFtpDir(credentials, fullPath);
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to create folder');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm bg-white border border-slate-200/90 rounded-2xl shadow-xl overflow-hidden p-6 animate-in zoom-in-95 duration-150">
        
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200/60">
              <FolderPlus className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">
              Create New Folder
            </h3>
          </div>
          <button 
            onClick={onClose} 
            disabled={loading}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="pt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Folder Name
            </label>
            <input
              type="text"
              required
              autoFocus
              disabled={loading}
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              placeholder="e.g. DCIM, Documents, Backup"
              className="w-full bg-slate-50 border border-slate-300 focus:border-indigo-600 focus:bg-white rounded-xl px-3 py-2 text-sm text-slate-900 focus:outline-none transition-colors disabled:opacity-50"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-600">{error}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-800 transition-colors disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !folderName.trim()}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-semibold shadow-sm shadow-indigo-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Create Folder</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
