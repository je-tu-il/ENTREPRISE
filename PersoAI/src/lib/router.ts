// ============================================
// Intelligent LLM Router
// ============================================
import { RequestComplexity } from './types';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

interface RouterMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

/**
 * Step 1: Classify the request as simple or complex using Groq (ultra-fast).
 */
export async function classifyRequest(userMessage: string): Promise<RequestComplexity> {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
        console.warn('GROQ_API_KEY not set, defaulting to simple');
        return 'simple';
    }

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
                        content: `Tu es un classifieur de requêtes. Analyse le message de l'utilisateur et réponds UNIQUEMENT par "simple" ou "complex".
- "simple" : salutations, small talk, blagues, questions simples, humeur, bavardage.
- "complex" : raisonnement, analyse, code, mathématiques, explication détaillée, comparaison, planification, multi-étapes.
Réponds UNIQUEMENT par un seul mot : "simple" ou "complex".`,
                    },
                    { role: 'user', content: userMessage },
                ],
                temperature: 0,
                max_tokens: 10,
            }),
        });

        const data = await res.json();
        const answer = data.choices?.[0]?.message?.content?.trim().toLowerCase() || 'simple';
        return answer.includes('complex') ? 'complex' : 'simple';
    } catch (err) {
        console.error('Classification error:', err);
        return 'simple';
    }
}

/**
 * Step 2: Generate a streaming response using the appropriate model.
 */
export async function generateStreamingResponse(
    messages: RouterMessage[],
    complexity: RequestComplexity,
    memoryContext: string
): Promise<ReadableStream> {
    const isComplex = complexity === 'complex';
    const apiKey = isComplex ? process.env.OPENAI_API_KEY : process.env.GROQ_API_KEY;
    const apiUrl = isComplex ? OPENAI_API_URL : GROQ_API_URL;
    const model = isComplex ? 'gpt-4o' : 'llama-3.1-70b-versatile';

    if (!apiKey) {
        // Fallback: return a simple text stream
        const encoder = new TextEncoder();
        return new ReadableStream({
            start(controller) {
                controller.enqueue(encoder.encode("Désolé, je ne suis pas configuré correctement. Vérifie les clés API."));
                controller.close();
            },
        });
    }

    // Inject memory context into the system message
    const systemMessage = messages.find((m) => m.role === 'system');
    if (systemMessage && memoryContext) {
        systemMessage.content += `\n\nVoici ce que tu sais sur l'utilisateur grâce à tes souvenirs :\n${memoryContext}`;
    }

    const res = await fetch(apiUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model,
            messages,
            stream: true,
            temperature: 0.7,
            max_tokens: 1024,
        }),
    });

    if (!res.ok || !res.body) {
        const encoder = new TextEncoder();
        return new ReadableStream({
            start(controller) {
                controller.enqueue(encoder.encode("Erreur de connexion au modèle IA."));
                controller.close();
            },
        });
    }

    // Transform SSE stream to plain text stream
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();

    return new ReadableStream({
        async pull(controller) {
            while (true) {
                const { done, value } = await reader.read();
                if (done) {
                    controller.close();
                    return;
                }

                const chunk = decoder.decode(value, { stream: true });
                const lines = chunk.split('\n').filter((line) => line.startsWith('data: '));

                for (const line of lines) {
                    const data = line.replace('data: ', '').trim();
                    if (data === '[DONE]') {
                        controller.close();
                        return;
                    }

                    try {
                        const parsed = JSON.parse(data);
                        const content = parsed.choices?.[0]?.delta?.content;
                        if (content) {
                            controller.enqueue(encoder.encode(content));
                        }
                    } catch {
                        // skip malformed chunks
                    }
                }
            }
        },
    });
}
