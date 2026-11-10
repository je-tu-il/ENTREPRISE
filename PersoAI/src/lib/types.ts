// ============================================
// My Personal AI — Shared Types
// ============================================

/** Visual style universes */
export type VisualStyle = 'realistic' | 'manga' | '3d' | 'cyberpunk';

/** Personality trait axes */
export interface PersonalityTraits {
    humor: 'serious' | 'sarcastic';
    tone: 'encouraging' | 'direct';
    verbosity: 'expressive' | 'concise';
}

/** Voice selection from ElevenLabs catalog */
export interface VoiceOption {
    id: string;
    name: string;
    description: string;
    previewUrl: string;
    gender: 'male' | 'female' | 'neutral';
}

/** Complete AI configuration (stored per-user) */
export interface AIConfig {
    style: VisualStyle;
    traits: PersonalityTraits;
    voiceId: string;
    voiceName: string;
    name: string;
    systemPrompt: string;
    avatarUrl: string;
}

/** Chat message */
export interface ChatMessage {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: number;
}

/** Router classification */
export type RequestComplexity = 'simple' | 'complex';

/** Memory fact extracted from conversation */
export interface MemoryFact {
    id?: string;
    userId: string;
    content: string;
    createdAt?: string;
}

/** User profile */
export interface UserProfile {
    id: string;
    email: string;
    aiConfig: AIConfig | null;
    plan: 'free' | 'premium';
    createdAt: string;
}

/** Usage limits */
export interface UsageLimits {
    voiceSecondsToday: number;
    messagesCountToday: number;
    memoryFactsCount: number;
}

/** Onboarding step index */
export type OnboardingStep = 0 | 1 | 2 | 3;
