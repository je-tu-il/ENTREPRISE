'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AIConfig } from '@/lib/types';

export default function HomePage() {
    const router = useRouter();
    const [hasAI, setHasAI] = useState<boolean | null>(null);

    useEffect(() => {
        const stored = localStorage.getItem('ai_config');
        if (stored) {
            try {
                const config: AIConfig = JSON.parse(stored);
                if (config.name && config.systemPrompt) {
                    setHasAI(true);
                    return;
                }
            } catch {
                // invalid config
            }
        }
        setHasAI(false);
    }, []);

    if (hasAI === null) return <main className="landing-container" aria-busy="true"><p role="status">Chargement de votre espace…</p></main>;

    return (
        <main className="landing-container">
            <h1 className="landing-logo">My Personal AI</h1>
            <p className="landing-tagline">
                Crée ton IA compagnon sur mesure en quelques clics.
                <br />
                Personnalisez le profil de votre assistant et reprenez vos conversations.
            </p>
            <div className="landing-cta">
                {hasAI ? (
                    <div className="landing-actions">
                        <button className="btn btn-primary btn-lg" onClick={() => router.push('/chat')}>
                            💬 Reprendre la conversation
                        </button>
                        <button className="btn btn-secondary btn-lg" onClick={() => router.push('/onboarding')}>
                            ✨ Recréer mon IA
                        </button>
                    </div>
                ) : (
                    <button className="btn btn-primary btn-lg" onClick={() => router.push('/onboarding')}>
                        ✨ Créer mon IA
                    </button>
                )}
            </div>
        </main>
    );
}
