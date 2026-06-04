import { navigateTo, showToast } from '../main';

let screenshotFile: File | null = null;
let screenshotBase64: string | null = null;

export function renderMainPage(container: HTMLElement): void {
    container.innerHTML = `
    <div class="container">
      <div class="header">
        <h1><i class="fas fa-bug" style="margin-right: 8px;"></i>Bug Report & Insert</h1>
        <button class="header-btn" id="settings-btn" title="Settings">
          <i class="fas fa-gear"></i>
        </button>
      </div>
      <div class="body-content">
        <div class="drop-zone" id="drop-zone">
          <div class="drop-zone-icon">
            <i class="fas fa-cloud-arrow-up"></i>
          </div>
          <div class="drop-zone-text">Drop your screenshot here</div>
          <div class="drop-zone-hint">or click to browse — PNG, JPG, GIF up to 10MB</div>
          <input type="file" id="file-input" accept="image/*" />
        </div>

        <div class="form-group">
          <label for="description">Description</label>
          <textarea id="description" placeholder="Describe the bug you encountered..."></textarea>
        </div>

        <div class="btn-group" style="margin-top: 24px;">
          <button class="btn btn-primary" id="create-ticket-btn">
            <i class="fas fa-ticket"></i>
            Create Jira Ticket
          </button>
        </div>
      </div>
    </div>
  `;

    setupDropZone();
    setupSettingsButton();
    setupCreateTicket();
}

function setupDropZone(): void {
    const dropZone = document.getElementById('drop-zone')!;
    const fileInput = document.getElementById('file-input') as HTMLInputElement;

    dropZone.addEventListener('click', () => {
        if (!screenshotFile) {
            fileInput.click();
        }
    });

    fileInput.addEventListener('change', () => {
        if (fileInput.files && fileInput.files[0]) {
            handleFile(fileInput.files[0]);
        }
    });

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        if (e.dataTransfer?.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
        }
    });
}

function handleFile(file: File): void {
    if (!file.type.startsWith('image/')) {
        showToast('Please upload an image file', 'error');
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        showToast('File size must be under 10MB', 'error');
        return;
    }

    screenshotFile = file;

    const reader = new FileReader();
    reader.onload = (e) => {
        screenshotBase64 = (e.target?.result as string).split(',')[1];
        showPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
}

function showPreview(dataUrl: string): void {
    const dropZone = document.getElementById('drop-zone')!;
    dropZone.classList.add('has-image');
    dropZone.innerHTML = `
    <img src="${dataUrl}" class="screenshot-preview" alt="Screenshot preview" />
    <button class="remove-image" id="remove-image-btn" title="Remove screenshot">
      <i class="fas fa-xmark"></i>
    </button>
  `;

    document.getElementById('remove-image-btn')!.addEventListener('click', (e) => {
        e.stopPropagation();
        removeScreenshot();
    });
}

function removeScreenshot(): void {
    screenshotFile = null;
    screenshotBase64 = null;
    const dropZone = document.getElementById('drop-zone')!;
    dropZone.classList.remove('has-image');
    dropZone.innerHTML = `
    <div class="drop-zone-icon">
      <i class="fas fa-cloud-arrow-up"></i>
    </div>
    <div class="drop-zone-text">Drop your screenshot here</div>
    <div class="drop-zone-hint">or click to browse — PNG, JPG, GIF up to 10MB</div>
    <input type="file" id="file-input" accept="image/*" />
  `;
    setupDropZone();
}

function setupSettingsButton(): void {
    document.getElementById('settings-btn')!.addEventListener('click', () => {
        navigateTo('settings');
    });
}

function setupCreateTicket(): void {
    document.getElementById('create-ticket-btn')!.addEventListener('click', async () => {
        const description = (document.getElementById('description') as HTMLTextAreaElement).value;

        if (!screenshotBase64) {
            showToast('Please upload a screenshot first', 'error');
            return;
        }

        const btn = document.getElementById('create-ticket-btn') as HTMLButtonElement;
        const originalContent = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<div class="spinner"></div> Creating Ticket...';

        try {
            const response = await fetch('/api/create-ticket', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    screenshot: screenshotBase64,
                    fileName: screenshotFile?.name || 'screenshot.png',
                    mimeType: screenshotFile?.type || 'image/png',
                    description,
                }),
            });

            const data = await response.json();

            if (response.ok) {
                showToast(`Ticket ${data.ticketKey} created successfully!`, 'success');
                // Reset form
                removeScreenshot();
                (document.getElementById('description') as HTMLTextAreaElement).value = '';
            } else {
                showToast(data.error || 'Failed to create ticket', 'error');
            }
        } catch (err) {
            showToast('Network error. Is the server running?', 'error');
        } finally {
            btn.disabled = false;
            btn.innerHTML = originalContent;
        }
    });
}
