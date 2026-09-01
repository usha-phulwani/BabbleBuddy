import React from 'react';
import { Sparkles, Radio } from 'lucide-react';
import { AppMode } from '../types';

interface ModeSelectorProps {
  currentMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  disabled?: boolean;
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  currentMode,
  onModeChange,
  disabled = false,
}) => {
  return (
    <div
      id="mode-selector-card"
      className="bg-[#eee]/80 backdrop-blur-md p-1.5 rounded-full shadow-inner flex items-center gap-1.5 max-w-xl mx-auto w-full border border-[#e4e3d5]"
    >
      <button
        id="mode-interactive-btn"
        type="button"
        disabled={disabled}
        onClick={() => onModeChange('interactive')}
        className={`flex-1 flex items-center justify-center gap-2.5 px-5 py-3 rounded-full font-extrabold text-sm sm:text-base transition-all duration-200 ${
          currentMode === 'interactive'
            ? 'bg-[#b2c9ab] text-white shadow-md shadow-[#b2c9ab]/30 scale-[1.02]'
            : 'bg-transparent hover:bg-white/50 text-[#666]'
        }`}
      >
        <Sparkles className={`w-4 h-4 ${currentMode === 'interactive' ? 'animate-bounce' : ''}`} />
        <div className="text-left">
          <div className="leading-tight font-black">
            Interactive Loop
          </div>
          <div className="text-[10px] sm:text-[11px] opacity-90 font-normal">
            Mic active • 10s window • 5 tries
          </div>
        </div>
      </button>

      <button
        id="mode-broadcast-btn"
        type="button"
        disabled={disabled}
        onClick={() => onModeChange('broadcast')}
        className={`flex-1 flex items-center justify-center gap-2.5 px-5 py-3 rounded-full font-extrabold text-sm sm:text-base transition-all duration-200 ${
          currentMode === 'broadcast'
            ? 'bg-[#e29578] text-white shadow-md shadow-[#e29578]/30 scale-[1.02]'
            : 'bg-transparent hover:bg-white/50 text-[#666]'
        }`}
      >
        <Radio className={`w-4 h-4 ${currentMode === 'broadcast' ? 'animate-pulse' : ''}`} />
        <div className="text-left">
          <div className="leading-tight font-black">
            Continuous Broadcast
          </div>
          <div className="text-[10px] sm:text-[11px] opacity-90 font-normal">
            Mic off • 4s repeat • Screen-lock safe
          </div>
        </div>
      </button>
    </div>
  );
};
