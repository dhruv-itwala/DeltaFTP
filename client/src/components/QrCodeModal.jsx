import React, { useState, useEffect } from 'react';
import { X, QrCode, Copy, Check, ExternalLink, Smartphone } from 'lucide-react';
import QRCode from 'qrcode';

export default function QrCodeModal({ isOpen, onClose, url }) {
  if (!isOpen) return null;

  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (url) {
      QRCode.toDataURL(url, {
        width: 280,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff'
        }
      })
      .then(setQrDataUrl)
      .catch(console.error);
    }
  }, [url]);

  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm bg-white border border-slate-200/90 rounded-2xl shadow-xl overflow-hidden p-6 text-center animate-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/60">
              <QrCode className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">Instant Phone Pairing</h3>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* QR Code Container */}
        <div className="my-5 flex flex-col items-center justify-center">
          <div className="p-3 bg-white border-2 border-indigo-100 rounded-2xl shadow-sm">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="DeltaFTP LAN QR Code" className="w-56 h-56 rounded-lg" />
            ) : (
              <div className="w-56 h-56 flex items-center justify-center text-xs text-slate-400">
                Generating QR...
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-1.5 text-xs text-indigo-700 font-semibold mt-3">
            <Smartphone className="w-4 h-4 text-indigo-600" />
            <span>Scan with any of your phones</span>
          </div>
          <p className="text-[11px] text-slate-500 max-w-xs mt-0.5">
            Opens DeltaFTP on your phone immediately with zero typing!
          </p>
        </div>

        {/* Copyable Address Bar */}
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-1.5 mb-2">
          <span className="font-mono text-xs font-semibold text-slate-800 flex-1 truncate px-2 select-all">
            {url}
          </span>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-2xs transition-colors shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

      </div>
    </div>
  );
}
