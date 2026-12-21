import { motion } from 'framer-motion';

interface InterviewerAvatarProps {
    name: string;
    role: string;
    avatar: string;
    isSpeaking: boolean;
    isActive: boolean;
    objectPosition?: string;
}

export const InterviewerAvatar = ({ name, role, avatar, isSpeaking, isActive, objectPosition = 'center' }: InterviewerAvatarProps) => {
    return (
        <div className={`relative flex flex-col items-center transition-all duration-700 ${isActive ? 'scale-110 z-20' : 'opacity-60 scale-90 z-10'}`}>
            <div className={`relative w-56 h-56 md:w-64 md:h-64 rounded-[40px] overflow-hidden border-8 shadow-2xl transition-all duration-500 ${isSpeaking ? 'border-blue-500 shadow-blue-200' : 'border-white shadow-slate-200'}`}>
                <motion.img
                    src={avatar}
                    alt={name}
                    className="w-full h-full object-cover"
                    style={{ objectPosition }}
                    animate={isSpeaking ? {
                        scale: [1, 1.05, 1],
                    } : {
                        scale: [1, 1.02, 1],
                    }}
                    transition={{
                        duration: isSpeaking ? 0.3 : 6,
                        repeat: Infinity,
                        ease: "easeInOut"
                    }}
                />

                {isSpeaking && (
                    <div className="absolute bottom-0 left-0 right-0 h-2 bg-blue-500 animate-pulse shadow-[0_-4px_12px_rgba(59,130,246,0.5)]" />
                )}
            </div>

            <div className={`mt-6 text-center transition-opacity duration-500 ${isActive ? 'opacity-100' : 'opacity-0'}`}>
                <h3 className="font-black text-xl text-slate-950 tracking-tight leading-none mb-1">{name}</h3>
                <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">{role}</p>
            </div>

            {isSpeaking && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="absolute -top-10 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-5 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-200"
                >
                    Live Interaction
                </motion.div>
            )}
        </div>
    );
};
