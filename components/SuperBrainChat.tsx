import React, { useState, useRef, useEffect } from 'react';
import { Send, Upload, Sparkles, MapPin, Globe, Loader2, Brain } from 'lucide-react';
import { ChatMessage } from '../types';
import { sendMessageToSuperBrain } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';

export const SuperBrainChat: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "I am Gratech Super Brain. I have access to Maps, Search, and Deep Reasoning (Thinking Mode). How can I assist?",
      timestamp: Date.now(),
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useThinking, setUseThinking] = useState(false);
  const [useGrounding, setUseGrounding] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() && !selectedImage) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      image: selectedImage || undefined,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setSelectedImage(null);
    setIsLoading(true);

    try {
      const response = await sendMessageToSuperBrain(
        messages.map(m => ({ role: m.role, parts: [{ text: m.text }] })),
        userMsg.text,
        {
          useThinking,
          useGrounding,
          useLowLatency: false, // Default to standard/pro
          image: userMsg.image
        }
      );

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: response.text,
        timestamp: Date.now(),
        groundingMetadata: response.groundingMetadata
      }]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: "System Error: Unable to process request. Please try again.",
        timestamp: Date.now(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setSelectedImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex flex-col h-full relative">
      {/* Background Grid Animation */}
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" 
           style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #22d3ee 1px, transparent 0)', backgroundSize: '40px 40px' }}>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 z-10 scrollbar-thin">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`
              max-w-[85%] md:max-w-[70%] rounded-2xl p-5 
              ${msg.role === 'user' 
                ? 'bg-cyan-900/40 border border-cyan-500/30 text-cyan-50' 
                : 'glass-panel text-slate-200'}
            `}>
              {msg.image && (
                <img src={msg.image} alt="Upload" className="max-h-48 rounded-lg mb-3 border border-white/10" />
              )}
              
              <div className="prose prose-invert prose-sm max-w-none">
                <ReactMarkdown>{msg.text}</ReactMarkdown>
              </div>

              {/* Grounding Chips */}
              {msg.groundingMetadata && (
                <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-white/5">
                  {msg.groundingMetadata.searchChunks?.map((chunk, idx) => (
                    <a key={idx} href={chunk.web.uri} target="_blank" rel="noreferrer" 
                       className="flex items-center gap-1 text-xs bg-blue-500/20 text-blue-300 px-2 py-1 rounded-full hover:bg-blue-500/30 transition">
                      <Globe size={12} /> {chunk.web.title}
                    </a>
                  ))}
                  {msg.groundingMetadata.mapChunks?.map((chunk, idx) => (
                    <a key={idx} href={chunk.maps.uri} target="_blank" rel="noreferrer" 
                       className="flex items-center gap-1 text-xs bg-green-500/20 text-green-300 px-2 py-1 rounded-full hover:bg-green-500/30 transition">
                      <MapPin size={12} /> {chunk.maps.title}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="glass-panel p-4 rounded-2xl flex items-center gap-3">
              <Loader2 className="animate-spin text-cyan-400" size={20} />
              <span className="text-sm text-cyan-400 font-mono animate-pulse">
                {useThinking ? "DEEP_THOUGHT_PROCESS_ACTIVE..." : "PROCESSING_DATA..."}
              </span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 md:p-6 z-20">
        <div className="glass-panel p-2 rounded-2xl flex flex-col gap-2">
          {/* Controls */}
          <div className="flex items-center gap-2 px-2 pb-1 border-b border-white/5">
            <button 
              onClick={() => setUseThinking(!useThinking)}
              className={`flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors ${useThinking ? 'bg-purple-500/30 text-purple-300' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <Brain size={12} /> Thinking
            </button>
            <button 
              onClick={() => setUseGrounding(!useGrounding)}
              className={`flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors ${useGrounding ? 'bg-green-500/30 text-green-300' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <Globe size={12} /> Grounding
            </button>
          </div>

          <div className="flex items-end gap-2">
             <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*"
                onChange={handleFileSelect}
              />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className={`p-3 rounded-xl transition-colors ${selectedImage ? 'text-cyan-400 bg-cyan-900/20' : 'text-slate-400 hover:bg-slate-800'}`}
            >
              <Upload size={20} />
            </button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }}}
              placeholder="Ask Super Brain..."
              className="flex-1 bg-transparent border-none text-slate-100 placeholder-slate-500 focus:ring-0 resize-none min-h-[44px] max-h-32 py-3"
              rows={1}
            />
            <button 
              onClick={handleSend}
              disabled={isLoading || (!input && !selectedImage)}
              className="p-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed font-bold"
            >
              <Send size={20} />
            </button>
          </div>
          {selectedImage && (
             <div className="px-2 pb-2">
                <span className="text-xs text-cyan-400">Image attached</span>
             </div>
          )}
        </div>
      </div>
    </div>
  );
};
