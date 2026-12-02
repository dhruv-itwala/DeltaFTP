import React, { useState, useEffect } from 'react';
import { 
  Folder, 
  File, 
  FileText, 
  Image as ImageIcon, 
  Music, 
  Video, 
  Archive, 
  Download, 
  Trash2, 
  Search, 
  Upload, 
  FolderPlus, 
  RefreshCw, 
  LayoutGrid, 
  List, 
  ChevronRight, 
  Home, 
  ArrowLeft,
  Eye,
  Loader2,
  HardDrive,
  CheckSquare,
  Square,
  Package,
  Images,
  Play
} from 'lucide-react';
import { listFtpDirectory, deleteFtpItem, getDownloadUrl, downloadZipArchive } from '../api/client';

export default function FileExplorer({ 
  credentials, 
  initialPath = '/',
  onPathChange,
  onDisconnect, 
  onPreviewFile, 
  onOpenUpload, 
  onOpenNewFolder,
  onPlayAudio,
  onOpenGalleryLightbox
}) {
  const [currentPath, setCurrentPath] = useState(initialPath);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingPath, setDeletingPath] = useState(null);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('deltaftp_viewmode') || 'list';
  }); // 'list', 'grid', 'gallery'
  
  // Batch selection state
  const [selectedItems, setSelectedItems] = useState([]);
  const [isZipping, setIsZipping] = useState(false);

  const setAndSaveViewMode = (mode) => {
    setViewMode(mode);
    localStorage.setItem('deltaftp_viewmode', mode);
  };

  const loadDirectory = async (targetPath = currentPath) => {
    setLoading(true);
    setError(null);
    try {
      const data = await listFtpDirectory(credentials, targetPath);
      setItems(data.items || []);
      const newPath = data.path || targetPath;
      setCurrentPath(newPath);
      setSelectedItems([]);
      if (onPathChange) onPathChange(newPath);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to list directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDirectory(initialPath || '/');
  }, [credentials.host, credentials.port]);

  const handleNavigate = (dirName) => {
    if (loading) return;
    const nextPath = currentPath === '/' 
      ? `/${dirName}` 
      : `${currentPath}/${dirName}`;
    loadDirectory(nextPath);
  };

  const handleGoUp = () => {
    if (loading || currentPath === '/') return;
    const parts = currentPath.split('/').filter(Boolean);
    parts.pop();
    const parentPath = parts.length === 0 ? '/' : `/${parts.join('/')}`;
    loadDirectory(parentPath);
  };

  const handleBreadcrumbClick = (index) => {
    if (loading) return;
    if (index === -1) {
      loadDirectory('/');
      return;
    }
    const parts = currentPath.split('/').filter(Boolean);
    const target = `/${parts.slice(0, index + 1).join('/')}`;
    loadDirectory(target);
  };

  const handleDelete = async (item, e) => {
    e.stopPropagation();
    if (loading || deletingPath) return;
    const itemPath = currentPath === '/' ? `/${item.name}` : `${currentPath}/${item.name}`;
    if (confirm(`Are you sure you want to delete "${item.name}"?`)) {
      setDeletingPath(itemPath);
      try {
        await deleteFtpItem(credentials, itemPath, item.isDirectory);
        await loadDirectory(currentPath);
      } catch (err) {
        alert('Delete failed: ' + (err.response?.data?.error || err.message));
      } finally {
        setDeletingPath(null);
      }
    }
  };

  // Toggle selection for batch operations
  const toggleSelect = (item, e) => {
    if (e) e.stopPropagation();
    if (selectedItems.some(i => i.name === item.name)) {
      setSelectedItems(selectedItems.filter(i => i.name !== item.name));
    } else {
      setSelectedItems([...selectedItems, item]);
    }
  };

  const handleSelectAll = () => {
    if (selectedItems.length === filteredItems.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems([...filteredItems]);
    }
  };

  // Batch Download as ZIP
  const handleBatchDownloadZip = async () => {
    if (selectedItems.length === 0 || isZipping) return;
    setIsZipping(true);
    try {
      const paths = selectedItems.map(item => 
        currentPath === '/' ? `/${item.name}` : `${currentPath}/${item.name}`
      );
      const folderName = currentPath === '/' ? 'Root' : currentPath.split('/').pop();
      await downloadZipArchive(credentials, paths, `${folderName}_selection.zip`);
    } catch (err) {
      alert('Zip download failed: ' + err.message);
    } finally {
      setIsZipping(false);
    }
  };

  // Batch Delete
  const handleBatchDelete = async () => {
    if (selectedItems.length === 0) return;
    if (confirm(`Are you sure you want to delete ${selectedItems.length} selected items?`)) {
      setLoading(true);
      try {
        for (const item of selectedItems) {
          const itemPath = currentPath === '/' ? `/${item.name}` : `${currentPath}/${item.name}`;
          await deleteFtpItem(credentials, itemPath, item.isDirectory);
        }
        await loadDirectory(currentPath);
      } catch (err) {
        alert('Batch delete failed: ' + err.message);
      } finally {
        setLoading(false);
      }
    }
  };

  const formatSize = (bytes) => {
    if (!bytes && bytes !== 0) return '-';
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i] || 'B'}`;
  };

  const getFileIcon = (item) => {
    if (item.isDirectory) return <Folder className="w-5 h-5 text-amber-500 fill-amber-100 shrink-0" />;
    
    const ext = item.extension ? item.extension.toLowerCase() : '';
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)) {
      return <ImageIcon className="w-5 h-5 text-emerald-600 shrink-0" />;
    }
    if (['mp3', 'wav', 'ogg', 'm4a', 'flac'].includes(ext)) {
      return <Music className="w-5 h-5 text-purple-600 shrink-0" />;
    }
    if (['mp4', 'webm', 'mov', 'mkv'].includes(ext)) {
      return <Video className="w-5 h-5 text-rose-600 shrink-0" />;
    }
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
      return <Archive className="w-5 h-5 text-amber-600 shrink-0" />;
    }
    if (['txt', 'pdf', 'doc', 'docx', 'json', 'md', 'html', 'js', 'py'].includes(ext)) {
      return <FileText className="w-5 h-5 text-blue-600 shrink-0" />;
    }
    return <File className="w-5 h-5 text-slate-500 shrink-0" />;
  };

  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const imageItems = filteredItems.filter(i => {
    const ext = (i.extension || '').toLowerCase();
    return !i.isDirectory && ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext);
  });

  const audioItems = filteredItems.filter(i => {
    const ext = (i.extension || '').toLowerCase();
    return !i.isDirectory && ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'].includes(ext);
  });

  const handleItemClick = (item) => {
    if (item.isDirectory) {
      handleNavigate(item.name);
    } else {
      const ext = (item.extension || '').toLowerCase();
      // If audio, trigger sticky music player
      if (['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'].includes(ext)) {
        const itemFullPath = currentPath === '/' ? `/${item.name}` : `${currentPath}/${item.name}`;
        if (onPlayAudio) {
          onPlayAudio(
            { ...item, path: itemFullPath, credentials },
            audioItems.map(a => ({ ...a, path: currentPath === '/' ? `/${a.name}` : `${currentPath}/${a.name}`, credentials }))
          );
        } else {
          onPreviewFile(item, currentPath);
        }
      } else if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext) && viewMode === 'gallery') {
        // In gallery view, open lightbox
        const idx = imageItems.findIndex(img => img.name === item.name);
        if (onOpenGalleryLightbox) {
          onOpenGalleryLightbox(imageItems, idx >= 0 ? idx : 0, currentPath);
        } else {
          onPreviewFile(item, currentPath);
        }
      } else {
        onPreviewFile(item, currentPath);
      }
    }
  };

  const pathParts = currentPath.split('/').filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4 animate-in fade-in duration-200">
      
      {/* Top Bar: Connection Identity & Global Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/60 flex items-center justify-center">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-slate-900 text-base font-mono">
                {credentials.host.startsWith('\\') || credentials.host.startsWith('//') || credentials.isWindowsShare
                  ? credentials.host
                  : `${credentials.host}:${credentials.port}`}
              </h2>
              <span className="text-[11px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold">
                {credentials.host.startsWith('\\') || credentials.host.startsWith('//') || credentials.isWindowsShare
                  ? 'Windows Share'
                  : 'FTP Online'}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              User: <span className="text-slate-800 font-semibold">{credentials.user || 'anonymous'}</span>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-2">
          <button
            onClick={() => onOpenNewFolder(currentPath)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 border border-slate-200/90 shadow-2xs transition-all disabled:opacity-50"
          >
            <FolderPlus className="w-4 h-4 text-amber-500" />
            <span>New Folder</span>
          </button>

          <button
            onClick={() => onOpenUpload(currentPath)}
            disabled={loading}
            title="Upload Files or Folder"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            <span>Upload</span>
          </button>

          <button
            onClick={() => loadDirectory(currentPath)}
            disabled={loading}
            className="p-2 rounded-xl bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 shadow-2xs transition-colors disabled:opacity-50"
            title="Refresh Directory"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
          </button>

          <button
            onClick={onDisconnect}
            className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition-colors shadow-2xs"
          >
            Disconnect
          </button>
        </div>
      </div>

      {/* Navigation Breadcrumb, View Mode Toggle & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-100/80 border border-slate-200 rounded-xl px-4 py-2">
        
        {/* Breadcrumb path */}
        <div className="flex items-center gap-1 text-xs text-slate-700 overflow-x-auto py-1 scrollbar-none font-medium">
          <button
            onClick={() => handleBreadcrumbClick(-1)}
            disabled={loading}
            className="flex items-center gap-1 hover:text-indigo-600 text-slate-600 transition-colors px-1 py-0.5 rounded"
            title="Root"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Root</span>
          </button>
          
          {pathParts.map((part, index) => (
            <React.Fragment key={index}>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <button
                onClick={() => handleBreadcrumbClick(index)}
                disabled={loading}
                className={`px-1 py-0.5 rounded truncate max-w-[120px] transition-colors ${
                  index === pathParts.length - 1 
                    ? 'font-bold text-slate-900' 
                    : 'text-slate-600 hover:text-indigo-600'
                }`}
              >
                {part}
              </button>
            </React.Fragment>
          ))}
        </div>

        {/* Search & Layout toggle */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter files..."
              className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 shadow-2xs">
            <button
              onClick={() => setAndSaveViewMode('list')}
              className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-400 hover:text-slate-700'}`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setAndSaveViewMode('grid')}
              className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-400 hover:text-slate-700'}`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setAndSaveViewMode('gallery')}
              className={`p-1.5 rounded ${viewMode === 'gallery' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-400 hover:text-slate-700'}`}
              title="Photo Gallery View"
            >
              <Images className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>

      {/* Batch Operations Bar (Floats when items are checked) */}
      {selectedItems.length > 0 && (
        <div className="flex items-center justify-between bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-2.5 text-xs animate-in slide-in-from-top-2 duration-150 shadow-xs">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-indigo-600" />
            <span className="font-bold text-indigo-950">
              {selectedItems.length} item{selectedItems.length > 1 ? 's' : ''} selected
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleBatchDownloadZip}
              disabled={isZipping}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-colors disabled:opacity-50"
            >
              {isZipping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Package className="w-3.5 h-3.5" />}
              <span>{isZipping ? 'Zipping...' : 'Download as ZIP'}</span>
            </button>

            <button
              onClick={handleBatchDelete}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 font-semibold transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>

            <button
              onClick={() => setSelectedItems([])}
              className="text-slate-500 hover:text-slate-800 px-2 py-1 font-medium"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs min-h-[450px] flex flex-col">
        
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 gap-3 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            <p className="text-xs font-medium">Loading files from FTP server...</p>
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
            <div className="p-3 rounded-full bg-rose-50 text-rose-600 border border-rose-200 mb-3">
              <HardDrive className="w-8 h-8" />
            </div>
            <h4 className="text-sm font-bold text-slate-900 mb-1">Failed to read directory</h4>
            <p className="text-xs text-rose-700 max-w-md mb-4">{error}</p>
            <button
              onClick={() => loadDirectory(currentPath)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white shadow-sm transition-colors"
            >
              Retry
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto mb-3">
              <Folder className="w-7 h-7 text-slate-400" />
            </div>
            <p className="text-sm font-semibold text-slate-800">This folder is empty</p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              Upload files from your device or create a new folder using the buttons above.
            </p>
          </div>
        ) : viewMode === 'gallery' ? (

          /* Gallery Mode with Live Image Thumbnails */
          <div className="p-5 flex-1 flex flex-col">
            {imageItems.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                <Images className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm font-semibold text-slate-700">No photos found in this folder</p>
                <p className="text-xs text-slate-400 mt-1">Navigate to DCIM or Camera to view photo gallery</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {imageItems.map((img, idx) => {
                  const imgFullPath = currentPath === '/' ? `/${img.name}` : `${currentPath}/${img.name}`;
                  const previewUrl = getPreviewUrl(credentials, imgFullPath);
                  const isChecked = selectedItems.some(i => i.name === img.name);

                  return (
                    <div
                      key={idx}
                      onClick={() => handleItemClick(img)}
                      className={`group relative rounded-2xl overflow-hidden border border-slate-200 hover:border-indigo-400 cursor-pointer shadow-2xs hover:shadow-md transition-all duration-200 aspect-square bg-slate-100 flex flex-col justify-end ${
                        isChecked ? 'ring-2 ring-indigo-600' : ''
                      }`}
                    >
                      <img
                        src={previewUrl}
                        alt={img.name}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      
                      {/* Gradient Overlay & Name */}
                      <div className="relative z-10 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3 text-white text-xs">
                        <p className="font-semibold truncate">{img.name}</p>
                        <p className="text-[10px] text-white/70 font-mono">{formatSize(img.size)}</p>
                      </div>

                      {/* Checkbox */}
                      <div 
                        onClick={(e) => toggleSelect(img, e)}
                        className="absolute top-2 left-2 z-20 p-1 rounded-md bg-black/40 hover:bg-black/70 text-white"
                      >
                        {isChecked ? <CheckSquare className="w-4 h-4 text-indigo-400" /> : <Square className="w-4 h-4" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        ) : viewMode === 'list' ? (
          
          /* Table List View with Checkboxes */
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th className="px-4 py-3 w-10">
                    <button onClick={handleSelectAll} className="text-slate-400 hover:text-slate-700">
                      {selectedItems.length > 0 && selectedItems.length === filteredItems.length ? (
                        <CheckSquare className="w-4 h-4 text-indigo-600" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3 hidden sm:table-cell">Size</th>
                  <th className="px-4 py-3 hidden md:table-cell">Type</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentPath !== '/' && (
                  <tr 
                    onClick={handleGoUp}
                    className="hover:bg-slate-50 cursor-pointer text-slate-700 font-semibold transition-colors"
                  >
                    <td className="px-4 py-2.5"></td>
                    <td colSpan={4} className="px-4 py-2.5 flex items-center gap-2">
                      <ArrowLeft className="w-4 h-4 text-slate-400" />
                      <span>.. (Back to parent directory)</span>
                    </td>
                  </tr>
                )}
                {filteredItems.map((item, idx) => {
                  const fullItemPath = currentPath === '/' ? `/${item.name}` : `${currentPath}/${item.name}`;
                  const downloadUrl = getDownloadUrl(credentials, fullItemPath);
                  const isItemDeleting = deletingPath === fullItemPath;
                  const isChecked = selectedItems.some(i => i.name === item.name);
                  
                  return (
                    <tr 
                      key={idx}
                      onClick={() => handleItemClick(item)}
                      className={`hover:bg-indigo-50/30 cursor-pointer group transition-colors ${
                        isChecked ? 'bg-indigo-50/60 font-semibold' : ''
                      } ${isItemDeleting ? 'opacity-40 pointer-events-none' : ''}`}
                    >
                      <td className="px-4 py-3" onClick={(e) => toggleSelect(item, e)}>
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-indigo-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-300 group-hover:text-slate-500" />
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {getFileIcon(item)}
                          <span className="font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors truncate max-w-xs sm:max-w-md">
                            {item.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500 font-mono hidden sm:table-cell">
                        {item.isDirectory ? '-' : formatSize(item.size)}
                      </td>
                      <td className="px-4 py-3 text-slate-500 hidden md:table-cell uppercase text-[10px] font-medium">
                        {item.isDirectory ? 'Folder' : (item.extension || 'File')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                          {!item.isDirectory && (
                            <>
                              <button
                                onClick={() => handleItemClick(item)}
                                className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-slate-100 transition-colors"
                                title="Open / Play"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <a
                                href={downloadUrl}
                                download={item.name}
                                className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-slate-100 transition-colors"
                                title="Download"
                              >
                                <Download className="w-4 h-4" />
                              </a>
                            </>
                          )}
                          <button
                            onClick={(e) => handleDelete(item, e)}
                            disabled={isItemDeleting}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors disabled:opacity-50"
                            title="Delete"
                          >
                            {isItemDeleting ? <Loader2 className="w-4 h-4 animate-spin text-rose-600" /> : <Trash2 className="w-4 h-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

        ) : (

          /* Grid View with Checkboxes */
          <div className="p-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
            {currentPath !== '/' && (
              <div
                onClick={handleGoUp}
                className="flex flex-col items-center justify-center p-4 rounded-xl bg-slate-50 hover:bg-indigo-50/50 border border-slate-200 cursor-pointer text-center group transition-colors shadow-2xs"
              >
                <ArrowLeft className="w-8 h-8 text-slate-400 mb-2 group-hover:-translate-x-1 transition-transform" />
                <span className="text-xs text-slate-700 font-semibold">.. (Parent)</span>
              </div>
            )}
            {filteredItems.map((item, idx) => {
              const fullItemPath = currentPath === '/' ? `/${item.name}` : `${currentPath}/${item.name}`;
              const downloadUrl = getDownloadUrl(credentials, fullItemPath);
              const isItemDeleting = deletingPath === fullItemPath;
              const isChecked = selectedItems.some(i => i.name === item.name);

              return (
                <div
                  key={idx}
                  onClick={() => handleItemClick(item)}
                  className={`flex flex-col items-center justify-between p-4 rounded-xl border cursor-pointer text-center group transition-all relative shadow-2xs ${
                    isChecked ? 'bg-indigo-50/70 border-indigo-300 ring-2 ring-indigo-500' : 'bg-slate-50 hover:bg-indigo-50/40 border-slate-200/90 hover:border-indigo-300'
                  } ${isItemDeleting ? 'opacity-40 pointer-events-none' : ''}`}
                >
                  {/* Select Checkbox */}
                  <div
                    onClick={(e) => toggleSelect(item, e)}
                    className="absolute top-2 left-2 p-1 text-slate-400 hover:text-indigo-600"
                  >
                    {isChecked ? <CheckSquare className="w-4 h-4 text-indigo-600" /> : <Square className="w-4 h-4 opacity-40 group-hover:opacity-100" />}
                  </div>

                  <div className="w-12 h-12 flex items-center justify-center mb-2 mt-1">
                    {getFileIcon(item)}
                  </div>
                  <span className="text-xs font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors truncate w-full mb-1" title={item.name}>
                    {item.name}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {item.isDirectory ? 'Folder' : formatSize(item.size)}
                  </span>

                  {/* Hover Quick Actions */}
                  <div 
                    className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/95 rounded-lg p-0.5 border border-slate-200 shadow-xs"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {!item.isDirectory && (
                      <a
                        href={downloadUrl}
                        download={item.name}
                        className="p-1 text-slate-500 hover:text-emerald-600"
                        title="Download"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      onClick={(e) => handleDelete(item, e)}
                      disabled={isItemDeleting}
                      className="p-1 text-slate-500 hover:text-rose-600"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

        )}

      </div>
    </div>
  );
}
