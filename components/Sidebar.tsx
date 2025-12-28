import React from 'react';
import { BrainCircuit, Image as ImageIcon, Video, Mic, Menu, X } from 'lucide-react';
import { AppMode } from '../types';

interface SidebarProps {
  activeMode: AppMode;
  setMode: (mode: AppMode) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

const navItems = [
  { id: AppMode.SUPER_BRAIN, label: 'Super Brain', icon: BrainCircuit, color: 'text-cyan-400' },
  { id: AppMode.IMAGE_STUDIO, label: 'Image Studio', icon: ImageIcon, color: 'text-purple-400' },
  { id: AppMode.VIDEO_STUDIO, label: 'Video Studio', icon: Video, color: 'text-pink-400' },
  { id: AppMode.LIVE_DECK, label: 'Live Deck', icon: Mic, color: 'text-red-400' },
];

export const Sidebar: React.FC<SidebarProps> = ({ activeMode, setMode, isOpen, setIsOpen }) => {
  return (
    <>
      {/* Mobile Toggle */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 p-2 glass-panel rounded-lg md:hidden"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar Container */}
      <div className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-slate-950/90 backdrop-blur-xl border-r border-slate-800
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0
      `}>
        <div className="p-6">
          <h1 className="text-2xl font-bold font-mono tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500">
            GRATECH_OS
          </h1>
          <p className="text-xs text-slate-500 font-mono mt-1">v3.0.0 [BETA]</p>
        </div>

        <nav className="px-3 space-y-2 mt-8">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setMode(item.id);
                if (window.innerWidth < 768) setIsOpen(false);
              }}
              className={`
                w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
                ${activeMode === item.id 
                  ? 'bg-slate-800/50 border border-slate-700 shadow-[0_0_15px_rgba(0,0,0,0.3)]' 
                  : 'hover:bg-slate-800/30 border border-transparent'}
              `}
            >
              <item.icon className={`${activeMode === item.id ? item.color : 'text-slate-400'}`} size={20} />
              <span className={`font-medium ${activeMode === item.id ? 'text-white' : 'text-slate-400'}`}>
                {item.label}
              </span>
              {activeMode === item.id && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_cyan]" />
              )}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-6 left-0 w-full px-6">
          <div className="p-4 rounded-xl bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span className="text-xs font-mono text-green-400">SYSTEM ONLINE</span>
            </div>
            <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-cyan-500 w-[85%]"></div>
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
              <span>CPU</span>
              <span>85%</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
