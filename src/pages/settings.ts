import { navigateTo, showToast } from '../main';

interface Settings {
  jiraUrl: string;
  projectKey: string;
  email: string;
  apiToken: string;
  issueType: string;
  groqApiKey: string;
}

export function renderSettingsPage(container: HTMLElement): void {
  container.innerHTML = `
    <div class="container">
      <div class="header">
        <div style="display: flex; align-items: center; gap: 12px;">
          <button class="header-btn" id="back-btn" title="Back to main">
            <i class="fas fa-arrow-left"></i>
          </button>
          <h1>Settings</h1>
        </div>
      </div>
      <div class="body-content">
        <div class="section-title">Jira Configuration</div>

        <div class="form-group">
          <label for="jira-url">Jira URL</label>
          <input type="url" id="jira-url" placeholder="https://your-domain.atlassian.net" />
        </div>

        <div class="form-group">
          <label for="project-key">Project Key</label>
          <input type="text" id="project-key" placeholder="e.g. PROJ" />
        </div>

        <div class="form-group">
          <label for="jira-email">Email</label>
          <input type="email" id="jira-email" placeholder="your-email@company.com" />
        </div>

        <div class="form-group">
          <label for="api-token">API Token</label>
          <input type="password" id="api-token" placeholder="Your Jira API token" />
        </div>

        <div class="form-group">
          <label for="issue-type">Issue Type</label>
          <select id="issue-type">
            <option value="Bug" selected>Bug</option>
            <option value="Task">Task</option>
            <option value="Story">Story</option>
            <option value="Epic">Epic</option>
          </select>
        </div>

        <button class="btn btn-test" id="test-jira-btn" style="margin-top: 12px;">
          <i class="fas fa-plug"></i> Test Jira Connection
        </button>

        <div class="section-title">Groq Configuration</div>

        <div class="form-group">
          <label for="groq-api-key">Groq API Key</label>
          <input type="password" id="groq-api-key" placeholder="Your Groq API key (console.groq.com)" />
        </div>

        <button class="btn btn-test" id="test-groq-btn" style="margin-top: 12px;">
          <i class="fas fa-plug"></i> Test Groq Connection
        </button>

        <div class="btn-group">
          <button class="btn btn-primary" id="save-btn">
            <i class="fas fa-floppy-disk"></i> Save Settings
          </button>
        </div>
      </div>
    </div>
  `;

  loadSettings();
  setupBackButton();
  setupSaveButton();
  setupTestButtons();
}

async function loadSettings(): Promise<void> {
  try {
    const response = await fetch('/api/settings');
    if (response.ok) {
      const settings: Settings = await response.json();
      (document.getElementById('jira-url') as HTMLInputElement).value = settings.jiraUrl || '';
      (document.getElementById('project-key') as HTMLInputElement).value = settings.projectKey || '';
      (document.getElementById('jira-email') as HTMLInputElement).value = settings.email || '';
      (document.getElementById('api-token') as HTMLInputElement).value = settings.apiToken || '';
      (document.getElementById('issue-type') as HTMLSelectElement).value = settings.issueType || 'Bug';
      (document.getElementById('groq-api-key') as HTMLInputElement).value = settings.groqApiKey || '';
    }
  } catch {
    // Settings not saved yet, that's fine
  }
}

function getFormValues(): Settings {
  return {
    jiraUrl: (document.getElementById('jira-url') as HTMLInputElement).value.replace(/\/+$/, ''),
    projectKey: (document.getElementById('project-key') as HTMLInputElement).value.trim(),
    email: (document.getElementById('jira-email') as HTMLInputElement).value.trim(),
    apiToken: (document.getElementById('api-token') as HTMLInputElement).value,
    issueType: (document.getElementById('issue-type') as HTMLSelectElement).value,
    groqApiKey: (document.getElementById('groq-api-key') as HTMLInputElement).value,
  };
}

function setupBackButton(): void {
  document.getElementById('back-btn')!.addEventListener('click', () => {
    navigateTo('main');
  });
}

function setupSaveButton(): void {
  document.getElementById('save-btn')!.addEventListener('click', async () => {
    const btn = document.getElementById('save-btn') as HTMLButtonElement;
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner"></div> Saving...';

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(getFormValues()),
      });

      if (response.ok) {
        showToast('Settings saved successfully!', 'success');
      } else {
        showToast('Failed to save settings', 'error');
      }
    } catch {
      showToast('Network error. Is the server running?', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = original;
    }
  });
}

function setupTestButtons(): void {
  // Test Jira Connection
  document.getElementById('test-jira-btn')!.addEventListener('click', async () => {
    const btn = document.getElementById('test-jira-btn') as HTMLButtonElement;
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner" style="border-color: rgba(59,130,246,0.3); border-top-color: var(--primary);"></div> Testing...';

    try {
      const settings = getFormValues();
      const response = await fetch('/api/test-jira', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jiraUrl: settings.jiraUrl,
          email: settings.email,
          apiToken: settings.apiToken,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        showToast(`Jira connected! Logged in as: ${data.displayName}`, 'success');
      } else {
        showToast(data.error || 'Jira connection failed', 'error');
      }
    } catch {
      showToast('Network error. Is the server running?', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = original;
    }
  });

  // Test Groq Connection
  document.getElementById('test-groq-btn')!.addEventListener('click', async () => {
    const btn = document.getElementById('test-groq-btn') as HTMLButtonElement;
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner" style="border-color: rgba(59,130,246,0.3); border-top-color: var(--primary);"></div> Testing...';

    try {
      const settings = getFormValues();
      const response = await fetch('/api/test-groq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ groqApiKey: settings.groqApiKey }),
      });

      const data = await response.json();

      if (response.ok) {
        showToast('Groq API connection successful!', 'success');
      } else {
        showToast(data.error || 'Groq connection failed', 'error');
      }
    } catch {
      showToast('Network error. Is the server running?', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = original;
    }
  });
}
