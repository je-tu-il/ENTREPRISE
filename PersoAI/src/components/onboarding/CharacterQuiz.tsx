'use client';

import { PersonalityTraits } from '@/lib/types';

interface Props {
    traits: PersonalityTraits;
    onUpdate: (traits: PersonalityTraits) => void;
}

interface TraitQuestion {
    key: keyof PersonalityTraits;
    label: string;
    optionA: { value: string; label: string; emoji: string };
    optionB: { value: string; label: string; emoji: string };
}

const QUESTIONS: TraitQuestion[] = [
    {
        key: 'humor',
        label: 'Le tempérament',
        optionA: { value: 'serious', label: 'Pro et sérieux', emoji: '🎩' },
        optionB: { value: 'sarcastic', label: "Plein d'humour et sarcastique", emoji: '😏' },
    },
    {
        key: 'tone',
        label: 'Le ton',
        optionA: { value: 'encouraging', label: 'Encourageant et positif', emoji: '🌟' },
        optionB: { value: 'direct', label: 'Direct et cash', emoji: '⚡' },
    },
    {
        key: 'verbosity',
        label: "Le style d'expression",
        optionA: { value: 'expressive', label: 'Bavard et expressif', emoji: '💬' },
        optionB: { value: 'concise', label: 'Concis et efficace', emoji: '🎯' },
    },
];

export default function CharacterQuiz({ traits, onUpdate }: Props) {
    const handleSelect = (key: keyof PersonalityTraits, value: string) => {
        onUpdate({ ...traits, [key]: value });
    };

    return (
        <div>
            <h2 className="onboarding-title">Définis le caractère</h2>
            <p className="onboarding-subtitle">Quelques choix rapides pour forger la personnalité de ton IA.</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {QUESTIONS.map((q) => (
                    <div key={q.key} className="choice-pair">
                        <div className="choice-label">{q.label}</div>
                        <div className="choice-options">
                            <button
                                className={`choice-btn ${traits[q.key] === q.optionA.value ? 'selected' : ''}`}
                                onClick={() => handleSelect(q.key, q.optionA.value)}
                            >
                                <span style={{ fontSize: '1.5rem', display: 'block', marginBottom: '0.25rem' }}>{q.optionA.emoji}</span>
                                {q.optionA.label}
                            </button>
                            <button
                                className={`choice-btn ${traits[q.key] === q.optionB.value ? 'selected' : ''}`}
                                onClick={() => handleSelect(q.key, q.optionB.value)}
                            >
                                <span style={{ fontSize: '1.5rem', display: 'block', marginBottom: '0.25rem' }}>{q.optionB.emoji}</span>
                                {q.optionB.label}
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
