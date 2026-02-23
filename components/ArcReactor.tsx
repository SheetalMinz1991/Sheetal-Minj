
import React from 'react';
import { ProcessingMode } from '../types';

interface ArcReactorProps {
  isProcessing: boolean;
  mode?: ProcessingMode;
  isSleepMode?: boolean;
}

const ArcReactor: React.FC<ArcReactorProps> = ({ isProcessing, mode = 'Flash', isSleepMode = false }) => {
  const isStark = mode === 'Stark' && !isSleepMode;
  
  let outerColor = isStark ? 'border-red-500/40' : 'border-cyan-500/20';
  let coreColor = isStark ? 'bg-red-500 shadow-[0_0_35px_rgba(239,68,68,0.8)]' : 'bg-cyan-400 shadow-[0_0_35px_rgba(6,182,212,0.8)]';
  let detailColor = isStark ? 'bg-orange-500' : 'bg-cyan-300';

  if (isSleepMode) {
    outerColor = 'border-slate-800/20';
    coreColor = 'bg-slate-800 shadow-[0_0_15px_rgba(30,41,59,0.3)]';
    detailColor = 'bg-slate-700';
  }

  return (
    <div className={`relative w-32 h-32 flex items-center justify-center transition-all duration-1000 ${isSleepMode ? 'opacity-30 scale-90' : 'opacity-100'}`}>
      {/* Structural Rings */}
      <div className={`absolute w-full h-full border-[1px] ${outerColor} rounded-full animate-spin`} style={{ animationDuration: '10s' }}></div>
      <div className={`absolute w-[90%] h-[90%] border-[3px] ${outerColor} border-dotted rounded-full animate-spin`} style={{ animationDuration: isProcessing ? '1s' : '5s', animationDirection: 'reverse' }}></div>
      <div className={`absolute w-[75%] h-[75%] border-[1px] ${isStark ? 'border-red-500/60' : 'border-cyan-500/40'} rounded-full animate-pulse`}></div>
      
      {/* Energy Core */}
      <div className={`relative w-16 h-16 rounded-full ${isStark ? 'bg-red-950/40' : (isSleepMode ? 'bg-slate-900/80' : 'bg-cyan-950/40')} flex items-center justify-center border-2 ${isStark ? 'border-red-400' : (isSleepMode ? 'border-slate-700' : 'border-cyan-300')} shadow-[inset_0_0_15px_rgba(var(--theme-color),0.5)]`}>
        <div className={`w-10 h-10 rounded-full ${coreColor} transition-transform duration-500 ${isProcessing ? 'scale-110' : 'scale-100'}`}></div>
        
        {/* Shunt Pins */}
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <div
            key={deg}
            className={`absolute w-[2px] h-4 ${detailColor} opacity-80`}
            style={{
              transform: `rotate(${deg}deg) translateY(-22px)`,
              boxShadow: isSleepMode ? 'none' : `0 0 8px ${isStark ? '#ef4444' : '#06b6d4'}`
            }}
          ></div>
        ))}

        {/* Inner Tech Detail */}
        <div className="absolute inset-0 border-[0.5px] border-white/5 rounded-full rotate-45"></div>
      </div>

      {/* Outer Halo */}
      {!isSleepMode && (
        <div className={`absolute inset-0 rounded-full blur-2xl opacity-20 ${isStark ? 'bg-red-500' : 'bg-cyan-400'} animate-pulse`}></div>
      )}
    </div>
  );
};

export default ArcReactor;
