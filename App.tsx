import React, { useState, useRef, useEffect, useCallback } from 'react';
import CameraView, { CameraHandle } from './components/CameraView';
import ScanningControls from './components/ScanningControls';
import IssueCard from './components/IssueCard';
import ReportsModal from './components/ReportsModal';
import { analyzeFrames } from './services/geminiService';
import { ttsService } from './services/ttsService';
import { storageService } from './services/storageService';
import { DetectedIssue, TTSSettings } from './types';
import { Shield, Activity, WifiOff, FileText, Upload, Camera } from 'lucide-react';

const SCAN_INTERVAL_MS = 5000; // Analyze every 5 seconds
const FRAME_BUFFER_SIZE = 3;   // Number of frames to analyze at once
const FRAME_CAPTURE_INTERVAL = 1000; // Capture a frame for buffer every 1s

const App: React.FC = () => {
  const cameraRef = useRef<CameraHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isStreamReady, setIsStreamReady] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detectedIssues, setDetectedIssues] = useState<DetectedIssue[]>([]);
  const [lastScanTime, setLastScanTime] = useState<number>(0);
  const [showReports, setShowReports] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  
  const [ttsSettings, setTtsSettings] = useState<TTSSettings>({
    enabled: true,
    rate: 1.0,
    volume: 1.0
  });

  const frameBuffer = useRef<string[]>([]);
  const scanTimerRef = useRef<number | null>(null);
  const bufferTimerRef = useRef<number | null>(null);

  // --- Scanning Logic ---

  const performScan = useCallback(async () => {
    if (frameBuffer.current.length === 0) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      // Use current buffer
      const framesToAnalyze = [...frameBuffer.current];
      
      const result = await analyzeFrames(framesToAnalyze);
      
      setDetectedIssues(prev => {
        // Merge new issues at the top, keep history limited to 20
        return [...result.issues, ...prev].slice(0, 20);
      });
      setLastScanTime(Date.now());
      
      // Save to local storage history
      storageService.saveScanResult(result.issues);
      
      // Announce findings
      ttsService.announceFindings(result.issues, ttsSettings);

    } catch (err: any) {
      console.error("Scan failed:", err);
      // Don't interrupt flow too much, just show small error
      setError("Analysis failed. Retrying...");
    } finally {
      setIsLoading(false);
      // Clear buffer after analysis
      frameBuffer.current = [];
    }
  }, [ttsSettings]);

  const captureFrameToBuffer = useCallback(() => {
    if (cameraRef.current) {
      const frame = cameraRef.current.captureFrame();
      if (frame) {
        frameBuffer.current.push(frame);
        if (frameBuffer.current.length > FRAME_BUFFER_SIZE) {
          frameBuffer.current.shift(); // Keep only last N frames
        }
      }
    }
  }, []);

  // --- Feedback Logic ---
  const handleFeedback = (id: string, type: 'accuracy' | 'practicality', value: 'accurate' | 'inaccurate' | 'practical' | 'impractical') => {
      // 1. Update Local State
      setDetectedIssues(prev => prev.map(issue => {
          if (issue.id === id) {
              return {
                  ...issue,
                  feedback: {
                      ...issue.feedback,
                      [type]: value
                  }
              };
          }
          return issue;
      }));

      // 2. Persist to Storage
      storageService.updateFeedback(id, { type, value });
  };

  // --- Video Upload Logic ---
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
        if (videoUrl) URL.revokeObjectURL(videoUrl); // Cleanup old
        const url = URL.createObjectURL(file);
        setVideoUrl(url);
        setIsScanning(false); // Stop any active scanning
        setIsStreamReady(false); // Wait for load
    }
  };

  const switchToCamera = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(null);
    setIsScanning(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };


  // --- Effect: Handle Scanning Loop ---

  useEffect(() => {
    if (isScanning) {
      // Start buffering frames
      bufferTimerRef.current = window.setInterval(captureFrameToBuffer, FRAME_CAPTURE_INTERVAL);
      
      // Start analysis loop
      // Initial delay to build buffer
      const initialDelay = setTimeout(() => {
          scanTimerRef.current = window.setInterval(performScan, SCAN_INTERVAL_MS);
          performScan(); // Immediate first scan after buffer build
      }, FRAME_CAPTURE_INTERVAL * 2);

      return () => {
        clearTimeout(initialDelay);
        if (bufferTimerRef.current) clearInterval(bufferTimerRef.current);
        if (scanTimerRef.current) clearInterval(scanTimerRef.current);
      };
    } else {
      ttsService.cancel();
    }
  }, [isScanning, performScan, captureFrameToBuffer]);


  // --- UI Handlers ---

  const handleToggleScan = () => {
    if (isScanning) {
      setIsScanning(false);
      setIsLoading(false);
    } else {
      setDetectedIssues([]); // Clear old issues on restart
      frameBuffer.current = [];
      setIsScanning(true);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans flex flex-col md:flex-row overflow-hidden">
      
      <ReportsModal 
        isOpen={showReports} 
        onClose={() => setShowReports(false)}
        history={storageService.getHistory()}
      />

      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        accept="video/*" 
        className="hidden" 
      />

      {/* Left Panel: Camera & Controls */}
      <div className="flex-1 flex flex-col p-4 md:p-6 gap-4 h-screen overflow-y-auto md:overflow-hidden relative">
        
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-tr from-blue-600 to-cyan-400 p-2.5 rounded-lg shadow-lg">
                  <Shield className="text-white w-8 h-8" />
              </div>
              <div>
                  <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-200 to-cyan-100">
                  PROJECT AEGIS
                  </h1>
                  <p className="text-xs text-slate-400 font-medium tracking-wider">
                  AI SAFETY & SUSTAINABILITY INSPECTOR
                  </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Input Source Toggle */}
              {videoUrl ? (
                <button 
                  onClick={switchToCamera}
                  className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-lg border border-slate-600 transition-colors text-sm"
                  title="Switch to Live Camera"
                >
                  <Camera size={16} className="text-emerald-400" />
                  <span className="hidden lg:inline">Live Cam</span>
                </button>
              ) : (
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-lg border border-slate-600 transition-colors text-sm"
                  title="Upload Video File"
                >
                  <Upload size={16} className="text-blue-400" />
                  <span className="hidden lg:inline">Upload Video</span>
                </button>
              )}

              <button 
                  onClick={() => setShowReports(true)}
                  className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-lg border border-slate-600 transition-colors text-sm"
              >
                  <FileText size={16} className="text-cyan-400" />
                  <span className="hidden lg:inline">Reports</span>
              </button>
            </div>
        </header>

        {/* Camera/Video Container */}
        <div className="flex-grow min-h-[400px] md:min-h-0 relative rounded-xl overflow-hidden shadow-2xl ring-1 ring-slate-700 bg-black">
          <CameraView 
            ref={cameraRef}
            onStreamReady={setIsStreamReady}
            onError={setError}
            videoSrc={videoUrl}
          />
          
          {/* Scanning Overlay Effect */}
          {isScanning && (
            <div className="absolute inset-0 pointer-events-none z-10">
               <div className="w-full h-1 bg-cyan-400/50 shadow-[0_0_15px_rgba(34,211,238,0.8)] animate-[scan_3s_ease-in-out_infinite]" />
            </div>
          )}

           {/* Error Toast */}
           {error && (
            <div className="absolute bottom-4 left-4 right-4 bg-red-900/90 text-red-100 px-4 py-3 rounded-lg border border-red-700 flex items-center gap-3 shadow-xl z-20">
               <WifiOff className="shrink-0" />
               <p className="text-sm font-medium">{error}</p>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="shrink-0">
          <ScanningControls 
            isScanning={isScanning}
            onToggleScan={handleToggleScan}
            ttsSettings={ttsSettings}
            onUpdateTTS={setTtsSettings}
            isStreamReady={isStreamReady}
            isLoading={isLoading}
          />
        </div>
        
        {/* Footer Disclaimer */}
        <p className="text-[10px] text-slate-600 text-center mt-2 px-4">
          By using Project Aegis, you consent to media analysis. 
          No images are permanently stored on the server.
        </p>
      </div>

      {/* Right Panel: Findings Feed */}
      <div className="w-full md:w-[450px] bg-slate-800/50 border-l border-slate-700 h-[50vh] md:h-screen flex flex-col backdrop-blur-sm">
        <div className="p-5 border-b border-slate-700 flex items-center justify-between bg-slate-800/80 sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <Activity className="text-cyan-400" />
            <h2 className="font-bold text-lg text-slate-100">Inspection Log</h2>
          </div>
          {lastScanTime > 0 && (
            <span className="text-xs text-slate-400 font-mono">
              Last update: {new Date(lastScanTime).toLocaleTimeString()}
            </span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
          {detectedIssues.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-60">
              <div className="w-16 h-16 rounded-full bg-slate-700/50 mb-4 flex items-center justify-center">
                <Shield size={32} />
              </div>
              <p className="text-sm text-center max-w-[200px]">
                {isScanning 
                  ? "Analyzing environment..." 
                  : "Ready to scan. Press Start to begin inspection."}
              </p>
            </div>
          ) : (
            detectedIssues.map((issue) => (
              <IssueCard 
                key={issue.id} 
                issue={issue} 
                onFeedback={handleFeedback}
              />
            ))
          )}
        </div>
      </div>

      <style>{`
        @keyframes scan {
          0% { top: 0%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default App;