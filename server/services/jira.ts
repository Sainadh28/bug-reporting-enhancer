import axios from 'axios';
import FormData from 'form-data';

interface JiraSettings {
    jiraUrl: string;
    projectKey: string;
    email: string;
    apiToken: string;
    issueType: string;
}

interface JiraIssueResponse {
    id: string;
    key: string;
    self: string;
}

function getAuthHeader(settings: JiraSettings): string {
    return `Basic ${Buffer.from(`${settings.email}:${settings.apiToken}`).toString('base64')}`;
}

export async function createJiraIssue(
    settings: JiraSettings,
    summary: string,
    description: string
): Promise<JiraIssueResponse> {
    const response = await axios.post(
        `${settings.jiraUrl}/rest/api/2/issue`,
        {
            fields: {
                project: {
                    key: settings.projectKey,
                },
                summary,
                description,
                issuetype: {
                    name: settings.issueType || 'Bug',
                },
            },
        },
        {
            headers: {
                Authorization: getAuthHeader(settings),
                'Content-Type': 'application/json',
            },
            timeout: 15000,
        }
    );

    return response.data;
}

export async function attachScreenshotToIssue(
    settings: JiraSettings,
    issueKey: string,
    imageBuffer: Buffer,
    fileName: string
): Promise<void> {
    const form = new FormData();
    form.append('file', imageBuffer, {
        filename: fileName,
        contentType: 'image/png',
    });

    await axios.post(
        `${settings.jiraUrl}/rest/api/2/issue/${issueKey}/attachments`,
        form,
        {
            headers: {
                Authorization: getAuthHeader(settings),
                'X-Atlassian-Token': 'no-check',
                ...form.getHeaders(),
            },
            timeout: 30000,
        }
    );
}
