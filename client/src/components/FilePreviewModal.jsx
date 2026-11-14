import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Download, 
  FileText, 
  Music, 
  Video, 
  Image as ImageIcon, 
  Loader2, 
  AlertCircle,
  Save,
  Check,
  Code,
  Eye,
  RotateCcw
} from 'lucide-react';
import { getPreviewUrl, getDownloadUrl, saveFtpTextFile } from '../api/client';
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
  
  // Extended text, code, HTML extensions
  const isText = [
    'txt', 'text', 'log', 'env',
    'html', 'htm',
    'css', 'scss', 'less',
    'js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs',
    'json', 'xml', 'svg',
    'py', 'java', 'c', 'cpp', 'cs', 'go', 'rs', 'php', 'rb', 'swift', 'kt',
    'sh', 'bash', 'bat', 'cmd', 'ps1',
    'md', 'markdown',
    'yml', 'yaml', 'toml', 'ini', 'conf', 'config',
    'sql'
  ].includes(ext);

  const isHtml = ['html', 'htm'].includes(ext);

  const [textContent, setTextContent] = useState('');
  const [originalContent, setOriginalContent] = useState('');
  const [loadingText, setLoadingText] = useState(false);
  const [textError, setTextError] = useState(null);

  // Editor states
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState('editor'); // 'editor' or 'preview' (for HTML)
  
  const textareaRef = useRef(null);
  const lineNumbersRef = useRef(null);

  const hasUnsavedChanges = textContent !== originalContent;

  useEffect(() => {
    if (isText) {
      setLoadingText(true);
      setTextError(null);
      setSaveSuccess(false);
      axios.get(previewUrl, { responseType: 'text' })
        .then(res => {
          const content = typeof res.data === 'string' ? res.data : JSON.stringify(res.data, null, 2);
          setTextContent(content);
          setOriginalContent(content);
          setLoadingText(false);
        })
        .catch(err => {
          setTextError('Failed to read file: ' + (err.response?.data?.error || err.message));
          setLoadingText(false);
        });
    }
  }, [fullPath, isText]);

  // Handle Save
  const handleSave = async () => {
    if (isSaving || loadingText) return;
    setIsSaving(true);
    setTextError(null);
    setSaveSuccess(false);

    try {
      await saveFtpTextFile(credentials, fullPath, textContent);
      setOriginalContent(textContent);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      setTextError('Failed to save file: ' + (err.response?.data?.error || err.message));
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Tab key and Ctrl+S / Cmd+S in Editor
  const handleKeyDown = (e) => {
    // Ctrl+S / Cmd+S to Save
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      handleSave();
      return;
    }

    // Tab key indent
    if (e.key === 'Tab') {
      e.preventDefault();
      const textarea = textareaRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const updated = textContent.substring(0, start) + '  ' + textContent.substring(end);
      setTextContent(updated);

      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 2;
      }, 0);
    }
  };

  // Sync line numbers scrolling with textarea
  const handleScroll = (e) => {
    if (lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = e.target.scrollTop;
    }
  };

  const lines = textContent.split('\n');
  const lineCount = lines.length;

  const formatSize = (bytes) => {
    if (!bytes && bytes !== 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i] || 'B'}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className={`relative w-full ${isText ? 'max-w-5xl h-[92vh]' : 'max-w-4xl max-h-[90vh]'} bg-white border border-slate-200/90 rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150`}>
        
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-3 truncate pr-4">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/60 shrink-0">
              {isImage && <ImageIcon className="w-5 h-5" />}
              {isAudio && <Music className="w-5 h-5" />}
              {isVideo && <Video className="w-5 h-5" />}
              {isText && <Code className="w-5 h-5" />}
              {!isImage && !isAudio && !isVideo && !isText && <FileText className="w-5 h-5" />}
            </div>
            <div className="truncate">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-sm truncate" title={file.name}>
                  {file.name}
                </h3>
                {isText && hasUnsavedChanges && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                    • Modified
                  </span>
                )}
                {saveSuccess && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full animate-in fade-in">
                    <Check className="w-3 h-3 text-emerald-600" />
                    Saved to FTP!
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium">
                {formatSize(file.size)} • {ext.toUpperCase() || 'FILE'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* HTML Live Preview Tab Toggle */}
            {isHtml && (
              <div className="flex items-center bg-white border border-slate-200 rounded-xl p-0.5 shadow-2xs mr-1">
                <button
                  onClick={() => setActiveTab('editor')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    activeTab === 'editor' 
                      ? 'bg-indigo-50 text-indigo-700 font-bold' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Code className="w-3.5 h-3.5" />
                  <span>Editor</span>
                </button>
                <button
                  onClick={() => setActiveTab('preview')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    activeTab === 'preview' 
                      ? 'bg-indigo-50 text-indigo-700 font-bold' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Live HTML</span>
                </button>
              </div>
            )}

            {/* Save Button for Text/Code/HTML */}
            {isText && (
              <button
                onClick={handleSave}
                disabled={isSaving || loadingText}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold shadow-xs transition-all ${
                  hasUnsavedChanges 
                    ? 'bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-emerald-600/20' 
                    : 'bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white shadow-indigo-600/20'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
                title="Save Changes to FTP Server (Ctrl+S)"
              >
                {isSaving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{isSaving ? 'Saving...' : 'Save File'}</span>
              </button>
            )}

            {/* Download Button */}
            <a
              href={downloadUrl}
              download={file.name}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold shadow-2xs transition-colors"
              title="Download File"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download</span>
            </a>

            <button
              onClick={() => {
                if (hasUnsavedChanges) {
                  if (confirm('You have unsaved changes. Discard and close?')) {
                    onClose();
                  }
                } else {
                  onClose();
                }
              }}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-hidden flex flex-col bg-slate-50/50">
          
          {/* Text & Code Editor Mode */}
          {isText ? (
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              {loadingText ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                  <p className="text-xs font-medium">Loading file content from phone...</p>
                </div>
              ) : textError ? (
                <div className="p-6">
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{textError}</span>
                  </div>
                </div>
              ) : isHtml && activeTab === 'preview' ? (
                /* Live HTML Rendered Tab */
                <div className="flex-1 w-full h-full bg-white p-2">
                  <iframe
                    srcDoc={textContent}
                    title="Live HTML Preview"
                    sandbox="allow-scripts allow-modals"
                    className="w-full h-full rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              ) : (
                /* Code / Text Editor with Line Numbers */
                <div className="flex-1 flex h-full overflow-hidden bg-white border-y border-slate-200/80">
                  {/* Line Numbers Gutter */}
                  <div
                    ref={lineNumbersRef}
                    className="w-12 bg-slate-50 border-r border-slate-200 py-3 text-right pr-3 font-mono text-xs text-slate-400 select-none overflow-hidden"
                  >
                    {Array.from({ length: lineCount }).map((_, i) => (
                      <div key={i} className="leading-6">
                        {i + 1}
                      </div>
                    ))}
                  </div>

                  {/* Interactive Code Textarea */}
                  <textarea
                    ref={textareaRef}
                    value={textContent}
                    onChange={(e) => setTextContent(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onScroll={handleScroll}
                    spellCheck="false"
                    autoCapitalize="off"
                    autoCorrect="off"
                    className="flex-1 p-3 font-mono text-xs text-slate-900 bg-white leading-6 focus:outline-none resize-none overflow-auto selection:bg-indigo-100"
                    placeholder="Type or paste code here..."
                  />
                </div>
              )}

              {/* Editor Footer Status Bar */}
              <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex items-center justify-between font-mono">
                <div className="flex items-center gap-3">
                  <span>Lines: <strong className="text-slate-800">{lineCount}</strong></span>
                  <span>Chars: <strong className="text-slate-800">{textContent.length}</strong></span>
                  <span className="hidden sm:inline">Encoding: <strong className="text-slate-800">UTF-8</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  {hasUnsavedChanges ? (
                    <span className="text-amber-700 font-semibold text-[11px]">
                      Press Ctrl+S to save
                    </span>
                  ) : (
                    <span className="text-emerald-700 font-semibold text-[11px] flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      All changes saved to FTP
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Media Viewers (Image, Audio, Video, PDF, Binary) */
            <div className="flex-1 overflow-auto p-4 flex items-center justify-center min-h-[320px]">
              {/* Image */}
              {isImage && (
                <div className="max-h-[70vh] flex items-center justify-center">
                  <img 
                    src={previewUrl} 
                    alt={file.name}
                    className="max-h-[70vh] max-w-full rounded-xl object-contain shadow-md border border-slate-200 bg-white"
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
                    className="w-full max-h-[65vh] rounded-2xl shadow-lg bg-black"
                    src={previewUrl}
                  >
                    Your browser does not support playing this video.
                  </video>
                </div>
              )}

              {/* Audio */}
              {isAudio && (
                <div className="w-full max-w-md p-8 rounded-2xl bg-white border border-slate-200 shadow-md text-center">
                  <div className="w-20 h-20 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center mx-auto mb-6 animate-pulse">
                    <Music className="w-10 h-10" />
                  </div>
                  <h4 className="font-bold text-slate-900 text-base mb-1 truncate">{file.name}</h4>
                  <p className="text-xs text-slate-500 mb-6 font-medium">{formatSize(file.size)}</p>
                  <audio controls autoPlay className="w-full">
                    <source src={previewUrl} />
                    Your browser does not support audio playback.
                  </audio>
                </div>
              )}

              {/* PDF */}
              {ext === 'pdf' && (
                <iframe 
                  src={previewUrl} 
                  className="w-full h-[70vh] rounded-2xl border border-slate-200 bg-white"
                  title={file.name}
                />
              )}

              {/* Unsupported binary file */}
              {!isImage && !isAudio && !isVideo && !isText && ext !== 'pdf' && (
                <div className="text-center py-12">
                  <FileText className="w-16 h-16 text-slate-300 mx-auto mb-3" />
                  <h4 className="text-base font-bold text-slate-900 mb-1">{file.name}</h4>
                  <p className="text-xs text-slate-500 mb-6 max-w-sm mx-auto">
                    Direct in-browser editing or preview is not supported for this file format ({ext.toUpperCase() || 'Binary'}). You can download and open it locally.
                  </p>
                  <a
                    href={downloadUrl}
                    download={file.name}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download to Device</span>
                  </a>
                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
