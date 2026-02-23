
import React, { useState, useMemo } from 'react';
import { HistoryItem } from '../types';

interface HistoryPanelProps {
  history: HistoryItem[];
  isOpen: boolean;
  onClose: () => void;
  onSelect: (item: HistoryItem) => void;
  onSpeak: (item: HistoryItem) => void;
  onClear: () => void;
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({ history, isOpen, onClose, onSelect, onSpeak, onClear }) => {
  const [filter, setFilter] = useState<'all' | 'search' | 'research' | 'video' | 'youtube'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  // Added explicit return type to fix the 'unknown' error on line 130
  const groupedHistory = useMemo((): Record<string, HistoryItem[]> => {
    const filtered = history
      .filter(item => filter === 'all' || item.type === filter)
      .filter(item => 
        item.query.toLowerCase().includes(searchTerm.toLowerCase()) || 
        item.response.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const groups: Record<string, HistoryItem[]> = {};
    
    filtered.forEach(item => {
      const date = new Date(item.timestamp);
      const now = new Date();
      let label = "HISTORICAL LOGS";
      
      if (date.toDateString() === now.toDateString()) label = "TODAY'S UPLINKS";
      else {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        if (yesterday.toDateString() === date.toDateString()) {
          label = "YESTERDAY'S ARCHIVE";
        }
      }
      
      if (!groups[label]) groups[label] = [];
      groups[label].push(item);
    });

    return groups;
  }, [history, filter, searchTerm]);

  const selectedItem = useMemo(() => 
    history.find(h => h.id === selectedItemId), 
  [history, selectedItemId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity" onClick={onClose}></div>

      <div className="relative w-full max-w-lg bg-slate-900 border-l border-white/10 shadow-[-20px_0_100px_rgba(0,0,0,0.8)] flex flex-col animate-in slide-in-from-right duration-500 overflow-hidden">
        {/* Header HUD */}
        <div className="p-6 border-b border-white/10 bg-slate-950/80 relative">
          <div className="absolute top-0 left-0 w-full h-1 bg-cyan-500/20 animate-scan"></div>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/40 flex items-center justify-center arc-glow">
                <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h2 className="font-orbitron font-black text-xl text-cyan-400 tracking-[0.1em]">NEURAL RECORDS</h2>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></span>
                  <p className="text-[9px] uppercase tracking-[0.3em] text-slate-500">Database Search & Retrieval V6.2</p>
                </div>
              </div>
            </div>
            <button onClick={onClose} className="p-2 text-slate-500 hover:text-cyan-400 transition-all duration-300 hover:scale-110">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          <div className="space-y-4">
            <div className="relative group">
              <input 
                type="text" 
                placeholder="SIR, WHAT RECORD SHALL I LOCATE?" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-950/80 border border-slate-800 rounded-xl py-3 px-12 text-sm text-cyan-100 placeholder:text-slate-700 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/20 transition-all font-mono"
              />
              <svg className="absolute left-4 top-3.5 w-5 h-5 text-slate-700 group-focus-within:text-cyan-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {(['all', 'search', 'youtube', 'video'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-lg text-[10px] font-orbitron uppercase tracking-widest transition-all duration-300 border whitespace-nowrap ${filter === f 
                      ? 'bg-cyan-500/10 border-cyan-500 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]' 
                      : 'bg-slate-950/50 border-white/10 text-slate-500 hover:border-slate-700/50 hover:text-slate-300'}`}
                >
                  {f === 'all' ? 'FULL LOG' : `${f} DATA`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* List HUD */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
          {Object.keys(groupedHistory).length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-700 space-y-4 opacity-30">
              <div className="w-20 h-20 border-2 border-dashed border-slate-800 rounded-full flex items-center justify-center animate-spin-slow">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
              </div>
              <p className="font-orbitron text-xs uppercase tracking-[0.4em]">Archived Zero</p>
            </div>
          ) : (
            // Fixed type error by explicitly mapping entries with types
            (Object.entries(groupedHistory) as [string, HistoryItem[]][]).map(([label, items]) => (
              <div key={label} className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-cyan-900/50 to-transparent"></div>
                  <h3 className="text-[9px] font-orbitron text-cyan-900 uppercase tracking-[0.5em]">{label}</h3>
                  <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-cyan-900/50 to-transparent"></div>
                </div>
                
                <div className="grid gap-3">
                  {items.map((item) => (
                    <div 
                      key={item.id}
                      className={`group p-4 bg-slate-950/40 border transition-all duration-300 relative overflow-hidden cursor-pointer rounded-xl ${selectedItemId === item.id ? 'border-cyan-500 bg-cyan-950/10 glow-border' : 'border-white/10 hover:border-cyan-500/40'}`}
                      onClick={() => setSelectedItemId(selectedItemId === item.id ? null : item.id)}
                    >
                      <div className={`absolute top-0 left-0 w-1 h-full transition-colors duration-300 ${
                        item.type === 'search' ? 'bg-green-500/40' : 
                        item.type === 'video' ? 'bg-red-500/40' : 
                        item.type === 'youtube' ? 'bg-purple-500/40' : 'bg-cyan-500/40'
                      }`}></div>
                      
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex gap-2 items-center">
                          <span className={`text-[8px] font-orbitron px-2 py-0.5 rounded border uppercase tracking-tighter ${item.type === 'search' ? 'border-green-500/30 text-green-400 bg-green-500/5' : 
                            item.type === 'video' ? 'border-red-500/30 text-red-400 bg-red-500/5' :
                            item.type === 'youtube' ? 'border-purple-500/30 text-purple-400 bg-purple-500/5' :
                            'border-cyan-500/30 text-cyan-400 bg-cyan-500/5'}
                          `}>
                            {item.type} LOG
                          </span>
                        </div>
                        <span className="text-[8px] text-slate-600 font-mono tracking-tighter">
                          {new Date(item.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs text-slate-100 font-medium line-clamp-1 group-hover:text-cyan-400 transition-colors uppercase tracking-tight">
                          {item.query}
                        </p>
                        <p className="text-[10px] text-slate-500 line-clamp-2 italic leading-relaxed font-light">
                          {item.response}
                        </p>
                      </div>

                      {/* Expanded Forensic Detail View */}
                      {selectedItemId === item.id && (
                        <div className="mt-4 pt-4 border-t border-cyan-900/20 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                          <div className="flex gap-2">
                            <button 
                              onClick={(e) => { e.stopPropagation(); onSelect(item); }}
                              className="flex-1 py-2 bg-cyan-500 text-slate-950 text-[10px] font-orbitron font-bold uppercase rounded-lg hover:bg-cyan-400 transition-all duration-300 shadow-[0_0_20px_rgba(6,182,212,0.4)]"
                            >
                              Resync Neural Link
                            </button>
                            <button 
                              onClick={(e) => { e.stopPropagation(); onSpeak(item); }}
                              className="w-12 flex items-center justify-center bg-slate-800 border border-white/10 rounded-lg hover:border-cyan-500 text-slate-400 hover:text-cyan-400 transition-all duration-300"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
                            </button>
                          </div>
                          
                          {item.groundingUrls && item.groundingUrls.length > 0 && (
                            <div className="space-y-2">
                              <span className="text-[8px] font-orbitron text-slate-600 uppercase tracking-widest">Grounding Sources ({item.groundingUrls.length})</span>
                              <div className="space-y-1">
                                {item.groundingUrls.map((g, i) => (
                                  <a 
                                    key={i} 
                                    href={g.uri} 
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="block text-[9px] text-cyan-700 hover:text-cyan-400 truncate bg-black/30 p-1.5 rounded border border-white/10 hover:border-cyan-500/30 transition-all duration-300"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    → {g.title || g.uri}
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-6 border-t border-white/10 bg-slate-950/80">
          <button 
            onClick={onClear}
            className="w-full py-3 bg-red-950/20 border border-red-500/30 rounded-xl text-red-500 text-[10px] font-orbitron font-bold uppercase tracking-[0.2em] hover:bg-red-500 hover:text-white transition-all duration-300 shadow-lg shadow-red-500/5 active:scale-95"
          >
            Purge Neural Database
          </button>
        </div>
      </div>
    </div>
  );
};

export default HistoryPanel;
