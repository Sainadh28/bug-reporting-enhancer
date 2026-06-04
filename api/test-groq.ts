import type { VercelRequest, VercelResponse } from '@vercel/node';
import OpenAI from 'openai';

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

export default async function handler(req: VercelRequest, res: VercelResponse) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const { groqApiKey } = req.body || {};

    if (!groqApiKey) {
        return res.status(400).json({ error: 'Please enter your Groq API Key' });
    }

    try {
        const client = new OpenAI({ apiKey: groqApiKey, baseURL: GROQ_BASE_URL });

        const completion = await client.chat.completions.create({
            model: 'meta-llama/llama-4-scout-17b-16e-instruct',
            messages: [{ role: 'user', content: 'Say "connected" in one word.' }],
            max_tokens: 10,
        });

        return res.json({
            success: true,
            message: completion.choices[0]?.message?.content || 'Connected',
        });
    } catch (err: any) {
        const status = err.status || err.response?.status;
        let errorMsg = 'Failed to connect to Groq API';
        if (status === 401) errorMsg = 'Invalid API key';
        else if (status === 429) errorMsg = 'Rate limited — try again in a moment';

        return res.status(400).json({ error: errorMsg });
    }
}
