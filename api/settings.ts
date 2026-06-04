import type { VercelRequest, VercelResponse } from '@vercel/node';

// In-memory settings store for serverless (ephemeral per cold start)
// For persistent storage on Vercel, use environment variables or a database
let settingsStore: Record<string, string> = {};

export default function handler(req: VercelRequest, res: VercelResponse) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method === 'GET') {
        return res.json({
            jiraUrl: process.env.JIRA_URL || settingsStore.jiraUrl || '',
            projectKey: process.env.JIRA_PROJECT_KEY || settingsStore.projectKey || '',
            email: process.env.JIRA_EMAIL || settingsStore.email || '',
            apiToken: process.env.JIRA_API_TOKEN || settingsStore.apiToken || '',
            issueType: process.env.JIRA_ISSUE_TYPE || settingsStore.issueType || 'Bug',
            groqApiKey: process.env.GROQ_API_KEY || settingsStore.groqApiKey || '',
        });
    }

    if (req.method === 'POST') {
        const body = req.body || {};
        settingsStore = {
            jiraUrl: body.jiraUrl || '',
            projectKey: body.projectKey || '',
            email: body.email || '',
            apiToken: body.apiToken || '',
            issueType: body.issueType || 'Bug',
            groqApiKey: body.groqApiKey || '',
        };
        return res.json({ success: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
}
