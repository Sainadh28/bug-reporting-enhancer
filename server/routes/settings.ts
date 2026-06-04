import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SETTINGS_PATH = path.join(__dirname, '..', '..', 'settings.json');

export const settingsRouter = Router();

interface Settings {
    jiraUrl: string;
    projectKey: string;
    email: string;
    apiToken: string;
    issueType: string;
    groqApiKey: string;
}

const DEFAULT_SETTINGS: Settings = {
    jiraUrl: '',
    projectKey: '',
    email: '',
    apiToken: '',
    issueType: 'Bug',
    groqApiKey: '',
};

export function loadSettings(): Settings {
    try {
        if (fs.existsSync(SETTINGS_PATH)) {
            const data = fs.readFileSync(SETTINGS_PATH, 'utf-8');
            return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
        }
    } catch (err) {
        console.error('Error loading settings:', err);
    }
    return { ...DEFAULT_SETTINGS };
}

settingsRouter.get('/settings', (_req: Request, res: Response) => {
    const settings = loadSettings();
    res.json(settings);
});

settingsRouter.post('/settings', (req: Request, res: Response) => {
    try {
        const settings: Settings = {
            jiraUrl: req.body.jiraUrl || '',
            projectKey: req.body.projectKey || '',
            email: req.body.email || '',
            apiToken: req.body.apiToken || '',
            issueType: req.body.issueType || 'Bug',
            groqApiKey: req.body.groqApiKey || '',
        };
        fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2));
        res.json({ success: true });
    } catch (err) {
        console.error('Error saving settings:', err);
        res.status(500).json({ error: 'Failed to save settings' });
    }
});
