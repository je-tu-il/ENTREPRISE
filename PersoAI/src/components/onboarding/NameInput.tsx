'use client';

import { useState } from 'react';
import { AIConfig, VisualStyle, PersonalityTraits } from '@/lib/types';

interface Props {
    name: string;
    onNameChange: (name: string) => void;
    config: {
        style: VisualStyle | null;
        traits: PersonalityTraits;
        voiceId: string;
        voiceName: string;
    };
}

const STYLE_EMOJIS: Record<VisualStyle, string> = {
    realistic: '🎭',
    manga: '⛩️',
    '3d': '🧊',
    cyberpunk: '🌆',
};

const STYLE_LABELS: Record<VisualStyle, string> = {
    realistic: 'Réaliste',
    manga: 'Manga',
    '3d': '3D Cartoon',
    cyberpunk: 'Cyberpunk',
};

const SUGGESTIONS = ['Nova', 'Atlas', 'Luna', 'Echo', 'Aria', 'Nyx', 'Kai', 'Zara'];

export default function NameInput({ name, onNameChange, config }: Props) {
    const [showSuggestions, setShowSuggestions] = useState(!name);

    const traitLabels: string[] = [];
    if (config.traits.humor === 'sarcastic') traitLabels.push('Sarcastique');
    else traitLabels.push('Sérieux');
    if (config.traits.tone === 'direct') traitLabels.push('Direct');
    else traitLabels.push('Encourageant');
    if (config.traits.verbosity === 'concise') traitLabels.push('Concis');
    else traitLabels.push('Expressif');

    return (
        <div>
            <h2 className="onboarding-title">Baptise ton IA</h2>
            <p className="onboarding-subtitle">Donne un nom unique à ton compagnon IA.</p>

            <div className="name-input-wrapper">
                <input
                    type="text"
                    className="name-input"
                    placeholder="Le nom de ton IA..."
                    value={name}
                    onChange={(e) => {
                        onNameChange(e.target.value);
                        setShowSuggestions(false);
                    }}
                    maxLength={20}
                    autoFocus
                />
            </div>

            {showSuggestions && (
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                        Ou choisis une suggestion :
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'center' }}>
                        {SUGGESTIONS.map((s) => (
                            <button
                                key={s}
                                className="btn btn-secondary"
                                style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}
                                onClick={() => {
                                    onNameChange(s);
                                    setShowSuggestions(false);
                                }}
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {name && (
                <div className="preview-card">
                    <div className="preview-avatar-placeholder">
                        {config.style ? STYLE_EMOJIS[config.style] : '🤖'}
                    </div>
                    <h3 className="preview-name">{name}</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                        {config.style ? STYLE_LABELS[config.style] : ''} • Voix {config.voiceName || '—'}
                    </p>
                    <div className="preview-traits">
                        {traitLabels.map((t) => (
                            <span key={t} className="trait-badge">{t}</span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
