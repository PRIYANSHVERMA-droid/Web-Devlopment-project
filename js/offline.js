/* =====================================================
   FOREKEY - OFFLINE STATUS & SERVICE WORKER (js/offline.js)
   Monitors network status, switches to Offline Games view
   when offline, and registers sw.js.
===================================================== */

/**
 * Updates the #connection-status banner and toggles Offline Games mode
 * based on navigator.onLine.
 */
export function updateConnectionStatus() {
    const statusBanner = document.getElementById('connection-status');
    const messageEl = document.getElementById('connection-message');
    const weatherSection = document.getElementById('weather');
    const typingSection = document.getElementById('typing');
    const gamesSection = document.getElementById('games');

    const isOffline = !navigator.onLine;

    if (statusBanner) {
        if (isOffline) {
            if (messageEl) {
                messageEl.textContent = "⚡ YOU'RE OFFLINE, LET'S PLAY! — Offline Arcade Mode Active";
            }
            statusBanner.hidden = false;
        } else {
            statusBanner.hidden = true;
        }
    }

    // When offline, show ONLY the Games page/section
    if (isOffline) {
        document.body.classList.add('offline-arcade-mode');

        if (weatherSection && gamesSection) {
            weatherSection.hidden = true;
        }
        if (typingSection && gamesSection) {
            typingSection.hidden = true;
        }
        if (gamesSection) {
            gamesSection.hidden = false;
        }

        // If the user is on the standalone typing page without a games section, redirect to games.html
        const currentPath = window.location.pathname.toLowerCase();
        if (!gamesSection && currentPath.endsWith('typing.html')) {
            window.location.href = './games.html';
        }
    } else {
        document.body.classList.remove('offline-arcade-mode');

        if (weatherSection) {
            weatherSection.hidden = false;
        }
        if (typingSection) {
            typingSection.hidden = false;
        }
    }
}

/**
 * Registers the Service Worker (sw.js) for offline app-shell caching.
 */
function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) {
        return;
    }

    // Service workers require http:// or https:// (not file://)
    if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') {
        return;
    }

    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {
            // Silently ignore registration issues in restricted environments
        });
    });
}

/**
 * Initializes online/offline event listeners and Service Worker registration.
 */
export function initOfflineSupport() {
    updateConnectionStatus();

    window.addEventListener('online', updateConnectionStatus);
    window.addEventListener('offline', updateConnectionStatus);

    registerServiceWorker();
}
