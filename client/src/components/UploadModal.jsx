import React, { useState, useRef, useEffect } from 'react';
import { X, UploadCloud, File, FolderUp, AlertCircle, Loader2, Zap } from 'lucide-react';
import { uploadFtpFile, getUploadProgress } from '../api/client';

/**
 * Recursively read all files from a dropped FileSystemEntry (files or directories).
 */
async function readEntryFiles(entry, pathPrefix = '') {
  if (!entry) return [];
  if (entry.isFile) {
    return new Promise((resolve) => {
      entry.file(
        (file) => {
          const relativePath = pathPrefix ? `${pathPrefix}/${file.name}` : file.name;
          resolve([{ file, relativePath }]);
        },
        () => resolve([])
      );
    });
  }
  if (entry.isDirectory) {
    const reader = entry.createReader();
    const readAllEntries = () =>
      new Promise((resolve) => {
        const all = [];
        const readBatch = () => {
          reader.readEntries(
            (batch) => {
              if (!batch || batch.length === 0) {
                resolve(all);
              } else {
                all.push(...batch);
                readBatch();
              }
            },
            () => resolve(all)
          );
        };
        readBatch();
      });

    const entries = await readAllEntries();
    const dirPrefix = pathPrefix ? `${pathPrefix}/${entry.name}` : entry.name;
    const nested = await Promise.all(entries.map((child) => readEntryFiles(child, dirPrefix)));
    return nested.flat();
  }
  return [];
}

export default function UploadModal({ 
  isOpen, 
  onClose, 
  currentPath, 
  credentials, 
  onUploadSuccess 
}) {
  if (!isOpen) return null;

  // Each item: { file: File, relativePath: string }
  const [items, setItems] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  const [currentUploadId, setCurrentUploadId] = useState(null);
  
  // Real-time transfer metrics
  const [livePercent, setLivePercent] = useState(0);
  const [transferredBytes, setTransferredBytes] = useState(0);
  const [totalFileBytes, setTotalFileBytes] = useState(0);
  const [transferSpeed, setTransferSpeed] = useState(0); // bytes/sec
  const [statusMessage, setStatusMessage] = useState('');
  
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);
  const pollingRef = useRef(null);

  // Clean up polling interval on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const selected = Array.from(e.target.files).map((file) => ({
        file,
        relativePath: file.webkitRelativePath || file.name
      }));
      setItems(selected);
      setError(null);
      e.target.value = '';
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    if (isUploading) return;

    const dataItems = e.dataTransfer?.items;
    if (dataItems && dataItems.length > 0 && typeof dataItems[0].webkitGetAsEntry === 'function') {
      const entries = Array.from(dataItems)
        .map((item) => item.webkitGetAsEntry())
        .filter(Boolean);
      const extracted = (await Promise.all(entries.map((entry) => readEntryFiles(entry)))).flat();
      if (extracted.length > 0) {
        setItems(extracted);
        setError(null);
        return;
      }
    }

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const dropped = Array.from(e.dataTransfer.files).map((file) => ({
        file,
        relativePath: file.webkitRelativePath || file.name
      }));
      setItems(dropped);
      setError(null);
    }
  };

  const startUpload = async () => {
    if (items.length === 0 || isUploading) return;
    setIsUploading(true);
    setError(null);

    try {
      for (let i = 0; i < items.length; i++) {
        const { file, relativePath } = items[i];
        setCurrentFileIndex(i);
        setTotalFileBytes(file.size);
        setTransferredBytes(0);
        setLivePercent(0);
        setTransferSpeed(0);
        setStatusMessage('Connecting to target...');

        // Generate unique tracking ID for this file upload
        const uploadId = `up_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        setCurrentUploadId(uploadId);

        // Start real-time polling from the backend
        if (pollingRef.current) clearInterval(pollingRef.current);
        pollingRef.current = setInterval(async () => {
          try {
            const data = await getUploadProgress(uploadId);
            if (data && data.status === 'transferring') {
              setTransferredBytes(data.transferred || 0);
              setTotalFileBytes(data.total || file.size);
              setLivePercent(data.percent || 0);
              setTransferSpeed(data.speed || 0);
              setStatusMessage('Transferring data...');
            } else if (data && data.status === 'completed') {
              setLivePercent(100);
              setTransferredBytes(file.size);
              setStatusMessage('Completed!');
              clearInterval(pollingRef.current);
            }
          } catch (pollErr) {
            // ignore transient poll error
          }
        }, 250);

        // Run upload request (with relativePath for folder structure)
        await uploadFtpFile(credentials, currentPath, file, uploadId, relativePath);

        if (pollingRef.current) clearInterval(pollingRef.current);
        setLivePercent(100);
        setTransferredBytes(file.size);
        setStatusMessage('Saved successfully!');
      }

      // Small delay so user sees 100% completion
      setTimeout(() => {
        onUploadSuccess();
        onClose();
      }, 700);

    } catch (err) {
      if (pollingRef.current) clearInterval(pollingRef.current);
      setError(err.response?.data?.error || err.message || 'Upload failed');
    } finally {
      setIsUploading(false);
      if (pollingRef.current) clearInterval(pollingRef.current);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes && bytes !== 0) return '0 B';
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i] || 'B'}`;
  };

  const formatSpeed = (bytesPerSec) => {
    if (!bytesPerSec || bytesPerSec <= 0) return '';
    return `${formatSize(bytesPerSec)}/s`;
  };

  const calculateEta = () => {
    if (!transferSpeed || transferSpeed <= 0 || !totalFileBytes) return '';
    const remainingBytes = Math.max(0, totalFileBytes - transferredBytes);
    const seconds = Math.round(remainingBytes / transferSpeed);
    if (seconds <= 0) return 'Almost done';
    if (seconds < 60) return `${seconds}s remaining`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s remaining`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white border border-slate-200/90 rounded-2xl shadow-xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/60">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Upload Files or Folder
              </h3>
              <p className="text-xs text-slate-500 font-mono">
                Target: {currentPath || '/'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            disabled={isUploading}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drop Zone & Upload Content */}
        <div className="p-6 space-y-4">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => !isUploading && fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all duration-150 ${
              isUploading 
                ? 'border-slate-200 bg-slate-50/50 cursor-not-allowed opacity-60' 
                : 'border-slate-300 hover:border-indigo-500 bg-slate-50/70 hover:bg-indigo-50/20 cursor-pointer'
            }`}
          >
            <input
              type="file"
              multiple
              disabled={isUploading}
              ref={fileInputRef}
              onChange={handleFileSelect}
              className="hidden"
            />
            <input
              type="file"
              webkitdirectory=""
              directory=""
              multiple
              disabled={isUploading}
              ref={folderInputRef}
              onChange={handleFileSelect}
              className="hidden"
            />
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200/60 flex items-center justify-center mx-auto mb-2.5 shadow-2xs">
              <UploadCloud className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">
              Drag &amp; drop files or folders here
            </p>
            <p className="text-xs text-slate-500 mt-1 mb-3">
              Preserves nested folder structure automatically
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={isUploading}
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs transition-colors"
              >
                <File className="w-3.5 h-3.5 text-indigo-600" />
                <span>Select Files</span>
              </button>
              <button
                type="button"
                disabled={isUploading}
                onClick={(e) => {
                  e.stopPropagation();
                  folderInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors"
              >
                <FolderUp className="w-3.5 h-3.5 text-indigo-600" />
                <span>Select Folder</span>
              </button>
            </div>
          </div>

          {/* Selected Files List (before start) */}
          {!isUploading && items.length > 0 && (
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              <p className="text-xs font-bold text-slate-700">
                Selected {items.length} file{items.length > 1 ? 's' : ''}:
              </p>
              {items.map((item, idx) => (
                <div 
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs shadow-2xs"
                >
                  <div className="flex items-center gap-2 truncate pr-2">
                    <File className="w-4 h-4 text-slate-500 shrink-0" />
                    <span className="text-slate-800 font-medium truncate" title={item.relativePath}>
                      {item.relativePath}
                    </span>
                  </div>
                  <span className="text-slate-500 font-mono shrink-0 font-medium">{formatSize(item.file.size)}</span>
                </div>
              ))}
            </div>
          )}

          {/* Real-Time Live Transfer Progress View */}
          {isUploading && (
            <div className="bg-slate-50/90 border border-slate-200 rounded-2xl p-4 space-y-3 shadow-2xs">
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 truncate pr-2">
                  <div className="p-1.5 rounded-lg bg-indigo-100 text-indigo-700 shrink-0">
                    <File className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {items[currentFileIndex]?.relativePath}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      File {currentFileIndex + 1} of {items.length}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-sm font-extrabold font-mono text-indigo-600">
                    {livePercent}%
                  </span>
                </div>
              </div>

              {/* Animated Progress Bar */}
              <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden relative">
                <div 
                  className="h-full bg-indigo-600 transition-all duration-200 rounded-full"
                  style={{ width: `${livePercent}%` }}
                />
              </div>

              {/* Transfer Metrics Bar (Transferred Bytes, Speed, ETA) */}
              <div className="flex items-center justify-between text-xs text-slate-600 pt-1 font-medium">
                <div className="flex items-center gap-1.5 font-mono">
                  <span className="font-bold text-slate-900">{formatSize(transferredBytes)}</span>
                  <span>/</span>
                  <span>{formatSize(totalFileBytes || items[currentFileIndex]?.file.size)}</span>
                </div>

                <div className="flex items-center gap-2">
                  {transferSpeed > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md font-semibold">
                      <Zap className="w-3 h-3 text-emerald-600" />
                      {formatSpeed(transferSpeed)}
                    </span>
                  )}
                  {calculateEta() && (
                    <span className="text-[11px] text-slate-500 font-mono">
                      {calculateEta()}
                    </span>
                  )}
                </div>
              </div>

              <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-0.5 font-medium">
                <Loader2 className="w-3 h-3 animate-spin text-indigo-600 shrink-0" />
                <span>{statusMessage}</span>
              </div>

            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-800 transition-colors disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={startUpload}
              disabled={items.length === 0 || isUploading}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-semibold shadow-sm shadow-indigo-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Transferring...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Start Upload ({items.length})</span>
                </>
              )}
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
