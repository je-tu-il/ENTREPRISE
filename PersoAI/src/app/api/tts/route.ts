// ============================================
// API Route: /api/tts — ElevenLabs TTS Proxy
// ============================================
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
    try {
        const { text, voiceId } = await req.json();

        if (!text || !voiceId) {
            return NextResponse.json({ error: 'text and voiceId are required' }, { status: 400 });
        }

        const apiKey = process.env.ELEVENLABS_API_KEY;

        if (!apiKey) {
            // Fallback: use the Web Speech Synthesis API on the client side
            return NextResponse.json(
                { error: 'ElevenLabs API key not configured. Use browser speech synthesis.' },
                { status: 503 }
            );
        }

        const response = await fetch(
            `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'xi-api-key': apiKey,
                },
                body: JSON.stringify({
                    text,
                    model_id: 'eleven_multilingual_v2',
                    voice_settings: {
                        stability: 0.5,
                        similarity_boost: 0.75,
                        style: 0.0,
                        use_speaker_boost: true,
                    },
                }),
            }
        );

        if (!response.ok) {
            const errorText = await response.text();
            console.error('ElevenLabs error:', errorText);
            return NextResponse.json({ error: 'TTS generation failed' }, { status: 502 });
        }

        // Stream the audio back to the client
        const audioStream = response.body;
        if (!audioStream) {
            return NextResponse.json({ error: 'No audio stream' }, { status: 502 });
        }

        return new Response(audioStream, {
            headers: {
                'Content-Type': 'audio/mpeg',
                'Cache-Control': 'no-cache',
            },
        });
    } catch (err) {
        console.error('TTS API error:', err);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
