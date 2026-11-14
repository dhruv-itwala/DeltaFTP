import React, { useState, useEffect } from 'react';
import { X, Key, Shield, Smartphone, HardDrive, Check, AlertCircle, Loader2 } from 'lucide-react';
import { testFtpConnection, saveDevice } from '../api/client';

export default function ConnectModal({ 
  isOpen, 
  onClose, 
  server, 
  initialCredentials, 
  onConnectSuccess 
}) {
  if (!isOpen) return null;

  const [host, setHost] = useState(server?.ip || '');
  const [port, setPort] = useState(server?.port || 2121);
  const [label, setLabel] = useState(initialCredentials?.label || server?.detectedName || '');
  const [user, setUser] = useState(initialCredentials?.username || 'anonymous');
  const [password, setPassword] = useState(initialCredentials?.password || '');
  const [remember, setRemember] = useState(true);
  
  const [testing, setTesting] = useState(false);
  const [testStatus, setTestStatus] = useState(null); // { success: boolean, msg: string }
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    if (server) {
      setHost(server.ip || '');
      setPort(server.port || 2121);
      setLabel(initialCredentials?.label || server.savedDevice?.label || server.detectedName || '');
      setUser(initialCredentials?.username || server.savedDevice?.username || 'anonymous');
      setPassword(initialCredentials?.password || server.savedDevice?.password || '');
    }
  }, [server, initialCredentials]);

  const handleTest = async () => {
    setTesting(true);
    setTestStatus(null);
    try {
      await testFtpConnection({ host, port, user, password });
      setTestStatus({ success: true, msg: 'Connected successfully to FTP server!' });
    } catch (err) {
      setTestStatus({ 
        success: false, 
        msg: err.response?.data?.error || err.message || 'Connection failed' 
      });
    } finally {
      setTesting(false);
    }
  };

  const handleConnect = async (e) => {
    e.preventDefault();
    setConnecting(true);

    const creds = { host, port: Number(port), user, password };

    try {
      // If remember is checked, save into device vault
      if (remember) {
        await saveDevice({
          label: label || `${host}:${port}`,
          username: user,
          password: password,
          lastIp: host,
          lastPort: Number(port),
          bannerSignature: server?.banner ? server.banner.slice(0, 30) : ''
        });
      }

      onConnectSuccess(creds);
      onClose();
    } catch (err) {
      setTestStatus({ 
        success: false, 
        msg: err.response?.data?.error || err.message || 'Connection failed' 
      });
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-sm">
                Connect to FTP Server
              </h3>
              <p className="text-xs text-slate-400">
                {host ? `${host}:${port}` : 'Direct connection'}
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

        {/* Form Body */}
        <form onSubmit={handleConnect} className="p-6 space-y-4">
          
          {/* Host & Port */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Server IP Address
              </label>
              <input
                type="text"
                required
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="192.168.0.xx"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm font-mono text-slate-100 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Port
              </label>
              <input
                type="number"
                required
                value={port}
                onChange={(e) => setPort(e.target.value)}
                placeholder="2121"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm font-mono text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          {/* Friendly Label */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Device Name / Nickname
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. My Phone, Living Room Tablet, Work Laptop"
              className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none"
            />
          </div>

          {/* Credentials */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Username / ID
              </label>
              <input
                type="text"
                value={user}
                onChange={(e) => setUser(e.target.value)}
                placeholder="anonymous"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="(leave empty if none)"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          {/* Remember in Vault checkbox */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="rememberVault"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="w-4 h-4 rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
            />
            <label htmlFor="rememberVault" className="text-xs text-slate-300 cursor-pointer select-none">
              Save in Credential Vault (auto-fills when Wi-Fi IP changes)
            </label>
          </div>

          {/* Test Status feedback */}
          {testStatus && (
            <div className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
              testStatus.success 
                ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300' 
                : 'bg-rose-950/40 border-rose-800/60 text-rose-300'
            }`}>
              {testStatus.success ? <Check className="w-4 h-4 shrink-0 text-emerald-400" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />}
              <span>{testStatus.msg}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-3">
            <button
              type="button"
              onClick={handleTest}
              disabled={testing || !host}
              className="px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {testing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Test Connection</span>
            </button>

            <button
              type="submit"
              disabled={connecting || !host}
              className="flex-1 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-xs font-semibold text-white shadow-md shadow-indigo-600/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {connecting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Open File Manager</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
