import { useEffect, useRef, useState } from 'react';
import { User, VideoOff } from 'lucide-react';

interface UserCameraProps {
    className?: string;
}

export const UserCamera = ({ className = '' }: UserCameraProps) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [cameraActive, setCameraActive] = useState<boolean>(false);
    const [hasError, setHasError] = useState<boolean>(false);

    useEffect(() => {
        let stream: MediaStream | null = null;
        let isMounted = true;

        const startCamera = async () => {
            try {
                if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                    throw new Error('MediaDevices not available');
                }
                stream = await navigator.mediaDevices.getUserMedia({ 
                    video: { width: { ideal: 640 }, height: { ideal: 480 } }, 
                    audio: false 
                });
                if (!isMounted) {
                    stream.getTracks().forEach(t => t.stop());
                    return;
                }
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    await videoRef.current.play().catch(e => console.log('Autoplay blocked:', e));
                    setCameraActive(true);
                }
            } catch (err) {
                console.warn('UserCamera: Video feed unavailable, switching to placeholder:', err);
                if (isMounted) {
                    setHasError(true);
                    setCameraActive(false);
                }
            }
        };

        startCamera();

        return () => {
            isMounted = false;
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    return (
        <div className={`relative w-full h-full bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border-4 border-white ${className}`}>
            {!hasError ? (
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover mirror"
                    style={{ transform: 'scaleX(-1)' }}
                />
            ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 text-slate-400 p-4">
                    <div className="w-16 h-16 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center mb-2">
                        <User className="w-8 h-8 text-slate-300" />
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                        <VideoOff className="w-3.5 h-3.5 text-amber-400" />
                        <span>Audio Active (Camera Off)</span>
                    </div>
                </div>
            )}
            
            <div className="absolute bottom-4 left-4 flex items-center gap-2 px-3 py-1.5 bg-black/50 backdrop-blur-md rounded-lg border border-white/10">
                <div className={`w-2 h-2 rounded-full ${cameraActive ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`} />
                <span className="text-[10px] font-black text-white uppercase tracking-widest">
                    {cameraActive ? 'Live: You' : 'Voice Active'}
                </span>
            </div>
        </div>
    );
};
