import './style.css';
import { renderMainPage } from './pages/main';
import { renderSettingsPage } from './pages/settings';

type Page = 'main' | 'settings';

let currentPage: Page = 'main';

export function navigateTo(page: Page): void {
    currentPage = page;
    renderApp();
}

export function showToast(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icon = type === 'success' ? 'fa-circle-check' : type === 'error' ? 'fa-circle-xmark' : 'fa-circle-info';
    toast.innerHTML = `<i class="fas ${icon}"></i> ${message}`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(20px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

function renderApp(): void {
    const app = document.getElementById('app')!;
    app.innerHTML = '';

    if (currentPage === 'main') {
        renderMainPage(app);
    } else {
        renderSettingsPage(app);
    }
}

renderApp();
