
import React, { useRef, useEffect, memo } from 'react';
import { Message, YoutubeMetadata } from '../types';

interface ChatInterfaceProps {
  messages: Message[];
  isProcessing: boolean;
  onSuggestionClick: (suggestion: string) => void;
  liveTranscript?: { input: string, output: string };
}

const parseYoutubeMetadata = (content: string): { parsedContent: string, metadata?: YoutubeMetadata } => {
  const startTag = '[[YOUTUBE_IDEA]]';
  const endTag = '[[END_YOUTUBE_IDEA]]';
  const startIndex = content.indexOf(startTag);
  const endIndex = content.indexOf(endTag);

  if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) {
    return { parsedContent: content };
  }

  const ideaBlock = content.substring(startIndex + startTag.length, endIndex).trim();
  const parsedContent = content.substring(0, startIndex) + content.substring(endIndex + endTag.length);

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


const MessageItem = memo(({ msg, idx, onSuggestionClick }: { msg: Message, idx: number, onSuggestionClick: (s: string) => void }) => {
  const isStark = msg.modeUsed === 'Stark';
  const accentColor = isStark ? 'text-[var(--stark-accent-color)]' : 'text-[var(--live-accent-color)]';
  const borderColor = isStark ? 'border-[var(--stark-accent-color)]/20' : 'border-[var(--live-accent-color)]/20';

  const { parsedContent, metadata: youtubeMetadata } = msg.youtubeMetadata 
    ? { parsedContent: msg.content, metadata: msg.youtubeMetadata } // If metadata already parsed in App.tsx
    : parseYoutubeMetadata(msg.content); // Otherwise, parse here (fallback for direct parsing in App.tsx)

  const contentToDisplay = msg.youtubeMetadata ? parsedContent : msg.content.replace(/\[\[YOUTUBE_IDEA\]\][\s\S]*?\[\[END_YOUTUBE_IDEA\]\]/, '').trim();


  return (
    <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} message-flicker`}>
      <div className={`relative max-w-[88%] transition-all duration-300 ${
        msg.role === 'user' 
          ? 'bg-[var(--bg-secondary)] border-[var(--border-color)] p-4 text-[var(--text-primary)] rounded-2xl rounded-tr-none' 
          : 'bg-gradient-to-br from-[var(--accent-color-dark)]/40 to-[var(--accent-color-dark)]/20 border-[var(--accent-color)]/30 p-6 rounded-2xl rounded-tl-none shadow-lg glow-border'
      }`}>
        {msg.role === 'assistant' && (
          <>
            <div className={`absolute -top-[1px] -left-[1px] w-4 h-4 border-t-2 border-l-2 ${isStark ? 'border-[var(--stark-accent-color)]/60' : 'border-[var(--live-accent-color)]/60'} rounded-tl-xl`}></div>
            <div className={`absolute -bottom-[1px] -right-[1px] w-4 h-4 border-b-2 border-r-2 ${isStark ? 'border-[var(--stark-accent-color)]/60' : 'border-[var(--live-accent-color)]/60'} rounded-br-xl`}></div>
          </>
        )}
        
        <div className="flex items-center gap-3 mb-4 relative z-10">
          <span className={`text-[10px] font-orbitron uppercase tracking-[0.4em] font-black ${accentColor}`}>
            {msg.role === 'user' ? 'USER_STARK' : 'JARVIS_MANIFEST'}
          </span>
          <div className={`h-[1px] w-12 ${isStark ? 'bg-[var(--stark-accent-color)]/20' : 'bg-[var(--live-accent-color)]/20'}`}></div>
          <span className="text-[8px] text-[var(--text-secondary)] font-mono tracking-widest uppercase">Ref: {idx + 1000}</span>
        </div>
        
        <div className="relative z-10">
          {msg.imageUrl && (
            <div className="mb-5 rounded-xl overflow-hidden border-[var(--border-color)] group relative bg-black/40">
              <img src={msg.imageUrl} alt="Uplink Stream" className="w-full h-auto max-h-[420px] object-contain" />
            </div>
          )}
          {contentToDisplay && (
             <div className={`neural-text whitespace-pre-wrap leading-relaxed text-[15px] font-light tracking-wide ${isStark ? 'text-[var(--stark-text-color)]' : 'text-[var(--live-text-color)]'}`}>
               {contentToDisplay}
             </div>
          )}
         
          {/* YouTube Metadata Display */}
          {youtubeMetadata && (
            <div className={`mt-5 p-4 rounded-xl border ${borderColor} bg-[var(--bg-secondary)]/50 shadow-inner space-y-3`}>
              <div className="flex items-center gap-2 mb-2">
                <svg className={`w-5 h-5 ${accentColor}`} fill="currentColor" viewBox="0 0 24 24"><path d="M10 16.5l6-4.5-6-4.5v9zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>
                <h4 className={`font-orbitron text-sm font-bold ${accentColor} tracking-wide uppercase`}>YouTube Idea Protocol</h4>
              </div>
              <h5 className="text-lg font-bold text-[var(--text-primary)] leading-tight">{youtubeMetadata.title}</h5>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed italic">{youtubeMetadata.description}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                {youtubeMetadata.tags.map((tag, tIdx) => (
                  <span key={tIdx} className={`px-3 py-1 bg-black/30 border ${borderColor} text-[var(--text-secondary)] text-[10px] rounded-full font-mono transition-all hover:bg-[var(--accent-color)]/10 hover:${accentColor}`}>
                    {tag}
                  </span>
                ))}
              </div>
              <button 
                onClick={() => onSuggestionClick(youtubeMetadata.title)}
                className={`mt-4 w-full py-2 bg-slate-800 border ${borderColor} rounded-lg text-[10px] font-orbitron uppercase tracking-widest ${accentColor} hover:bg-[var(--live-accent-color)] hover:text-[var(--bg-primary)] transition-all`}
              >
                Simulate Play (Using Title as Query)
              </button>
            </div>
          )}
        </div>
      </div>

      {msg.role === 'assistant' && msg.suggestedActions && msg.suggestedActions.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {msg.suggestedActions.map((action, aIdx) => (
            <button
              key={aIdx}
              onClick={() => onSuggestionClick(action)}
              className={`px-4 py-2 bg-[var(--bg-primary)]/40 border rounded-xl transition-all text-[9px] font-orbitron uppercase tracking-widest hover:scale-105 active:scale-95 shadow-xl ${
                isStark ? 'border-[var(--stark-accent-color)]/20 text-[var(--stark-accent-color)] hover:bg-[var(--stark-accent-color)] hover:text-white' : 'border-[var(--live-accent-color)]/20 text-[var(--live-accent-color)] hover:bg-[var(--live-accent-color)] hover:text-[var(--bg-primary)]'
              }`}
            >
              {action}
            </button>
          ))}
        </div>
      )}
    </div>
  );
});

const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, isProcessing, onSuggestionClick, liveTranscript }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isProcessing]);

  return (
    <div className="flex-1 flex flex-col min-h-0 relative">
      <div className="absolute inset-0 opacity-[0.05] pointer-events-none overflow-hidden">
        <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle, var(--text-primary) 1px, transparent 1px)', backgroundSize: '50px 50px' }}></div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-10 scroll-smooth custom-scrollbar relative z-10">
        {messages.map((msg, idx) => (
          <MessageItem key={idx} msg={msg} idx={idx} onSuggestionClick={onSuggestionClick} />
        ))}


      </div>

        {isProcessing && (
          <div className="flex justify-start">
            <div className="bg-[var(--bg-secondary)]/60 border-[var(--border-color)]/5 rounded-2xl p-5 flex flex-col gap-3 backdrop-blur-xl animate-pulse">
              <div className="flex items-center gap-4">
                <div className="flex gap-1.5">
                  <div className="w-1.5 h-1.5 bg-[var(--accent-color)] rounded-full animate-bounce shadow-[0_0_10px_var(--accent-color)]"></div>
                  <div className="w-1.5 h-1.5 bg-[var(--accent-color)] rounded-full animate-bounce delay-75 shadow-[0_0_10px_var(--accent-color)]"></div>
                  <div className="w-1.5 h-1.5 bg-[var(--accent-color)] rounded-full animate-bounce delay-150 shadow-[0_0_10px_var(--accent-color)]"></div>
                </div>
                <span className="text-[9px] font-orbitron uppercase text-[var(--accent-color)]/60 tracking-[0.4em] font-black">Neural Processor Active</span>
              </div>
            </div>
          </div>
        )}
      {liveTranscript && liveTranscript.input && (liveTranscript.input.trim() || liveTranscript.output.trim()) && (
        <div className="absolute bottom-0 left-0 w-full bg-black/70 backdrop-blur-sm p-4 border-t border-[var(--border-color)] font-mono text-[11px] text-[var(--text-secondary)]">
          <p className="text-[var(--text-secondary)]">INPUT: {liveTranscript.input}</p>
          <p className="text-[var(--text-secondary)]">OUTPUT: {liveTranscript.output}</p>
        </div>
      )}
    </div>
  );
};

export default ChatInterface;
