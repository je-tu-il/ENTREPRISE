'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { VisualStyle, PersonalityTraits, OnboardingStep } from '@/lib/types';
import { buildAIConfig } from '@/lib/prompts';
import StylePicker from '@/components/onboarding/StylePicker';
import CharacterQuiz from '@/components/onboarding/CharacterQuiz';
import VoicePicker from '@/components/onboarding/VoicePicker';
import NameInput from '@/components/onboarding/NameInput';

export default function OnboardingPage() {
    const router = useRouter();
    const [step, setStep] = useState<OnboardingStep>(0);

    // Onboarding state
    const [style, setStyle] = useState<VisualStyle | null>(null);
    const [traits, setTraits] = useState<PersonalityTraits>({
        humor: 'sarcastic',
        tone: 'encouraging',
        verbosity: 'concise',
    });
    const [voiceId, setVoiceId] = useState('');
    const [voiceName, setVoiceName] = useState('');
    const [aiName, setAiName] = useState('');

    const canProceed = useCallback(() => {
        switch (step) {
            case 0: return style !== null;
            case 1: return true; // always valid (defaults exist)
            case 2: return voiceId !== '';
            case 3: return aiName.trim().length >= 2;
            default: return false;
        }
    }, [step, style, voiceId, aiName]);

    const handleNext = () => {
        if (step < 3) {
            setStep((s) => (s + 1) as OnboardingStep);
        } else {
            // Final step — compile config and save
            if (!style) return;
            const config = buildAIConfig(style, traits, voiceId, voiceName, aiName.trim());
            localStorage.setItem('ai_config', JSON.stringify(config));
            // Generate a simple user ID for memory tracking
            if (!localStorage.getItem('user_id')) {
                localStorage.setItem('user_id', crypto.randomUUID());
            }
            router.push('/chat');
        }
    };

    const handleBack = () => {
        if (step > 0) {
            setStep((s) => (s - 1) as OnboardingStep);
        }
    };

    const handleVoiceSelect = (id: string, name: string) => {
        setVoiceId(id);
        setVoiceName(name);
    };

    return (
        <div className="onboarding-container">
            {/* Progress Bar */}
            <div style={{ width: '100%', maxWidth: '640px', marginBottom: '2rem' }}>
                <div className="progress-bar">
                    {[0, 1, 2, 3].map((i) => (
                        <div
                            key={i}
                            className={`progress-step ${i === step ? 'active' : ''} ${i < step ? 'completed' : ''}`}
                        />
                    ))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', paddingTop: '4px' }}>
                    <span>Style</span>
                    <span>Caractère</span>
                    <span>Voix</span>
                    <span>Nom</span>
                </div>
            </div>

            {/* Step Content */}
            <div className="onboarding-content" key={step}>
                {step === 0 && <StylePicker selected={style} onSelect={setStyle} />}
                {step === 1 && <CharacterQuiz traits={traits} onUpdate={setTraits} />}
                {step === 2 && <VoicePicker selectedId={voiceId} onSelect={handleVoiceSelect} />}
                {step === 3 && (
                    <NameInput
                        name={aiName}
                        onNameChange={setAiName}
                        config={{ style, traits, voiceId, voiceName }}
                    />
                )}
            </div>

            {/* Navigation */}
            <div className="onboarding-nav" style={{ width: '100%', maxWidth: '640px' }}>
                <button
                    className="btn btn-ghost"
                    onClick={handleBack}
                    disabled={step === 0}
                    style={{ opacity: step === 0 ? 0.3 : 1 }}
                >
                    ← Retour
                </button>
                <button
                    className="btn btn-primary"
                    onClick={handleNext}
                    disabled={!canProceed()}
                    style={{ opacity: canProceed() ? 1 : 0.4 }}
                >
                    {step === 3 ? '✨ Créer mon IA' : 'Suivant →'}
                </button>
            </div>
        </div>
    );
}
