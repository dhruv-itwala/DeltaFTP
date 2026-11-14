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
  HardDrive
} from 'lucide-react';
import { listFtpDirectory, deleteFtpItem, getDownloadUrl } from '../api/client';

export default function FileExplorer({ 
  credentials, 
  onDisconnect, 
  onPreviewFile, 
  onOpenUpload, 
  onOpenNewFolder 
}) {
  const [currentPath, setCurrentPath] = useState('/');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'grid'

  const loadDirectory = async (targetPath = currentPath) => {
    setLoading(true);
    setError(null);
    try {
      const data = await listFtpDirectory(credentials, targetPath);
      setItems(data.items || []);
      setCurrentPath(data.path || targetPath);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to list directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDirectory('/');
  }, [credentials]);

  const handleNavigate = (dirName) => {
    const nextPath = currentPath === '/' 
      ? `/${dirName}` 
      : `${currentPath}/${dirName}`;
    loadDirectory(nextPath);
  };

  const handleGoUp = () => {
    if (currentPath === '/') return;
    const parts = currentPath.split('/').filter(Boolean);
    parts.pop();
    const parentPath = parts.length === 0 ? '/' : `/${parts.join('/')}`;
    loadDirectory(parentPath);
  };

  const handleBreadcrumbClick = (index) => {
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
    const itemPath = currentPath === '/' ? `/${item.name}` : `${currentPath}/${item.name}`;
    if (confirm(`Are you sure you want to delete "${item.name}"?`)) {
      try {
        await deleteFtpItem(credentials, itemPath, item.isDirectory);
        loadDirectory(currentPath);
      } catch (err) {
        alert('Delete failed: ' + (err.response?.data?.error || err.message));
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
    if (item.isDirectory) return <Folder className="w-5 h-5 text-amber-400 fill-amber-400/20 shrink-0" />;
    
    const ext = item.extension ? item.extension.toLowerCase() : '';
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)) {
      return <ImageIcon className="w-5 h-5 text-emerald-400 shrink-0" />;
    }
    if (['mp3', 'wav', 'ogg', 'm4a', 'flac'].includes(ext)) {
      return <Music className="w-5 h-5 text-purple-400 shrink-0" />;
    }
    if (['mp4', 'webm', 'mov', 'mkv'].includes(ext)) {
      return <Video className="w-5 h-5 text-rose-400 shrink-0" />;
    }
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
      return <Archive className="w-5 h-5 text-amber-500 shrink-0" />;
    }
    if (['txt', 'pdf', 'doc', 'docx', 'json', 'md'].includes(ext)) {
      return <FileText className="w-5 h-5 text-blue-400 shrink-0" />;
    }
    return <File className="w-5 h-5 text-slate-400 shrink-0" />;
  };

  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pathParts = currentPath.split('/').filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
      
      {/* Top Bar: Connection Identity & Global Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-white text-base">
                Connected: {credentials.host}:{credentials.port}
              </h2>
              <span className="text-[11px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                Active
              </span>
            </div>
            <p className="text-xs text-slate-400">
              User: <span className="text-slate-200">{credentials.user || 'anonymous'}</span>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-2">
          <button
            onClick={() => onOpenNewFolder(currentPath)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition-colors"
          >
            <FolderPlus className="w-4 h-4 text-amber-400" />
            <span>New Folder</span>
          </button>

          <button
            onClick={() => onOpenUpload(currentPath)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-md shadow-indigo-600/25 transition-all active:scale-95"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Files</span>
          </button>

          <button
            onClick={() => loadDirectory(currentPath)}
            disabled={loading}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
            title="Refresh Directory"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={onDisconnect}
            className="px-3 py-2 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/50 text-xs font-medium transition-colors"
          >
            Disconnect
          </button>
        </div>
      </div>

      {/* Navigation Breadcrumb & Search Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2.5">
        
        {/* Breadcrumb path */}
        <div className="flex items-center gap-1 text-xs text-slate-300 overflow-x-auto py-1 scrollbar-none">
          <button
            onClick={() => handleBreadcrumbClick(-1)}
            className="flex items-center gap-1 hover:text-indigo-400 text-slate-400 transition-colors px-1 py-0.5 rounded"
            title="Root"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Root</span>
          </button>
          
          {pathParts.map((part, index) => (
            <React.Fragment key={index}>
              <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <button
                onClick={() => handleBreadcrumbClick(index)}
                className={`px-1 py-0.5 rounded truncate max-w-[120px] transition-colors ${
                  index === pathParts.length - 1 
                    ? 'font-semibold text-white' 
                    : 'text-slate-400 hover:text-indigo-400'
                }`}
              >
                {part}
              </button>
            </React.Fragment>
          ))}
        </div>

        {/* Search & Layout toggle */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter files..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none"
            />
          </div>

          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5">
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-slate-800 text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-slate-800 text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>

      {/* Main File View Content */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl min-h-[450px] flex flex-col">
        
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 gap-3 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
            <p className="text-xs">Loading files from FTP server...</p>
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
            <div className="p-3 rounded-full bg-rose-500/10 text-rose-400 mb-3">
              <HardDrive className="w-8 h-8" />
            </div>
            <h4 className="text-sm font-semibold text-white mb-1">Failed to read directory</h4>
            <p className="text-xs text-rose-300 max-w-md mb-4">{error}</p>
            <button
              onClick={() => loadDirectory(currentPath)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white shadow-md transition-colors"
            >
              Retry
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
            <Folder className="w-12 h-12 text-slate-700 mb-3 opacity-60" />
            <p className="text-sm font-medium text-slate-300">This folder is empty</p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              Upload files from your device or create a new folder using the buttons above.
            </p>
          </div>
        ) : viewMode === 'list' ? (
          
          /* Table List View */
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3 hidden sm:table-cell">Size</th>
                  <th className="px-4 py-3 hidden md:table-cell">Type</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {currentPath !== '/' && (
                  <tr 
                    onClick={handleGoUp}
                    className="hover:bg-slate-800/50 cursor-pointer text-slate-300 font-medium"
                  >
                    <td colSpan={4} className="px-4 py-2.5 flex items-center gap-2">
                      <ArrowLeft className="w-4 h-4 text-slate-500" />
                      <span>.. (Back to parent directory)</span>
                    </td>
                  </tr>
                )}
                {filteredItems.map((item, idx) => {
                  const fullItemPath = currentPath === '/' ? `/${item.name}` : `${currentPath}/${item.name}`;
                  const downloadUrl = getDownloadUrl(credentials, fullItemPath);
                  
                  return (
                    <tr 
                      key={idx}
                      onClick={() => item.isDirectory ? handleNavigate(item.name) : onPreviewFile(item, currentPath)}
                      className="hover:bg-slate-800/60 cursor-pointer group transition-colors"
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          {getFileIcon(item)}
                          <span className="font-medium text-slate-200 group-hover:text-indigo-300 transition-colors truncate max-w-xs sm:max-w-md">
                            {item.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-slate-400 font-mono hidden sm:table-cell">
                        {item.isDirectory ? '-' : formatSize(item.size)}
                      </td>
                      <td className="px-4 py-2.5 text-slate-400 hidden md:table-cell uppercase text-[10px]">
                        {item.isDirectory ? 'Folder' : (item.extension || 'File')}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
                          {!item.isDirectory && (
                            <>
                              <button
                                onClick={() => onPreviewFile(item, currentPath)}
                                className="p-1.5 text-slate-400 hover:text-indigo-400 rounded-lg hover:bg-slate-800 transition-colors"
                                title="Preview / Open"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <a
                                href={downloadUrl}
                                download={item.name}
                                className="p-1.5 text-slate-400 hover:text-emerald-400 rounded-lg hover:bg-slate-800 transition-colors"
                                title="Download"
                              >
                                <Download className="w-4 h-4" />
                              </a>
                            </>
                          )}
                          <button
                            onClick={(e) => handleDelete(item, e)}
                            className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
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

          /* Grid View */
          <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {currentPath !== '/' && (
              <div
                onClick={handleGoUp}
                className="flex flex-col items-center justify-center p-4 rounded-xl bg-slate-950/40 hover:bg-slate-800 border border-slate-800 cursor-pointer text-center group transition-colors"
              >
                <ArrowLeft className="w-8 h-8 text-slate-500 mb-2 group-hover:-translate-x-1 transition-transform" />
                <span className="text-xs text-slate-400 font-medium">.. (Parent)</span>
              </div>
            )}
            {filteredItems.map((item, idx) => {
              const fullItemPath = currentPath === '/' ? `/${item.name}` : `${currentPath}/${item.name}`;
              const downloadUrl = getDownloadUrl(credentials, fullItemPath);
              return (
                <div
                  key={idx}
                  onClick={() => item.isDirectory ? handleNavigate(item.name) : onPreviewFile(item, currentPath)}
                  className="flex flex-col items-center justify-between p-4 rounded-xl bg-slate-950/40 hover:bg-slate-800 border border-slate-800/80 hover:border-indigo-500/40 cursor-pointer text-center group transition-all relative"
                >
                  <div className="w-12 h-12 flex items-center justify-center mb-2">
                    {getFileIcon(item)}
                  </div>
                  <span className="text-xs font-medium text-slate-200 group-hover:text-indigo-300 transition-colors truncate w-full mb-1" title={item.name}>
                    {item.name}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {item.isDirectory ? 'Folder' : formatSize(item.size)}
                  </span>

                  {/* Hover Quick Actions */}
                  <div 
                    className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900/90 rounded-lg p-0.5 border border-slate-700"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {!item.isDirectory && (
                      <a
                        href={downloadUrl}
                        download={item.name}
                        className="p-1 text-slate-400 hover:text-emerald-400"
                        title="Download"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      onClick={(e) => handleDelete(item, e)}
                      className="p-1 text-slate-400 hover:text-rose-400"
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
