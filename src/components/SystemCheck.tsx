import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldCheck, Camera, CameraOff, Mic, MicOff, CheckCircle2, 
  AlertCircle, ArrowRight, RefreshCw, Volume2, Video, AlertTriangle, 
  HelpCircle 
} from 'lucide-react';

interface SystemCheckProps {
  onProceed: () => void;
  onCancel: () => void;
}

export const SystemCheck: React.FC<SystemCheckProps> = ({ onProceed, onCancel }) => {
  const [cameraState, setCameraState] = useState<'idle' | 'checking' | 'connected' | 'error'>('idle');
  const [micState, setMicState] = useState<'idle' | 'checking' | 'connected' | 'error'>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState<string>('');
  const [selectedAudioId, setSelectedAudioId] = useState<string>('');
  const [allowAudioOnly, setAllowAudioOnly] = useState<boolean>(false);
  const [showTroubleshooting, setShowTroubleshooting] = useState<boolean>(false);

  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const videoStreamRef = useRef<MediaStream | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Clean up all streams and audio contexts
  const stopAllMedia = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (videoStreamRef.current) {
      videoStreamRef.current.getTracks().forEach(t => t.stop());
      videoStreamRef.current = null;
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach(t => t.stop());
      audioStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close();
      } catch (e) {
        console.error('AudioContext close error:', e);
      }
      audioContextRef.current = null;
    }
    setAudioLevel(0);
  };

  // Test Camera
  const testCamera = async (deviceId?: string) => {
    setCameraState('checking');
    setCameraError(null);

    // Stop existing video track if any
    if (videoStreamRef.current) {
      videoStreamRef.current.getTracks().forEach(t => t.stop());
      videoStreamRef.current = null;
    }

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Media devices API not supported in this browser. Please use Chrome, Edge, or Firefox.');
      }

      const constraints: MediaStreamConstraints = {
        video: deviceId ? { deviceId: { exact: deviceId } } : { width: { ideal: 640 }, height: { ideal: 480 } }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      videoStreamRef.current = stream;

      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
        videoPreviewRef.current.play().catch(e => console.log('Video autoplay prevented:', e));
      }

      setCameraState('connected');
      refreshDeviceList();
    } catch (err: any) {
      console.error('Camera test failed:', err);
      setCameraState('error');
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError('Permission denied. Please click the lock 🔒 icon in your browser URL bar to allow camera access.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError('No camera found on this computer.');
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        setCameraError('Camera is currently in use by another application (e.g. Zoom, Teams).');
      } else {
        setCameraError(err.message || 'Unable to access camera feed.');
      }
    }
  };

  // Test Microphone & Start Live Volume Meter
  const testMicrophone = async (deviceId?: string) => {
    setMicState('checking');
    setMicError(null);

    // Stop existing audio track
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach(t => t.stop());
      audioStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close();
      } catch (e) { /* ignore */ }
    }

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Media devices API not supported in this browser.');
      }

      const constraints: MediaStreamConstraints = {
        audio: deviceId ? { deviceId: { exact: deviceId } } : true
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      audioStreamRef.current = stream;

      // Setup audio analyzer for live VU volume meter
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        audioContextRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        analyserRef.current = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const updateLevel = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const average = sum / dataArray.length;
          // Normalize to 0 - 100 with boosted sensitivity
          const normalized = Math.min(100, Math.round((average / 128) * 100 * 1.8));
          setAudioLevel(normalized);
          animFrameRef.current = requestAnimationFrame(updateLevel);
        };
        updateLevel();
      }

      setMicState('connected');
      refreshDeviceList();
    } catch (err: any) {
      console.error('Microphone test failed:', err);
      setMicState('error');
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setMicError('Permission denied. Please click the lock 🔒 icon in your browser URL bar to allow microphone access.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setMicError('No microphone found on this device.');
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        setMicError('Microphone is currently locked or in use by another application.');
      } else {
        setMicError(err.message || 'Unable to access microphone.');
      }
    }
  };

  // Populate device lists
  const refreshDeviceList = async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      const devices = await navigator.mediaDevices.enumerateDevices();
      const vDevs = devices.filter(d => d.kind === 'videoinput');
      const aDevs = devices.filter(d => d.kind === 'audioinput');
      setVideoDevices(vDevs);
      setAudioDevices(aDevs);

      if (vDevs.length > 0 && !selectedVideoId) {
        setSelectedVideoId(vDevs[0].deviceId);
      }
      if (aDevs.length > 0 && !selectedAudioId) {
        setSelectedAudioId(aDevs[0].deviceId);
      }
    } catch (e) {
      console.warn('Could not enumerate devices:', e);
    }
  };

  // Run full initial check on mount
  const runFullCheck = async () => {
    await testCamera(selectedVideoId || undefined);
    await testMicrophone(selectedAudioId || undefined);
  };

  useEffect(() => {
    runFullCheck();

    return () => {
      stopAllMedia();
    };
  }, []);

  const handleProceed = () => {
    stopAllMedia();
    onProceed();
  };

  const isReadyToStart = (cameraState === 'connected' && micState === 'connected') || 
                        (allowAudioOnly && micState === 'connected');

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 animate-in fade-in zoom-in-95 duration-400">
      <div className="bg-white/95 backdrop-blur-2xl p-8 sm:p-10 rounded-[36px] shadow-2xl border border-purple-100/80 text-center relative overflow-hidden">
        {/* Subtle Top Accent */}
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#6839B6] via-[#E61F67] to-[#6839B6]" />

        {/* Shield Icon Header */}
        <div className="w-16 h-16 bg-gradient-to-tr from-purple-100 to-pink-50 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-inner border border-purple-200/50">
          <ShieldCheck className="w-8 h-8 text-[#6839B6]" />
        </div>

        <h2 className="text-3xl font-black text-slate-900 mb-2 tracking-tight">System & Device Check</h2>
        <p className="text-slate-600 text-sm font-medium mb-8 max-w-md mx-auto">
          Testing your camera and microphone to ensure a seamless, high-fidelity AI interview experience.
        </p>

        {/* Cards Grid */}
        <div className="grid gap-5 mb-8 text-left">
          
          {/* Camera Card */}
          <div className={`p-5 rounded-2xl border transition-all duration-300 ${
            cameraState === 'connected' 
              ? 'bg-emerald-50/60 border-emerald-200 shadow-sm' 
              : cameraState === 'error'
              ? 'bg-amber-50/60 border-amber-200'
              : 'bg-slate-50/80 border-slate-200'
          }`}>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold transition-all ${
                  cameraState === 'connected' 
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-200' 
                    : cameraState === 'error'
                    ? 'bg-amber-500 text-white'
                    : 'bg-purple-100 text-[#6839B6]'
                }`}>
                  {cameraState === 'connected' ? <Camera className="w-6 h-6" /> : <CameraOff className="w-6 h-6" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-base">Camera Feed</span>
                    {cameraState === 'connected' && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" /> Live
                      </span>
                    )}
                    {cameraState === 'checking' && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700 animate-pulse">
                        <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> Detecting...
                      </span>
                    )}
                    {cameraState === 'error' && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                        <AlertTriangle className="w-3 h-3 mr-1" /> Not Detected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium">
                    {cameraState === 'connected' 
                      ? 'Video signal active and verified.' 
                      : cameraState === 'checking'
                      ? 'Requesting camera stream...'
                      : 'Webcam feed required for video proctoring.'}
                  </p>
                </div>
              </div>

              {/* Action / Retest */}
              <button
                type="button"
                onClick={() => testCamera(selectedVideoId || undefined)}
                disabled={cameraState === 'checking'}
                className="px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shadow-sm flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${cameraState === 'checking' ? 'animate-spin' : ''}`} />
                {cameraState === 'connected' ? 'Retest' : 'Test Camera'}
              </button>
            </div>

            {/* Live Camera Preview Box */}
            {cameraState === 'connected' && (
              <div className="mt-4 pt-3 border-t border-emerald-100/80 flex flex-col sm:flex-row items-center gap-4">
                <div className="relative w-36 h-24 sm:w-44 sm:h-28 rounded-xl overflow-hidden bg-slate-900 border-2 border-emerald-400 shadow-md flex-shrink-0">
                  <video
                    ref={videoPreviewRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                    style={{ transform: 'scaleX(-1)' }}
                  />
                  <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 px-2 py-0.5 bg-black/60 backdrop-blur-sm rounded text-[9px] font-bold text-white uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping mr-0.5" />
                    Preview
                  </div>
                </div>
                
                <div className="flex-1 w-full text-xs text-slate-600">
                  <span className="font-semibold text-slate-800 block mb-1">Camera Verified Successfully</span>
                  <p className="text-slate-500 mb-2">You can see your real-time video stream. Check your lighting and angle before starting.</p>
                  
                  {videoDevices.length > 1 && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-500">Source:</span>
                      <select
                        value={selectedVideoId}
                        onChange={(e) => {
                          setSelectedVideoId(e.target.value);
                          testCamera(e.target.value);
                        }}
                        className="text-xs bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-700 font-medium"
                      >
                        {videoDevices.map((d, i) => (
                          <option key={d.deviceId || i} value={d.deviceId}>
                            {d.label || `Camera ${i + 1}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Camera Error Message */}
            {cameraState === 'error' && cameraError && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-600" />
                <div className="flex-1">
                  <span>{cameraError}</span>
                  {!allowAudioOnly && (
                    <button
                      onClick={() => setAllowAudioOnly(true)}
                      className="block mt-2 text-xs font-bold text-indigo-700 hover:text-indigo-900 underline"
                    >
                      Don't have a webcam? Enable Audio-Only Interview Mode
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Microphone Card */}
          <div className={`p-5 rounded-2xl border transition-all duration-300 ${
            micState === 'connected' 
              ? 'bg-emerald-50/60 border-emerald-200 shadow-sm' 
              : micState === 'error'
              ? 'bg-amber-50/60 border-amber-200'
              : 'bg-slate-50/80 border-slate-200'
          }`}>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold transition-all ${
                  micState === 'connected' 
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-200' 
                    : micState === 'error'
                    ? 'bg-amber-500 text-white'
                    : 'bg-purple-100 text-[#6839B6]'
                }`}>
                  {micState === 'connected' ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-base">Microphone</span>
                    {micState === 'connected' && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" /> Connected
                      </span>
                    )}
                    {micState === 'checking' && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700 animate-pulse">
                        <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> Detecting...
                      </span>
                    )}
                    {micState === 'error' && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                        <AlertTriangle className="w-3 h-3 mr-1" /> Not Detected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium">
                    {micState === 'connected' 
                      ? 'Microphone active and receiving audio.' 
                      : micState === 'checking'
                      ? 'Testing microphone connection...'
                      : 'Required to speak and answer interview questions.'}
                  </p>
                </div>
              </div>

              {/* Action / Retest */}
              <button
                type="button"
                onClick={() => testMicrophone(selectedAudioId || undefined)}
                disabled={micState === 'checking'}
                className="px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shadow-sm flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${micState === 'checking' ? 'animate-spin' : ''}`} />
                {micState === 'connected' ? 'Retest' : 'Test Mic'}
              </button>
            </div>

            {/* Live Audio Volume Level Meter */}
            {micState === 'connected' && (
              <div className="mt-4 pt-3 border-t border-emerald-100/80">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                    Speak now to test audio level:
                  </span>
                  <span className="text-[11px] font-mono text-emerald-700 font-bold">
                    {audioLevel > 5 ? 'Sound Detected' : 'Speak into mic...'}
                  </span>
                </div>
                
                {/* Visualizer bar */}
                <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden p-0.5 relative">
                  <div 
                    className="h-full rounded-full transition-all duration-75 bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500"
                    style={{ width: `${Math.max(5, audioLevel)}%` }}
                  />
                </div>

                {audioDevices.length > 1 && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-slate-600">
                    <span className="text-[11px] font-bold text-slate-500">Source:</span>
                    <select
                      value={selectedAudioId}
                      onChange={(e) => {
                        setSelectedAudioId(e.target.value);
                        testMicrophone(e.target.value);
                      }}
                      className="text-xs bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-700 font-medium"
                    >
                      {audioDevices.map((d, i) => (
                        <option key={d.deviceId || i} value={d.deviceId}>
                          {d.label || `Microphone ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Microphone Error Message */}
            {micState === 'error' && micError && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-600" />
                <span>{micError}</span>
              </div>
            )}
          </div>
        </div>

        {/* Audio Only Mode Notice if activated */}
        {allowAudioOnly && cameraState !== 'connected' && (
          <div className="mb-6 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl text-xs text-indigo-900 font-medium flex items-center gap-3">
            <Video className="w-5 h-5 text-indigo-600 flex-shrink-0" />
            <div className="text-left">
              <span className="font-bold block">Audio-Only Mode Enabled</span>
              <span>Camera check is bypassed. You can conduct the interview using voice only.</span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col gap-3">
          {isReadyToStart ? (
            <button
              onClick={handleProceed}
              className="w-full bg-gradient-to-r from-[#6839B6] to-[#E61F67] hover:opacity-95 text-white font-black py-4 sm:py-5 rounded-2xl text-base sm:text-lg uppercase tracking-wider shadow-xl shadow-purple-500/25 transition-all active:scale-[0.98] flex items-center justify-center gap-3 group"
            >
              Enter Interview Room 
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          ) : (
            <button
              onClick={runFullCheck}
              className="w-full bg-[#6839B6] hover:bg-[#582fa0] text-white font-black py-4 sm:py-5 rounded-2xl text-base sm:text-lg uppercase tracking-wider shadow-lg shadow-purple-500/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-5 h-5 animate-spin" />
              Allow & Test Devices
            </button>
          )}

          <div className="flex items-center justify-between px-2 pt-2">
            <button
              type="button"
              onClick={() => setShowTroubleshooting(!showTroubleshooting)}
              className="text-xs font-bold text-purple-700 hover:text-purple-900 flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Troubleshoot permissions
            </button>

            <button
              type="button"
              onClick={() => {
                stopAllMedia();
                onCancel();
              }}
              className="text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-wider"
            >
              Cancel Setup
            </button>
          </div>
        </div>

        {/* Troubleshooting Dropdown */}
        {showTroubleshooting && (
          <div className="mt-6 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left text-xs text-slate-600 space-y-2 animate-in fade-in duration-200">
            <p className="font-bold text-slate-800">How to fix Camera & Mic permissions:</p>
            <ol className="list-decimal list-inside space-y-1.5 text-slate-600">
              <li>Look at your browser's address bar (at the top left next to the URL).</li>
              <li>Click the <strong>Lock 🔒 or Sliders / Camera 📷</strong> icon.</li>
              <li>Ensure <strong>Camera</strong> and <strong>Microphone</strong> permissions are toggled to <strong>"Allow"</strong>.</li>
              <li>If you're using Windows, check <strong>Windows Settings → Privacy & Security → Camera & Microphone</strong> to ensure apps are allowed access.</li>
              <li>Close any other software currently using your webcam (Zoom, Google Meet, Teams).</li>
              <li>Click <strong>"Test Camera"</strong> or <strong>"Test Mic"</strong> above.</li>
            </ol>
          </div>
        )}
      </div>
    </div>
  );
};
