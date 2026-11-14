import React, { useState, useEffect } from 'react';
import { X, Download, FileText, Music, Video, Image as ImageIcon, Loader2, AlertCircle } from 'lucide-react';
import { getPreviewUrl, getDownloadUrl } from '../api/client';
import axios from 'axios';

export default function FilePreviewModal({ 
  isOpen, 
  onClose, 
  file, 
  currentPath, 
  credentials 
}) {
  if (!isOpen || !file) return null;

  const fullPath = currentPath === '/' 
    ? `/${file.name}` 
    : `${currentPath}/${file.name}`;

  const previewUrl = getPreviewUrl(credentials, fullPath);
  const downloadUrl = getDownloadUrl(credentials, fullPath);

  const ext = file.extension ? file.extension.toLowerCase() : '';
  const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext);
  const isAudio = ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'].includes(ext);
  const isVideo = ['mp4', 'webm', 'ogg', 'mov', 'mkv'].includes(ext);
  const isText = ['txt', 'md', 'json', 'js', 'jsx', 'ts', 'tsx', 'html', 'css', 'log', 'xml', 'csv', 'py', 'sh', 'env', 'yml', 'yaml'].includes(ext);
  const isPdf = ext === 'pdf';

  const [textContent, setTextContent] = useState('');
  const [loadingText, setLoadingText] = useState(false);
  const [textError, setTextError] = useState(null);

  useEffect(() => {
    if (isText) {
      setLoadingText(true);
      setTextError(null);
      axios.get(previewUrl, { responseType: 'text' })
        .then(res => {
          setTextContent(res.data);
          setLoadingText(false);
        })
        .catch(err => {
          setTextError('Failed to read text content: ' + err.message);
          setLoadingText(false);
        });
    }
  }, [fullPath, isText]);

  const formatSize = (bytes) => {
    if (!bytes && bytes !== 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i] || 'B'}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3 truncate pr-4">
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shrink-0">
              {isImage && <ImageIcon className="w-5 h-5" />}
              {isAudio && <Music className="w-5 h-5" />}
              {isVideo && <Video className="w-5 h-5" />}
              {isText && <FileText className="w-5 h-5" />}
              {!isImage && !isAudio && !isVideo && !isText && <FileText className="w-5 h-5" />}
            </div>
            <div className="truncate">
              <h3 className="font-semibold text-slate-100 text-sm truncate" title={file.name}>
                {file.name}
              </h3>
              <p className="text-xs text-slate-400">
                {formatSize(file.size)} • {file.mimeType || ext.toUpperCase()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={downloadUrl}
              download={file.name}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Viewer */}
        <div className="flex-1 overflow-auto p-4 flex items-center justify-center min-h-[300px] bg-slate-950/40">
          
          {/* Image */}
          {isImage && (
            <div className="max-h-[70vh] flex items-center justify-center">
              <img 
                src={previewUrl} 
                alt={file.name}
                className="max-h-[70vh] max-w-full rounded-lg object-contain shadow-lg"
              />
            </div>
          )}

          {/* Video */}
          {isVideo && (
            <div className="w-full max-w-3xl">
              <video 
                controls 
                autoPlay 
                playsInline
                className="w-full max-h-[65vh] rounded-xl shadow-lg bg-black"
                src={previewUrl}
              >
                Your browser does not support playing this video.
              </video>
            </div>
          )}

          {/* Audio */}
          {isAudio && (
            <div className="w-full max-w-md p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center">
              <div className="w-20 h-20 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center mx-auto mb-6 animate-pulse">
                <Music className="w-10 h-10" />
              </div>
              <h4 className="font-semibold text-white text-base mb-1 truncate">{file.name}</h4>
              <p className="text-xs text-slate-400 mb-6">{formatSize(file.size)}</p>
              <audio controls autoPlay className="w-full">
                <source src={previewUrl} />
                Your browser does not support audio playback.
              </audio>
            </div>
          )}

          {/* Text / Code */}
          {isText && (
            <div className="w-full h-full min-h-[400px] flex flex-col">
              {loadingText ? (
                <div className="flex items-center justify-center h-64 gap-2 text-slate-400 text-sm">
                  <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
                  <span>Loading file content...</span>
                </div>
              ) : textError ? (
                <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{textError}</span>
                </div>
              ) : (
                <pre className="font-mono text-xs text-slate-200 bg-slate-950 p-4 rounded-xl border border-slate-800/80 overflow-auto whitespace-pre-wrap max-h-[65vh]">
                  {textContent}
                </pre>
              )}
            </div>
          )}

          {/* PDF */}
          {isPdf && (
            <iframe 
              src={previewUrl} 
              className="w-full h-[70vh] rounded-xl border border-slate-800"
              title={file.name}
            />
          )}

          {/* Unsupported binary file */}
          {!isImage && !isAudio && !isVideo && !isText && !isPdf && (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-slate-600 mx-auto mb-3 opacity-60" />
              <h4 className="text-base font-medium text-slate-200 mb-1">{file.name}</h4>
              <p className="text-xs text-slate-400 mb-6 max-w-sm mx-auto">
                Direct in-browser preview is not supported for this file format ({ext.toUpperCase() || 'Binary'}). You can download and open it locally.
              </p>
              <a
                href={downloadUrl}
                download={file.name}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download to Device</span>
              </a>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
