/* =====================================================
   FOREKEY - LOCAL STORAGE WRAPPER (js/storage.js)
   Safely reads and saves best scores and cached weather
===================================================== */

const KEYS = {
    BEST_WPM: 'forekey_best_wpm',
    SNAKE_BEST: 'forekey_snake_best',
    CACHED_WEATHER: 'forekey_cached_weather'
};

/**
 * Reads the user's personal best typing WPM (default 0).
 */
export function getBestWpm() {
    try {
        const raw = localStorage.getItem(KEYS.BEST_WPM);
        const parsed = Number(raw);
        return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
    } catch (error) {
        return 0;
    }
}

/**
 * Saves a new personal best typing WPM if it beats the existing record.
 */
export function setBestWpm(wpm) {
    try {
        const cleanWpm = Math.max(0, Math.round(Number(wpm) || 0));
        localStorage.setItem(KEYS.BEST_WPM, String(cleanWpm));
    } catch (error) {
        // Ignore storage errors in private browsing mode
    }
}

/**
 * Reads the user's Snake high score (default 0).
 */
export function getSnakeBest() {
    try {
        const raw = localStorage.getItem(KEYS.SNAKE_BEST);
        const parsed = Number(raw);
        return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
    } catch (error) {
        return 0;
    }
}

/**
 * Saves the user's Snake high score.
 */
export function setSnakeBest(score) {
    try {
        const cleanScore = Math.max(0, Math.round(Number(score) || 0));
        localStorage.setItem(KEYS.SNAKE_BEST, String(cleanScore));
    } catch (error) {
        // Ignore storage errors in private browsing mode
    }
}

/**
 * Reads the last cached weather object from localStorage, or null if none exists.
 */
export function getCachedWeather() {
    try {
        const raw = localStorage.getItem(KEYS.CACHED_WEATHER);
        if (!raw) {
            return null;
        }
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || !parsed.city) {
            return null;
        }
        return {
            ...parsed,
            isCached: true
        };
    } catch (error) {
        return null;
    }
}

/**
 * Saves the normalized weather object to localStorage with a cachedAt timestamp.
 */
export function setCachedWeather(weatherData) {
    try {
        if (!weatherData || typeof weatherData !== 'object') {
            return;
        }
        const payload = {
            ...weatherData,
            cachedAt: weatherData.updatedAt || new Date().toISOString(),
            isCached: true
        };
        localStorage.setItem(KEYS.CACHED_WEATHER, JSON.stringify(payload));
    } catch (error) {
        // Ignore storage errors in private browsing mode
    }
}
