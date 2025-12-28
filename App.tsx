import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { SuperBrainChat } from './components/SuperBrainChat';
import { ImageStudio } from './components/ImageStudio';
import { VideoStudio } from './components/VideoStudio';
import { LiveDeck } from './components/LiveDeck';
import { AppMode } from './types';

export default function App() {
  const [activeMode, setActiveMode] = useState<AppMode>(AppMode.SUPER_BRAIN);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const renderModule = () => {
    switch (activeMode) {
      case AppMode.SUPER_BRAIN:
        return <SuperBrainChat />;
      case AppMode.IMAGE_STUDIO:
        return <ImageStudio />;
      case AppMode.VIDEO_STUDIO:
        return <VideoStudio />;
      case AppMode.LIVE_DECK:
        return <LiveDeck />;
      default:
        return <SuperBrainChat />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 font-sans selection:bg-cyan-500/30">
      <Sidebar 
        activeMode={activeMode} 
        setMode={setActiveMode} 
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
      />
      
      <main className="flex-1 relative overflow-hidden flex flex-col">
        {/* Header (Mobile only basically, but good for structure) */}
        <div className="h-16 border-b border-slate-800/50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-end px-6 md:hidden">
           <span className="font-mono text-xs text-slate-500">GRATECH SUPER BRAIN</span>
        </div>

        <div className="flex-1 overflow-hidden relative">
          {renderModule()}
        </div>
      </main>
    </div>
  );
}
