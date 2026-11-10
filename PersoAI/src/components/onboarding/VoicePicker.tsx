'use client';

import { useState } from 'react';

interface Props {
    selectedId: string;
    onSelect: (voiceId: string, voiceName: string) => void;
}

// Pre-selected ElevenLabs voice catalog
const VOICES = [
    {
        id: 'EXAVITQu4vr4xnSDxMaL',
        name: 'Sarah',
        description: 'Douce et chaleureuse — voix féminine naturelle',
        gender: 'female' as const,
        emoji: '🌸',
    },
    {
        id: 'onwK4e9ZLuTAKqWW03F9',
        name: 'Daniel',
        description: 'Confiant et profond — voix masculine posée',
        gender: 'male' as const,
        emoji: '🎙️',
    },
    {
        id: 'pFZP5JQG7iQjIQuC4Bku',
        name: 'Lily',
        description: 'Énergique et jeune — voix féminine dynamique',
        gender: 'female' as const,
        emoji: '⚡',
    },
    {
        id: 'TX3LPaxmHKxFdv7VOQHJ',
        name: 'Liam',
        description: 'Décontracté et amical — voix masculine cool',
        gender: 'male' as const,
        emoji: '😎',
    },
    {
        id: 'XB0fDUnXU5powFXDhCwa',
        name: 'Charlotte',
        description: 'Élégante et professionnelle — voix féminine raffinée',
        gender: 'female' as const,
        emoji: '✨',
    },
    {
        id: 'iP95p4xoKVk53GoZ742B',
        name: 'Chris',
        description: 'Expressif et enthousiaste — voix masculine vivante',
        gender: 'male' as const,
        emoji: '🎭',
    },
];

export default function VoicePicker({ selectedId, onSelect }: Props) {
    const [playingId, setPlayingId] = useState<string | null>(null);

    const handlePreview = async (voiceId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (playingId === voiceId) {
            setPlayingId(null);
            return;
        }
        setPlayingId(voiceId);
        // In a real implementation, this would play a preview from ElevenLabs
        // For now, we use browser speech synthesis as a fallback preview
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance("Bonjour ! Je suis ton IA personnelle. Ravi de te rencontrer !");
            utterance.lang = 'fr-FR';
            utterance.onend = () => setPlayingId(null);
            window.speechSynthesis.speak(utterance);
        } else {
            setTimeout(() => setPlayingId(null), 2000);
        }
    };

    return (
        <div>
            <h2 className="onboarding-title">Choisis la voix</h2>
            <p className="onboarding-subtitle">Sélectionne la voix qui sera celle de ton IA. Tu pourras la tester.</p>

            <div className="voice-list">
                {VOICES.map((voice) => (
                    <div
                        key={voice.id}
                        className={`voice-item ${selectedId === voice.id ? 'selected' : ''}`}
                        onClick={() => onSelect(voice.id, voice.name)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => e.key === 'Enter' && onSelect(voice.id, voice.name)}
                    >
                        <button
                            className="voice-play-btn"
                            onClick={(e) => handlePreview(voice.id, e)}
                            aria-label={`Écouter ${voice.name}`}
                        >
                            {playingId === voice.id ? '⏸' : '▶'}
                        </button>
                        <div className="voice-info">
                            <div className="voice-name">
                                {voice.emoji} {voice.name}
                            </div>
                            <div className="voice-desc">{voice.description}</div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
