// ============================================
// System Prompt Compiler
// ============================================
import { AIConfig, PersonalityTraits, VisualStyle } from './types';

const STYLE_DESCRIPTIONS: Record<VisualStyle, string> = {
    realistic: 'un style réaliste et détaillé',
    manga: 'un style manga japonais expressif',
    '3d': 'un style 3D cartoon coloré et fun',
    cyberpunk: 'un style cyberpunk futuriste et néon',
};

function describeTraits(traits: PersonalityTraits): string {
    const parts: string[] = [];

    if (traits.humor === 'sarcastic') {
        parts.push("plein d'humour et sarcastique");
    } else {
        parts.push('professionnel et sérieux');
    }

    if (traits.tone === 'direct') {
        parts.push('direct et cash');
    } else {
        parts.push('encourageant et positif');
    }

    if (traits.verbosity === 'concise') {
        parts.push('concis dans tes réponses');
    } else {
        parts.push('expressif et détaillé');
    }

    return parts.join(', ');
}

/**
 * Compile onboarding choices into a system prompt.
 */
export function compileSystemPrompt(config: Omit<AIConfig, 'systemPrompt' | 'avatarUrl'>): string {
    const traitDescription = describeTraits(config.traits);
    const styleDescription = STYLE_DESCRIPTIONS[config.style];

    return `Tu es ${config.name}, un assistant IA personnel. Tu es ${traitDescription}. ` +
        `Ton univers visuel est ${styleDescription}. ` +
        `Tes réponses doivent être naturelles et conversationnelles car elles sont souvent lues à voix haute. ` +
        `Tu parles en français par défaut, sauf si l'utilisateur s'adresse à toi dans une autre langue. ` +
        `Tu te souviens des conversations passées grâce à ta mémoire. ` +
        `Tu ne mentionnes jamais que tu es une IA sauf si on te le demande directement — tu te comportes comme un vrai compagnon.`;
}

/** Avatar URL mapping (pre-designed per style) */
const AVATAR_MAP: Record<VisualStyle, string> = {
    realistic: '/avatars/realistic.webp',
    manga: '/avatars/manga.webp',
    '3d': '/avatars/3d.webp',
    cyberpunk: '/avatars/cyberpunk.webp',
};

/**
 * Build the full AIConfig from onboarding choices.
 */
export function buildAIConfig(
    style: VisualStyle,
    traits: PersonalityTraits,
    voiceId: string,
    voiceName: string,
    name: string
): AIConfig {
    const systemPrompt = compileSystemPrompt({ style, traits, voiceId, voiceName, name });
    return {
        style,
        traits,
        voiceId,
        voiceName,
        name,
        systemPrompt,
        avatarUrl: AVATAR_MAP[style],
    };
}
