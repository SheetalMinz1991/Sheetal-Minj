
import React, { useEffect, useState } from 'react';
import { SystemConfig } from '../types';

interface SystemUpdateOverlayProps {
  config: SystemConfig;
  reason: string;
  onComplete: () => void;
}

const SystemUpdateOverlay: React.FC<SystemUpdateOverlayProps> = ({ config, reason, onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);

  const updateSteps = [
    "INITIALIZING NEURAL UPLINK...",
    "ACCESSING CORE REPOSITORIES...",
    `REQUESTING ${config.securityLevel} CLEARANCE...`,
    "RE-MAPPING HUD ARCHITECTURE...",
    `APPLYING THEME: ${config.themeColor.toUpperCase()}...`,
    `CALIBRATING TERMINAL TO ${config.terminalSpeed.toUpperCase()}...`,
    "FLUSHING LEGACY BUFFERS...",
    "SYNCING PERSONALITY MANIFOLD...",
    "SYSTEM RECONFIGURATION COMPLETE."
  ];

  useEffect(() => {
    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < updateSteps.length) {
        setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${updateSteps[currentStep]}`]);
        setProgress(((currentStep + 1) / updateSteps.length) * 100);
        currentStep++;
      } else {
        clearInterval(interval);
        setTimeout(onComplete, 1000);
      }
    }, 600);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 z-[300] bg-slate-950 flex flex-col items-center justify-center p-8 font-orbitron overflow-hidden">
      {/* Background Grid */}
      <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'linear-gradient(rgba(var(--theme-color), 0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(var(--theme-color), 0.3) 1px, transparent 1px)', backgroundSize: '50px 50px' }}></div>
      
      {/* Animated Elements */}
      <div className="absolute top-10 left-10 w-48 h-48 border border-cyan-500/20 rounded-full animate-spin-slow"></div>
      <div className="absolute bottom-10 right-10 w-64 h-64 border border-cyan-500/10 rounded-full animate-spin-slow duration-[15s] reverse"></div>

      <div className="relative z-10 w-full max-w-4xl space-y-12">
        <div className="text-center space-y-4">
          <div className="inline-block px-4 py-1 bg-cyan-500/20 border border-cyan-500/40 rounded text-[10px] text-cyan-400 tracking-[0.4em] uppercase animate-pulse">
            System Update Protocol Active
          </div>
          <h1 className="text-4xl md:text-6xl font-black text-white tracking-tighter uppercase">
            Updating Neural Core
          </h1>
          <p className="text-cyan-600 text-xs tracking-[0.5em] uppercase opacity-60">
            Directive: {reason}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Logs Panel */}
          <div className="bg-black/60 border border-cyan-900/30 rounded-2xl p-6 h-64 overflow-y-auto custom-scrollbar font-mono text-[10px] space-y-2">
            {logs.map((log, i) => (
              <div key={i} className="text-cyan-400 opacity-80 animate-in fade-in slide-in-from-left-4">
                {log}
              </div>
            ))}
            <div className="h-1 w-1 bg-cyan-500 animate-pulse inline-block"></div>
          </div>

          {/* Progress & Diagnostics */}
          <div className="flex flex-col justify-center space-y-8">
            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <span className="text-[10px] text-slate-500 uppercase tracking-widest">Protocol Integrity</span>
                <span className="text-2xl font-bold text-cyan-400">{Math.round(progress)}%</span>
              </div>
              <div className="h-2 bg-slate-900 rounded-full overflow-hidden border border-white/5">
                <div 
                  className="h-full bg-cyan-500 shadow-[0_0_20px_rgba(6,182,212,0.8)] transition-all duration-300"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-900/50 border border-white/5 rounded-xl">
                <div className="text-[8px] text-slate-600 uppercase mb-1">Clearance</div>
                <div className="text-xs text-cyan-200">{config.securityLevel}</div>
              </div>
              <div className="p-4 bg-slate-900/50 border border-white/5 rounded-xl">
                <div className="text-[8px] text-slate-600 uppercase mb-1">Modules</div>
                <div className="text-xs text-cyan-200">{config.activeModules.length} Active</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-[9px] text-slate-700 uppercase tracking-widest font-mono">
        &copy; 2024 Stark Industries Neural Networks Division
      </div>
    </div>
  );
};

export default SystemUpdateOverlay;
