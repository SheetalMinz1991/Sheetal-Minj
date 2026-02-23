
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import ArcReactor from './components/ArcReactor';
import StatusPanel from './components/StatusPanel';
import ChatInterface from './components/ChatInterface';
import MediaConsole from './components/MediaConsole';
import HistoryPanel from './components/HistoryPanel';
import VideoRenderOverlay from './components/VideoRenderOverlay';
import SystemUpdateOverlay from './components/SystemUpdateOverlay';
import { Message, SystemStatus, ActiveVideo, HistoryItem, JarvisVoice, ProcessingMode, GroundingUrl, JarvisMood, SystemConfig, YoutubeMetadata } from './types';
import { 
  getJarvisResponseStream, 
  getJarvisVoice, 
  decodeBase64, 
  decodeAudioData,
  connectJarvisLive,
  encodePCM,
  extractDetailedError
} from './services/geminiService';
import DigitalRain from './components/DigitalRain';

const DEFAULT_CONFIG: SystemConfig = {
  themeColor: 'cyan',
  terminalSpeed: 'High',
  personalityBias: 50,
  securityLevel: 'Alpha',
  activeModules: ['Diagnostics', 'Uplink', 'Geospatial_UP'],
  voice: 'Charon',
  missionLocation: {
    name: "Varanasi, UP",
    coordinates: "25.3176° N, 82.9739° E",
    weather: {
      temp: 28,
      condition: "Partly Cloudy",
      humidity: "64%",
      windSpeed: "12 km/h"
    }
  }
};

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Sir, mission protocols are active. Satellite link is established. Systems optimized for high-speed tactical responses. How shall we proceed?",
      timestamp: new Date(),
      suggestedActions: ["Varanasi Weather", "Nearby Ghats", "Local News"]
    }
  ]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSleepMode, setIsSleepMode] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState({ input: '', output: '' });
  const [mode, setMode] = useState<ProcessingMode>('Flash');
  const [currentMood, setCurrentMood] = useState<JarvisMood>('Neutral');
  const [videoGenerationStatus, setVideoGenerationStatus] = useState<string | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [currentVoice, setCurrentVoice] = useState<JarvisVoice>('Charon');
  const [isWakeWordDetected, setIsWakeWordDetected] = useState(false);
  const [isAwaitingCommand, setIsAwaitingCommand] = useState(false);
  const [activeVideo, setActiveVideo] = useState<ActiveVideo | null>(null);
  const [attachment, setAttachment] = useState<{data: string, mimeType: string, name: string} | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isKeySelected, setIsKeySelected] = useState(false);
  const [appInitialized, setAppInitialized] = useState(false);
  const [systemConfig, setSystemConfig] = useState<SystemConfig>(DEFAULT_CONFIG);
  const [pendingUpdate, setPendingUpdate] = useState<{ config: SystemConfig, reason: string } | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(true); // Default to dark mode

  const isStark = mode === 'Stark';
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioNextStartTime = useRef<number>(0);
  const audioSources = useRef<Set<AudioBufferSourceNode>>(new Set());
  const liveSessionRef = useRef<any>(null);
  const micStreamRef = useRef<MediaStream | null>(null);

  const checkApiKey = useCallback(async () => {
    if ((window as any).aistudio) {
      const hasKey = await (window as any).aistudio.hasSelectedApiKey();
      setIsKeySelected(hasKey);
      return hasKey;
    }
    setIsKeySelected(true);
    return true;
  }, []);

  const openKeySelection = useCallback(async () => {
    if ((window as any).aistudio) {
      await (window as any).aistudio.openSelectKey();
      setIsKeySelected(true);
    }
  }, []);

  useEffect(() => {
    checkApiKey().then(() => setAppInitialized(true));
  }, [checkApiKey]);

  useEffect(() => {
    let newThemeColor = '6, 182, 212'; // Default cyan
    if (mode === 'Stark') newThemeColor = '239, 68, 68'; // Red
    else if (mode === 'Live') newThemeColor = '168, 85, 247'; // Purple
    document.documentElement.style.setProperty('--theme-color', newThemeColor);
  }, [mode]);

  const stats = useMemo<SystemStatus[]>(() => [
    { label: 'Neural Core', value: isLiveMode ? 'LIVE' : (isSleepMode ? 'SLEEP' : (mode === 'Stark' ? 'STARK_PRO' : 'FLASH_V3')), color: isLiveMode ? 'text-purple-400' : (isStark ? 'text-red-400' : 'text-cyan-400') },
    { label: 'Latency', value: 'ULTRA_LOW_V5', color: 'text-green-400' },
    { label: 'Security', value: systemConfig.securityLevel.toUpperCase(), color: 'text-amber-400' },
    { label: 'Uplink', value: "STABLE", color: 'text-blue-400' },
  ], [mode, isSleepMode, isLiveMode, systemConfig, isStark]);

  const speakTextChunk = useCallback(async (text: string, voiceOverride?: JarvisVoice) => {
    if (!voiceEnabled || !text.trim() || isSleepMode || isLiveMode) return;
    try {
      if (!audioContextRef.current) audioContextRef.current = new AudioContext();
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') await ctx.resume();
      
      const base64 = await getJarvisVoice(text, voiceOverride || currentVoice, currentMood);
      if (base64) {
        const buf = await decodeAudioData(decodeBase64(base64), ctx, 24000, 1);
        const src = ctx.createBufferSource();
        src.buffer = buf; src.connect(ctx.destination);
        const st = Math.max(ctx.currentTime, audioNextStartTime.current);
        src.start(st); audioNextStartTime.current = st + buf.duration;
        audioSources.current.add(src);
        src.onended = () => audioSources.current.delete(src);
      }
    } catch {}
  }, [voiceEnabled, isSleepMode, isLiveMode, currentVoice, currentMood]);

  const parseYoutubeMetadata = (content: string): { parsedContent: string, metadata?: YoutubeMetadata } => {
    const startTag = '[[YOUTUBE_IDEA]]';
    const endTag = '[[END_YOUTUBE_IDEA]]';
    const startIndex = content.indexOf(startTag);
    const endIndex = content.indexOf(endTag);
  
    if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) {
      return { parsedContent: content };
    }
  
    const ideaBlock = content.substring(startIndex + startTag.length, endIndex).trim();
    let parsedContent = content.substring(0, startIndex) + content.substring(endIndex + endTag.length);
  
    const titleMatch = ideaBlock.match(/### Title: (.*)/);
    const descriptionMatch = ideaBlock.match(/\*\*Description:\*\* ([\s\S]*?)(?=\*\*Tags:|$)/);
    const tagsMatch = ideaBlock.match(/\*\*Tags:\*\* \[(.*?)\]/);
  
    const metadata: YoutubeMetadata = {
      title: titleMatch ? titleMatch[1].trim() : 'Untitled Video Idea',
      description: descriptionMatch ? descriptionMatch[1].trim() : 'No description provided.',
      tags: tagsMatch ? tagsMatch[1].split(',').map(tag => tag.trim()).filter(Boolean) : [],
    };
  
    return { parsedContent: parsedContent.trim(), metadata };
  };

  const handleSendChat = async (override?: string) => {
    const final = override || input;
    if (!final.trim() && !attachment) return;
    if (isProcessing) return;
    
    setIsProcessing(true); setInput('');
    const currAttach = attachment; setAttachment(null);
    setMessages(p => [...p, { role: 'user', content: final || "Data scan.", timestamp: new Date(), imageUrl: currAttach?.data }]);

    try {
      const youtubeSearchMatch = final.match(/^(?:show me|play|find|search for)(?: videos about)?\s+(.*)/i);
      if (youtubeSearchMatch) {
        const query = youtubeSearchMatch[1].trim();
        setMessages(p => [...p, { role: 'assistant', content: `Searching YouTube for "${query}", Sir.`, timestamp: new Date() }]);
        setActiveVideo({ id: "", title: query }); // Set activeVideo to trigger MediaConsole
        setIsProcessing(false);
        return;
      }

      const historyCtx = messages.slice(-4).map(m => ({ role: m.role === 'user' ? 'user' as const : 'model' as const, parts: [{ text: m.content }] }));
      const stream = await getJarvisResponseStream(final || "Data scan.", historyCtx, mode, currAttach ? { data: currAttach.data.split(',')[1] || currAttach.data, mimeType: currAttach.mimeType } : undefined, undefined, currentMood);
      
      let assistantText = ""; 
      let sentenceBuffer = ""; 
      let functionCalls: any[] = [];
      
      setMessages(p => [...p, { role: 'assistant', content: "", timestamp: new Date(), modeUsed: mode }]);
      
      for await (const chunk of stream) {
        if (chunk.text) {
          assistantText += chunk.text; sentenceBuffer += chunk.text;
          const match = sentenceBuffer.match(/[^.!?\n,]+[.!?\n,]+/g);
          if (match) {
            for (const s of match) speakTextChunk(s.replace(/\[\[Suggest: (.*?)\]\]/g, '').trim());
            sentenceBuffer = sentenceBuffer.replace(/[^.!?\n,]+[.!?\n,]+/g, '');
          }
          setMessages(p => {
            const u = [...p];
            const { parsedContent, metadata } = parseYoutubeMetadata(assistantText);
            u[u.length-1] = { ...u[u.length-1], content: parsedContent.replace(/\[\[Suggest: (.*?)\]\]/g, '').trim(), youtubeMetadata: metadata };
            return u;
          });
        }
        if (chunk.functionCalls) functionCalls = [...functionCalls, ...chunk.functionCalls];
      }
      
      if (sentenceBuffer.trim()) speakTextChunk(sentenceBuffer.replace(/\[\[Suggest: (.*?)\]\]/g, '').trim());
      
      const suggested: string[] = [];
      const suggRegex = /\[\[Suggest: (.*?)\]\]/g; 
      let smatch;
      while ((smatch = suggRegex.exec(assistantText)) !== null) suggested.push(smatch[1]);
      
      setMessages(p => {
        const u = [...p];
        const { parsedContent, metadata } = parseYoutubeMetadata(assistantText);
        u[u.length-1] = { ...u[u.length-1], content: parsedContent.replace(suggRegex, '').trim(), suggestedActions: suggested, youtubeMetadata: metadata };
        return u;
      });

      for (const call of functionCalls) {
        if (call.name === 'playYouTube') setActiveVideo({ id: call.args.video_id || "dQw4w9WgXcQ", title: call.args.query });
        if (call.name === 'reconfigureSystem') {
          const newConfig = { ...systemConfig, ...call.args };
          setPendingUpdate({ config: newConfig, reason: call.args.reason });
          if (call.args.voice) setCurrentVoice(call.args.voice as JarvisVoice);
        }
      }
    } catch (err: any) { 
      const diag = extractDetailedError(err);
      if (diag.isNotFound) {
        setIsKeySelected(false);
        openKeySelection();
      } else if (diag.isQuota) {
        setMessages(p => [...p, { role: 'assistant', content: "Sir, I'm afraid our neural uplink credits have been exhausted for this cycle. The Stark Cloud infrastructure is reporting a 'Resource Exhausted' state. You might want to check the billing manifest at the Stark command center (Google Cloud Console).", timestamp: new Date(), suggestedActions: ["Retry in 60s", "Check Billing Docs"] }]);
        speakTextChunk("Energy reserves depleted, Sir. Please check the billing manifest.");
      } else {
        setMessages(p => [...p, { role: 'assistant', content: "Sir, an unexpected fault has occurred: " + diag.message, timestamp: new Date() }]);
      }
    } finally { setIsProcessing(false); }
  };

  const startLiveMode = async () => {
    if (isLiveMode) { stopLiveMode(); return; }
    try {
      setIsLiveMode(true);
      setIsWakeWordDetected(false);
      setIsAwaitingCommand(false);
      if (!audioContextRef.current) audioContextRef.current = new AudioContext();
      const outCtx = audioContextRef.current;
      if (outCtx.state === 'suspended') await outCtx.resume();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const sessionPromise = connectJarvisLive(currentVoice, currentMood, {
        onInputTranscription: (t) => {
          if (!isWakeWordDetected && t.toLowerCase().includes('jarvis')) {
            setIsWakeWordDetected(true);
            setIsAwaitingCommand(true);
            speakTextChunk("Yes, Sir. Awaiting command.", currentVoice);
            setLiveTranscript(v => ({ ...v, input: '' })); // Clear wake word from input
          } else if (isAwaitingCommand) {
            setLiveTranscript(v => ({ ...v, input: t }));
          }
        },
        onOutputTranscription: (t) => setLiveTranscript(v => ({ ...v, output: t })),
        onTurnComplete: async (i, o) => {
          if (isAwaitingCommand) {
            await handleSendChat(i); // Process the command
            setIsWakeWordDetected(false);
            setIsAwaitingCommand(false);
            setLiveTranscript({ input: '', output: '' }); // Clear after command
          } else {
            setMessages(p => [...p, { role: 'user', content: i, timestamp: new Date() }, { role: 'assistant', content: o, timestamp: new Date() }]);
            setLiveTranscript({ input: '', output: '' });
          }
        },
        onAudioChunk: async (b) => {
          const buf = await decodeAudioData(decodeBase64(b), outCtx, 24000, 1);
          const src = outCtx.createBufferSource();
          src.buffer = buf; src.connect(outCtx.destination);
          const st = Math.max(outCtx.currentTime, audioNextStartTime.current);
          src.start(st); audioNextStartTime.current = st + buf.duration;
          audioSources.current.add(src);
          src.onended = () => audioSources.current.delete(src);
        },
        onInterrupted: () => {
          audioSources.current.forEach(s => { try { s.stop(); } catch {} });
          audioSources.current.clear();
          audioNextStartTime.current = 0;
        },
        onError: (err) => {
          const diag = extractDetailedError(err);
          if (diag.isNotFound) {
            setIsKeySelected(false);
            openKeySelection();
          } else if (diag.isQuota) {
             setMessages(p => [...p, { role: 'assistant', content: "Sir, live link failed due to quota exhaustion.", timestamp: new Date() }]);
          }
          stopLiveMode();
        },
        onClose: () => stopLiveMode(),
      });

      sessionPromise.then(session => {
        liveSessionRef.current = session;
        const inCtx = new AudioContext({ sampleRate: 16000 });
        const srcNode = inCtx.createMediaStreamSource(stream);
        const proc = inCtx.createScriptProcessor(4096, 1, 1);
        proc.onaudioprocess = (e) => {
          sessionPromise.then((activeSession) => {
            activeSession.sendRealtimeInput({ media: encodePCM(e.inputBuffer.getChannelData(0)) });
          });
        };
        srcNode.connect(proc); proc.connect(inCtx.destination);
      });
    } catch (e) { stopLiveMode(); }
  };

  const stopLiveMode = () => {
    setIsLiveMode(false); 
    setLiveTranscript({ input: '', output: '' });
    setIsWakeWordDetected(false);
    setIsAwaitingCommand(false);
    micStreamRef.current?.getTracks().forEach(t => t.stop()); 
    micStreamRef.current = null;
    liveSessionRef.current = null;
  };

  if (!appInitialized) return <div className="h-screen bg-slate-950 flex flex-col items-center justify-center font-orbitron"><ArcReactor isProcessing={true} /><p className="mt-4 text-cyan-400 uppercase tracking-widest text-[10px]">Syncing Neurals...</p></div>;

  if (!isKeySelected) {
    return (
      <div className="h-screen bg-slate-950 flex flex-col items-center justify-center space-y-8 font-orbitron">
        <ArcReactor isProcessing={true} />
        <h1 className="text-cyan-400 text-2xl font-black tracking-[0.2em]">PROTOCOL AUTH_REQUIRED</h1>
        <p className="text-slate-500 text-[10px] tracking-widest uppercase max-w-sm text-center">Neural link lost. Select a paid project key to re-establish connection.</p>
        <button onClick={openKeySelection} className="px-10 py-4 border border-cyan-500 text-cyan-400 rounded-xl font-bold tracking-widest hover:bg-cyan-500 hover:text-slate-950 transition-all shadow-[0_0_20px_rgba(6,182,212,0.2)]">AUTHENTICATE</button>
        <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-[8px] text-slate-700 hover:text-slate-400 underline uppercase tracking-widest">Billing Documentation</a>
      </div>
    );
  }

  return (
    <div className={`h-screen flex flex-col overflow-hidden relative transition-all duration-1000 ${isSleepMode ? 'grayscale-[0.5]' : ''} ${isDarkMode ? 'dark' : 'light'}`}>
      <DigitalRain isDarkMode={isDarkMode} />
      <div className={`fixed inset-0 transition-opacity duration-1000 ${isSleepMode ? 'opacity-40' : (isLiveMode ? 'opacity-30 bg-purple-900/30' : (isStark ? 'opacity-20 bg-red-990/10' : 'opacity-20 bg-cyan-900/10'))} pointer-events-none z-0`}></div>
      
      {videoGenerationStatus && <VideoRenderOverlay status={videoGenerationStatus} onCancel={() => setVideoGenerationStatus(null)} />}
      {pendingUpdate && <SystemUpdateOverlay config={pendingUpdate.config} reason={pendingUpdate.reason} onComplete={() => { setSystemConfig(pendingUpdate.config); setPendingUpdate(null); }} />}
      
      {isSleepMode && (
        <div className="fixed inset-0 z-[150] flex flex-col items-center justify-center bg-slate-950/70 backdrop-blur-sm" onClick={() => setIsSleepMode(false)}>
           <ArcReactor isProcessing={false} mode={mode} isSleepMode={true} />
           <p className="mt-8 font-orbitron text-[10px] text-cyan-500 uppercase tracking-[0.5em] animate-pulse">System Suspended</p>
        </div>
      )}

      <header className={`h-16 border-b border-white/10 flex items-center justify-between px-8 z-20 backdrop-blur-xl ${isStark ? 'bg-red-950/10' : 'bg-slate-900/20'} ${isSleepMode ? 'opacity-10' : ''}`}>
        <div className="flex items-center gap-6">
          <div className={`w-12 h-12 border-2 rounded-2xl flex items-center justify-center ${isLiveMode ? 'border-purple-500 bg-purple-500/10' : (isStark ? 'border-red-500 bg-red-500/10' : 'border-cyan-400 bg-cyan-400/10')}`}>
            <div className={`w-6 h-6 rounded-md ${isProcessing || isLiveMode ? 'scale-110 animate-pulse' : ''} ${isLiveMode ? 'bg-purple-500' : (isStark ? 'bg-red-500' : 'bg-cyan-500')}`}></div>
          </div>
          <div>
            <h1 className="font-orbitron font-black text-2xl tracking-[0.1em] text-white">J.A.R.V.I.S.</h1>
          </div>
        </div>
        <div className="flex gap-4">
          <button onClick={() => setIsSleepMode(!isSleepMode)} className="p-3 rounded-2xl border border-white/10 bg-white/5 text-slate-400 hover:text-cyan-400 transition-all duration-300"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg></button>
          <button onClick={() => setIsHistoryOpen(true)} className="p-3 rounded-2xl border border-white/10 bg-white/5 text-slate-400 hover:text-cyan-400 transition-all duration-300"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></button>
          <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-3 rounded-2xl border border-white/10 bg-white/5 text-slate-400 hover:text-cyan-400 transition-all duration-300">
            {isDarkMode ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h1M3 12H2m15.325-4.675l.707-.707M6.707 6.707l-.707-.707m10.606 10.606l.707.707m-13.434 0l-.707.707" /></svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
            )}
          </button>
        </div>
      </header>

      <main className={`flex-1 flex overflow-hidden z-10 transition-all ${isSleepMode ? 'opacity-5 pointer-events-none' : ''}`}>
        <div className="hidden lg:flex flex-col w-[360px] shrink-0">
          <StatusPanel stats={stats} currentVoice={currentVoice} onVoiceChange={setCurrentVoice} onPreviewVoice={(v) => speakTextChunk("Voice calibration complete.", v)} onOpenHistory={() => setIsHistoryOpen(true)} mode={mode} onModeToggle={setMode} currentMood={currentMood} onMoodChange={setCurrentMood} config={systemConfig} />
        </div>

        <div className="flex-1 flex flex-col relative overflow-hidden">
          <ChatInterface messages={messages} onSuggestionClick={handleSendChat} isProcessing={isProcessing} liveTranscript={isLiveMode ? liveTranscript : undefined} />
          {activeVideo && <MediaConsole video={activeVideo} onClose={() => setActiveVideo(null)} />}
          
          <div className="p-8 bg-slate-950/40 backdrop-blur-2xl border-t border-white/10">
            <div className="flex items-end gap-4 max-w-5xl mx-auto">
              <div className="flex-1 relative">
                <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendChat())} placeholder={isLiveMode ? (isAwaitingCommand ? "AWAITING COMMAND..." : "LISTENING FOR WAKE WORD 'JARVIS'...") : "AWAITING COMMAND SEQUENCE..."} className="w-full bg-black/60 border border-white/10 rounded-2xl py-4 px-6 pr-32 focus:outline-none focus:border-cyan-500/50 text-slate-100 resize-none h-16 font-orbitron text-[13px] tracking-wide placeholder:text-slate-700 transition-all duration-300" />
                <div className="absolute right-4 bottom-3 flex items-center gap-2">
                  <button onClick={() => startLiveMode()} className={`p-2 rounded-full transition-all duration-300 ${isLiveMode ? (isAwaitingCommand ? 'text-red-500 animate-pulse bg-red-900/20 shadow-lg' : 'text-purple-500 bg-purple-900/20 shadow-lg') : 'text-slate-600 hover:text-cyan-400 hover:bg-white/5'}`}><svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg></button>
                  <button onClick={() => handleSendChat()} disabled={isProcessing || isLiveMode} className="p-2 rounded-full text-cyan-500 disabled:opacity-20 disabled:pointer-events-none hover:bg-white/5 transition-all duration-300"><svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg></button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="hidden xl:flex flex-col w-[280px] shrink-0 border-l border-white/10 bg-slate-950/20 backdrop-blur-xl p-8 gap-8 items-center">
          <div className="text-center"><div className="text-[8px] font-orbitron uppercase tracking-[0.5em] text-slate-500">Neural Alpha</div></div>
          <ArcReactor isProcessing={isProcessing || isLiveMode} mode={mode} isSleepMode={isSleepMode} />
          <div className="space-y-6 w-full pt-4 border-t border-white/10 pt-8">
            <div className="text-center">
              <div className={`text-4xl font-black font-orbitron ${isStark ? 'text-red-500' : 'text-cyan-400'}`}>98.4<span className="text-sm opacity-50">%</span></div>
              <div className="text-[7px] text-slate-500 uppercase tracking-[0.4em] font-black">Energy Core</div>
            </div>
          </div>
        </div>
      </main>
      
      <HistoryPanel history={history} isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} onSpeak={(item) => speakTextChunk(item.response)} onSelect={(item) => { setMessages(p => [...p, { role: 'assistant', content: item.response, timestamp: new Date() }]); setIsHistoryOpen(false); }} onClear={() => setHistory([])} />
    </div>
  );
};

export default App;
