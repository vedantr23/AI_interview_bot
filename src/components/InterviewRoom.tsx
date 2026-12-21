import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { UserCamera } from './UserCamera';
import { useSpeech } from '../hooks/useSpeech';
import type { Interviewer, Question } from '../types';
import { generateFeedback } from '../services/aiService';
import { ShieldAlert, Lock, LogOut, Volume2, AlertCircle, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ACKNOWLEDGEMENTS = [
    "I see.",
    "That makes sense.",
    "Interesting point.",
    "Understood.",
    "Okay, let's move on.",
    "Thank you for sharing that.",
    "Great.",
    "Noted."
];

interface InterviewRoomProps {
    mode: 'technical' | 'hr';
    questions: Question[];
    onFinish: (feedback: any, report: { flaggedForCheating: boolean }) => void;
    onExit: () => void;
    resumeText?: string;
}

export const InterviewRoom = ({ mode, questions, onFinish, onExit, resumeText }: InterviewRoomProps) => {
    const [currentIdx, setCurrentIdx] = useState(0);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [hasCheated, setHasCheated] = useState(false);
    const [showExitConfirm, setShowExitConfirm] = useState(false);
    const { speak, listen, isSpeaking, isListening, transcript, stopSpeaking } = useSpeech();
    const [showWarning, setShowWarning] = useState(true);
    const flowStarted = useRef(false);
    const isMounted = useRef(true);

    useEffect(() => {
        isMounted.current = true;
        return () => {
            isMounted.current = false;
            stopSpeaking();
        };
    }, [stopSpeaking]);

    // Proctoring States
    const [showLookAtCameraWarning, setShowLookAtCameraWarning] = useState(false);
    const [faceDetectedState] = useState(true); // Simulated

    // For full transcript recording
    const transcriptRef = useRef<{ question: string; answer: string }[]>([]);
    const [showCompletion, setShowCompletion] = useState(false);

    const interviewers = useMemo(() => (mode === 'technical' ? [
        {
            id: '1', name: 'James', role: 'Lead Engineer', description: '', avatar: '', gender: 'male', image: '/avatars/panel-full.jpg', objectPosition: '0% 50%',
            voiceConfig: { pitch: 0.95, rate: 1.0, voiceName: 'Google US English Male' }
        },
        {
            id: '2', name: 'Angelina', role: 'Senior Architect', description: '', avatar: '', gender: 'female', image: '/avatars/panel-full.jpg', objectPosition: '50% 50%',
            voiceConfig: { pitch: 1.1, rate: 1.05, voiceName: 'Google US English Female' }
        },
        {
            id: '3', name: 'Chen', role: 'Problem Solver', description: '', avatar: '', gender: 'male', image: '/avatars/panel-full.jpg', objectPosition: '100% 50%',
            voiceConfig: { pitch: 1.0, rate: 1.0, voiceName: 'Microsoft David' }
        },
    ] : [
        {
            id: '1', name: 'David', role: 'Director', description: '', avatar: '', gender: 'male', image: '/avatars/single-recruiter.png',
            voiceConfig: { pitch: 0.9, rate: 0.95, voiceName: 'Google US English Male' }
        },
        {
            id: '2', name: 'Vedant Raut', role: 'Principal Recruiter', description: '', avatar: '', gender: 'male', image: '/avatars/panel-full.jpg', // Placeholder image
            voiceConfig: { pitch: 1.0, rate: 1.0, voiceName: 'Microsoft David' }
        },
    ]) as (Interviewer & { image: string; objectPosition?: string; gender: 'male' | 'female' })[], [mode]);

    const [feedbackData, setFeedbackData] = useState<any>(null);

    const finishInterview = useCallback(async () => {
        setIsAnalyzing(true);
        setShowExitConfirm(false);
        const sessionData = transcriptRef.current;
        setShowCompletion(true);

        const feedback = await generateFeedback({
            sessionData,
            proctoringReport: {
                flaggedForCheating: hasCheated,
                vulnerabilities: hasCheated ? ['Exited Fullscreen/Switched Tabs during session'] : []
            },
            resumeText
        });

        setFeedbackData(feedback);
        setIsAnalyzing(false);
    }, [hasCheated, resumeText]);

    const runAutoFlow = useCallback(async (idx: number) => {
        if (!isMounted.current) return;

        if (idx >= questions.length || idx >= 10) {
            finishInterview();
            return;
        }

        const q = questions[idx];
        const interviewer = interviewers.find((i: any) => i.id === q.interviewerId) || interviewers[0];

        // 1. Pause for realistic thinking time
        const delay = idx > 3 ? Math.random() * 800 + 800 : Math.random() * 400 + 400;
        await new Promise(r => setTimeout(r, delay));
        if (!isMounted.current) return;

        // 2. Recruiter Asks Question
        try {
            await speak(q.question, interviewer.voiceConfig);
        } catch (e) { console.error("Speech error", e); }

        if (!isMounted.current) return;

        // 2a. Short natural delay before listening
        await new Promise(r => setTimeout(r, 600));
        if (!isMounted.current) return;

        // 3. Automatically Listen to User (Smart Silence Logic)
        try {
            // Listen with 60s initial timeout (thinking time), 4s post-speech silence (natural pause)
            const userTranscript = await listen(60000, 4000);
            if (!isMounted.current) return;

            transcriptRef.current.push({
                question: q.question,
                answer: userTranscript || 'No verbal response detected.'
            });

            if (!userTranscript.trim()) throw new Error('Empty speech/Timeout');

            // 3b. Conversational Bridge / Acknowledgement
            const ack = ACKNOWLEDGEMENTS[Math.floor(Math.random() * ACKNOWLEDGEMENTS.length)];
            await speak(ack, interviewer.voiceConfig);
            if (!isMounted.current) return;

            await new Promise(r => setTimeout(r, 500));
            if (!isMounted.current) return;

        } catch (err: any) {
            if (!isMounted.current) return;
            console.warn('No speech detected or error:', err);

            // Record the "No Answer" event
            transcriptRef.current.push({
                question: q.question,
                answer: 'No answer provided / Silence detected.'
            });

            // 4a. Interviewer Acknowledges Silence
            await speak("Okay, let's move on.", interviewer.voiceConfig);
            if (!isMounted.current) return;
            await new Promise(r => setTimeout(r, 800));
            if (!isMounted.current) return;
        }

        // 4. Move to next question automatically
        setCurrentIdx(idx + 1);
        setTimeout(() => runAutoFlow(idx + 1), 500);

    }, [questions, interviewers, speak, listen, finishInterview]);

    // --- Proctoring Logic ---
    useEffect(() => {
        // Random warnings "Look at camera"
        const interval = setInterval(() => {
            if (Math.random() > 0.7 && !showWarning && !showCompletion) {
                setShowLookAtCameraWarning(true);
                setTimeout(() => setShowLookAtCameraWarning(false), 4000);
            }
        }, 45000); // Check every 45s

        return () => clearInterval(interval);
    }, [showWarning, showCompletion]);

    useEffect(() => {
        const handleFullscreenChange = () => {
            if (!document.fullscreenElement && !showWarning) {
                setHasCheated(true);
            }
        };
        const handleVisibilityChange = () => {
            if (document.hidden && !showWarning) {
                setHasCheated(true);
            }
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            stopSpeaking();
        };
    }, [showWarning, stopSpeaking]);

    useEffect(() => {
        if (!showWarning && !flowStarted.current) {
            flowStarted.current = true;
            runAutoFlow(0);
        }
    }, [showWarning, runAutoFlow]);

    const enterInterview = async () => {
        try {
            if (document.documentElement.requestFullscreen) {
                await document.documentElement.requestFullscreen();
            }
        } catch (err) { console.error(err); }
        setShowWarning(false);
    };

    if (showWarning) {
        return (
            <div className="fixed inset-0 bg-[#020617] flex items-center justify-center z-[100] p-6 overflow-hidden">
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_white_1px,_transparent_1px)] bg-[length:24px_24px]" />
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-white/90 backdrop-blur-xl p-12 md:p-14 rounded-[48px] max-w-xl w-full text-center shadow-2xl relative border border-white/60"
                >
                    <div className="w-20 h-20 bg-red-50 rounded-[32px] flex items-center justify-center mx-auto mb-8">
                        <ShieldAlert className="w-10 h-10 text-red-600" />
                    </div>
                    <h2 className="text-4xl font-black mb-6 text-[#1C1917] tracking-tight">AI Executive Panel</h2>
                    <p className="text-[#44403C] font-medium mb-10 leading-relaxed text-lg">
                        You are entering a <strong>Hands-Free</strong> simulation. The panel will begin immediately. Please maintain focus and speak clearly.
                    </p>
                    <button
                        onClick={enterInterview}
                        className="w-full bg-red-600 hover:bg-red-700 text-white font-black py-6 rounded-[32px] text-lg uppercase tracking-widest shadow-2xl shadow-red-200 transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-3"
                    >
                        I Accept & Enter <span className="opacity-50">→</span>
                    </button>
                    <div className="mt-8 flex items-center justify-center gap-2 text-xs font-bold text-stone-400 uppercase tracking-widest">
                        <Lock className="w-3 h-3" /> Secure Proctoring Active
                    </div>
                </motion.div>
            </div>
        );
    }

    if (isAnalyzing && showCompletion === false) {
        return (
            <div className="fixed inset-0 bg-[#f5f3ff] flex flex-col items-center justify-center z-[100]">
                <motion.div
                    animate={{
                        scale: [1, 1.2, 1],
                        opacity: [0.5, 1, 0.5]
                    }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="w-20 h-20 bg-[#7c3aed] rounded-3xl mb-12 shadow-2xl shadow-purple-500/30"
                />
                <h2 className="text-4xl font-black text-[#1e1b4b] mb-3 tracking-tighter">Compiling Assessment</h2>
                <p className="text-[#4c1d95] font-bold uppercase tracking-[0.3em] text-[10px]">Processing full interview transcript...</p>
            </div>
        );
    }

    const currentQuestion = questions[currentIdx];
    const activeInterviewer = interviewers.find((i: any) => i.id === currentQuestion?.interviewerId) || interviewers[0];

    return (
        <div className="fixed inset-0 bg-slate-50 overflow-hidden font-sans">

            {/* 1. MAIN STAGE - Interviewer Full Screen */}
            <div className="absolute inset-0 z-0">
                <AnimatePresence mode='wait'>
                    <motion.div
                        key={activeInterviewer.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.8 }}
                        className="w-full h-full relative"
                    >
                        <motion.img
                            src={activeInterviewer.image}
                            alt="Interviewer"
                            animate={isSpeaking ? {
                                scale: [1, 1.005, 1],
                                filter: ['brightness(1)', 'brightness(1.02)', 'brightness(1)']
                            } : {
                                scale: 1,
                                filter: 'brightness(1)'
                            }}
                            transition={{ duration: 0.2, repeat: Infinity }}
                            className="w-full h-full object-cover"
                            style={{ objectPosition: activeInterviewer.objectPosition || 'center' }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-50 via-transparent to-slate-900/10" />
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* 2. TOP RIGHT - User Camera (Smaller, Fixed) */}
            <div className="absolute top-6 right-6 z-50 flex flex-col items-end gap-3">
                <div className="relative w-72 h-48 rounded-2xl overflow-hidden shadow-2xl border-4 border-white group bg-gray-900">
                    {/* Face Detection Status Tick */}
                    <div className="absolute top-3 left-3 z-20 bg-black/40 backdrop-blur-md rounded-full p-1">
                        {faceDetectedState ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                        ) : (
                            <XCircle className="w-5 h-5 text-red-500" />
                        )}
                    </div>

                    <UserCamera className="w-full h-full object-cover" />

                    {/* Active Listening Indicator */}
                    {isListening && (
                        <div className="absolute bottom-3 right-3 px-2 py-1 bg-red-600 rounded-md flex items-center gap-1.5 shadow-lg animate-pulse">
                            <div className="w-1.5 h-1.5 bg-white rounded-full" />
                            <span className="text-[10px] font-black text-white uppercase tracking-wider">REC</span>
                        </div>
                    )}
                </div>

                {/* Warning Popup */}
                <AnimatePresence>
                    {showLookAtCameraWarning && (
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            className="bg-yellow-400 text-slate-900 px-4 py-3 rounded-xl font-bold text-xs flex items-center gap-2 shadow-xl"
                        >
                            <AlertTriangle className="w-4 h-4" />
                            Look straight into the camera
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* 3. BOTTOM LEFT - Active Interviewer Info & Question */}
            <div className="absolute bottom-12 left-12 max-w-4xl z-30">
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="flex flex-col gap-4"
                >
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-lg shadow-purple-100">
                            <Volume2 className={`w-6 h-6 text-[#4a2b8f] ${isSpeaking ? 'animate-pulse' : ''}`} />
                        </div>
                        <div>
                            <h2 className="text-3xl font-black text-[#4a2b8f] tracking-tight leading-none mb-1">{activeInterviewer.name}</h2>
                            <p className="text-[#dd206f] font-bold uppercase tracking-widest text-xs">{activeInterviewer.role}</p>
                        </div>
                    </div>

                    <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl border border-white/60 shadow-xl shadow-purple-500/5">
                        <p className="text-2xl md:text-3xl font-medium text-gray-800 leading-snug">
                            "{currentQuestion?.question}"
                        </p>
                    </div>
                </motion.div>
            </div>

            {/* 4. BOTTOM CENTER/RIGHT - User Transcript Overlay */}
            <div className="absolute bottom-12 right-12 left-auto max-w-xl z-30 flex flex-col items-end pointer-events-none">
                <AnimatePresence>
                    {transcript && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl border border-white/60 text-right shadow-xl shadow-purple-500/5"
                        >
                            <span className="text-[10px] font-black text-[#dd206f] uppercase tracking-widest mb-2 block">You are saying...</span>
                            <p className="text-xl font-medium text-gray-700 leading-relaxed">
                                {transcript}
                            </p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <div className="absolute top-6 left-6 z-50 flex items-center gap-4">
                <button
                    onClick={() => setShowExitConfirm(true)}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/80 hover:bg-white border border-purple-50 backdrop-blur-md text-[#4a2b8f] transition-all active:scale-95 group shadow-sm"
                >
                    <LogOut className="w-4 h-4 text-[#dd206f]" />
                    <span className="text-xs font-bold uppercase tracking-wider">End Session</span>
                </button>
                <div className="px-4 py-2 bg-white/80 backdrop-blur-md rounded-full border border-purple-50 text-[#4a2b8f] text-[10px] font-black uppercase tracking-widest shadow-sm">
                    Q{currentIdx + 1}/{questions.length} • {mode === 'technical' ? 'Technical' : 'HR'} Round
                </div>
            </div>

            {/* Exit Confirmation Modal */}
            <AnimatePresence>
                {showExitConfirm && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-[#020617]/80 backdrop-blur-md"
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white p-8 sm:p-12 rounded-[40px] max-w-lg w-full text-center shadow-3xl border border-slate-100"
                        >
                            <div className="w-16 h-16 bg-purple-50 rounded-2xl flex items-center justify-center mx-auto mb-6 text-[#6839B6]">
                                <AlertCircle className="w-8 h-8" />
                            </div>
                            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2 tracking-tight">End Interview Session?</h3>
                            <p className="text-slate-600 text-sm font-medium mb-8 leading-relaxed">
                                You can finish now to generate your full AI performance report with the questions answered so far, or discard the session.
                            </p>
                            <div className="flex flex-col gap-3">
                                <button
                                    onClick={() => {
                                        setShowExitConfirm(false);
                                        finishInterview();
                                    }}
                                    className="w-full bg-gradient-to-r from-[#6839B6] to-[#E61F67] hover:opacity-95 text-white font-black py-4 rounded-2xl transition-all text-xs uppercase tracking-wider shadow-lg shadow-purple-500/20 active:scale-98"
                                >
                                    Finish & View Analytics Dashboard
                                </button>
                                <button
                                    onClick={() => setShowExitConfirm(false)}
                                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-3.5 rounded-2xl transition-all text-xs uppercase tracking-wider"
                                >
                                    Continue Interview
                                </button>
                                <button
                                    onClick={onExit}
                                    className="text-xs font-bold text-red-500 hover:text-red-700 py-2 uppercase tracking-wider transition-colors"
                                >
                                    Discard Session & Return Home
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Success Completion Modal */}
            <AnimatePresence>
                {showCompletion && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-[#0C0A09]/90 backdrop-blur-xl"
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            className="glass p-16 rounded-[64px] max-w-2xl w-full text-center shadow-3xl relative overflow-hidden border border-white/20"
                            layout
                        >
                            <div className="absolute inset-0 bg-gradient-to-br from-purple-50/50 to-violet-50/50" />
                            <div className="relative z-10">
                                {isAnalyzing ? (
                                    <div className="flex flex-col items-center">
                                        <div className="w-24 h-24 border-8 border-purple-100 border-t-[#7c3aed] rounded-full animate-spin mb-10" />
                                        <h3 className="text-4xl font-black text-[#1e1b4b] mb-4 tracking-tight">Generating Report</h3>
                                        <p className="text-lg text-[#4c1d95] font-bold uppercase tracking-widest animate-pulse">Analyzing Session Data...</p>
                                    </div>
                                ) : (
                                    <>
                                        <div className="w-24 h-24 bg-[#7c3aed] rounded-[32px] flex items-center justify-center mx-auto mb-10 shadow-lg shadow-purple-500/20 animate-in zoom-in spin-in-3 duration-700">
                                            <CheckCircle2 className="w-12 h-12 text-white fill-current" />
                                        </div>
                                        <h3 className="text-5xl font-black text-[#1e1b4b] mb-6 tracking-tight leading-none">Interview Complete</h3>
                                        <p className="text-xl text-[#4c1d95] font-medium mb-12 leading-relaxed max-w-md mx-auto">
                                            Our AI Panel has successfully recorded and analyzed your performance. Your detailed report is ready.
                                        </p>
                                        <button
                                            onClick={() => onFinish(feedbackData, { flaggedForCheating: hasCheated })}
                                            className="w-full bg-[#4c1d95] hover:bg-[#5b21b6] text-white font-black py-6 rounded-[32px] text-lg uppercase tracking-widest shadow-2xl transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-3"
                                        >
                                            View Elite Performance Report <span className="opacity-50">→</span>
                                        </button>
                                    </>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
