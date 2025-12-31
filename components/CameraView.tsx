import React, { useRef, useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import { Camera, CameraOff, FileVideo } from 'lucide-react';

interface CameraViewProps {
  onStreamReady: (ready: boolean) => void;
  onError: (msg: string) => void;
  videoSrc?: string | null;
}

export interface CameraHandle {
  captureFrame: () => string | null;
}

const CameraView = forwardRef<CameraHandle, CameraViewProps>(({ onStreamReady, onError, videoSrc }, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  useImperativeHandle(ref, () => ({
    captureFrame: () => {
      if (!videoRef.current || !canvasRef.current) return null;
      
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      if (video.videoWidth === 0 || video.videoHeight === 0) return null;

      // Set canvas to current video dimensions
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      // Return moderate quality jpeg to save bandwidth/processing
      return canvas.toDataURL('image/jpeg', 0.8); 
    }
  }));

  useEffect(() => {
    let stream: MediaStream | null = null;

    if (videoSrc) {
      // VIDEO FILE MODE
      if (videoRef.current) {
        // Clear any existing stream
        videoRef.current.srcObject = null;
        setHasPermission(true);
        // onStreamReady will be triggered by onLoadedData
      }
    } else {
      // CAMERA MODE
      const startCamera = async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
              facingMode: 'environment', // Prefer back camera on mobile
              width: { ideal: 1280 },
              height: { ideal: 720 }
            } 
          });
          
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            setHasPermission(true);
            onStreamReady(true);
          }
        } catch (err) {
          console.error("Camera Error:", err);
          setHasPermission(false);
          onError("Camera access denied or unavailable. Please ensure you have granted permissions.");
          onStreamReady(false);
        }
      };

      startCamera();
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [onStreamReady, onError, videoSrc]);

  return (
    <div className="relative w-full h-full bg-black rounded-xl overflow-hidden shadow-2xl border border-slate-700">
      {hasPermission === false && !videoSrc && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 p-6 text-center">
          <CameraOff size={48} className="mb-4 text-red-500" />
          <p className="text-lg font-semibold">Camera Offline</p>
          <p className="text-sm mt-2">Please enable camera access to use Project Aegis.</p>
        </div>
      )}
      
      <video
        ref={videoRef}
        src={videoSrc || undefined}
        autoPlay
        playsInline
        muted={!videoSrc} // Mute camera, but maybe allow sound for video if user wants (though we autoPlay so mute usually required)
        loop={!!videoSrc}
        controls={!!videoSrc}
        onLoadedData={() => {
          if (videoSrc) onStreamReady(true);
        }}
        className={`w-full h-full object-cover transition-opacity duration-500 ${hasPermission ? 'opacity-100' : 'opacity-0'}`}
      />
      
      {/* Hidden canvas for capturing frames */}
      <canvas ref={canvasRef} className="hidden" />
      
      {/* Live/Source Indicator */}
      {hasPermission && (
        <div className={`absolute top-4 left-4 ${videoSrc ? 'bg-blue-600/80' : 'bg-red-600/80'} backdrop-blur-sm text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-2 ${!videoSrc && 'animate-pulse'}`}>
          {videoSrc ? <FileVideo size={12} /> : <div className="w-2 h-2 bg-white rounded-full"></div>}
          {videoSrc ? 'VIDEO SOURCE' : 'LIVE FEED'}
        </div>
      )}
    </div>
  );
});

export default CameraView;