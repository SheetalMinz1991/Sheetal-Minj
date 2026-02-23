
import React from 'react';

interface VideoRenderOverlayProps {
  status: string;
  onCancel?: () => void;
}

const VideoRenderOverlay: React.FC<VideoRenderOverlayProps> = ({ status, onCancel }) => {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/90 backdrop-blur-xl animate-in fade-in duration-500">
      <div className="relative w-full max-w-lg p-8 border border-cyan-500/30 rounded-3xl bg-slate-900/50 shadow-[0_0_100px_rgba(6,182,212,0.2)] overflow-hidden">
        {/* Animated Background Gradients */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent animate-scan"></div>
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl animate-pulse delay-700"></div>

        <div className="relative z-10 flex flex-col items-center text-center space-y-8">
          {/* Futuristic Spinner */}
          <div className="relative w-32 h-32 flex items-center justify-center">
            <div className="absolute inset-0 border-4 border-cyan-500/20 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
            <div className="absolute inset-4 border-2 border-blue-400 border-b-transparent rounded-full animate-spin duration-[3s] reverse"></div>
            <div className="w-12 h-12 bg-cyan-500 rounded-lg arc-glow shadow-[0_0_30px_rgba(6,182,212,0.8)] animate-pulse"></div>
          </div>

          <div className="space-y-4">
            <h2 className="font-orbitron text-2xl font-bold text-cyan-400 tracking-tighter">VEO RENDERING PROTOCOL</h2>
            <div className="h-6 flex items-center justify-center">
              <p className="text-sm font-mono text-slate-400 animate-pulse">{status}</p>
            </div>
          </div>

          <div className="w-full space-y-2">
            <div className="flex justify-between text-[10px] font-orbitron text-slate-500 uppercase tracking-widest">
              <span>Neural Buffers</span>
              <span>Processing...</span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-cyan-500 shadow-[0_0_15px_rgba(6,182,212,1)] animate-[loading_10s_ease-in-out_infinite]"></div>
            </div>
          </div>

          <p className="text-[10px] text-slate-600 font-inter uppercase tracking-[0.3em]">
            Stark Industries | Neural Design Division
          </p>

          {onCancel && (
            <button 
              onClick={onCancel}
              className="px-6 py-2 border border-red-500/30 rounded-lg text-red-500 text-[10px] font-orbitron uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all"
            >
              Abort sequence
            </button>
          )}
        </div>
      </div>

      <style>{`
        @keyframes loading {
          0% { width: 0%; }
          50% { width: 70%; }
          100% { width: 95%; }
        }
      `}</style>
    </div>
  );
};

export default VideoRenderOverlay;
