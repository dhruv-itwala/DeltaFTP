import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, 
  ArrowLeft, 
  Folder, 
  File, 
  HardDrive, 
  RefreshCw, 
  ChevronRight, 
  Home, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  Zap
} from 'lucide-react';
import { listFtpDirectory, transferDirectBetweenServers, getUploadProgress } from '../api/client';

export default function DualPaneExplorer({ 
  sessions, 
  onCloseDualPane 
}) {
  const [leftSessionId, setLeftSessionId] = useState(sessions[0]?.id || '');
  const [rightSessionId, setRightSessionId] = useState(sessions[1]?.id || sessions[0]?.id || '');

  // Pane A state
  const [leftPath, setLeftPath] = useState('/');
  const [leftItems, setLeftItems] = useState([]);
  const [leftLoading, setLeftLoading] = useState(false);
  const [leftSelected, setLeftSelected] = useState([]);

  // Pane B state
  const [rightPath, setRightPath] = useState('/');
  const [rightItems, setRightItems] = useState([]);
  const [rightLoading, setRightLoading] = useState(false);
  const [rightSelected, setRightSelected] = useState([]);

  // Transfer states
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferProgress, setTransferProgress] = useState(0);
  const [transferSpeed, setTransferSpeed] = useState(0);
  const [transferMessage, setTransferMessage] = useState('');
  const [transferError, setTransferError] = useState(null);

  const leftSession = sessions.find(s => s.id === leftSessionId) || sessions[0];
  const rightSession = sessions.find(s => s.id === rightSessionId) || sessions[1] || sessions[0];

  const loadLeft = async (targetPath = leftPath) => {
    if (!leftSession) return;
    setLeftLoading(true);
    try {
      const data = await listFtpDirectory(leftSession.credentials, targetPath);
      setLeftItems(data.items || []);
      setLeftPath(data.path || targetPath);
      setLeftSelected([]);
    } catch (e) {
      console.error(e);
    } finally {
      setLeftLoading(false);
    }
  };

  const loadRight = async (targetPath = rightPath) => {
    if (!rightSession) return;
    setRightLoading(true);
    try {
      const data = await listFtpDirectory(rightSession.credentials, targetPath);
      setRightItems(data.items || []);
      setRightPath(data.path || targetPath);
      setRightSelected([]);
    } catch (e) {
      console.error(e);
    } finally {
      setRightLoading(false);
    }
  };

  useEffect(() => {
    if (leftSession) loadLeft('/');
  }, [leftSessionId]);

  useEffect(() => {
    if (rightSession) loadRight('/');
  }, [rightSessionId]);

  const handleTransfer = async (direction) => {
    // direction: 'leftToRight' or 'rightToLeft'
    const isL2R = direction === 'leftToRight';
    const srcSession = isL2R ? leftSession : rightSession;
    const destSession = isL2R ? rightSession : leftSession;
    const selected = isL2R ? leftSelected : rightSelected;
    const destPath = isL2R ? rightPath : leftPath;

    if (!srcSession || !destSession || selected.length === 0 || isTransferring) return;

    setIsTransferring(true);
    setTransferError(null);
    setTransferProgress(0);
    setTransferSpeed(0);

    try {
      for (let i = 0; i < selected.length; i++) {
        const item = selected[i];
        const srcFilePath = (isL2R ? leftPath : rightPath) === '/' 
          ? `/${item.name}` 
          : `${isL2R ? leftPath : rightPath}/${item.name}`;

        setTransferMessage(`Transferring ${i + 1} of ${selected.length}: ${item.name}...`);
        const transferId = `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

        const pollInterval = setInterval(async () => {
          try {
            const p = await getUploadProgress(transferId);
            if (p && p.status === 'transferring') {
              setTransferProgress(p.percent || 0);
              setTransferSpeed(p.speed || 0);
            }
          } catch (e) {}
        }, 300);

        await transferDirectBetweenServers(
          srcSession.credentials,
          srcFilePath,
          destSession.credentials,
          destPath,
          transferId
        );

        clearInterval(pollInterval);
        setTransferProgress(100);
      }

      setTransferMessage('Transfer complete!');
      await Promise.all([loadLeft(leftPath), loadRight(rightPath)]);
      if (isL2R) setLeftSelected([]); else setRightSelected([]);
    } catch (err) {
      setTransferError(err.response?.data?.error || err.message || 'Direct transfer failed');
    } finally {
      setIsTransferring(false);
    }
  };

  const toggleSelect = (item, isLeft) => {
    const list = isLeft ? leftSelected : rightSelected;
    const setList = isLeft ? setLeftSelected : setRightSelected;
    if (list.some(i => i.name === item.name)) {
      setList(list.filter(i => i.name !== item.name));
    } else {
      setList([...list, item]);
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4 animate-in fade-in duration-200">
      
      {/* Dual Pane Header Bar */}
      <div className="flex items-center justify-between bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center font-bold">
            ⇄
          </div>
          <div>
            <h2 className="font-bold text-slate-900 text-base">
              Dual-Pane "Commander" Mode
            </h2>
            <p className="text-xs text-slate-500">
              Direct Phone-to-Phone streaming file transfers over local Wi-Fi
            </p>
          </div>
        </div>

        <button
          onClick={onCloseDualPane}
          className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
        >
          Close Dual-Pane
        </button>
      </div>

      {/* Transfer Progress Notification */}
      {isTransferring && (
        <div className="bg-white border border-indigo-200 rounded-2xl p-4 shadow-sm space-y-2">
          <div className="flex justify-between text-xs font-bold text-slate-900">
            <span className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
              <span>{transferMessage}</span>
            </span>
            <span className="font-mono text-indigo-600">{transferProgress}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-indigo-600 rounded-full transition-all duration-200" style={{ width: `${transferProgress}%` }} />
          </div>
        </div>
      )}

      {transferError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{transferError}</span>
        </div>
      )}

      {/* Two Panes Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-start">
        
        {/* Pane Left (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden flex flex-col min-h-[460px]">
          {/* Pane Header */}
          <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
            <select
              value={leftSessionId}
              onChange={(e) => setLeftSessionId(e.target.value)}
              className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 focus:outline-none"
            >
              {sessions.map(s => (
                <option key={s.id} value={s.id}>
                  {s.label || `${s.credentials.host}:${s.credentials.port}`}
                </option>
              ))}
            </select>
            <button onClick={() => loadLeft(leftPath)} className="p-1.5 text-slate-500 hover:text-slate-800">
              <RefreshCw className={`w-3.5 h-3.5 ${leftLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Breadcrumb */}
          <div className="px-3 py-1.5 bg-slate-100/70 border-b border-slate-200 text-xs font-mono text-slate-600 truncate">
            {leftPath}
          </div>

          {/* File List */}
          <div className="flex-1 overflow-auto max-h-[400px] divide-y divide-slate-100 text-xs">
            {leftPath !== '/' && (
              <div 
                onClick={() => {
                  const parts = leftPath.split('/').filter(Boolean);
                  parts.pop();
                  loadLeft(parts.length ? `/${parts.join('/')}` : '/');
                }}
                className="px-3 py-2 hover:bg-slate-50 cursor-pointer text-slate-500 font-semibold"
              >
                .. (Parent)
              </div>
            )}
            {leftItems.map((item, idx) => (
              <div
                key={idx}
                onClick={() => item.isDirectory ? loadLeft(leftPath === '/' ? `/${item.name}` : `${leftPath}/${item.name}`) : toggleSelect(item, true)}
                className={`flex items-center justify-between px-3 py-2 cursor-pointer transition-colors ${
                  leftSelected.some(i => i.name === item.name) ? 'bg-indigo-50/80 font-bold' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 truncate pr-2">
                  <input
                    type="checkbox"
                    checked={leftSelected.some(i => i.name === item.name)}
                    onChange={() => toggleSelect(item, true)}
                    onClick={(e) => e.stopPropagation()}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  {item.isDirectory ? <Folder className="w-4 h-4 text-amber-500 fill-amber-100 shrink-0" /> : <File className="w-4 h-4 text-slate-400 shrink-0" />}
                  <span className="truncate text-slate-800">{item.name}</span>
                </div>
                <span className="font-mono text-slate-400 text-[11px] shrink-0">{item.isDirectory ? 'dir' : formatSize(item.size)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Center Transfer Actions (1 col) */}
        <div className="lg:col-span-1 flex flex-row lg:flex-col items-center justify-center gap-3 py-4">
          <button
            onClick={() => handleTransfer('leftToRight')}
            disabled={isTransferring || leftSelected.length === 0}
            className="flex items-center justify-center gap-1.5 p-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white shadow-sm shadow-indigo-600/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all font-bold text-xs"
            title="Stream selected Left items -> Right Phone"
          >
            <span className="hidden lg:inline">Send Right</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => handleTransfer('rightToLeft')}
            disabled={isTransferring || rightSelected.length === 0}
            className="flex items-center justify-center gap-1.5 p-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white shadow-sm shadow-indigo-600/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all font-bold text-xs"
            title="Stream selected Right items -> Left Phone"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden lg:inline">Send Left</span>
          </button>
        </div>

        {/* Pane Right (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden flex flex-col min-h-[460px]">
          {/* Pane Header */}
          <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
            <select
              value={rightSessionId}
              onChange={(e) => setRightSessionId(e.target.value)}
              className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 focus:outline-none"
            >
              {sessions.map(s => (
                <option key={s.id} value={s.id}>
                  {s.label || `${s.credentials.host}:${s.credentials.port}`}
                </option>
              ))}
            </select>
            <button onClick={() => loadRight(rightPath)} className="p-1.5 text-slate-500 hover:text-slate-800">
              <RefreshCw className={`w-3.5 h-3.5 ${rightLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Breadcrumb */}
          <div className="px-3 py-1.5 bg-slate-100/70 border-b border-slate-200 text-xs font-mono text-slate-600 truncate">
            {rightPath}
          </div>

          {/* File List */}
          <div className="flex-1 overflow-auto max-h-[400px] divide-y divide-slate-100 text-xs">
            {rightPath !== '/' && (
              <div 
                onClick={() => {
                  const parts = rightPath.split('/').filter(Boolean);
                  parts.pop();
                  loadRight(parts.length ? `/${parts.join('/')}` : '/');
                }}
                className="px-3 py-2 hover:bg-slate-50 cursor-pointer text-slate-500 font-semibold"
              >
                .. (Parent)
              </div>
            )}
            {rightItems.map((item, idx) => (
              <div
                key={idx}
                onClick={() => item.isDirectory ? loadRight(rightPath === '/' ? `/${item.name}` : `${rightPath}/${item.name}`) : toggleSelect(item, false)}
                className={`flex items-center justify-between px-3 py-2 cursor-pointer transition-colors ${
                  rightSelected.some(i => i.name === item.name) ? 'bg-indigo-50/80 font-bold' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 truncate pr-2">
                  <input
                    type="checkbox"
                    checked={rightSelected.some(i => i.name === item.name)}
                    onChange={() => toggleSelect(item, false)}
                    onClick={(e) => e.stopPropagation()}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  {item.isDirectory ? <Folder className="w-4 h-4 text-amber-500 fill-amber-100 shrink-0" /> : <File className="w-4 h-4 text-slate-400 shrink-0" />}
                  <span className="truncate text-slate-800">{item.name}</span>
                </div>
                <span className="font-mono text-slate-400 text-[11px] shrink-0">{item.isDirectory ? 'dir' : formatSize(item.size)}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
