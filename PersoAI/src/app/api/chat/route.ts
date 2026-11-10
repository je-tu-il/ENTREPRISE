// ============================================
// API Route: /api/chat — Intelligent Router Endpoint
// ============================================
import { NextRequest, NextResponse } from 'next/server';
import { classifyRequest, generateStreamingResponse } from '@/lib/router';
import { extractFacts, storeFacts, retrieveMemories } from '@/lib/memory';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { messages, userId, systemPrompt } = body;

        if (!messages || !Array.isArray(messages) || messages.length === 0) {
            return NextResponse.json({ error: 'Messages are required' }, { status: 400 });
        }

        // Get the last user message for classification
        const lastUserMessage = [...messages].reverse().find((m: { role: string }) => m.role === 'user');
        if (!lastUserMessage) {
            return NextResponse.json({ error: 'No user message found' }, { status: 400 });
        }

        // Step 1: Classify the request
        const complexity = await classifyRequest(lastUserMessage.content);

        // Step 2: Retrieve memory context
        const memoryContext = userId ? retrieveMemories(userId, lastUserMessage.content) : '';

        // Step 3: Build full message array with system prompt
        const fullMessages = [
            { role: 'system' as const, content: systemPrompt || 'Tu es un assistant IA personnel.' },
            ...messages.map((m: { role: string; content: string }) => ({
                role: m.role as 'user' | 'assistant',
                content: m.content,
            })),
        ];

        // Step 4: Generate streaming response
        const stream = await generateStreamingResponse(fullMessages, complexity, memoryContext);

        // Step 5: Async memory extraction (don't block the response)
        if (userId && messages.length >= 4) {
            // Extract facts after enough conversation context
            extractFacts(messages).then((facts) => {
                if (facts.length > 0) {
                    storeFacts(userId, facts);
                }
            }).catch(console.error);
        }

        return new Response(stream, {
            headers: {
                'Content-Type': 'text/plain; charset=utf-8',
                'Cache-Control': 'no-cache',
                'X-Complexity': complexity,
            },
        });
    } catch (err) {
        console.error('Chat API error:', err);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
