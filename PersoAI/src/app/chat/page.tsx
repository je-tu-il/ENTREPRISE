'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { AIConfig, ChatMessage } from '@/lib/types';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';

export default function ChatPage() {
    const router = useRouter();
    const [aiConfig, setAiConfig] = useState<AIConfig | null>(null);
    const [userId, setUserId] = useState<string>('');
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isVoiceMode, setIsVoiceMode] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const { transcript, interimTranscript, isListening, startListening, stopListening, isSupported } = useSpeechRecognition();
    const { speak, stop: stopSpeech, isSpeaking } = useTextToSpeech();

    // Load config from localStorage
    useEffect(() => {
        const stored = localStorage.getItem('ai_config');
        const uid = localStorage.getItem('user_id');
        if (!stored) {
            router.push('/onboarding');
            return;
        }
        try {
            const config: AIConfig = JSON.parse(stored);
            setAiConfig(config);
            setUserId(uid || 'default');
            // Add welcome message
            setMessages([
                {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: `Salut ! Je suis ${config.name}. Comment ça va ? 😊`,
                    timestamp: Date.now(),
                },
            ]);
        } catch {
            router.push('/onboarding');
        }
    }, [router]);

    // Auto-scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading]);

    // Handle voice transcript complete
    useEffect(() => {
        if (transcript && !isListening) {
            sendMessage(transcript);
        }
    }, [isListening]); // eslint-disable-line react-hooks/exhaustive-deps

    const sendMessage = async (text: string) => {
        if (!text.trim() || isLoading || !aiConfig) return;

        const userMessage: ChatMessage = {
            id: crypto.randomUUID(),
            role: 'user',
            content: text.trim(),
            timestamp: Date.now(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setInputText('');
        setIsLoading(true);

        try {
            // Prepare messages for the API (exclude IDs and timestamps)
            const apiMessages = [...messages, userMessage].map((m) => ({
                role: m.role,
                content: m.content,
            }));

            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: apiMessages,
                    userId,
                    systemPrompt: aiConfig.systemPrompt,
                }),
            });

            if (!res.ok || !res.body) {
                throw new Error('Chat request failed');
            }

            // Read the streaming response
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let fullResponse = '';

            const assistantMessage: ChatMessage = {
                id: crypto.randomUUID(),
                role: 'assistant',
                content: '',
                timestamp: Date.now(),
            };

            setMessages((prev) => [...prev, assistantMessage]);

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                const chunk = decoder.decode(value, { stream: true });
                fullResponse += chunk;
                setMessages((prev) =>
                    prev.map((m) => (m.id === assistantMessage.id ? { ...m, content: fullResponse } : m))
                );
            }

            // If in voice mode, speak the response
            if (isVoiceMode && fullResponse && aiConfig.voiceId) {
                speak(fullResponse, aiConfig.voiceId);
            }
        } catch (err) {
            console.error('Chat error:', err);
            setMessages((prev) => [
                ...prev,
                {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: "Désolé, j'ai eu un problème de connexion. Réessaie ! 🔄",
                    timestamp: Date.now(),
                },
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        sendMessage(inputText);
    };

    const handleMicToggle = () => {
        if (isListening) {
            stopListening();
        } else {
            startListening();
        }
    };

    const handleVoiceCall = () => {
        setIsVoiceMode(true);
        startListening();
    };

    const handleHangup = () => {
        setIsVoiceMode(false);
        stopListening();
        stopSpeech();
    };

    if (!aiConfig) {
        return (
            <div className="landing-container">
                <div style={{ fontSize: '2rem' }}>⏳</div>
                <p style={{ color: 'var(--text-muted)' }}>Chargement...</p>
            </div>
        );
    }

    return (
        <>
            <div className="chat-container">
                {/* Header */}
                <header className="chat-header">
                    <div className="chat-header-avatar-placeholder">
                        {aiConfig.style === 'realistic' ? '🎭' : aiConfig.style === 'manga' ? '⛩️' : aiConfig.style === '3d' ? '🧊' : '🌆'}
                    </div>
                    <div className="chat-header-info">
                        <div className="chat-header-name">{aiConfig.name}</div>
                        <div className="chat-header-status">
                            {isLoading ? 'réfléchit...' : isSpeaking ? 'parle...' : 'en ligne'}
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {isSupported && (
                            <button
                                className="btn btn-icon btn-secondary"
                                onClick={handleVoiceCall}
                                title="Appel vocal"
                                style={{ fontSize: '1.2rem' }}
                            >
                                📞
                            </button>
                        )}
                        <button
                            className="btn btn-icon btn-ghost"
                            onClick={() => router.push('/onboarding')}
                            title="Paramètres"
                            style={{ fontSize: '1.2rem' }}
                        >
                            ⚙️
                        </button>
                    </div>
                </header>

                {/* Messages */}
                <div className="chat-messages">
                    {messages.map((msg) => (
                        <div
                            key={msg.id}
                            className={`message-bubble ${msg.role === 'user' ? 'message-user' : 'message-assistant'}`}
                        >
                            {msg.content}
                        </div>
                    ))}

                    {isLoading && messages[messages.length - 1]?.role !== 'assistant' && (
                        <div className="message-bubble message-assistant message-typing">
                            <span />
                            <span />
                            <span />
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <form className="chat-input-area" onSubmit={handleSubmit}>
                    <div className="chat-input-row">
                        {isSupported && (
                            <button
                                type="button"
                                className={`mic-btn ${isListening ? 'listening' : ''}`}
                                onClick={handleMicToggle}
                                title={isListening ? 'Arrêter écoute' : 'Parler'}
                            >
                                {isListening ? '⏹' : '🎤'}
                            </button>
                        )}
                        <input
                            type="text"
                            className="chat-input"
                            placeholder={isListening ? 'Écoute en cours...' : `Parle à ${aiConfig.name}...`}
                            value={isListening ? (transcript + interimTranscript) : inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            disabled={isListening}
                        />
                        <button
                            type="submit"
                            className="send-btn"
                            disabled={isLoading || (!inputText.trim() && !isListening)}
                            title="Envoyer"
                        >
                            ➤
                        </button>
                    </div>
                </form>
            </div>

            {/* Voice Call Overlay */}
            {isVoiceMode && (
                <div className="voice-call-overlay">
                    <div className="voice-call-avatar-placeholder">
                        {aiConfig.style === 'realistic' ? '🎭' : aiConfig.style === 'manga' ? '⛩️' : aiConfig.style === '3d' ? '🧊' : '🌆'}
                    </div>
                    <div className="voice-call-name">{aiConfig.name}</div>
                    <div className="voice-call-status">
                        {isLoading ? '💭 Réfléchit...' : isSpeaking ? '🔊 Parle...' : isListening ? '🎤 Écoute...' : 'Appel en cours'}
                    </div>

                    {/* Waveform */}
                    <div className="waveform" style={{ opacity: isSpeaking || isListening ? 1 : 0.3 }}>
                        {Array.from({ length: 10 }).map((_, i) => (
                            <div key={i} className="waveform-bar" />
                        ))}
                    </div>

                    {/* Transcript */}
                    {(transcript || interimTranscript) && (
                        <div className="voice-call-transcript">
                            {transcript}
                            {interimTranscript && (
                                <span style={{ opacity: 0.5 }}>{interimTranscript}</span>
                            )}
                        </div>
                    )}

                    {/* Controls */}
                    <div className="voice-call-controls">
                        <button
                            className={`call-control-btn mute ${isMuted ? 'muted' : ''}`}
                            onClick={() => {
                                setIsMuted(!isMuted);
                                if (isListening) stopListening();
                                else startListening();
                            }}
                        >
                            {isMuted ? '🔇' : '🎤'}
                        </button>
                        <button className="call-control-btn hangup" onClick={handleHangup}>
                            📵
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
