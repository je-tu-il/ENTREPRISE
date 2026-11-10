// ============================================
// API Route: /api/memory — Memory Management
// ============================================
import { NextRequest, NextResponse } from 'next/server';
import { extractFacts, storeFacts, getAllMemories } from '@/lib/memory';

export const runtime = 'nodejs';

// GET: Retrieve all memories for a user
export async function GET(req: NextRequest) {
    const userId = req.nextUrl.searchParams.get('userId');
    if (!userId) {
        return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const memories = getAllMemories(userId);
    return NextResponse.json({ memories });
}

// POST: Extract and store facts from a conversation
export async function POST(req: NextRequest) {
    try {
        const { userId, messages } = await req.json();

        if (!userId || !messages) {
            return NextResponse.json({ error: 'userId and messages are required' }, { status: 400 });
        }

        const facts = await extractFacts(messages);

        if (facts.length > 0) {
            storeFacts(userId, facts);
        }

        return NextResponse.json({
            extracted: facts.length,
            facts,
        });
    } catch (err) {
        console.error('Memory API error:', err);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
