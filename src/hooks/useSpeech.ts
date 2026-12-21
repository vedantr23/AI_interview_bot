import { useState, useCallback, useRef } from 'react';

export const useSpeech = () => {
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const recognitionRef = useRef<any>(null);

    const speak = useCallback((text: string, voiceConfig: { pitch: number; rate: number; voiceName?: string }) => {
        return new Promise<void>((resolve) => {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.pitch = voiceConfig.pitch;
            utterance.rate = voiceConfig.rate;

            if (voiceConfig.voiceName) {
                const voices = window.speechSynthesis.getVoices();
                const voice = voices.find(v => v.name.includes(voiceConfig.voiceName!));
                if (voice) utterance.voice = voice;
            }

            utterance.onstart = () => setIsSpeaking(true);
            utterance.onend = () => {
                setIsSpeaking(false);
                resolve();
            };
            utterance.onerror = () => { // Handle cancel or error
                setIsSpeaking(false);
                resolve();
            };

            window.speechSynthesis.speak(utterance);
        });
    }, []);

    const stopSpeaking = useCallback(() => {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
    }, []);

    const listen = useCallback((initialSilenceDuration = 8000, postSpeechSilenceDuration = 3000) => {
        return new Promise<string>((resolve) => {
            const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
            if (!SpeechRecognition) {
                console.error('Speech Recognition not supported');
                resolve('');
                return;
            }

            if (recognitionRef.current) {
                try { recognitionRef.current.abort(); } catch (e) { /* ignore */ }
            }

            const recognition = new SpeechRecognition();
            recognition.lang = 'en-US';
            recognition.interimResults = true; // Need interim to detect "activity"
            recognition.maxAlternatives = 1;
            recognition.continuous = true; // Keep listening

            recognitionRef.current = recognition;

            let finalTranscript = '';
            let silenceTimer: any = null;
            let initialTimer: any = null;
            let hasStartedSpeaking = false;

            const cleanup = () => {
                if (silenceTimer) clearTimeout(silenceTimer);
                if (initialTimer) clearTimeout(initialTimer);
                recognition.stop();
                setIsListening(false);
            };

            // 1. Initial Silence Timeout (User hasn't spoken at all)
            initialTimer = setTimeout(() => {
                if (!hasStartedSpeaking) {
                    console.log('UseSpeech: Initial silence timeout reached.');
                    cleanup();
                    resolve(''); // Resolve with empty string indicating no answer
                }
            }, initialSilenceDuration);

            recognition.onstart = () => setIsListening(true);

            recognition.onresult = (event: any) => {
                // User has started speaking, clear initial "no show" timer
                hasStartedSpeaking = true;
                if (initialTimer) clearTimeout(initialTimer);

                // Clear any existing post-speech timer because they are still talking
                if (silenceTimer) clearTimeout(silenceTimer);

                // Update transcript
                let interim = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript + ' ';
                    } else {
                        interim += event.results[i][0].transcript;
                    }
                }
                setTranscript(finalTranscript + interim);

                // 2. Post-Speech Silence (User stopped talking for X seconds)
                // We set this on EVERY result. If they keep talking, we keep clearing it.
                silenceTimer = setTimeout(() => {
                    console.log('UseSpeech: Post-speech silence detected. Finishing.');
                    cleanup();
                    resolve((finalTranscript + interim).trim());
                }, postSpeechSilenceDuration);
            };

            recognition.onerror = (event: any) => {
                console.warn('UseSpeech Error:', event.error);
                if (event.error === 'no-speech') {
                    // Ignore transient no-speech if we are waiting for initial timeout
                    return;
                }
                cleanup();
                resolve(finalTranscript.trim());
            };

            // Fallback: If it ends unexpectedly 
            recognition.onend = () => {
                if (silenceTimer) clearTimeout(silenceTimer);
                setIsListening(false);
                // If we have some transcript, return it. If not and clean exit, maybe return what we have.
                // If this triggered by our own cleanup, promise is already resolved (safe).
                // If triggered by browser limit, we should verify.
            };

            recognition.start();
        });
    }, []);

    return { speak, listen, isSpeaking, isListening, transcript, stopSpeaking };
};
