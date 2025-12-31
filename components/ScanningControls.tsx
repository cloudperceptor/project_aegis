import React from 'react';
import { Scan, StopCircle, Volume2, VolumeX, Settings } from 'lucide-react';
import { TTSSettings } from '../types';

interface ScanningControlsProps {
  isScanning: boolean;
  onToggleScan: () => void;
  ttsSettings: TTSSettings;
  onUpdateTTS: (settings: TTSSettings) => void;
  isStreamReady: boolean;
  isLoading: boolean;
}

const ScanningControls: React.FC<ScanningControlsProps> = ({ 
  isScanning, 
  onToggleScan, 
  ttsSettings, 
  onUpdateTTS,
  isStreamReady,
  isLoading
}) => {
  return (
    <div className="flex flex-col gap-4 bg-slate-800 p-4 rounded-xl border border-slate-700">
      
      {/* Main Action Button */}
      <button
        onClick={onToggleScan}
        disabled={!isStreamReady}
        className={`
          relative w-full py-4 rounded-lg font-bold text-xl tracking-wide uppercase transition-all
          flex items-center justify-center gap-3 shadow-lg
          ${!isStreamReady 
            ? 'bg-slate-600 cursor-not-allowed opacity-50' 
            : isScanning 
              ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse' 
              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
          }
        `}
      >
        {isLoading ? (
            <span className="flex items-center gap-2">Processing...</span>
        ) : isScanning ? (
          <>
            <StopCircle size={28} /> Stop Scan
          </>
        ) : (
          <>
            <Scan size={28} /> Start Scan
          </>
        )}
      </button>

      {/* Settings Row */}
      <div className="flex items-center justify-between gap-4 bg-slate-900/50 p-3 rounded-lg">
        <div className="flex items-center gap-2 text-slate-300">
          <span className="text-sm font-semibold">Voice Alerts</span>
        </div>
        
        <div className="flex items-center gap-2">
           {/* Volume Toggle */}
          <button 
            onClick={() => onUpdateTTS({...ttsSettings, enabled: !ttsSettings.enabled})}
            className={`p-2 rounded-full transition-colors ${ttsSettings.enabled ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-400'}`}
            title="Toggle Voice"
          >
            {ttsSettings.enabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
        </div>
      </div>
      
      {ttsSettings.enabled && (
        <div className="space-y-2 px-1">
             <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Speed</span>
                <span>{ttsSettings.rate.toFixed(1)}x</span>
             </div>
             <input 
                type="range" 
                min="0.5" 
                max="2" 
                step="0.1" 
                value={ttsSettings.rate}
                onChange={(e) => onUpdateTTS({...ttsSettings, rate: parseFloat(e.target.value)})}
                className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
             />
        </div>
      )}

    </div>
  );
};

export default ScanningControls;
