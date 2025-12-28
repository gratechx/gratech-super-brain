import React, { useState } from 'react';
import { generateVeoVideo } from '../services/geminiService';
import { Video, Loader2, Play } from 'lucide-react';
import { VideoGenerationConfig } from '../types';

export const VideoStudio: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [config, setConfig] = useState<VideoGenerationConfig>({ aspectRatio: '16:9', resolution: '720p' });
  const [isLoading, setIsLoading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const handleGenerate = async () => {
    if (!prompt) return;
    setIsLoading(true);
    setVideoUrl(null);
    setProgress(10); // Fake progress to start

    try {
      // Simulate progress bar while waiting (Veo takes time)
      const interval = setInterval(() => {
        setProgress(prev => prev < 90 ? prev + 5 : prev);
      }, 3000);

      const url = await generateVeoVideo(prompt, config);
      
      clearInterval(interval);
      setProgress(100);
      setVideoUrl(url);
    } catch (err: any) {
      alert("Video Generation Error: " + err.message);
    } finally {
      setIsLoading(false);
      setProgress(0);
    }
  };

  return (
    <div className="h-full flex flex-col p-6 max-w-5xl mx-auto">
      <div className="mb-8 text-center">
        <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-purple-500 mb-2">VEO 3.0 CINEMA</h2>
        <p className="text-slate-400">Generate high-fidelity videos with prompts. Requires GCP Project Key selection.</p>
      </div>

      <div className="glass-panel p-6 rounded-2xl mb-8 border-pink-500/20">
        <div className="flex flex-col md:flex-row gap-4 mb-4">
           <textarea
             value={prompt}
             onChange={(e) => setPrompt(e.target.value)}
             placeholder="Describe your scene: A neon hologram of a cat driving at top speed..."
             className="flex-1 bg-slate-900/50 border border-slate-700 rounded-xl p-4 text-slate-200 focus:border-pink-500 focus:ring-0 resize-none h-32"
           />
           <div className="w-full md:w-64 space-y-4">
              <div>
                <label className="text-xs text-slate-500 font-mono mb-2 block">ASPECT RATIO</label>
                <div className="flex gap-2">
                  <button onClick={() => setConfig({...config, aspectRatio: '16:9'})} className={`flex-1 py-2 text-xs border rounded ${config.aspectRatio === '16:9' ? 'bg-pink-500/20 border-pink-500 text-pink-300' : 'border-slate-700 text-slate-500'}`}>16:9</button>
                  <button onClick={() => setConfig({...config, aspectRatio: '9:16'})} className={`flex-1 py-2 text-xs border rounded ${config.aspectRatio === '9:16' ? 'bg-pink-500/20 border-pink-500 text-pink-300' : 'border-slate-700 text-slate-500'}`}>9:16</button>
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-500 font-mono mb-2 block">RESOLUTION</label>
                <div className="flex gap-2">
                  <button onClick={() => setConfig({...config, resolution: '720p'})} className={`flex-1 py-2 text-xs border rounded ${config.resolution === '720p' ? 'bg-purple-500/20 border-purple-500 text-purple-300' : 'border-slate-700 text-slate-500'}`}>720p</button>
                  <button onClick={() => setConfig({...config, resolution: '1080p'})} className={`flex-1 py-2 text-xs border rounded ${config.resolution === '1080p' ? 'bg-purple-500/20 border-purple-500 text-purple-300' : 'border-slate-700 text-slate-500'}`}>1080p</button>
                </div>
              </div>
           </div>
        </div>

        <button 
          onClick={handleGenerate}
          disabled={isLoading || !prompt}
          className="w-full py-4 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 rounded-xl font-bold text-white shadow-lg shadow-pink-900/20 disabled:opacity-50 flex items-center justify-center gap-3 transition-all transform active:scale-95"
        >
          {isLoading ? (
             <>
               <Loader2 className="animate-spin" />
               <span>Generating Veo Clip... {progress > 0 && `${progress}%`}</span>
             </>
          ) : (
            <>
               <Video />
               <span>Generate Video</span>
            </>
          )}
        </button>
      </div>

      <div className="flex-1 glass-panel rounded-2xl flex items-center justify-center bg-black overflow-hidden relative min-h-[400px]">
         {videoUrl ? (
           <video controls autoPlay loop className="max-w-full max-h-full rounded-lg">
             <source src={videoUrl} type="video/mp4" />
             Your browser does not support the video tag.
           </video>
         ) : isLoading ? (
            <div className="text-center w-full px-12">
               <div className="h-1 w-full bg-slate-800 rounded-full mb-4 overflow-hidden">
                  <div className="h-full bg-pink-500 transition-all duration-300" style={{ width: `${progress}%` }}></div>
               </div>
               <p className="font-mono text-pink-400 animate-pulse text-sm">RENDERING FRAMES...</p>
            </div>
         ) : (
            <div className="text-slate-700 flex flex-col items-center">
               <Play size={64} className="mb-4 opacity-20" />
               <p className="font-mono">NO VIDEO GENERATED</p>
            </div>
         )}
      </div>
    </div>
  );
};
