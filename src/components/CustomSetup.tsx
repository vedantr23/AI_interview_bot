import { useState } from 'react';
import { Settings2, Clock, Briefcase, Building, Layers, CheckCircle2, FileUp, Loader2, X } from 'lucide-react';
import type { CustomInterviewSettings } from '../types';
import { parseResume } from '../services/resumeParser';

interface CustomSetupProps {
    onStart: (settings: CustomInterviewSettings) => void;
    onBack: () => void;
}

export const CustomSetup = ({ onStart, onBack }: CustomSetupProps) => {
    const [isUploading, setIsUploading] = useState(false);
    const [resumeName, setResumeName] = useState<string | null>(null);
    const [settings, setSettings] = useState<CustomInterviewSettings>({
        type: 'technical',
        role: 'Frontend Developer',
        experience: '1-3y',
        company: '',
        companyType: 'Startup',
        difficulty: 'medium',
        duration: 20,
        focusAreas: ['Problem solving', 'Communication'],
        resumeText: undefined
    });

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        try {
            const { text } = await parseResume(file);
            setSettings(prev => ({ ...prev, resumeText: text }));
            setResumeName(file.name);
        } catch (error) {
            console.error('Resume parse error:', error);
            // Optionally set error state here if needed
        } finally {
            setIsUploading(false);
        }
    };

    const clearResume = () => {
        setSettings(prev => ({ ...prev, resumeText: undefined }));
        setResumeName(null);
    };

    const handleFocusAreaToggle = (area: string) => {
        setSettings(prev => ({
            ...prev,
            focusAreas: prev.focusAreas.includes(area)
                ? prev.focusAreas.filter(a => a !== area)
                : [...prev.focusAreas, area]
        }));
    };

    return (
        <div className="max-w-4xl mx-auto px-6 py-12 animate-in fade-in zoom-in-95 duration-500">
            <div className="glass rounded-[48px] shadow-2xl border border-white/60 overflow-hidden relative">
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#6839B6] via-[#9429B1] to-[#E61F67]" />

                <div className="p-10 md:p-14">
                    <header className="text-center mb-12">
                        <div className="w-20 h-20 bg-white rounded-[32px] flex items-center justify-center mx-auto mb-6 shadow-md shadow-purple-100">
                            <Settings2 className="w-10 h-10 text-[#7c3aed]" />
                        </div>
                        <h2 className="text-4xl font-black text-[#1e1b4b] mb-4 tracking-tight">Design Your Interview</h2>
                        <p className="text-[#4c1d95] font-medium text-lg max-w-xl mx-auto">
                            customize every aspect of the simulation to match your target role and company.
                        </p>
                    </header>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-12">
                        {/* Left Column */}
                        <div className="space-y-8">
                            {/* Role Selection */}
                            <div className="space-y-3">
                                <label className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-[#1e1b4b]">
                                    <Briefcase className="w-4 h-4 text-[#7c3aed]" /> Target Role
                                </label>
                                <select
                                    className="w-full p-4 rounded-2xl bg-white border border-purple-100 font-bold text-[#4c1d95] focus:outline-none focus:border-[#7c3aed] transition-colors"
                                    value={settings.role}
                                    onChange={(e) => setSettings({ ...settings, role: e.target.value })}
                                >
                                    <option>Frontend Developer</option>
                                    <option>Backend Developer</option>
                                    <option>Full Stack Developer</option>
                                    <option>Data Analyst</option>
                                    <option>Product Manager</option>
                                    <option>Software Engineer Intern</option>
                                </select>
                            </div>

                            {/* Experience Level */}
                            <div className="space-y-3">
                                <label className="text-sm font-black uppercase tracking-widest text-purple-400 pl-1">Experience Level</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {['fresher', '1-3y', '3-5y'].map((exp) => (
                                        <button
                                            key={exp}
                                            onClick={() => setSettings({ ...settings, experience: exp as any })}
                                            className={`py-3 rounded-xl text-sm font-bold capitalize transition-all ${settings.experience === exp
                                                ? 'bg-[#7c3aed] text-white shadow-lg shadow-purple-500/20'
                                                : 'bg-white text-purple-400 hover:bg-purple-50 border border-transparent hover:border-purple-100'
                                                }`}
                                        >
                                            {exp === 'fresher' ? 'Fresher' : exp}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Resume Context (Optional) */}
                            <div className="space-y-3">
                                <label className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-[#1e1b4b]">
                                    <FileUp className="w-4 h-4 text-[#7c3aed]" /> Resume Context (Optional)
                                </label>

                                {!resumeName ? (
                                    <label className="block w-full cursor-pointer group">
                                        <input type="file" className="hidden" accept=".pdf,.doc,.docx" onChange={handleFileUpload} />
                                        <div className={`border border-dashed border-purple-200 rounded-2xl p-6 flex flex-col items-center justify-center transition-all ${isUploading ? 'bg-purple-50' : 'hover:border-[#7c3aed] hover:bg-purple-50/30'}`}>
                                            {isUploading ? (
                                                <Loader2 className="w-8 h-8 text-[#7c3aed] animate-spin mb-2" />
                                            ) : (
                                                <FileUp className="w-8 h-8 text-purple-300 group-hover:text-[#7c3aed] transition-colors mb-2" />
                                            )}
                                            <span className="text-sm font-bold text-purple-600">{isUploading ? 'Parsing...' : 'Upload Resume'}</span>
                                            <span className="text-[10px] uppercase font-bold text-purple-300 mt-1">PDF or DOCX</span>
                                        </div>
                                    </label>
                                ) : (
                                    <div className="bg-white border border-purple-100 rounded-2xl p-4 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center shadow-sm">
                                                <FileUp className="w-5 h-5 text-[#7c3aed]" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-black text-[#1e1b4b] line-clamp-1">{resumeName}</p>
                                                <p className="text-[10px] font-bold text-[#7c3aed] uppercase tracking-wider">Ready for Analysis</p>
                                            </div>
                                        </div>
                                        <button onClick={clearResume} className="p-2 hover:bg-purple-50 rounded-lg transition-colors text-purple-300 hover:text-red-500">
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Company Name */}
                            <div className="space-y-3">
                                <label className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-[#1e1b4b]">
                                    <Building className="w-4 h-4 text-[#7c3aed]" /> Target Company
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. Google, Amazon, Acme Corp"
                                    value={settings.company}
                                    onChange={(e) => setSettings({ ...settings, company: e.target.value })}
                                    className="w-full p-4 rounded-2xl bg-white border border-purple-100 font-bold text-[#4c1d95] placeholder:text-purple-200 focus:outline-none focus:border-[#7c3aed] transition-colors"
                                />
                            </div>

                            {/* Company Style */}
                            <div className="space-y-3">
                                <label className="text-sm font-black uppercase tracking-widest text-purple-400 pl-1">Company Style</label>
                                <div className="flex flex-wrap gap-2">
                                    {['Startup', 'Big Tech', 'Service-based', 'Product-based'].map((comp) => (
                                        <button
                                            key={comp}
                                            onClick={() => setSettings({ ...settings, companyType: comp as any })}
                                            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all border ${settings.companyType === comp
                                                ? 'bg-purple-50 border-[#7c3aed] text-[#5b21b6]'
                                                : 'bg-white border-purple-100 text-purple-400 hover:border-purple-300'
                                                }`}
                                        >
                                            {comp}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Right Column */}
                        <div className="space-y-8">
                            {/* Duration */}
                            <div className="space-y-3">
                                <label className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-[#1e1b4b]">
                                    <Clock className="w-4 h-4 text-[#7c3aed]" /> Duration
                                </label>
                                <div className="grid grid-cols-3 gap-3">
                                    {[10, 20, 30].map((mins) => (
                                        <button
                                            key={mins}
                                            onClick={() => setSettings({ ...settings, duration: mins })}
                                            className={`py-3 rounded-2xl text-sm font-black border transition-all ${settings.duration === mins
                                                ? 'bg-[#5b21b6] border-[#5b21b6] text-white shadow-lg'
                                                : 'bg-white border-purple-100 text-purple-400 hover:border-purple-300'
                                                }`}
                                        >
                                            {mins} Min
                                        </button>
                                    ))}
                                </div>
                            </div>
                            {/* Difficulty */}
                            <div className="space-y-3">
                                <label className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-[#1e1b4b]">
                                    <Layers className="w-4 h-4 text-[#7c3aed]" /> Difficulty
                                </label>
                                <div className="bg-purple-50 p-1.5 rounded-2xl flex relative">
                                    <div
                                        className="absolute inset-y-1.5 w-1/3 bg-white shadow-sm rounded-xl transition-all duration-300 ease-out"
                                        style={{
                                            left: settings.difficulty === 'easy' ? '0.375rem' :
                                                settings.difficulty === 'medium' ? '33.33%' : 'calc(66.66% - 0.375rem)'
                                        }}
                                    />
                                    {['easy', 'medium', 'tough'].map((level) => (
                                        <button
                                            key={level}
                                            onClick={() => setSettings({ ...settings, difficulty: level as any })}
                                            className={`flex-1 relative z-10 py-3 text-sm font-black uppercase tracking-wider transition-colors ${settings.difficulty === level ? 'text-[#5b21b6]' : 'text-purple-300'
                                                }`}
                                        >
                                            {level}
                                        </button>
                                    ))}
                                </div>
                                <p className="text-xs font-bold text-purple-400 text-right">
                                    {settings.difficulty === 'tough' ? 'Expect interruptions & deep probing.' :
                                        settings.difficulty === 'medium' ? 'Standard industry level.' : 'Good for building confidence.'}
                                </p>
                            </div>

                            {/* Focus Areas */}
                            <div className="space-y-4">
                                <label className="text-sm font-black uppercase tracking-widest text-purple-400 pl-1">Focus Areas</label>
                                <div className="flex flex-wrap gap-3">
                                    {['Resume deep dive', 'Problem solving', 'Communication', 'System Design'].map((area) => (
                                        <button
                                            key={area}
                                            onClick={() => handleFocusAreaToggle(area)}
                                            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border transition-all ${settings.focusAreas.includes(area)
                                                ? 'bg-purple-50 border-[#7c3aed] text-[#5b21b6]'
                                                : 'bg-white border-purple-100 text-purple-400 hover:border-purple-300'
                                                }`}
                                        >
                                            {settings.focusAreas.includes(area) ? <CheckCircle2 className="w-4 h-4 text-[#7c3aed]" /> : <div className="w-4 h-4 rounded-full border border-purple-200" />}
                                            {area}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-between pt-8 border-t border-purple-100">
                        <button
                            onClick={onBack}
                            className="text-purple-300 font-black text-sm uppercase tracking-widest hover:text-purple-500 transition-colors"
                        >
                            Cancel
                        </button>

                        <div className="flex items-center gap-6">
                            <div className="flex items-center gap-2 text-purple-400">
                                <Clock className="w-4 h-4" />
                                <span className="text-sm font-bold">{settings.duration} Min Session</span>
                            </div>
                            <button
                                onClick={() => onStart(settings)}
                                className="btn-gradient px-10 py-4 rounded-[24px] font-bold text-lg uppercase tracking-widest transition-all"
                            >
                                Start Custom Interview
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
