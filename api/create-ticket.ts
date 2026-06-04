import type { VercelRequest, VercelResponse } from '@vercel/node';
import OpenAI from 'openai';
import axios from 'axios';
import FormData from 'form-data';

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
const LLAMA_SCOUT_MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct';

export default async function handler(req: VercelRequest, res: VercelResponse) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const { screenshot, fileName, mimeType, description } = req.body || {};
    // Settings can come from request body or env vars
    const jiraUrl = req.body?.jiraUrl || process.env.JIRA_URL;
    const projectKey = req.body?.projectKey || process.env.JIRA_PROJECT_KEY;
    const email = req.body?.email || process.env.JIRA_EMAIL;
    const apiToken = req.body?.apiToken || process.env.JIRA_API_TOKEN;
    const issueType = req.body?.issueType || process.env.JIRA_ISSUE_TYPE || 'Bug';
    const groqApiKey = req.body?.groqApiKey || process.env.GROQ_API_KEY;

    if (!screenshot) return res.status(400).json({ error: 'Screenshot is required' });
    if (!jiraUrl || !email || !apiToken || !projectKey) {
        return res.status(400).json({ error: 'Please configure Jira settings first' });
    }
    if (!groqApiKey) {
        return res.status(400).json({ error: 'Please configure Groq API key first' });
    }

    try {
        // Step 1: Analyze screenshot with Groq Llama Scout
        const client = new OpenAI({ apiKey: groqApiKey, baseURL: GROQ_BASE_URL });

        const aiResponse = await client.chat.completions.create({
            model: LLAMA_SCOUT_MODEL,
            messages: [
                {
                    role: 'system',
                    content: `You are a QA engineer analyzing a screenshot of a software bug. 
Provide a structured analysis:
1. **Summary**: A one-line summary of the issue
2. **Steps to Reproduce**: What appears to have led to this state
3. **Expected Behavior**: What should have happened
4. **Actual Behavior**: What is shown in the screenshot
5. **Environment**: Any visible OS, browser, or app info
6. **Severity**: Critical / Major / Minor / Cosmetic
Be concise and factual.`,
                },
                {
                    role: 'user',
                    content: [
                        { type: 'image_url', image_url: { url: `data:${mimeType || 'image/png'};base64,${screenshot}` } },
                        { type: 'text', text: 'Analyze this screenshot and describe the bug or issue shown.' },
                    ],
                },
            ],
            max_tokens: 1024,
        });

        const analysis = aiResponse.choices[0]?.message?.content || 'Unable to analyze screenshot';

        // Step 2: Build ticket
        const firstLine = analysis.split('\n')[0].replace(/^#+\s*/, '').trim();
        const ticketSummary = (firstLine.length > 10 && firstLine.length < 200)
            ? `[Bug] ${firstLine}` : '[Bug] Issue reported via screenshot';

        let ticketDesc = `*AI Analysis (Llama Scout via Groq):*\n${analysis}\n\n`;
        if (description?.trim()) ticketDesc += `*User Description:*\n${description}\n\n`;
        ticketDesc += '---\n_Created by Bug Report & Insert_';

        // Step 3: Create Jira issue
        const authHeader = `Basic ${Buffer.from(`${email}:${apiToken}`).toString('base64')}`;
        const issueResponse = await axios.post(`${jiraUrl}/rest/api/2/issue`, {
            fields: {
                project: { key: projectKey },
                summary: ticketSummary,
                description: ticketDesc,
                issuetype: { name: issueType },
            },
        }, {
            headers: { Authorization: authHeader, 'Content-Type': 'application/json' },
            timeout: 15000,
        });

        const issueKey = issueResponse.data.key;

        // Step 4: Attach screenshot
        const imageBuffer = Buffer.from(screenshot, 'base64');
        const form = new FormData();
        form.append('file', imageBuffer, { filename: fileName || 'screenshot.png', contentType: 'image/png' });

        await axios.post(`${jiraUrl}/rest/api/2/issue/${issueKey}/attachments`, form, {
            headers: { Authorization: authHeader, 'X-Atlassian-Token': 'no-check', ...form.getHeaders() },
            timeout: 30000,
        });

        return res.json({
            success: true,
            ticketKey: issueKey,
            ticketUrl: `${jiraUrl}/browse/${issueKey}`,
        });
    } catch (err: any) {
        console.error('Create ticket error:', err.message);
        return res.status(500).json({ error: err.message || 'Failed to create Jira ticket' });
    }
}
