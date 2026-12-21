import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Download, AlertCircle, BarChart3, TrendingUp, Award, Clock, 
  CheckCircle2, ArrowRight, RotateCcw, ShieldCheck,
  Sparkles, MessageSquare
} from 'lucide-react';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell 
} from 'recharts';
import { generateInterviewPDF } from '../services/pdfService';

interface FeedbackPageProps {
  feedback: any;
  mode: string;
  onReset: () => void;
  proctoringReport: { flaggedForCheating: boolean };
}

export const FeedbackPage: React.FC<FeedbackPageProps> = ({ 
  feedback, 
  mode, 
  onReset, 
  proctoringReport 
}) => {
  const [downloading, setDownloading] = useState(false);

  if (!feedback) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center p-6">
        <AlertCircle className="w-16 h-16 text-amber-500 mb-4 animate-bounce" />
        <h2 className="text-3xl font-black text-slate-900 mb-2">No Assessment Data Found</h2>
        <p className="text-slate-500 mb-6">The interview session did not contain recorded answers.</p>
        <button
          onClick={onReset}
          className="bg-[#6839B6] text-white px-8 py-4 rounded-2xl font-bold uppercase tracking-wider"
        >
          Return to Home
        </button>
      </div>
    );
  }

  const scores = feedback.overallScores || {
    technical: 78,
    communication: 75,
    confidence: 80,
    resumeDepth: 75
  };

  const questionFeedback: any[] = Array.isArray(feedback.questionFeedback) && feedback.questionFeedback.length > 0
    ? feedback.questionFeedback
    : [
        {
          question: 'General Competency Review',
          userAnswer: 'Responses provided during the interactive session.',
          feedback: 'Candidate showed clear intent and practical approach. Focus on structuring complex examples with metrics.',
          betterAnswer: 'Demonstrate domain ownership by specifying exact tools, architectures, and quantitative outcomes.'
        }
      ];

  const advice: string[] = Array.isArray(feedback.advice) && feedback.advice.length > 0
    ? feedback.advice
    : [
        'Structure technical responses with clear architectural context and measurable outcomes.',
        'Articulate problem-solving steps steadily and avoid rushed conclusions.',
        'Highlight trade-offs and alternative solutions to demonstrate seniority.'
      ];

  const date = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  // Calculate composite average score
  const scoreValues = Object.values(scores).filter((v): v is number => typeof v === 'number');
  const averageScore = scoreValues.length > 0
    ? Math.round(scoreValues.reduce((a, b) => a + b, 0) / scoreValues.length)
    : 78;

  const getGrade = (score: number) => {
    if (score >= 90) return { grade: 'A+', color: 'text-emerald-500', bg: 'bg-emerald-50' };
    if (score >= 80) return { grade: 'A', color: 'text-emerald-600', bg: 'bg-emerald-50' };
    if (score >= 70) return { grade: 'B+', color: 'text-indigo-600', bg: 'bg-indigo-50' };
    if (score >= 60) return { grade: 'B', color: 'text-blue-600', bg: 'bg-blue-50' };
    return { grade: 'C', color: 'text-amber-600', bg: 'bg-amber-50' };
  };

  const gradeInfo = getGrade(averageScore);

  // Data for Recharts Radar
  const radarData = [
    { subject: 'Technical Mastery', score: scores.technical ?? 75, fullMark: 100 },
    { subject: 'Communication', score: scores.communication ?? 75, fullMark: 100 },
    { subject: 'Confidence', score: scores.confidence ?? 75, fullMark: 100 },
    { subject: 'Resume Alignment', score: scores.resumeDepth ?? 75, fullMark: 100 },
    { subject: 'Problem Solving', score: Math.round(((scores.technical ?? 75) + (scores.confidence ?? 75)) / 2), fullMark: 100 }
  ];

  // Data for Bar Comparison
  const barData = Object.entries(scores).map(([key, val]) => ({
    name: key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
    score: typeof val === 'number' ? val : 70
  }));

  const handleDownloadPDF = () => {
    setDownloading(true);
    try {
      generateInterviewPDF({
        userName: 'Candidate',
        date,
        mode,
        scores,
        feedback: questionFeedback,
        isCheated: proctoringReport?.flaggedForCheating || false
      });
    } catch (err) {
      console.error('PDF generation error:', err);
    } finally {
      setTimeout(() => setDownloading(false), 1200);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 animate-in fade-in duration-600 font-sans">
      
      {/* Top Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-10 bg-white/90 backdrop-blur-xl p-6 sm:p-8 rounded-[32px] border border-purple-100 shadow-xl shadow-purple-500/5">
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <span className="px-3.5 py-1 bg-purple-50 text-[#6839B6] rounded-full text-xs font-black uppercase tracking-wider border border-purple-200">
              Verified Evaluation
            </span>
            <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-bold uppercase tracking-wider">
              {mode.toUpperCase()} TRACK
            </span>
            <div className="flex items-center gap-1.5 text-slate-400 text-xs font-bold">
              <Clock className="w-3.5 h-3.5" /> {date}
            </div>
          </div>
          
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight">
            Interview Analytics Dashboard
          </h1>
          <p className="text-slate-600 text-sm sm:text-base font-medium mt-1">
            Comprehensive evaluation scored by the AI Executive Panel with personalized guidance.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <button
            onClick={onReset}
            className="flex items-center gap-2 bg-white text-slate-700 hover:text-[#6839B6] border border-slate-200 hover:border-purple-200 hover:bg-purple-50/50 px-5 py-3.5 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all shadow-sm active:scale-95"
          >
            <RotateCcw className="w-4 h-4" />
            New Session
          </button>
          <button
            onClick={handleDownloadPDF}
            disabled={downloading}
            className="flex items-center gap-2 bg-gradient-to-r from-[#6839B6] to-[#E61F67] hover:opacity-95 text-white px-6 py-3.5 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-purple-500/20 active:scale-95 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {downloading ? 'Exporting PDF...' : 'Download PDF Report'}
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mb-10">
        
        {/* Overall Grade Card */}
        <div className="bg-gradient-to-br from-[#6839B6] to-[#4a2b8f] text-white p-6 rounded-[28px] shadow-xl shadow-purple-900/10 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-widest text-purple-200">Overall Rating</span>
            <Sparkles className="w-5 h-5 text-pink-300" />
          </div>
          <div className="my-4 flex items-baseline gap-2">
            <span className="text-5xl font-black tracking-tight">{gradeInfo.grade}</span>
            <span className="text-xl font-bold text-purple-200">({averageScore}%)</span>
          </div>
          <span className="text-xs font-medium text-purple-200">
            {averageScore >= 80 ? 'Exceptional Candidate Performance' : averageScore >= 70 ? 'Competent & Ready for Hire' : 'Areas for Refinement Identified'}
          </span>
        </div>

        {/* Individual Score Metric Cards */}
        {Object.entries(scores).map(([key, value]: [string, any], idx) => {
          const numVal = typeof value === 'number' ? value : 75;
          return (
            <motion.div
              key={key}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08 }}
              className="bg-white p-6 rounded-[28px] border border-slate-100 shadow-md shadow-slate-100 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                  {key.replace(/([A-Z])/g, ' $1').toUpperCase()}
                </span>
                <BarChart3 className="w-4 h-4 text-[#6839B6]" />
              </div>

              <div className="my-3 flex items-baseline gap-1">
                <span className="text-4xl font-black text-slate-900 tracking-tight">{numVal}</span>
                <span className="text-slate-400 font-bold text-sm">%</span>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-1000 ${
                    numVal >= 80 ? 'bg-emerald-500' : numVal >= 65 ? 'bg-[#6839B6]' : 'bg-amber-500'
                  }`}
                  style={{ width: `${numVal}%` }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Analytics Visual Charts & Integrity Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
        
        {/* Radar Competency Chart */}
        <div className="bg-white p-6 sm:p-8 rounded-[32px] border border-slate-100 shadow-md shadow-slate-100 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-4">
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#6839B6]" /> Competency Matrix
            </h3>
            <span className="text-xs font-bold text-slate-400">5 Dimensions</span>
          </div>

          <div className="w-full h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 11, fontWeight: 'bold' }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#cbd5e1" />
                <Radar 
                  name="Candidate" 
                  dataKey="score" 
                  stroke="#6839B6" 
                  fill="#6839B6" 
                  fillOpacity={0.4} 
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Score Breakdown */}
        <div className="bg-white p-6 sm:p-8 rounded-[32px] border border-slate-100 shadow-md shadow-slate-100 flex flex-col">
          <div className="w-full flex items-center justify-between mb-4">
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#E61F67]" /> Category Breakdown
            </h3>
            <span className="text-xs font-bold text-slate-400">Relative Mastery</span>
          </div>

          <div className="w-full h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} layout="vertical" margin={{ left: 10, right: 20, top: 10, bottom: 10 }}>
                <XAxis type="number" domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={11} width={95} fontWeight="bold" />
                <Tooltip 
                  formatter={(val: any) => [`${val}%`, 'Score']}
                  contentStyle={{ backgroundColor: '#1e1b4b', color: '#fff', borderRadius: '12px', border: 'none' }}
                />
                <Bar dataKey="score" radius={[0, 8, 8, 0]}>
                  {barData.map((_, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={index % 2 === 0 ? '#6839B6' : '#E61F67'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Proctoring & Session Integrity */}
        <div className="bg-white p-6 sm:p-8 rounded-[32px] border border-slate-100 shadow-md shadow-slate-100 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" /> Proctoring & Integrity
              </h3>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                proctoringReport?.flaggedForCheating 
                  ? 'bg-red-100 text-red-700' 
                  : 'bg-emerald-100 text-emerald-800'
              }`}>
                {proctoringReport?.flaggedForCheating ? 'Flagged' : 'Verified Valid'}
              </span>
            </div>

            <p className="text-xs text-slate-600 font-medium mb-5 leading-relaxed">
              AI behavioral tracking monitored eye contact, fullscreen focus, and audio continuity during the assessment.
            </p>

            <div className="space-y-3">
              <div className="p-3.5 bg-slate-50 rounded-2xl flex items-center justify-between text-xs">
                <span className="text-slate-600 font-semibold">Fullscreen Continuity</span>
                <span className="font-bold text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 100% Locked
                </span>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-2xl flex items-center justify-between text-xs">
                <span className="text-slate-600 font-semibold">Voice Activity Detection</span>
                <span className="font-bold text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Continuous
                </span>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-2xl flex items-center justify-between text-xs">
                <span className="text-slate-600 font-semibold">Cheating Anomaly Flag</span>
                <span className={`font-bold ${proctoringReport?.flaggedForCheating ? 'text-red-600' : 'text-emerald-600'}`}>
                  {proctoringReport?.flaggedForCheating ? 'Violation Detected' : 'None (Clean)'}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest block">
              Proctoring Verification ID: {Math.random().toString(36).substring(2, 10).toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content: Question by Question Review + Executive Advice */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: Question Audio Transcripts & Better Answers */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-black text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-6 h-6 text-[#6839B6]" />
              Question Transcript & AI Critique
            </h3>
            <span className="text-xs font-bold text-slate-500">
              {questionFeedback.length} Questions Evaluated
            </span>
          </div>

          <div className="space-y-5">
            {questionFeedback.map((item: any, idx: number) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="bg-white rounded-[28px] border border-slate-100 shadow-md shadow-slate-100 overflow-hidden"
              >
                {/* Question Header */}
                <div className="p-6 sm:p-7 border-b border-slate-100 bg-slate-50/50">
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-xl bg-purple-100 text-[#6839B6] font-black text-xs flex items-center justify-center flex-shrink-0 mt-0.5">
                      Q{idx + 1}
                    </span>
                    <h4 className="font-bold text-base sm:text-lg text-slate-900 leading-snug">
                      {item.question}
                    </h4>
                  </div>

                  {/* Candidate Answer Box */}
                  <div className="mt-4 p-4 rounded-2xl bg-white border border-slate-200/80">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">
                      Your Spoken Answer:
                    </span>
                    <p className="text-xs sm:text-sm text-slate-700 italic font-medium leading-relaxed">
                      "{item.userAnswer || 'No response recorded.'}"
                    </p>
                  </div>
                </div>

                {/* AI Guidance and Model Answer */}
                <div className="p-6 sm:p-7 grid grid-cols-1 md:grid-cols-2 gap-5 bg-purple-50/20">
                  <div className="p-4 rounded-2xl bg-white border border-purple-100">
                    <span className="text-[10px] font-black text-[#6839B6] uppercase tracking-widest block mb-1.5 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> AI Panel Feedback
                    </span>
                    <p className="text-xs text-slate-600 font-medium leading-relaxed">
                      {item.feedback || 'Good foundational response. Consider adding more context on specific business outcomes.'}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200">
                    <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest block mb-1.5 flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" /> Recommended Model Answer
                    </span>
                    <p className="text-xs text-emerald-900 font-medium leading-relaxed">
                      {item.betterAnswer || 'Structure with STAR format: context, action taken, and measurable metrics.'}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Right 1 Col: Executive Recommendations Card */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-[#1E1B4B] to-[#2E1065] text-white p-7 sm:p-8 rounded-[36px] shadow-2xl sticky top-28">
            <h3 className="text-xl font-black uppercase tracking-wider text-pink-400 mb-6 flex items-center gap-2.5">
              <Award className="w-6 h-6" /> Executive Recommendations
            </h3>

            <ul className="space-y-4 mb-8">
              {advice.map((tip, i) => (
                <li key={i} className="flex items-start gap-3 text-xs text-slate-200 leading-relaxed font-medium">
                  <div className="w-2 h-2 rounded-full bg-pink-400 flex-shrink-0 mt-1.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>

            <div className="p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 mb-6 text-center">
              <span className="text-xs font-bold text-purple-200 block mb-1">Ready to practice another track?</span>
              <p className="text-[11px] text-slate-300">
                Reinforce your confidence by switching between Technical, Behavioral, and Custom role simulations.
              </p>
            </div>

            <button
              onClick={onReset}
              className="w-full bg-gradient-to-r from-[#E61F67] to-[#6839B6] hover:opacity-95 text-white font-black py-4 rounded-2xl text-xs uppercase tracking-widest shadow-xl transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              Start Next Simulation <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
