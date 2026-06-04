import { Router, Request, Response } from 'express';
import { loadSettings } from './settings.js';
import { analyzeScreenshot } from '../services/grok.js';
import { createJiraIssue, attachScreenshotToIssue } from '../services/jira.js';

export const ticketRouter = Router();

ticketRouter.post('/create-ticket', async (req: Request, res: Response) => {
    const { screenshot, fileName, mimeType, description } = req.body;

    if (!screenshot) {
        res.status(400).json({ error: 'Screenshot is required' });
        return;
    }

    const settings = loadSettings();

    if (!settings.jiraUrl || !settings.email || !settings.apiToken || !settings.projectKey) {
        res.status(400).json({ error: 'Please configure Jira settings first' });
        return;
    }

    if (!settings.groqApiKey) {
        res.status(400).json({ error: 'Please configure Groq API key first' });
        return;
    }

    try {
        // Step 1: Analyze screenshot with Groq Llama Scout
        console.log('📸 Analyzing screenshot with Llama Scout via Groq...');
        const analysis = await analyzeScreenshot(settings.groqApiKey, screenshot, mimeType || 'image/png');
        console.log('✅ Screenshot analyzed');

        // Step 2: Build ticket description
        const ticketSummary = extractSummary(analysis);
        const ticketDescription = buildDescription(analysis, description);

        // Step 3: Create Jira issue
        console.log('🎫 Creating Jira ticket...');
        const issue = await createJiraIssue(settings, ticketSummary, ticketDescription);
        console.log(`✅ Ticket created: ${issue.key}`);

        // Step 4: Attach screenshot to the issue
        console.log('📎 Attaching screenshot...');
        const imageBuffer = Buffer.from(screenshot, 'base64');
        await attachScreenshotToIssue(settings, issue.key, imageBuffer, fileName || 'screenshot.png');
        console.log('✅ Screenshot attached');

        res.json({
            success: true,
            ticketKey: issue.key,
            ticketUrl: `${settings.jiraUrl}/browse/${issue.key}`,
        });
    } catch (err: any) {
        console.error('❌ Create ticket error:', err.message);
        res.status(500).json({
            error: err.message || 'Failed to create Jira ticket',
        });
    }
});

function extractSummary(analysis: string): string {
    // Try to extract a concise summary from the first line of analysis
    const firstLine = analysis.split('\n')[0].replace(/^#+\s*/, '').trim();
    if (firstLine.length > 10 && firstLine.length < 200) {
        return `[Bug] ${firstLine}`;
    }
    return '[Bug] Issue reported via screenshot';
}

function buildDescription(analysis: string, userDescription: string): string {
    let desc = '*AI Analysis (Llama Scout via Groq):*\n';
    desc += `${analysis}\n\n`;

    if (userDescription && userDescription.trim()) {
        desc += '*User Description:*\n';
        desc += `${userDescription}\n\n`;
    }

    desc += '---\n';
    desc += '_Created by Bug Report & Insert_';

    return desc;
}
