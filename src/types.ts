export interface Interviewer {
    id: string;
    name: string;
    role: string;
    description: string;
    avatar: string;
    image: string;
    gender: 'male' | 'female';
    objectPosition?: string;
    voiceConfig: {
        pitch: number;
        rate: number;
        voiceName?: string;
    };
}

export interface Question {
    interviewerId: string;
    question: string;
}

export interface InterviewSession {
    mode: 'technical' | 'hr';
    questions: Question[];
    transcript: { question: string; answer: string }[];
    resumeText?: string;
}

export interface FeedbackData {
    overallScores: {
        technical: number;
        communication: number;
        confidence: number;
        resumeDepth: number;
    };
    questionFeedback: {
        question: string;
        userAnswer: string;
        feedback: string;
        betterAnswer: string;
    }[];
    advice: string[];
}

export interface CustomInterviewSettings {
    type: 'technical' | 'hr' | 'mixed';
    role: string;
    experience: 'fresher' | '1-3y' | '3-5y';
    company: string;
    companyType: 'Startup' | 'Big Tech' | 'Service-based' | 'Product-based';
    difficulty: 'easy' | 'medium' | 'tough';
    duration: number; // 10, 20, 30
    focusAreas: string[];
    resumeText?: string;
}
