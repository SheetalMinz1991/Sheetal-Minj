
import React, { useState, useEffect } from 'react';
import { SystemStatus, JarvisVoice, ProcessingMode, JarvisMood, VoiceProfile, SystemConfig } from '../types';

interface StatusPanelProps {
  stats: SystemStatus[];
  currentVoice: JarvisVoice;
  onVoiceChange: (voice: JarvisVoice) => void;
  onPreviewVoice: (voice: JarvisVoice) => void;
  onOpenHistory: () => void;
  mode: ProcessingMode;
  onModeToggle: (mode: ProcessingMode) => void;
  currentMood: JarvisMood;
  onMoodChange: (mood: JarvisMood) => void;
  config: SystemConfig;
}

const VOICE_PROFILES: VoiceProfile[] = [
  { id: 'Charon', name: 'Charon', description: 'Authoritative / Stoic', characteristic: 'Command Core' },
  { id: 'Zephyr', name: 'Zephyr', description: 'Sophisticated / Smooth', characteristic: 'Sophont v4' },
  { id: 'Kore', name: 'Kore', description: 'Warm / Balanced', characteristic: 'Helper Matrix' },
  { id: 'Puck', name: 'Puck', description: 'Energetic / Witty', characteristic: 'Banter Unit' },
  { id: 'Fenrir', name: 'Fenrir', description: 'Gritty / Intense', characteristic: 'Tactical AV' }
];

const StatusPanel: React.FC<StatusPanelProps> = ({ stats, currentVoice, onVoiceChange, onPreviewVoice, onOpenHistory, mode, onModeToggle, currentMood, onMoodChange, config }) => {
  const [missionTime, setMissionTime] = useState(new Date());
  const isStark = mode === 'Stark';

  useEffect(() => {
    const timer = setInterval(() => setMissionTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatIST = (date: Date) => {
    return date.toLocaleTimeString('en-IN', { 
      timeZone: 'Asia/Kolkata', 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  };

  const formatISTDate = (date: Date) => {
    return date.toLocaleDateString('en-IN', { 
      timeZone: 'Asia/Kolkata', 
      day: '2-digit', 
      month: 'short', 
      year: 'numeric' 
    }).toUpperCase();
  };

  return (
    <div className={`bg-[var(--bg-primary)]/40 border-l border-[var(--border-color)] p-6 font-orbitron text-[10px] space-y-8 backdrop-blur-3xl overflow-y-auto custom-scrollbar h-full relative ${isStark ? 'shadow-[-10px_0_30px_var(--stark-accent-color-rgb),0.05)]' : 'shadow-[-10px_0_30px_var(--live-accent-color-rgb),0.05)]'}`}>
      
      <div className="flex justify-between items-end border-b border-[var(--border-color)] pb-4">
        <div>
          <div className="text-[7px] text-[var(--text-secondary)] tracking-[0.4em] uppercase mb-1">Telemetry Hub</div>
          <h3 className={`text-sm font-black uppercase tracking-[0.2em] ${isStark ? 'text-[var(--stark-accent-color)]' : 'text-[var(--live-accent-color)]'}`}>Status.Matrix_v8</h3>
        </div>
        <div className="flex gap-1">
          {[1,2,3].map(i => <div key={i} className={`w-1 h-3 ${isStark ? 'bg-[var(--stark-accent-color)]' : 'bg-[var(--live-accent-color)]'} animate-pulse`} style={{ animationDelay: `${i*0.2}s` }}></div>)}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div className="p-4 bg-[var(--bg-secondary)]/30 border border-[var(--border-color)] rounded-2xl relative overflow-hidden group hover:border-[var(--live-accent-color)]/40 transition-all duration-300 glow-border">
          <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-30 transition-opacity duration-300">
            <svg className="w-8 h-8 text-[var(--live-accent-color)]" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z"/></svg>
          </div>
          <div className="text-[7px] text-[var(--text-secondary)] uppercase tracking-widest mb-1">Orbital Sync: IST</div>
          <div className="text-2xl font-black text-[var(--text-primary)] tracking-tighter mb-1 font-mono">{formatIST(missionTime)}</div>
          <div className="text-[9px] text-[var(--live-accent-color)]/60 font-bold">{formatISTDate(missionTime)}</div>
        </div>

        {config.missionLocation?.weather && (
          <div className="p-4 bg-[var(--bg-secondary)]/30 border border-[var(--border-color)] rounded-2xl flex justify-between items-center group hover:border-[var(--amber-accent-color)]]/40 transition-all duration-300 glow-border">
            <div className="space-y-1">
              <div className="text-[7px] text-[var(--text-secondary)] uppercase tracking-widest">Atmospherics</div>
              <div className="text-xl font-black text-[var(--amber-accent-color)]">{config.missionLocation.weather.temp}°C</div>
              <div className="text-[8px] text-[var(--text-secondary)] uppercase">{config.missionLocation.weather.condition}</div>
            </div>
            <div className="text-right space-y-1">
              <div className="text-[8px] text-[var(--text-secondary)]">HUM: <span className="text-[var(--text-primary)] font-bold">{config.missionLocation.weather.humidity}</span></div>
              <div className="text-[8px] text-[var(--text-secondary)]">WND: <span className="text-[var(--text-primary)] font-bold">{config.missionLocation.weather.windSpeed}</span></div>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="text-[8px] text-[var(--text-secondary)] uppercase tracking-[0.4em] font-black">Neural Processor Mode</div>
        <div className="flex gap-1 p-1 bg-[var(--bg-primary)]/80 border border-[var(--border-color)] rounded-xl">
          {(['Lite', 'Flash', 'Stark'] as ProcessingMode[]).map((m) => (
            <button 
              key={m}
              onClick={() => onModeToggle(m)}
              className={`flex-1 py-2.5 rounded-lg text-[8px] font-black transition-all duration-300 uppercase tracking-widest ${mode === m ? (m === 'Stark' ? 'bg-[var(--stark-accent-color)] text-white shadow-[0_0_15px_var(--stark-accent-color-rgb),0.4)]' : 'bg-[var(--live-accent-color)] text-[var(--bg-primary)] shadow-[0_0_15px_var(--live-accent-color-rgb),0.4)]') : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/5'}`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4 py-2 border-t border-[var(--border-color)] pt-8">
        <div className="text-[8px] text-[var(--text-secondary)] uppercase tracking-[0.4em] font-black mb-4">System Diagnostics</div>
        {stats.map((stat, idx) => (
          <div key={idx} className="space-y-1.5 group">
            <div className="flex justify-between items-center">
              <span className="text-[var(--text-secondary)] uppercase tracking-tighter group-hover:text-[var(--text-primary)] transition-colors">{stat.label}</span>
              <span className={`${stat.color} font-black text-[9px] uppercase tracking-widest`}>{stat.value}</span>
            </div>
            <div className="h-[3px] bg-[var(--bg-secondary)] rounded-full overflow-hidden border-[0.5px] border-[var(--border-color)]">
              <div className={`h-full ${stat.color.replace('text-', 'bg-')} transition-all duration-1000`} style={{ width: idx % 2 === 0 ? '98%' : '75%' }}></div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="pt-4 border-t border-white/10 pt-8">
        <div className="text-[8px] text-[var(--text-secondary)] uppercase mb-4 tracking-[0.4em] font-black">Vocal Synthesis</div>
        <div className="grid grid-cols-1 gap-2">
          {VOICE_PROFILES.map((vp) => (
            <div 
              key={vp.id}
              className={`group flex items-center gap-3 p-3 rounded-xl border transition-all duration-300 cursor-pointer ${currentVoice === vp.id 
                  ? 'bg-[var(--live-accent-color)]/10 border-[var(--live-accent-color)]/40 shadow-[0_0_15px_var(--live-accent-color-rgb),0.1)] glow-border' 
                  : 'bg-[var(--bg-primary)]/40 border-[var(--border-color)] hover:border-[var(--text-secondary)]/50'}`}
              onClick={() => onVoiceChange(vp.id)}
            >
              <button 
                onClick={(e) => { e.stopPropagation(); onPreviewVoice(vp.id); }}
                className={`p-2 rounded-lg bg-[var(--bg-secondary)]/80 border border-[var(--border-color)] hover:border-[var(--live-accent-color)]/50 transition-all duration-300 ${currentVoice === vp.id ? 'text-[var(--live-accent-color)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
              >
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
              </button>
              <div className="flex-1 min-w-0">
                <div className={`text-[9px] font-black uppercase truncate tracking-tight ${currentVoice === vp.id ? 'text-[var(--live-accent-color)]' : 'text-[var(--text-primary)]'}`}>{vp.name}</div>
                <div className="text-[7px] text-[var(--text-secondary)] truncate uppercase tracking-widest">{vp.characteristic}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-white/10 pt-8">
        <div className="text-[8px] text-[var(--text-secondary)] uppercase mb-4 tracking-[0.4em] font-black">Personality Matrix</div>
        <div className="grid grid-cols-2 gap-2">
          {(['Neutral', 'Confident', 'Sarcastic', 'Empathetic'] as JarvisMood[]).map((m) => (
            <button
              key={m}
              onClick={() => onMoodChange(m)}
              className={`py-2 rounded-lg text-[8px] font-black transition-all duration-300 uppercase tracking-widest ${currentMood === m ? 'bg-[var(--gold-accent-color)] text-white shadow-[0_0_15px_var(--gold-accent-color-rgb),0.4)]' : 'bg-[var(--bg-primary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/5'}`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StatusPanel;
