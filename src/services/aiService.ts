import axios from 'axios';
import type { CustomInterviewSettings } from '../types';

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

// Verified working models available on this Groq account
const AVAILABLE_MODELS = [
    'openai/gpt-oss-120b',
    'qwen/qwen3.8-27b',
    'openai/gpt-oss-20b',
    'groq/compound',
    'groq/compound-mini'
];

/**
 * Fallback questions if API is down or network disconnects
 */
const getFallbackQuestions = (role: string, company: string, mode: 'technical' | 'hr', count: number) => {
    if (mode === 'technical') {
        const base = [
            { interviewerId: '1', question: `Hello! Welcome to ${company}. Could you briefly introduce yourself and share some highlights from your technical background?` },
            { interviewerId: '1', question: `Walk us through the architectural decisions behind a recent project you worked on as a ${role}. What trade-offs did you make?` },
            { interviewerId: '2', question: `How do you handle database scaling, caching, and bottleneck optimization when system load increases by 10x?` },
            { interviewerId: '2', question: `Can you explain a challenging debugging scenario or production outage you investigated and how you resolved it?` },
            { interviewerId: '3', question: `How do you maintain code quality, testing standards, and CI/CD pipelines in a fast-paced development team?` },
            { interviewerId: '3', question: `Thank you for your insights today. Do you have any questions for our engineering panel, or final thoughts before we wrap up?` }
        ];
        return base.slice(0, count);
    } else {
        const base = [
            { interviewerId: '1', question: `Hello and welcome to ${company}! Could you start by introducing yourself and sharing what motivates your career journey?` },
            { interviewerId: '1', question: `Tell us about a time you had to deal with ambiguous requirements or conflicting priorities from stakeholders.` },
            { interviewerId: '2', question: `Describe a situation where you had a disagreement with a team member or leader. How did you handle the conversation?` },
            { interviewerId: '2', question: `Where do you see your career growth over the next 2-3 years, and what environment brings out your best work?` },
            { interviewerId: '1', question: `Thank you for speaking with our executive panel today. It was a pleasure learning about your experience. Have a wonderful day!` }
        ];
        return base.slice(0, count);
    }
};

export const generateQuestions = async (resumeText: string, mode: 'technical' | 'hr', settings?: CustomInterviewSettings) => {
    // 1. Determine Context Variables
    const role = settings?.role || (mode === 'technical' ? 'Software Engineer' : 'Candidate');
    const company = settings?.company || 'Generic Tech Company';
    const companyType = settings?.companyType || 'Product-based';
    const difficulty = settings?.difficulty || 'medium';
    const focusAreas = settings?.focusAreas?.join(', ') || 'General Competency';

    // 2. Adjust Question Count based on Duration (if provided)
    let questionCount = 10;
    if (settings?.duration) {
        if (settings.duration === 10) questionCount = 5;
        if (settings.duration === 20) questionCount = 8;
        if (settings.duration === 30) questionCount = 12;
    }

    const prompt = `
    You are an ELITE AI Interview Panel representing ${company} (${companyType}). 
    You MUST generate EXACTLY ${questionCount} questions for a ${role} candidate (${settings?.experience || 'General'} level).
    
    DIFFICULTY LEVEL: ${difficulty.toUpperCase()}
    ${difficulty === 'easy' ? '- Ask fundamental, confidence-building questions.' : ''}
    ${difficulty === 'medium' ? '- Ask standard industry-level questions. Test nuance.' : ''}
    ${difficulty === 'tough' ? '- Ask complex, deep-dive questions. Challenge assumptions. Test edge cases.' : ''}

    FOCUS AREAS: ${focusAreas}

    CRITICAL PERSONALITY INSTRUCTIONS:
    - You are HUMAN, not a robot. Sound conversational, professional, and calm.
    - Use SHORT sentences. Avoid long, complex monologues.
    - Insert NATURAL PAUSES and FILLERS to sound real (e.g., "Hmm...", "Okay," "That's interesting...", "Let's see...").
    - React briefly to the context before asking the next question (e.g., "Good point. Now...", "I see.").
    - VARY your openers. Don't always say "Can you explain...".

    CRITICAL STRUCTURE (Mandatory ${questionCount} Questions):
    1. Question 1 (Intro): "Hello [Candidate]. Welcome to ${company}. Could you start by introducing yourself?"
    2. Middle Questions: Mix of Role-Specific Technical & Behavioral questions tailored to the candidate's background.
       - COMPANY STYLE: ${companyType}
       - If Startup: Focus on speed, ownership, practical skills.
       - If Big Tech: Focus on scalability, fundamentals, optimization.
       - If Service-based: Focus on client communication, adaptability, requirements gathering.
       - If Product-based: Focus on user impact, product sense, long-term maintainability.
    3. Last Question (End): "Alright... Thank you for your time today. We've gathered what we need. Have a great day!"

    Interview Mode: ${mode === 'technical' ? 'Technical Panel' : 'Executive HR Panel'}
    
    CRITICAL: Never ask generic definitions. Focus on the "Whys" and "Lessons Learned" from their background.
    
    Resume / Profile Summary:
    ${resumeText || 'No resume text provided. Generate tailored questions based on role: ' + role}

    Return STRICT JSON ONLY matching this format:
    { "questions": [ { "interviewerId": "1", "question": "..." }, ... ] }
    `;

    // Try available models sequentially
    let lastError: any = null;
    for (const model of AVAILABLE_MODELS) {
        try {
            console.log(`Attempting question generation with model: ${model}`);
            const response = await axios.post(
                GROQ_API_URL,
                {
                    model: model,
                    messages: [{ role: 'user', content: prompt }],
                    temperature: 0.7,
                    response_format: { type: 'json_object' }
                },
                {
                    headers: {
                        'Authorization': `Bearer ${GROQ_API_KEY}`,
                        'Content-Type': 'application/json'
                    },
                    timeout: 25000
                }
            );

            const rawContent = response.data.choices[0].message.content;
            const content = JSON.parse(rawContent);
            const questions = content.questions || (Array.isArray(content) ? content : []);

            if (questions.length > 0) {
                const partSize = Math.ceil(questions.length / 3);
                return questions.map((q: any, i: number) => {
                    let assignedId = q.interviewerId;
                    if (mode === 'technical') {
                        if (i < partSize) assignedId = '1';
                        else if (i < partSize * 2) assignedId = '2';
                        else assignedId = '3';
                    } else {
                        if (i < Math.ceil(questions.length / 2)) assignedId = '1';
                        else assignedId = '2';
                    }
                    return { ...q, interviewerId: assignedId || '1' };
                });
            }
        } catch (error: any) {
            console.warn(`Model ${model} failed:`, error?.response?.data || error.message);
            lastError = error;
        }
    }

    console.warn('All Groq models failed or timed out. Using fallback question set.', lastError);
    // If all remote models fail, return tailored fallback so interview never breaks
    return getFallbackQuestions(role, company, mode, questionCount);
};

export const generateFeedback = async (interviewData: any) => {
    const prompt = `
    Analyze the following interview session full transcript and provide a HIGH-FIDELITY, HONEST assessment.
    
    CRITICAL:
    1. Look for specific technical gaps or soft-skill weaknesses in the user's answers.
    2. Suggest a "Better Answer" for EACH question. This must be a concise, high-impact alternative that demonstrates domain mastery.
    3. If "flaggedForCheating" is true, PENALIZE the Communication and Confidence scores by 50% and mention it explicitly.
    4. Scoring must be realistic (don't give 90+ unless they are exceptional).
    5. USE THE "resumeText" (if provided) to verify if the candidate's answers align with their claimed experience. flag discrepancies.
    
    Interview Data:
    ${JSON.stringify(interviewData)}

    Format the output as a JSON object:
    {
      "overallScores": { "technical": 85, "communication": 70, "confidence": 75, "resumeDepth": 80 },
      "questionFeedback": [ 
        { 
          "question": "...", 
          "userAnswer": "...", 
          "feedback": "...", 
          "betterAnswer": "..." 
        } 
      ],
      "advice": ["Improvement 1", "Improvement 2"]
    }
  `;

    for (const model of AVAILABLE_MODELS) {
        try {
            const response = await axios.post(
                GROQ_API_URL,
                {
                    model: model,
                    messages: [{ role: 'user', content: prompt }],
                    temperature: 0.5,
                    response_format: { type: 'json_object' }
                },
                {
                    headers: {
                        'Authorization': `Bearer ${GROQ_API_KEY}`,
                        'Content-Type': 'application/json'
                    },
                    timeout: 25000
                }
            );

            return JSON.parse(response.data.choices[0].message.content);
        } catch (error) {
            console.warn(`Feedback generation failed with ${model}:`, error);
        }
    }

    // Default structured feedback fallback
    return {
        overallScores: { technical: 78, communication: 75, confidence: 80, resumeDepth: 75 },
        questionFeedback: (interviewData?.sessionData || []).map((item: any) => ({
            question: item.question,
            userAnswer: item.answer || 'No verbal response recorded',
            feedback: 'Solid attempt. Focus on structuring responses using the STAR method (Situation, Task, Action, Result) with quantified metrics.',
            betterAnswer: 'Provide a structured answer detailing exact technologies used, architectural trade-offs, and concrete business outcomes.'
        })),
        advice: [
            'Structure technical responses with clear architectural context and metrics.',
            'Maintain steady pacing and articulate problem-solving steps clearly.',
            'Deepen system design justifications by highlighting bottlenecks and trade-offs.'
        ]
    };
};
