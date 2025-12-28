import React, { useEffect, useRef, useState } from 'react';
import { connectLiveSession, createPcmBlob } from '../services/geminiService';
import { Mic, MicOff, Activity, Volume2 } from 'lucide-react';

export const LiveDeck: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0);
  
  // Refs for cleanup
  const sessionRef = useRef<Promise<any> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  
  // Output Audio Refs
  const outputContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Visualizer Loop
  useEffect(() => {
    let animationId: number;
    const animate = () => {
      // Simulating visualizer data based on volume state
      // In a real app, we'd hook into the analyser node
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
          const centerY = canvasRef.current.height / 2;
          
          ctx.beginPath();
          ctx.moveTo(0, centerY);
          
          for (let i = 0; i < canvasRef.current.width; i++) {
            const amplitude = isConnected ? (Math.random() * volume * 50) + 2 : 2;
            const y = centerY + Math.sin(i * 0.05 + Date.now() * 0.01) * amplitude;
            ctx.lineTo(i, y);
          }
          
          ctx.strokeStyle = isConnected ? '#ef4444' : '#334155';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      animationId = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(animationId);
  }, [isConnected, volume]);

  const toggleConnection = async () => {
    if (isConnected) {
      // Disconnect
      audioContextRef.current?.close();
      outputContextRef.current?.close();
      setIsConnected(false);
      setVolume(0);
      return;
    }

    try {
      // 1. Setup Output Audio
      outputContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
      nextStartTimeRef.current = 0;

      // 2. Setup Input Audio (Mic)
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // 3. Connect to Live API
      sessionRef.current = connectLiveSession(
        async (base64Audio) => {
          // Play Audio Logic
          if (!outputContextRef.current) return;
          
          // Decode
          const binaryString = atob(base64Audio);
          const len = binaryString.length;
          const bytes = new Uint8Array(len);
          for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
          
          // Custom Decode to PCM buffer (simplification using standard decodeAudioData for demo compatibility if format allows, 
          // but strictly Gemini sends raw PCM. We need the manual decode from guidelines.)
          
          // Using the specific manual decode from guidelines:
          const dataInt16 = new Int16Array(bytes.buffer);
          const buffer = outputContextRef.current.createBuffer(1, dataInt16.length, 24000);
          const channelData = buffer.getChannelData(0);
          for(let i=0; i<channelData.length; i++) {
             channelData[i] = dataInt16[i] / 32768.0;
          }
          
          // Schedule playback
          const source = outputContextRef.current.createBufferSource();
          source.buffer = buffer;
          source.connect(outputContextRef.current.destination);
          
          const currentTime = outputContextRef.current.currentTime;
          // Ensure we don't schedule in the past
          if (nextStartTimeRef.current < currentTime) nextStartTimeRef.current = currentTime;
          
          source.start(nextStartTimeRef.current);
          nextStartTimeRef.current += buffer.duration;
          
          // Visual feedback
          setVolume(Math.random() * 5 + 5); 
          setTimeout(() => setVolume(0), buffer.duration * 1000);
        },
        () => setIsConnected(false)
      );

      // 4. Stream Mic Data
      sourceNodeRef.current = audioContextRef.current.createMediaStreamSource(stream);
      processorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
      
      processorRef.current.onaudioprocess = (e) => {
        if (isMuted) return;
        const inputData = e.inputBuffer.getChannelData(0);
        // Visual feedback
        const sum = inputData.reduce((a, b) => a + Math.abs(b), 0);
        setVolume(sum / inputData.length * 100);

        const pcmBlob = createPcmBlob(inputData);
        sessionRef.current?.then(session => {
          session.sendRealtimeInput({ media: pcmBlob });
        });
      };

      sourceNodeRef.current.connect(processorRef.current);
      processorRef.current.connect(audioContextRef.current.destination);

      setIsConnected(true);

    } catch (err) {
      console.error("Connection Failed", err);
      alert("Could not access microphone or connect to API.");
      setIsConnected(false);
    }
  };

  return (
    <div className="h-full flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Pulse */}
      {isConnected && (
         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-red-500/10 rounded-full blur-3xl animate-pulse"></div>
      )}

      <div className="glass-panel p-12 rounded-3xl w-full max-w-2xl flex flex-col items-center gap-8 relative z-10 border-red-500/20">
        <div className="text-center">
           <h2 className="text-4xl font-black text-white tracking-tighter mb-2">LIVE DECK</h2>
           <p className="text-slate-400">Gemini 2.5 Native Audio Real-time Conversation</p>
        </div>

        {/* Visualizer Canvas */}
        <div className="w-full h-32 bg-slate-950/50 rounded-xl border border-slate-800 overflow-hidden relative">
           <canvas ref={canvasRef} width={600} height={128} className="w-full h-full" />
           {!isConnected && (
             <div className="absolute inset-0 flex items-center justify-center text-slate-600 text-sm font-mono">
               OFFLINE
             </div>
           )}
        </div>

        <button 
          onClick={toggleConnection}
          className={`
            w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 shadow-2xl
            ${isConnected 
              ? 'bg-red-500 hover:bg-red-600 shadow-red-900/50 scale-100' 
              : 'bg-slate-700 hover:bg-slate-600 scale-95'}
          `}
        >
          {isConnected ? <Activity size={40} className="text-white animate-pulse" /> : <Mic size={32} className="text-slate-300" />}
        </button>

        <div className="flex gap-4">
           <button 
             onClick={() => setIsMuted(!isMuted)}
             disabled={!isConnected}
             className={`p-3 rounded-full border ${isMuted ? 'bg-red-500/20 text-red-400 border-red-500' : 'border-slate-700 text-slate-400'}`}
           >
             {isMuted ? <MicOff /> : <Mic />}
           </button>
           <div className="p-3 rounded-full border border-slate-700 text-slate-400">
             <Volume2 />
           </div>
        </div>
        
        {isConnected && (
           <span className="text-red-400 font-mono text-xs animate-pulse">LIVE SESSION ACTIVE - LOW LATENCY</span>
        )}
      </div>
    </div>
  );
};
