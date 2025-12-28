import React, { useState, useRef } from 'react';
import { ImageGenerationConfig } from '../types';
import { generateHighQualityImage, editImageWithFlash } from '../services/geminiService';
import { Wand2, ImagePlus, ScanEye, Loader2, Download, Upload } from 'lucide-react';

type StudioMode = 'generate' | 'edit';

export const ImageStudio: React.FC = () => {
  const [mode, setMode] = useState<StudioMode>('generate');
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  
  // Configs
  const [genConfig, setGenConfig] = useState<ImageGenerationConfig>({ aspectRatio: '1:1', imageSize: '1K' });
  const [editImage, setEditImage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleAction = async () => {
    if (!prompt) return;
    setIsLoading(true);
    setResultImage(null);

    try {
      if (mode === 'generate') {
        const url = await generateHighQualityImage(prompt, genConfig);
        setResultImage(url);
      } else if (mode === 'edit') {
        if (!editImage) throw new Error("Upload an image to edit first");
        const url = await editImageWithFlash(editImage, prompt);
        setResultImage(url);
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setEditImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="h-full flex flex-col md:flex-row gap-6 p-6 overflow-hidden">
      {/* Controls Sidebar */}
      <div className="w-full md:w-80 flex flex-col gap-6 shrink-0 h-full overflow-y-auto pb-20">
        <div className="glass-panel p-1 rounded-xl flex">
          <button 
            onClick={() => setMode('generate')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'generate' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'}`}
          >
            Generate
          </button>
          <button 
            onClick={() => setMode('edit')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'edit' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'}`}
          >
            Edit (Nano)
          </button>
        </div>

        <div className="glass-panel p-6 rounded-2xl space-y-4">
           {mode === 'generate' && (
             <>
                <div>
                  <label className="text-xs text-slate-400 font-mono mb-2 block">ASPECT RATIO</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['1:1', '3:4', '4:3', '16:9', '9:16'].map(r => (
                      <button 
                        key={r}
                        onClick={() => setGenConfig({...genConfig, aspectRatio: r as any})}
                        className={`text-xs py-2 rounded border ${genConfig.aspectRatio === r ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300' : 'border-slate-700 text-slate-500 hover:border-slate-500'}`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-slate-400 font-mono mb-2 block">RESOLUTION</label>
                  <div className="flex gap-2">
                    {['1K', '2K', '4K'].map(s => (
                      <button 
                        key={s}
                        onClick={() => setGenConfig({...genConfig, imageSize: s as any})}
                        className={`flex-1 text-xs py-2 rounded border ${genConfig.imageSize === s ? 'bg-purple-500/20 border-purple-500 text-purple-300' : 'border-slate-700 text-slate-500 hover:border-slate-500'}`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
             </>
           )}

           {mode === 'edit' && (
             <div 
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-slate-700 rounded-xl p-4 cursor-pointer hover:border-cyan-500/50 transition-colors flex flex-col items-center justify-center min-h-[140px] relative overflow-hidden group"
             >
                <input type="file" ref={fileRef} className="hidden" onChange={handleFileUpload} accept="image/*" />
                {editImage ? (
                  <img src={editImage} alt="Source" className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-40 transition-opacity" />
                ) : (
                  <>
                    <Upload className="text-slate-500 mb-2" />
                    <span className="text-xs text-slate-500 text-center">Click to upload source image</span>
                  </>
                )}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                   <span className="text-xs bg-black/70 px-2 py-1 rounded text-white">Change Image</span>
                </div>
             </div>
           )}

           <div>
              <label className="text-xs text-slate-400 font-mono mb-2 block">
                {mode === 'generate' ? 'PROMPT' : 'EDIT INSTRUCTION'}
              </label>
              <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={mode === 'generate' ? "A futuristic city in neon colors..." : "Add a retro filter, remove background..."}
                className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-sm text-slate-200 focus:border-cyan-500 focus:ring-0 resize-none h-24"
              />
           </div>

           <button 
             onClick={handleAction}
             disabled={isLoading || !prompt || (mode === 'edit' && !editImage)}
             className="w-full py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 rounded-lg font-bold text-white shadow-lg shadow-cyan-900/20 disabled:opacity-50 flex items-center justify-center gap-2"
           >
             {isLoading ? <Loader2 className="animate-spin" /> : <Wand2 size={18} />}
             {mode === 'generate' ? 'Generate 3.0 Pro' : 'Edit (Flash 2.5)'}
           </button>
        </div>
      </div>

      {/* Preview Area */}
      <div className="flex-1 glass-panel rounded-2xl flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-800/20 to-transparent pointer-events-none"></div>
        
        {isLoading ? (
          <div className="text-center space-y-4">
            <div className="relative w-20 h-20 mx-auto">
               <div className="absolute inset-0 border-4 border-cyan-500/30 rounded-full"></div>
               <div className="absolute inset-0 border-4 border-t-cyan-500 rounded-full animate-spin"></div>
            </div>
            <p className="text-cyan-400 font-mono animate-pulse">CREATING ARTWORK...</p>
          </div>
        ) : resultImage ? (
          <div className="relative max-w-full max-h-full p-4 group">
             <img src={resultImage} alt="Result" className="max-w-full max-h-[80vh] rounded-lg shadow-2xl border border-white/10" />
             <a 
               href={resultImage} 
               download={`gratech-${Date.now()}.png`}
               className="absolute top-6 right-6 p-2 bg-black/60 backdrop-blur text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-cyan-500"
             >
               <Download size={20} />
             </a>
          </div>
        ) : (
          <div className="text-slate-600 flex flex-col items-center">
            <ImagePlus size={48} className="mb-4 opacity-50" />
            <p className="font-mono text-sm">READY TO CREATE</p>
          </div>
        )}
      </div>
    </div>
  );
};
