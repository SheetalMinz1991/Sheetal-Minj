
import React, { useState, useEffect, useRef } from 'react';
import { ActiveVideo } from '../types';

interface MediaConsoleProps {
  video: ActiveVideo;
  onClose: () => void;
  command?: string | null;
}

const MediaConsole: React.FC<MediaConsoleProps> = ({ video, onClose, command }) => {
  const [isMinimized, setIsMinimized] = useState(false);
  const [volume, setVolume] = useState(50);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Define dimensions based on video type (Standard 16:9 or Shorts 9:16)
  const expandedClasses = video.isShort 
    ? 'w-72 h-[480px] bottom-12' 
    : 'w-80 h-[260px] bottom-24';

  const sendCommandToIframe = (func: string, args: any = "") => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(JSON.stringify({
        event: 'command',
        func: func,
        args: args
      }), '*');
    }
  };

  useEffect(() => {
    if (!command) return;

    switch (command) {
      case 'pause':
        sendCommandToIframe('pauseVideo');
        break;
      case 'play':
        sendCommandToIframe('playVideo');
        break;
      case 'stop':
        sendCommandToIframe('stopVideo');
        break;
      case 'mute':
        sendCommandToIframe('mute');
        break;
      case 'unmute':
        sendCommandToIframe('unmute');
        break;
      case 'volume_up':
        const newVolUp = Math.min(volume + 20, 100);
        setVolume(newVolUp);
        sendCommandToIframe('setVolume', [newVolUp]);
        break;
      case 'volume_down':
        const newVolDown = Math.max(volume - 20, 0);
        setVolume(newVolDown);
        sendCommandToIframe('setVolume', [newVolDown]);
        break;
    }
  }, [command]);

  return (
    <div className={`fixed right-6 z-50 transition-all duration-500 bg-slate-900/95 border border-cyan-500/30 rounded-xl overflow-hidden shadow-[0_0_40px_rgba(6,182,212,0.3)] backdrop-blur-md ${isMinimized ? 'w-48 h-12 bottom-24' : expandedClasses}`}>
      <div className="flex items-center justify-between px-3 py-2 bg-slate-950/70 border-b border-white/10">
        <div className="flex items-center gap-2 overflow-hidden">
          <div className={`w-2 h-2 rounded-full ${video.isShort ? 'bg-red-500' : 'bg-cyan-400'} animate-pulse shadow-[0_0_5px_rgba(34,211,238,1)]`}></div>
          <span className={`text-[10px] font-orbitron ${video.isShort ? 'text-red-400' : 'text-cyan-400'} truncate tracking-widest uppercase`}>
            {video.isShort ? 'Shorts Uplink' : 'Media Uplink'}: {video.title}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button 
            onClick={() => setIsMinimized(!isMinimized)}
            className="text-slate-500 hover:text-cyan-400 transition-colors duration-300 p-1"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isMinimized ? "M5 11l7-7 7 7M5 19l7-7 7 7" : "M19 13l-7 7-7-7m0-8l7 7 7-7"} />
            </svg>
          </button>
          <button 
            onClick={onClose}
            className="text-slate-500 hover:text-red-400 transition-colors duration-300 p-1"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {!isMinimized && (
        <div className="p-2 h-[calc(100%-40px)] flex flex-col gap-2">
          <div className="flex-1 bg-black rounded-lg overflow-hidden border border-white/10 shadow-inner relative">
            <iframe
              ref={iframeRef}
              width="100%"
              height="100%"
              src={`https://www.youtube.com/embed/${video.id}?autoplay=1&mute=0&rel=0&enablejsapi=1`}
              title="YouTube video player"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0"
            ></iframe>
          </div>
          <div className="flex items-center justify-between px-1 py-1 border-t border-white/5 mt-2">
            <div className="flex gap-3">
               <div className="flex flex-col">
                  <span className="text-[8px] text-slate-500 uppercase font-orbitron">Protocol</span>
                  <span className={`text-[10px] ${video.isShort ? 'text-red-400' : 'text-cyan-400'} font-mono uppercase tracking-tighter`}>
                    {video.isShort ? 'Vertical_Sync' : 'Standard_AV'}
                  </span>
               </div>
               <div className="flex flex-col">
                  <span className="text-[8px] text-slate-500 uppercase font-orbitron">Volume</span>
                  <span className="text-[10px] text-cyan-500 font-mono">{volume}%</span>
               </div>
            </div>
            <div className="flex items-center gap-1">
               {[1, 2, 3, 4, 5].map(i => (
                 <div key={i} className={`w-1 h-3 rounded-sm ${i < (volume/20 + 1) ? (video.isShort ? 'bg-red-500' : 'bg-cyan-500') : 'bg-slate-800'} animate-pulse`} style={{ animationDelay: `${i * 100}ms` }}></div>
               ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MediaConsole;
