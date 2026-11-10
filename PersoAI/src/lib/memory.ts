// ============================================
// Memory System (RAG)
// ============================================
import { MemoryFact } from './types';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const OPENAI_API_URL = 'https://api.openai.com/v1';

/**
 * Extract personal facts from a conversation using Groq (cheap).
 */
export async function extractFacts(
    conversation: { role: string; content: string }[]
): Promise<string[]> {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) return [];

    const conversationText = conversation
        .filter((m) => m.role !== 'system')
        .map((m) => `${m.role === 'user' ? 'Utilisateur' : 'IA'}: ${m.content}`)
        .join('\n');

    try {
        const res = await fetch(GROQ_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model: 'llama-3.1-8b-instant',
                messages: [
                    {
                        role: 'system',
                        content: `Analyse cette conversation et extrais les faits personnels importants sur l'utilisateur.
Exemples de faits : prénom, âge, métier, hobbies, projets, animaux, goûts, événements importants, et anecdotes personnelles.
Retourne UNIQUEMENT un JSON array de strings. Chaque string est un fait concis en français.
Si aucun fait n'est trouvé, retourne [].
Exemple : ["L'utilisateur s'appelle Thomas", "Il a un chat nommé Luna", "Il aime le café noir"]`,
                    },
                    { role: 'user', content: conversationText },
                ],
                temperature: 0,
                max_tokens: 500,
            }),
        });

        const data = await res.json();
        const text = data.choices?.[0]?.message?.content?.trim() || '[]';

        // Parse the JSON array from the response
        const jsonMatch = text.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }
        return [];
    } catch (err) {
        console.error('Fact extraction error:', err);
        return [];
    }
}

/**
 * Generate an embedding vector for text using OpenAI.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return [];

    try {
        const res = await fetch(`${OPENAI_API_URL}/embeddings`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model: 'text-embedding-3-small',
                input: text,
            }),
        });

        const data = await res.json();
        return data.data?.[0]?.embedding || [];
    } catch (err) {
        console.error('Embedding error:', err);
        return [];
    }
}

/**
 * Store facts in local storage (MVP — replace with Supabase in production).
 * For the MVP, we use a simple in-memory store.
 */
const memoryStore: Map<string, MemoryFact[]> = new Map();

export function storeFacts(userId: string, facts: string[]): void {
    const existing = memoryStore.get(userId) || [];
    const newFacts: MemoryFact[] = facts.map((content) => ({
        userId,
        content,
        createdAt: new Date().toISOString(),
    }));
    memoryStore.set(userId, [...existing, ...newFacts]);
}

/**
 * Retrieve relevant memories for context injection.
 * MVP version: returns recent memories (full RAG with vector search in production).
 */
export function retrieveMemories(userId: string, _currentMessage?: string): string {
    const facts = memoryStore.get(userId) || [];
    if (facts.length === 0) return '';

    // Return the last 10 facts as context
    const recentFacts = facts.slice(-10);
    return recentFacts.map((f) => `- ${f.content}`).join('\n');
}

/**
 * Get all memories for a user (for debug/display).
 */
export function getAllMemories(userId: string): MemoryFact[] {
    return memoryStore.get(userId) || [];
}
