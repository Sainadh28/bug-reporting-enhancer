import { Router, Request, Response } from 'express';
import axios from 'axios';
import OpenAI from 'openai';

export const testConnectionRouter = Router();

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

// Test Jira Connection
testConnectionRouter.post('/test-jira', async (req: Request, res: Response) => {
    const { jiraUrl, email, apiToken } = req.body;

    if (!jiraUrl || !email || !apiToken) {
        res.status(400).json({ error: 'Please fill in Jira URL, Email, and API Token' });
        return;
    }

    try {
        const response = await axios.get(`${jiraUrl}/rest/api/2/myself`, {
            headers: {
                Authorization: `Basic ${Buffer.from(`${email}:${apiToken}`).toString('base64')}`,
                'Content-Type': 'application/json',
            },
            timeout: 10000,
        });

        res.json({
            success: true,
            displayName: response.data.displayName,
            emailAddress: response.data.emailAddress,
        });
    } catch (err: any) {
        const status = err.response?.status;
        let errorMsg = 'Failed to connect to Jira';

        if (status === 401) {
            errorMsg = 'Invalid email or API token';
        } else if (status === 403) {
            errorMsg = 'Access forbidden — check your permissions';
        } else if (status === 404) {
            errorMsg = 'Jira URL not found — check the URL';
        } else if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
            errorMsg = 'Cannot reach Jira server — check the URL';
        }

        console.error('Jira test error:', err.message);
        res.status(400).json({ error: errorMsg });
    }
});

// Test Groq Connection
testConnectionRouter.post('/test-groq', async (req: Request, res: Response) => {
    const { groqApiKey } = req.body;

    if (!groqApiKey) {
        res.status(400).json({ error: 'Please enter your Groq API Key' });
        return;
    }

    try {
        const client = new OpenAI({
            apiKey: groqApiKey,
            baseURL: GROQ_BASE_URL,
        });

        const completion = await client.chat.completions.create({
            model: 'meta-llama/llama-4-scout-17b-16e-instruct',
            messages: [{ role: 'user', content: 'Say "connected" in one word.' }],
            max_tokens: 10,
        });

        res.json({
            success: true,
            message: completion.choices[0]?.message?.content || 'Connected',
        });
    } catch (err: any) {
        const status = err.status || err.response?.status;
        let errorMsg = 'Failed to connect to Groq API';

        if (status === 401) {
            errorMsg = 'Invalid API key';
        } else if (status === 429) {
            errorMsg = 'Rate limited — try again in a moment';
        }

        console.error('Groq test error:', err.message);
        res.status(400).json({ error: errorMsg });
    }
});
