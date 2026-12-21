import { useState } from 'react';
import { parseResume } from './services/resumeParser';
import { generateQuestions } from './services/aiService';
import { InterviewRoom } from './components/InterviewRoom';
import { FeedbackPage } from './components/FeedbackPage';
import { CustomSetup } from './components/CustomSetup';
import { SystemCheck } from './components/SystemCheck';
import type { InterviewSession, FeedbackData, CustomInterviewSettings } from './types';
import { FileUp, UserRound, Code2, Zap, ArrowRight, Settings2, CheckCircle, AlertCircle, ShieldCheck } from 'lucide-react';

type AppState = 'landing' | 'selecting' | 'custom-setup' | 'permissions' | 'processing' | 'interview' | 'feedback';

function App() {
  const [state, setState] = useState<AppState>('landing');
  const [showUpload, setShowUpload] = useState(false);
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [feedback, setFeedback] = useState<FeedbackData | null>(null);
  const [proctoring, setProctoring] = useState({ flaggedForCheating: false });
  const [error, setError] = useState<string | null>(null);
  const [tempResumeText, setTempResumeText] = useState<string>('');
  const [pendingMode, setPendingMode] = useState<'technical' | 'hr' | null>(null);
  const [customSettings, setCustomSettings] = useState<CustomInterviewSettings | null>(null);

  const confirmPermissionsAndStart = () => {
    if (pendingMode) {
      startInterviewProcess(pendingMode);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setState('processing');
    setError(null);

    try {
      const parsed = await parseResume(file);
      setTempResumeText(parsed.text);
      setState('selecting');
    } catch (err: any) {
      console.error('Upload Process Error:', err);
      setError(err.message || 'An error occurred during resume processing');
      setState('landing');
    }
  };

  const startInterview = (mode: 'technical' | 'hr') => {
    setPendingMode(mode);
    setCustomSettings(null); // Clear custom settings for standard track
    setState('permissions');
  };

  const startCustomSetup = () => {
    setState('custom-setup');
  };

  const handleCustomStart = (settings: CustomInterviewSettings) => {
    setCustomSettings(settings);
    if (settings.resumeText) {
      setTempResumeText(settings.resumeText);
    }
    setPendingMode(settings.type === 'mixed' ? 'technical' : settings.type);
    setState('permissions');
  };

  const startInterviewProcess = async (mode: 'technical' | 'hr') => {
    setState('processing');
    try {
      // Pass customSettings if available
      const questions = await generateQuestions(tempResumeText, mode, customSettings || undefined);
      setSession({
        mode,
        questions,
        transcript: [], // Initialize empty transcript
        resumeText: tempResumeText,
      });
      setState('interview');
    } catch (err: any) {
      console.error('Start Interview Error:', err);
      setError(err.message || 'Failed to generate interview questions');
      setState('selecting');
    }
  };

  const handleFinish = (feedbackData: FeedbackData, report: any) => {
    setFeedback(feedbackData);
    setProctoring(report);
    setState('feedback');
  };

  const reset = () => {
    setState('landing');
    setShowUpload(false);
    setSession(null);
    setFeedback(null);
    setError(null);
    setTempResumeText('');
    setCustomSettings(null);
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-text)] font-sans selection:bg-[#7c3aed]/20 selection:text-[#7c3aed]">
      {/* Premium Header */}
      {state !== 'interview' && (
        <nav className="border-b border-purple-100 bg-white/80 backdrop-blur-xl sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
            <div className="flex items-center gap-3 cursor-pointer group" onClick={reset}>
              <div className="w-10 h-10 bg-gradient-to-br from-[#6839B6] to-[#E61F67] rounded-xl flex items-center justify-center font-bold italic text-white shadow-lg shadow-purple-200 group-hover:scale-105 transition-transform">
                AI
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-xl tracking-tight text-[#4a2b8f] leading-none">Remasto<span className="text-[#dd206f]">Prep</span></span>
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest mt-1">Interview Simulator</span>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-8">
              <a href="#" className="text-sm font-medium text-gray-600 hover:text-[#4a2b8f] transition-colors">Interviews</a>
              <a href="#" className="text-sm font-medium text-gray-600 hover:text-[#4a2b8f] transition-colors">Resume</a>
              <a href="#" className="text-sm font-medium text-gray-600 hover:text-[#4a2b8f] transition-colors">Pricing</a>

              <div className="flex items-center gap-3 pl-6 border-l border-purple-100">
                <button
                  className="px-5 py-2.5 text-[#4a2b8f] font-bold text-sm hover:bg-purple-50 rounded-lg transition-colors"
                >
                  Log In
                </button>
                <button
                  className="px-5 py-2.5 btn-gradient rounded-lg text-sm font-bold shadow-md hover:shadow-lg transition-all"
                >
                  Start Practice
                </button>
              </div>
            </div>
          </div>
        </nav>
      )}

      <main className="relative pt-12 pb-24">
        {state === 'landing' && (
          <div className="relative overflow-hidden min-h-[90vh] -mt-12 flex items-center">
            {/* Background Video */}
            <div className="absolute inset-0 z-0">
              <video autoPlay muted loop playsInline className="w-full h-full object-cover">
                <source src="/hero-video.mp4" type="video/mp4" />
              </video>
              <div className="absolute inset-0 bg-gradient-to-r from-white/40 via-transparent to-transparent" />
            </div>

            <div className="max-w-7xl mx-auto px-6 relative z-10 w-full">
              <div className="grid lg:grid-cols-2 gap-16 items-center">
                <div className="animate-in fade-in slide-in-from-left-8 duration-1000">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-50 text-[#4a2b8f] border border-purple-100 rounded-full text-xs font-bold uppercase tracking-wider mb-6">
                    <Zap className="w-3 h-3 fill-[#dd206f] text-[#dd206f]" /> AI-Powered Mock Interviews
                  </div>
                  <h1 className="text-5xl md:text-7xl font-bold mb-6 tracking-tight leading-[1.1] text-[#4a2b8f]">
                    Test Face Your Interviews <br />
                    With <span className="text-gradient">Remasto Confidence</span>
                  </h1>
                  <p className="text-lg text-gray-600 font-medium leading-relaxed max-w-xl mb-10">
                    Master your interview skills with unlimited free practice. Access 20K+ roles across 200+ companies and get tailored recommendations.
                  </p>

                  {!showUpload && (
                    <div className="flex flex-col sm:flex-row gap-4">
                      <button
                        onClick={() => setShowUpload(true)}
                        className="btn-gradient px-8 py-4 rounded-lg font-bold text-lg transition-all"
                      >
                        Start Practice
                      </button>
                      <button className="px-8 py-4 rounded-lg font-bold text-[#4a2b8f] border border-[#4a2b8f] hover:bg-purple-50 transition-all">
                        View Sample Analytics
                      </button>
                    </div>
                  )}

                  <div className="mt-12 flex flex-col gap-3">
                    <div className="flex items-center gap-3 text-gray-600 font-medium">
                      <CheckCircle className="w-5 h-5 text-emerald-500" />
                      <span>No Data Storage. 100% Client-Side.</span>
                    </div>
                    <div className="flex items-center gap-3 text-gray-600 font-medium">
                      <CheckCircle className="w-5 h-5 text-emerald-500" />
                      <span>Tailored Questions. No Generic Prompts.</span>
                    </div>
                  </div>
                </div>

                {showUpload && (
                  <div className="bg-white border border-purple-100 p-8 rounded-[32px] shadow-2xl shadow-purple-500/10 relative animate-in fade-in slide-in-from-right-8 duration-1000">

                    <div className="mb-8">
                      <h2 className="text-2xl font-bold mb-2 text-[#4a2b8f] tracking-tight">Ready to begin?</h2>
                      <p className="text-gray-500 font-medium text-sm">Upload your resume to personalize the session.</p>
                    </div>

                    <label className="flex flex-col items-center justify-center w-full h-[300px] border-2 border-dashed border-purple-200 rounded-[24px] cursor-pointer hover:border-[#dd206f] hover:bg-purple-50/30 transition-all group/label overflow-hidden relative bg-slate-50">

                      <div className="flex flex-col items-center justify-center pt-5 pb-6 relative z-10 text-center px-10">
                        <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-md shadow-purple-100 group-hover/label:scale-110 transition-transform duration-300">
                          <FileUp className="w-8 h-8 text-[#dd206f]" />
                        </div>
                        <p className="mb-2 text-lg font-bold text-[#4a2b8f]">
                          Drop your Resume
                        </p>
                        <p className="text-sm text-gray-400 font-medium">PDF or DOCX (Max 10MB)</p>
                      </div>
                      <input type="file" className="hidden" accept=".pdf,.doc,.docx" onChange={handleFileUpload} />
                    </label>

                    {error && (
                      <div className="mt-6 p-4 bg-red-50 border border-red-100 text-red-600 text-sm font-bold rounded-xl flex items-center gap-3">
                        <AlertCircle className="w-4 h-4" />
                        {error}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {state === 'selecting' && (
          <div className="max-w-5xl mx-auto px-6 animate-in fade-in zoom-in-95 duration-500">
            <div className="text-center mb-16">
              <h2 className="text-5xl font-black text-slate-950 mb-4 tracking-tight">Choose Interview Track</h2>
              <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Select your specialized panel for this session</p>
            </div>

            {error && (
              <div className="mb-8 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-bold rounded-2xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600" />
                  <span>{error}</span>
                </div>
                <button
                  onClick={() => setError(null)}
                  className="text-xs text-red-500 hover:text-red-800 underline uppercase tracking-wider"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-8 mb-12">
              {/* Technical Track */}
              <button
                onClick={() => startInterview('technical')}
                className="group bg-white border border-purple-100 p-8 rounded-[32px] text-left hover:border-[#dd206f] hover:shadow-xl hover:shadow-purple-500/10 transition-all active:scale-[0.99] relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-8 text-purple-50 opacity-50 group-hover:opacity-100 transition-opacity">
                  <Code2 className="w-32 h-32" />
                </div>
                <div className="w-14 h-14 bg-purple-100 rounded-xl flex items-center justify-center mb-6 text-[#4a2b8f] group-hover:bg-[#4a2b8f] group-hover:text-white transition-colors">
                  <Code2 className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-bold mb-3 text-[#1f2937]">Technical Track</h3>
                <p className="text-gray-500 font-medium mb-8 leading-relaxed">
                  Engineering excellence assessment. 3-member panel including Lead, Lead Reviewer, and Problem Solver.
                </p>
                <div className="flex items-center gap-2 text-[#dd206f] font-bold text-sm group-hover:gap-3 transition-all">
                  Start Technical <ArrowRight className="w-4 h-4" />
                </div>
              </button>

              <button
                onClick={() => startInterview('hr')}
                className="group bg-white border border-purple-100 p-8 rounded-[32px] text-left hover:border-[#dd206f] hover:shadow-xl hover:shadow-purple-500/10 transition-all active:scale-[0.99] relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-8 text-purple-50 opacity-50 group-hover:opacity-100 transition-opacity">
                  <UserRound className="w-32 h-32" />
                </div>
                <div className="w-14 h-14 bg-pink-100 rounded-xl flex items-center justify-center mb-6 text-[#dd206f] group-hover:bg-[#dd206f] group-hover:text-white transition-colors">
                  <UserRound className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-bold mb-3 text-[#1f2937]">Behavioral Track</h3>
                <p className="text-gray-500 font-medium mb-8 leading-relaxed">
                  Culture and leadership assessment. 2-member senior recruitment panel focused on soft skills.
                </p>
                <div className="flex items-center gap-2 text-[#dd206f] font-bold text-sm group-hover:gap-3 transition-all">
                  Start HR <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            </div>

            {/* New Custom Interview Option */}
            <div className="flex justify-center">
              <button
                onClick={startCustomSetup}
                className="group flex items-center gap-4 bg-slate-950 hover:bg-black text-white px-8 py-5 rounded-[24px] font-black text-lg uppercase tracking-wide transition-all shadow-xl hover:scale-[1.02] active:scale-95"
              >
                <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center group-hover:bg-slate-700 transition-colors">
                  <Settings2 className="w-5 h-5 text-white" />
                </div>
                <div className="text-left">
                  <span className="block leading-none mb-1">Custom Simulation</span>
                  <span className="text-[10px] text-slate-400 font-bold tracking-widest block">Configure Role, Company & Difficulty</span>
                </div>
                <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        )}

        {state === 'custom-setup' && (
          <CustomSetup
            onStart={handleCustomStart}
            onBack={() => setState('selecting')}
          />
        )}

        {state === 'permissions' && (
          <SystemCheck
            onProceed={confirmPermissionsAndStart}
            onCancel={() => setState('selecting')}
          />
        )}

        {state === 'processing' && (
          <div className="max-w-4xl mx-auto px-6 flex flex-col items-center justify-center h-[60vh]">
            <div className="relative mb-10">
              <div className="absolute inset-0 bg-blue-500 blur-3xl opacity-20 animate-pulse" />
              <div className="w-24 h-24 border-8 border-slate-100 border-t-blue-600 rounded-full animate-spin relative z-10" />
            </div>
            <h2 className="text-4xl font-black text-slate-950 mb-3 tracking-tight">Prepping the Room</h2>
            <p className="text-lg text-slate-500 font-bold uppercase tracking-widest text-[10px]">Analyzing your experience...</p>
          </div>
        )}

        {state === 'interview' && session && (
          <InterviewRoom
            mode={session.mode}
            questions={session.questions}
            onFinish={handleFinish}
            onExit={reset}
            resumeText={session.resumeText}
          />
        )}

        {state === 'feedback' && feedback && session && (
          <FeedbackPage
            feedback={feedback}
            mode={session.mode}
            onReset={reset}
            proctoringReport={proctoring}
          />
        )}
      </main>

      <footer className="py-12 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest leading-loose text-center md:text-left">
            © 2026 AI InterviewPro PANEL SIMULATOR. <br />
            NO COOKIES. NO TRACKING. NO SIGNUP.
          </p>
          <div className="flex gap-4">
            <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center border border-slate-200">
              <ShieldCheck className="w-4 h-4 text-slate-400" />
            </div>
            <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center border border-slate-200">
              <Zap className="w-4 h-4 text-slate-400" />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
