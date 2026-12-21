export interface Interviewer {
    id: string;
    name: string;
    role: string;
    description: string;
    avatar: string;
    gender: 'male' | 'female';
    voiceConfig: {
        pitch: number;
        rate: number;
        voiceName?: string;
    };
}

export interface Question {
    interviewerId: string;
    question: string;
    userAnswer?: string;
}

export interface InterviewSession {
    mode: 'technical' | 'hr';
    resumeText: string;
    questions: Question[];
    currentQuestionIndex: number;
    isStarted: boolean;
    isFinished: boolean;
}

export interface FeedbackData {
    overallScores: {
        technical: number;
        communication: number;
        confidence: number;
        resumeDepth: number;
    };
    questionFeedback: Array<{
        question: string;
        userAnswer: string;
        feedback: string;
        betterAnswer: string;
    }>;
    advice: string[];
}
