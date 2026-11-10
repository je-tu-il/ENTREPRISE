// ============================================
// Custom Hook: Text-to-Speech (ElevenLabs Streaming)
// ============================================
'use client';

import { useState, useCallback, useRef } from 'react';

interface TextToSpeechHook {
    speak: (text: string, voiceId: string) => Promise<void>;
    stop: () => void;
    isSpeaking: boolean;
}

export function useTextToSpeech(): TextToSpeechHook {
    const [isSpeaking, setIsSpeaking] = useState(false);
    const audioContextRef = useRef<AudioContext | null>(null);
    const sourceRef = useRef<AudioBufferSourceNode | null>(null);
    const abortRef = useRef<AbortController | null>(null);

    const stop = useCallback(() => {
        if (abortRef.current) {
            abortRef.current.abort();
            abortRef.current = null;
        }
        if (sourceRef.current) {
            try {
                sourceRef.current.stop();
            } catch {
                // already stopped
            }
            sourceRef.current = null;
        }
        setIsSpeaking(false);
    }, []);

    const speak = useCallback(async (text: string, voiceId: string) => {
        if (!text.trim()) return;

        // Stop any current speech
        stop();

        const controller = new AbortController();
        abortRef.current = controller;
        setIsSpeaking(true);

        try {
            const res = await fetch('/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, voiceId }),
                signal: controller.signal,
            });

            if (!res.ok || !res.body) {
                setIsSpeaking(false);
                return;
            }

            // Read the full audio response
            const arrayBuffer = await res.arrayBuffer();

            if (controller.signal.aborted) return;

            // Decode and play
            if (!audioContextRef.current) {
                audioContextRef.current = new AudioContext();
            }

            const audioBuffer = await audioContextRef.current.decodeAudioData(arrayBuffer);
            const source = audioContextRef.current.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioContextRef.current.destination);

            source.onended = () => {
                setIsSpeaking(false);
                sourceRef.current = null;
            };

            sourceRef.current = source;
            source.start();
        } catch (err) {
            if ((err as Error).name !== 'AbortError') {
                console.error('TTS error:', err);
            }
            setIsSpeaking(false);
        }
    }, [stop]);

    return { speak, stop, isSpeaking };
}
