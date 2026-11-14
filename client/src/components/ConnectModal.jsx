import React, { useState, useEffect } from 'react';
import { X, Key, Check, AlertCircle, Loader2, Save, ArrowRight } from 'lucide-react';
import { testFtpConnection, saveDevice } from '../api/client';

export default function ConnectModal({ 
  isOpen, 
  onClose, 
  server, 
  initialCredentials, 
  onConnectSuccess,
  onDeviceSaved
}) {
  if (!isOpen) return null;

  const [host, setHost] = useState('');
  const [port, setPort] = useState(2026);
  const [label, setLabel] = useState('');
  const [user, setUser] = useState('anonymous');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testStatus, setTestStatus] = useState(null); // { success: boolean, msg: string }
  const [connecting, setConnecting] = useState(false);

  const isBusy = testing || saving || connecting;

  useEffect(() => {
    const creds = initialCredentials || server?.savedDevice;
    if (server) {
      setHost(server.ip || creds?.lastIp || '');
      setPort(server.port || creds?.lastPort || 2026);
      setLabel(creds?.label || server.detectedName || '');
      setUser(creds?.username !== undefined ? creds.username : 'anonymous');
      setPassword(creds?.password || '');
    } else if (creds) {
      setHost(creds.lastIp || '');
      setPort(creds.lastPort || 2026);
      setLabel(creds.label || '');
      setUser(creds.username !== undefined ? creds.username : 'anonymous');
      setPassword(creds.password || '');
    } else {
      setHost('');
      setPort(2026);
      setLabel('');
      setUser('anonymous');
      setPassword('');
    }
    setTestStatus(null);
  }, [server, initialCredentials, isOpen]);

  const handleTest = async () => {
    if (isBusy || !host) return;
    setTesting(true);
    setTestStatus(null);
    try {
      await testFtpConnection({ host, port: Number(port), user, password });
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

  const handleSaveOnly = async () => {
    if (isBusy || !host) {
      setTestStatus({ success: false, msg: 'Server IP is required to save credentials' });
      return;
    }
    setSaving(true);
    setTestStatus(null);
    try {
      const saved = await saveDevice({
        label: label || `${host}:${port}`,
        username: user,
        password: password,
        lastIp: host,
        lastPort: Number(port),
        bannerSignature: server?.banner ? server.banner.slice(0, 30) : ''
      });
      setTestStatus({ success: true, msg: 'Credentials saved to Vault successfully!' });
      if (onDeviceSaved) onDeviceSaved(saved);
    } catch (err) {
      setTestStatus({ success: false, msg: 'Failed to save: ' + (err.response?.data?.error || err.message) });
    } finally {
      setSaving(false);
    }
  };

  const handleConnect = async (e) => {
    e.preventDefault();
    if (isBusy || !host) return;
    setConnecting(true);

    const creds = { host, port: Number(port), user, password };

    try {
      // If remember is checked, save into device vault
      if (remember) {
        const saved = await saveDevice({
          label: label || `${host}:${port}`,
          username: user,
          password: password,
          lastIp: host,
          lastPort: Number(port),
          bannerSignature: server?.banner ? server.banner.slice(0, 30) : ''
        });
        if (onDeviceSaved) onDeviceSaved(saved);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white border border-slate-200/90 rounded-2xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/60">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Connect to FTP Server
              </h3>
              <p className="text-xs text-slate-500 font-mono">
                {host ? `${host}:${port}` : 'Direct connection'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            disabled={isBusy}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleConnect} className="p-6 space-y-4">
          
          {/* Host & Port */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Server IP Address
              </label>
              <input
                type="text"
                required
                disabled={isBusy}
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="192.168.0.xx"
                className="w-full bg-slate-50 border border-slate-300 focus:border-indigo-600 focus:bg-white rounded-xl px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none transition-colors disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Port
              </label>
              <input
                type="number"
                required
                disabled={isBusy}
                value={port}
                onChange={(e) => setPort(e.target.value)}
                placeholder="2026"
                className="w-full bg-slate-50 border border-slate-300 focus:border-indigo-600 focus:bg-white rounded-xl px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none transition-colors disabled:opacity-50"
              />
            </div>
          </div>

          {/* Friendly Label */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Device Name / Nickname
            </label>
            <input
              type="text"
              disabled={isBusy}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Pixel 7, Work Laptop, Living Room Phone"
              className="w-full bg-slate-50 border border-slate-300 focus:border-indigo-600 focus:bg-white rounded-xl px-3 py-2 text-sm text-slate-900 focus:outline-none transition-colors disabled:opacity-50"
            />
          </div>

          {/* Credentials */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Username / ID
              </label>
              <input
                type="text"
                disabled={isBusy}
                value={user}
                onChange={(e) => setUser(e.target.value)}
                placeholder="anonymous"
                className="w-full bg-slate-50 border border-slate-300 focus:border-indigo-600 focus:bg-white rounded-xl px-3 py-2 text-sm text-slate-900 focus:outline-none font-mono transition-colors disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                disabled={isBusy}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="(empty if none)"
                className="w-full bg-slate-50 border border-slate-300 focus:border-indigo-600 focus:bg-white rounded-xl px-3 py-2 text-sm text-slate-900 focus:outline-none transition-colors disabled:opacity-50"
              />
            </div>
          </div>

          {/* Remember in Vault checkbox */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="rememberVault"
              disabled={isBusy}
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
            />
            <label htmlFor="rememberVault" className="text-xs text-slate-700 cursor-pointer select-none font-medium">
              Save in Credential Vault (auto-connects when Wi-Fi IP changes)
            </label>
          </div>

          {/* Test Status feedback */}
          {testStatus && (
            <div className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
              testStatus.success 
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}>
              {testStatus.success ? <Check className="w-4 h-4 shrink-0 text-emerald-600" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />}
              <span className="font-medium">{testStatus.msg}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handleTest}
              disabled={isBusy || !host}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-2xs"
            >
              {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" /> : null}
              <span>Test</span>
            </button>

            <button
              type="button"
              onClick={handleSaveOnly}
              disabled={isBusy || !host}
              className="px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-2xs"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save</span>
            </button>

            <button
              type="submit"
              disabled={isBusy || !host}
              className="flex-1 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {connecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ArrowRight className="w-3.5 h-3.5" />}
              <span>Open Files</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
