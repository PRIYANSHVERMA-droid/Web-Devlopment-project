/* =====================================================
   FOREKEY - MAIN APPLICATION ENTRY (js/app.js)
   Wires navigation, weather search, GPS location,
   theme switcher, typing speed test, and offline games.
===================================================== */

import { getCurrentCoordinates } from './geolocation.js';
import { sanitizeCityName, formatTimestamp } from './utils.js';
import { getCachedWeather, setCachedWeather } from './storage.js';
import {
    fetchWeatherByCity,
    fetchWeatherByCoords,
    fetchWeatherByIpLocation,
    fetchForecastByCoordinates,
    fetchCitySuggestions
} from './weather.js';
import { applyWeatherTheme } from './themes.js';
import { initTypingTest, updateTypingPassageFromWeather } from './typing.js';
import { initTicTacToe, resetTicTacToe } from '../games/tic-tac-toe.js';
import { initSnakeGame, resetSnakePreview, stopSnakeGame } from '../games/snake.js';
import { initOfflineSupport } from './offline.js';

let isFetchingWeather = false;
let lastWeatherAction = null;
let suggestionTimer = null;
let currentSuggestions = [];
let activeSuggestionIndex = -1;
let latestSuggestionRequestId = 0;

/**
 * Renders a normalized weather object into the #weather-card DOM elements,
 * applies the matching body theme, and updates the typing test passage.
 */
function renderWeatherToUI(weather) {
    if (!weather) return;

    const cityNameEl = document.getElementById('city-name');
    const descEl = document.getElementById('weather-description');
    const tempEl = document.getElementById('temperature');
    const highEl = document.getElementById('high-temperature');
    const lowEl = document.getElementById('low-temperature');
    const iconEl = document.getElementById('weather-icon');
    const humidityEl = document.getElementById('humidity');
    const windEl = document.getElementById('wind-speed');
    const feelsEl = document.getElementById('feels-like');
    const updatedEl = document.getElementById('weather-updated');

    // Apply theme and get icon/condition text (preserve dark arcade theme on games.html)
    const themeInfo = document.body.classList.contains('arcade-page')
        ? applyWeatherTheme(0, 0)
        : applyWeatherTheme(weather.weatherCode, weather.isDay);

    if (cityNameEl) {
        cityNameEl.textContent = weather.city;
    }
    if (descEl) {
        descEl.textContent = weather.conditionText || themeInfo.conditionText;
    }
    if (tempEl) {
        tempEl.textContent = `${weather.temperature}°C`;
    }
    if (highEl) {
        highEl.textContent = `${weather.high}°`;
    }
    if (lowEl) {
        lowEl.textContent = `${weather.low}°`;
    }
    if (iconEl) {
        iconEl.textContent = themeInfo.icon;
        iconEl.setAttribute('aria-label', weather.conditionText || themeInfo.conditionText);
    }
    if (humidityEl) {
        humidityEl.textContent = `${weather.humidity}%`;
    }
    if (windEl) {
        windEl.textContent = `${weather.windSpeed} km/h`;
    }
    if (feelsEl) {
        feelsEl.textContent = `${weather.feelsLike}°`;
    }

    if (updatedEl) {
        const timeStr = formatTimestamp(weather.cachedAt || weather.updatedAt);
        if (weather.isCached) {
            updatedEl.textContent = `Cached weather (${timeStr})`;
        } else {
            updatedEl.textContent = `Last updated: ${timeStr}`;
        }
    }

    // Update the typing passage with the new weather report
    updateTypingPassageFromWeather(weather);
}

/**
 * Toggles loading state on search controls and loading message.
 */
function setWeatherLoading(loading) {
    isFetchingWeather = loading;

    const searchBtn = document.getElementById('search-btn');
    const locationBtn = document.getElementById('location-btn');
    const loadingEl = document.getElementById('weather-loading');
    const errorEl = document.getElementById('weather-error');

    if (searchBtn) searchBtn.disabled = loading;
    if (locationBtn) locationBtn.disabled = loading;
    if (loadingEl) loadingEl.hidden = !loading;

    if (loading && errorEl) {
        errorEl.hidden = true;
    }
}

/**
 * Displays a user-friendly weather error message and reveals #weather-error.
 */
function showWeatherError(message) {
    const errorEl = document.getElementById('weather-error');
    const errorTextEl = document.getElementById('weather-error-text');

    if (errorTextEl) {
        errorTextEl.textContent = message || 'Something went wrong while loading weather data.';
    }
    if (errorEl) {
        errorEl.hidden = false;
    }
}

/**
 * Hides the weather error banner.
 */
function hideWeatherError() {
    const errorEl = document.getElementById('weather-error');
    if (errorEl) {
        errorEl.hidden = true;
    }
}

/**
 * Executes a city weather search, updates the UI, and caches the result.
 */
async function handleCitySearch(rawCity) {
    if (isFetchingWeather) return;

    const cleanCity = sanitizeCityName(rawCity);
    if (!cleanCity) {
        showWeatherError('Please enter a city name to search.');
        return;
    }

    lastWeatherAction = () => handleCitySearch(cleanCity);
    setWeatherLoading(true);

    try {
        const weather = await fetchWeatherByCity(cleanCity);
        hideWeatherError();
        setCachedWeather(weather);
        renderWeatherToUI(weather);
    } catch (error) {
        showWeatherError(error.message);

        // If offline or failed, fall back to cached weather if available
        const cached = getCachedWeather();
        if (cached) {
            renderWeatherToUI(cached);
        }
    } finally {
        setWeatherLoading(false);
    }
}

/**
 * Fetches weather using the browser's GPS location.
 */
async function handleLocationWeather() {
    if (isFetchingWeather) return;

    lastWeatherAction = () => handleLocationWeather();
    setWeatherLoading(true);

    try {
        const coords = await getCurrentCoordinates();
        const weather = await fetchWeatherByCoords(coords.latitude, coords.longitude);
        hideWeatherError();
        setCachedWeather(weather);
        renderWeatherToUI(weather);
    } catch (error) {
        showWeatherError(error.message);

        const cached = getCachedWeather();
        if (cached) {
            renderWeatherToUI(cached);
        }
    } finally {
        setWeatherLoading(false);
    }
}

/**
 * Initializes header navigation and mobile hamburger menu toggle.
 */
function initNavigation() {
    const menuToggle = document.getElementById('menu-toggle');
    const navigation = document.getElementById('navigation');
    const navLinks = document.querySelectorAll('.nav-link');

    if (menuToggle && navigation) {
        menuToggle.addEventListener('click', () => {
            const isOpen = navigation.classList.toggle('open');
            navigation.classList.toggle('active', isOpen);
            menuToggle.setAttribute('aria-expanded', String(isOpen));
        });
    }

    navLinks.forEach((link) => {
        link.addEventListener('click', () => {
            navLinks.forEach((item) => item.classList.remove('active'));
            link.classList.add('active');

            if (navigation && menuToggle) {
                navigation.classList.remove('open', 'active');
                menuToggle.setAttribute('aria-expanded', 'false');
            }
        });
    });
}

/**
 * Initializes the offline games launcher cards and window close buttons.
 */
function initGameMenu() {
    const ticWindow = document.getElementById('tic-tac-toe-window');
    const snakeWindow = document.getElementById('snake-window');
    const startButtons = document.querySelectorAll('.game-start-btn[data-game]');
    const closeButtons = document.querySelectorAll('[data-close-game]');

    function closeAllGameWindows() {
        if (ticWindow) ticWindow.hidden = true;
        if (snakeWindow) snakeWindow.hidden = true;
        stopSnakeGame();
    }

    startButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const gameType = btn.getAttribute('data-game');
            closeAllGameWindows();

            if (gameType === 'tic-tac-toe' && ticWindow) {
                resetTicTacToe();
                ticWindow.hidden = false;
                ticWindow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else if (gameType === 'snake' && snakeWindow) {
                resetSnakePreview();
                snakeWindow.hidden = false;
                snakeWindow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        });
    });

    closeButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            closeAllGameWindows();
        });
    });
}

const POPULAR_CITIES = [
    { city: 'New Delhi', region: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.209 },
    { city: 'Mumbai', region: 'Maharashtra', country: 'India', latitude: 19.076, longitude: 72.8777 },
    { city: 'Bengaluru', region: 'Karnataka', country: 'India', latitude: 12.9716, longitude: 77.5946 },
    { city: 'Hyderabad', region: 'Telangana', country: 'India', latitude: 17.385, longitude: 78.4867 },
    { city: 'Chennai', region: 'Tamil Nadu', country: 'India', latitude: 13.0827, longitude: 80.2707 },
    { city: 'Kolkata', region: 'West Bengal', country: 'India', latitude: 22.5726, longitude: 88.3639 },
    { city: 'Pune', region: 'Maharashtra', country: 'India', latitude: 18.5204, longitude: 73.8567 },
    { city: 'Jaipur', region: 'Rajasthan', country: 'India', latitude: 26.9124, longitude: 75.7873 },
    { city: 'San Francisco', region: 'California', country: 'United States', latitude: 37.7749, longitude: -122.4194 },
    { city: 'New York', region: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.006 },
    { city: 'London', region: 'England', country: 'United Kingdom', latitude: 51.5074, longitude: -0.1278 },
    { city: 'Tokyo', region: 'Tokyo', country: 'Japan', latitude: 35.6762, longitude: 139.6503 },
    { city: 'Paris', region: 'Île-de-France', country: 'France', latitude: 48.8566, longitude: 2.3522 },
    { city: 'Sydney', region: 'New South Wales', country: 'Australia', latitude: -33.8688, longitude: 151.2093 },
    { city: 'Dubai', region: 'Dubai', country: 'United Arab Emirates', latitude: 25.2048, longitude: 55.2708 }
];

/**
 * Hides and clears the city autocomplete dropdown.
 */
function hideCitySuggestions() {
    const listEl = document.getElementById('city-suggestions');
    currentSuggestions = [];
    activeSuggestionIndex = -1;
    if (listEl) {
        listEl.innerHTML = '';
        listEl.hidden = true;
    }
}

/**
 * Highlights the active suggestion item during keyboard navigation.
 */
function updateActiveSuggestionHighlight() {
    const listEl = document.getElementById('city-suggestions');
    if (!listEl) return;

    const items = listEl.querySelectorAll('.city-suggestion-item');
    items.forEach((item, index) => {
        item.classList.toggle('active', index === activeSuggestionIndex);
    });
}

/**
 * Loads weather directly for a selected suggestion object.
 */
async function handleSelectSuggestion(item) {
    if (!item || isFetchingWeather) return;

    const cityInput = document.getElementById('city-input');
    if (cityInput) {
        cityInput.value = item.city;
    }
    hideCitySuggestions();

    lastWeatherAction = () => handleSelectSuggestion(item);
    setWeatherLoading(true);

    try {
        const weather = await fetchForecastByCoordinates(
            item.latitude,
            item.longitude,
            item.city,
            item.country
        );
        hideWeatherError();
        setCachedWeather(weather);
        renderWeatherToUI(weather);
    } catch (error) {
        showWeatherError(error.message);
        const cached = getCachedWeather();
        if (cached) {
            renderWeatherToUI(cached);
        }
    } finally {
        setWeatherLoading(false);
    }
}

/**
 * Renders an array of city suggestion objects into #city-suggestions.
 */
function renderCitySuggestions(suggestions) {
    const listEl = document.getElementById('city-suggestions');
    if (!listEl) return;

    if (!Array.isArray(suggestions) || suggestions.length === 0) {
        hideCitySuggestions();
        return;
    }

    currentSuggestions = suggestions;
    activeSuggestionIndex = -1;
    listEl.innerHTML = '';

    suggestions.forEach((item, index) => {
        const li = document.createElement('li');
        li.className = 'city-suggestion-item';
        li.setAttribute('role', 'option');
        li.setAttribute('data-index', String(index));

        const mainDiv = document.createElement('div');
        mainDiv.className = 'suggestion-main';

        const pinSpan = document.createElement('span');
        pinSpan.className = 'suggestion-pin';
        pinSpan.setAttribute('aria-hidden', 'true');
        pinSpan.textContent = '📍';

        const citySpan = document.createElement('span');
        citySpan.className = 'suggestion-city';
        citySpan.textContent = item.city;

        mainDiv.appendChild(pinSpan);
        mainDiv.appendChild(citySpan);

        const regionSpan = document.createElement('span');
        regionSpan.className = 'suggestion-region';
        const locationParts = [];
        if (item.region && item.region !== item.city) {
            locationParts.push(item.region);
        }
        if (item.country) {
            locationParts.push(item.country);
        }
        regionSpan.textContent = locationParts.join(', ');

        li.appendChild(mainDiv);
        li.appendChild(regionSpan);

        li.addEventListener('mousedown', (event) => {
            // mousedown fires before input blur so selection is instant
            event.preventDefault();
            handleSelectSuggestion(item);
        });

        listEl.appendChild(li);
    });

    listEl.hidden = false;
}

/**
 * Filters built-in popular cities for instant local suggestions.
 */
function getLocalPopularSuggestions(query) {
    const clean = sanitizeCityName(query).toLowerCase();
    if (!clean) return [];

    return POPULAR_CITIES.filter((item) => {
        return (
            item.city.toLowerCase().startsWith(clean) ||
            item.city.toLowerCase().includes(clean) ||
            item.country.toLowerCase().startsWith(clean)
        );
    }).slice(0, 5);
}

/**
 * Automatically detects the user's current location on page startup
 * (trying browser GPS first, then falling back to IP location if GPS is denied/unavailable)
 * so the user immediately sees their local weather without having to click "Use Location".
 */
async function autoLoadCurrentLocationWeather() {
    if (isFetchingWeather || !navigator.onLine) {
        return;
    }

    lastWeatherAction = () => autoLoadCurrentLocationWeather();
    setWeatherLoading(true);

    try {
        // 1. Try accurate browser GPS coordinates first
        const coords = await getCurrentCoordinates(6000);
        const weather = await fetchWeatherByCoords(coords.latitude, coords.longitude);
        hideWeatherError();
        setCachedWeather(weather);
        renderWeatherToUI(weather);
    } catch (gpsError) {
        // 2. If GPS permission is denied or unavailable on startup, fall back to IP geolocation
        try {
            const ipWeather = await fetchWeatherByIpLocation();
            hideWeatherError();
            setCachedWeather(ipWeather);
            renderWeatherToUI(ipWeather);
        } catch (ipError) {
            // Keep cached weather on screen if both fail silently on initial load
            const cached = getCachedWeather();
            if (cached) {
                renderWeatherToUI(cached);
            }
        }
    } finally {
        setWeatherLoading(false);
    }
}

/**
 * Initializes weather search form, live autocomplete suggestions, location button, and startup weather.
 */
function initWeatherSection() {
    const searchForm = document.getElementById('weather-search-form');
    const cityInput = document.getElementById('city-input');
    const locationBtn = document.getElementById('location-btn');
    const retryBtn = document.getElementById('weather-retry-btn');

    if (searchForm && cityInput) {
        searchForm.addEventListener('submit', (event) => {
            event.preventDefault();
            if (activeSuggestionIndex >= 0 && currentSuggestions[activeSuggestionIndex]) {
                handleSelectSuggestion(currentSuggestions[activeSuggestionIndex]);
                return;
            }
            hideCitySuggestions();
            handleCitySearch(cityInput.value);
        });

        // Live autocomplete as the user types
        cityInput.addEventListener('input', () => {
            const query = sanitizeCityName(cityInput.value);

            if (suggestionTimer) {
                clearTimeout(suggestionTimer);
            }

            if (!query) {
                hideCitySuggestions();
                return;
            }

            // Show immediate local matches first
            const localMatches = getLocalPopularSuggestions(query);
            if (localMatches.length > 0) {
                renderCitySuggestions(localMatches);
            }

            if (query.length < 2) {
                return;
            }

            const requestId = ++latestSuggestionRequestId;
            suggestionTimer = setTimeout(async () => {
                const remoteMatches = await fetchCitySuggestions(query);
                if (requestId !== latestSuggestionRequestId) {
                    return;
                }
                if (remoteMatches.length > 0) {
                    renderCitySuggestions(remoteMatches);
                } else if (localMatches.length === 0) {
                    hideCitySuggestions();
                }
            }, 220);
        });

        // Keyboard navigation (ArrowDown, ArrowUp, Enter, Escape)
        cityInput.addEventListener('keydown', (event) => {
            if (currentSuggestions.length === 0) return;

            if (event.key === 'ArrowDown') {
                event.preventDefault();
                activeSuggestionIndex = (activeSuggestionIndex + 1) % currentSuggestions.length;
                updateActiveSuggestionHighlight();
            } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                activeSuggestionIndex =
                    (activeSuggestionIndex - 1 + currentSuggestions.length) % currentSuggestions.length;
                updateActiveSuggestionHighlight();
            } else if (event.key === 'Enter' && activeSuggestionIndex >= 0) {
                event.preventDefault();
                handleSelectSuggestion(currentSuggestions[activeSuggestionIndex]);
            } else if (event.key === 'Escape') {
                hideCitySuggestions();
            }
        });
    }

    // Close suggestions when clicking outside the search form
    document.addEventListener('click', (event) => {
        if (searchForm && !searchForm.contains(event.target)) {
            hideCitySuggestions();
        }
    });

    if (locationBtn) {
        locationBtn.addEventListener('click', () => {
            hideCitySuggestions();
            handleLocationWeather();
        });
    }

    if (retryBtn) {
        retryBtn.addEventListener('click', () => {
            if (typeof lastWeatherAction === 'function') {
                lastWeatherAction();
            } else if (cityInput && sanitizeCityName(cityInput.value)) {
                handleCitySearch(cityInput.value);
            }
        });
    }

    // 1. Show cached weather immediately if available so the UI is never blank
    const cached = getCachedWeather();
    if (cached) {
        renderWeatherToUI(cached);
    }

    // 2. Automatically fetch live weather for the user's current location on page open
    if (navigator.onLine && (searchForm || !cached)) {
        autoLoadCurrentLocationWeather();
    }
}

/**
 * Main entry point on DOMContentLoaded.
 */
document.addEventListener('DOMContentLoaded', () => {
    initOfflineSupport();
    initNavigation();
    initTypingTest();
    initTicTacToe();
    initSnakeGame();
    initGameMenu();
    initWeatherSection();
});
