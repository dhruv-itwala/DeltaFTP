import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCw, Download, Image as ImageIcon } from 'lucide-react';
import { getPreviewUrl, getDownloadUrl } from '../api/client';

export default function LightboxModal({ 
  isOpen, 
  onClose, 
  images, 
  initialIndex = 0, 
  currentPath, 
  credentials 
}) {
  if (!isOpen || !images || images.length === 0) return null;

  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    setCurrentIndex(initialIndex);
    setScale(1);
    setRotation(0);
  }, [initialIndex, isOpen]);

  const currentPhoto = images[currentIndex];
  if (!currentPhoto) return null;

  const fullPath = currentPath === '/' ? `/${currentPhoto.name}` : `${currentPath}/${currentPhoto.name}`;
  const previewUrl = getPreviewUrl(credentials, fullPath);
  const downloadUrl = getDownloadUrl(credentials, fullPath);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
    setScale(1);
    setRotation(0);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
    setScale(1);
    setRotation(0);
  };

  const handleZoomIn = () => setScale((prev) => Math.min(prev + 0.3, 3));
  const handleZoomOut = () => setScale((prev) => Math.max(prev - 0.3, 0.5));
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [images.length]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md animate-in fade-in duration-200">
      
      {/* Top Floating Control Bar */}
      <div className="absolute top-4 left-4 right-4 z-50 flex items-center justify-between text-white">
        <div className="flex items-center gap-3 bg-black/60 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10">
          <ImageIcon className="w-4 h-4 text-indigo-400" />
          <span className="font-semibold text-xs truncate max-w-xs sm:max-w-md">
            {currentPhoto.name}
          </span>
          <span className="text-white/40 text-xs">|</span>
          <span className="text-xs text-white/70 font-mono">
            {currentIndex + 1} of {images.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-black/60 backdrop-blur-md rounded-2xl border border-white/10 p-1">
            <button
              onClick={handleZoomOut}
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={handleZoomIn}
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={handleRotate}
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
              title="Rotate 90°"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <a
              href={downloadUrl}
              download={currentPhoto.name}
              className="p-2 text-white/80 hover:text-emerald-400 hover:bg-white/10 rounded-xl transition-colors"
              title="Download Photo"
            >
              <Download className="w-4 h-4" />
            </a>
          </div>

          <button
            onClick={onClose}
            className="p-2.5 bg-black/60 hover:bg-white/20 text-white rounded-2xl border border-white/10 transition-colors"
            title="Close Lightbox (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Photo Canvas */}
      <div className="relative w-full h-full flex items-center justify-center p-4 overflow-hidden select-none">
        <img
          src={previewUrl}
          alt={currentPhoto.name}
          style={{
            transform: `scale(${scale}) rotate(${rotation}deg)`,
            transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
          }}
          className="max-h-[85vh] max-w-[90vw] object-contain rounded-lg shadow-2xl"
        />
      </div>

      {/* Left / Right Navigation Arrows */}
      {images.length > 1 && (
        <>
          <button
            onClick={handlePrev}
            className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/60 hover:bg-white/20 text-white border border-white/10 transition-all hover:scale-110 active:scale-95"
            title="Previous (Left Arrow)"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <button
            onClick={handleNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/60 hover:bg-white/20 text-white border border-white/10 transition-all hover:scale-110 active:scale-95"
            title="Next (Right Arrow)"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}

    </div>
  );
}
