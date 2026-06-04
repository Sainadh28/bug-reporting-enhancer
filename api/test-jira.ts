import type { VercelRequest, VercelResponse } from '@vercel/node';
import axios from 'axios';

export default async function handler(req: VercelRequest, res: VercelResponse) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const { jiraUrl, email, apiToken } = req.body || {};

    if (!jiraUrl || !email || !apiToken) {
        return res.status(400).json({ error: 'Please fill in Jira URL, Email, and API Token' });
    }

    try {
        const response = await axios.get(`${jiraUrl}/rest/api/2/myself`, {
            headers: {
                Authorization: `Basic ${Buffer.from(`${email}:${apiToken}`).toString('base64')}`,
                'Content-Type': 'application/json',
            },
            timeout: 10000,
        });

        return res.json({
            success: true,
            displayName: response.data.displayName,
            emailAddress: response.data.emailAddress,
        });
    } catch (err: any) {
        const status = err.response?.status;
        let errorMsg = 'Failed to connect to Jira';
        if (status === 401) errorMsg = 'Invalid email or API token';
        else if (status === 403) errorMsg = 'Access forbidden — check your permissions';
        else if (status === 404) errorMsg = 'Jira URL not found — check the URL';
        else if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') errorMsg = 'Cannot reach Jira server';

        return res.status(400).json({ error: errorMsg });
    }
}
