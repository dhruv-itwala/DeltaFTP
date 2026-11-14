import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Volume2, 
  VolumeX, 
  Music, 
  X, 
  Minimize2, 
  Maximize2 
} from 'lucide-react';
import { getPreviewUrl } from '../api/client';

export default function AudioPlayerBar({ 
  track, 
  playlist = [], 
  onTrackChange, 
  onClose 
}) {
  if (!track) return null;

  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  const audioUrl = getPreviewUrl(track.credentials, track.path);

  useEffect(() => {
    setIsPlaying(true);
    setCurrentTime(0);
    if (audioRef.current) {
      audioRef.current.load();
      audioRef.current.play().catch(() => setIsPlaying(false));
    }
  }, [track.path, track.credentials?.host]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(console.error);
      setIsPlaying(true);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleSeek = (e) => {
    const time = Number(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const handleVolumeChange = (e) => {
    const vol = Number(e.target.value);
    setVolume(vol);
    setIsMuted(vol === 0);
    if (audioRef.current) {
      audioRef.current.volume = vol;
    }
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    if (isMuted) {
      audioRef.current.volume = volume || 0.5;
      setIsMuted(false);
    } else {
      audioRef.current.volume = 0;
      setIsMuted(true);
    }
  };

  const handlePrev = () => {
    if (!playlist || playlist.length === 0) return;
    const currentIndex = playlist.findIndex(p => p.name === track.name);
    const prevIndex = currentIndex > 0 ? currentIndex - 1 : playlist.length - 1;
    onTrackChange(playlist[prevIndex]);
  };

  const handleNext = () => {
    if (!playlist || playlist.length === 0) return;
    const currentIndex = playlist.findIndex(p => p.name === track.name);
    const nextIndex = currentIndex < playlist.length - 1 ? currentIndex + 1 : 0;
    onTrackChange(playlist[nextIndex]);
  };

  const formatTime = (seconds) => {
    if (isNaN(seconds) || seconds === 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 animate-in slide-in-from-bottom duration-200">
      <audio
        ref={audioRef}
        src={audioUrl}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleTimeUpdate}
        onEnded={handleNext}
      />

      <div className={`mx-auto max-w-7xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-2xl transition-all ${
        isMinimized ? 'rounded-t-2xl px-4 py-2 sm:max-w-md' : 'rounded-t-3xl px-4 sm:px-6 py-3'
      }`}>
        
        {isMinimized ? (
          /* Minimized Compact Bar */
          <div className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 truncate">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Music className="w-3.5 h-3.5 animate-pulse" />
              </div>
              <span className="font-bold text-slate-900 truncate">{track.name}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button onClick={togglePlay} className="p-1 text-slate-800 hover:text-indigo-600">
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button onClick={() => setIsMinimized(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button onClick={onClose} className="p-1 text-slate-400 hover:text-rose-600">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          /* Full Sticky Player Bar */
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            
            {/* Track Info */}
            <div className="flex items-center gap-3 min-w-0 sm:w-1/4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Music className={`w-5 h-5 ${isPlaying ? 'animate-bounce' : ''}`} />
              </div>
              <div className="truncate">
                <h4 className="font-bold text-xs text-slate-900 truncate" title={track.name}>
                  {track.name}
                </h4>
                <p className="text-[11px] text-slate-500 truncate font-mono">
                  {track.credentials?.host}:{track.credentials?.port}
                </p>
              </div>
            </div>

            {/* Playback Controls & Timeline Scrubber */}
            <div className="flex-1 flex flex-col items-center max-w-xl px-2">
              <div className="flex items-center gap-4 mb-1">
                <button
                  onClick={handlePrev}
                  className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                  title="Previous Song"
                >
                  <SkipBack className="w-4 h-4" />
                </button>

                <button
                  onClick={togglePlay}
                  className="p-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-transform active:scale-95"
                  title={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
                </button>

                <button
                  onClick={handleNext}
                  className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                  title="Next Song"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              {/* Scrubber */}
              <div className="w-full flex items-center gap-2 text-[11px] font-mono text-slate-500">
                <span className="w-9 text-right">{formatTime(currentTime)}</span>
                <input
                  type="range"
                  min="0"
                  max={duration || 100}
                  value={currentTime}
                  onChange={handleSeek}
                  className="flex-1 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <span className="w-9">{formatTime(duration)}</span>
              </div>
            </div>

            {/* Volume & Bar Controls */}
            <div className="hidden sm:flex items-center justify-end gap-3 sm:w-1/4">
              <div className="flex items-center gap-1.5">
                <button onClick={toggleMute} className="text-slate-500 hover:text-slate-800">
                  {isMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-20 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>

              <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
                <button
                  onClick={() => setIsMinimized(true)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                  title="Minimize Player"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onClose}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                  title="Close Player"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
