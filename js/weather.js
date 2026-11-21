/* =====================================================
   FOREKEY - OPEN-METEO WEATHER API MODULE (js/weather.js)
   Fetches geocoding and live weather forecast data
===================================================== */

import { sanitizeCityName } from './utils.js';
import { getWeatherThemeInfo } from './themes.js';

/**
 * Looks up latitude, longitude, and display name for a searched city.
 */
export async function geocodeCity(rawCity) {
    const cleanCity = sanitizeCityName(rawCity);
    if (!cleanCity) {
        throw new Error('Please enter a valid city name.');
    }

    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCity)}&count=1&language=en&format=json`;

    let response;
    try {
        response = await fetch(url);
    } catch (networkError) {
        throw new Error('Unable to connect to the weather service. Please check your internet connection.');
    }

    if (!response.ok) {
        throw new Error('Weather search service is temporarily unavailable. Please try again.');
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error('City not found. Please check the spelling and try again.');
    }

    const match = data.results[0];
    return {
        city: match.name,
        country: match.country || '',
        latitude: match.latitude,
        longitude: match.longitude
    };
}

/**
 * Fetches up to 5 matching city suggestions for live search autocomplete.
 */
export async function fetchCitySuggestions(rawQuery) {
    const cleanQuery = sanitizeCityName(rawQuery);
    if (!cleanQuery || cleanQuery.length < 2) {
        return [];
    }

    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanQuery)}&count=5&language=en&format=json`;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            return [];
        }
        const data = await response.json();
        if (!data || !Array.isArray(data.results)) {
            return [];
        }

        return data.results.map((item) => ({
            city: item.name,
            region: item.admin1 || '',
            country: item.country || '',
            latitude: item.latitude,
            longitude: item.longitude
        }));
    } catch (error) {
        return [];
    }
}

/**
 * Reverse-geocodes GPS coordinates into a human-readable city name.
 * Falls back gracefully to "Your Location" if offline or unavailable.
 */
export async function reverseGeocodeCoordinates(latitude, longitude) {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&localityLanguage=en`;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            return { city: 'Your Location', country: '' };
        }
        const data = await response.json();
        const city = data.city || data.locality || data.principalSubdivision || 'Your Location';
        const country = data.countryName || '';
        return { city, country };
    } catch (error) {
        return { city: 'Your Location', country: '' };
    }
}

/**
 * Fetches current weather and daily high/low from Open-Meteo for given coordinates.
 */
export async function fetchForecastByCoordinates(latitude, longitude, cityLabel = 'Your Location', countryLabel = '') {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto`;

    let response;
    try {
        response = await fetch(url);
    } catch (networkError) {
        throw new Error('Network error while fetching weather forecast. Please check your internet connection.');
    }

    if (!response.ok) {
        throw new Error('Unable to load weather forecast right now. Please try again.');
    }

    const data = await response.json();
    if (!data || !data.current) {
        throw new Error('Incomplete weather data received from server.');
    }

    const current = data.current;
    const daily = data.daily || {};

    const temp = Math.round(Number(current.temperature_2m));
    const feelsLike = Math.round(Number(current.apparent_temperature));
    const humidity = Math.round(Number(current.relative_humidity_2m));
    const windSpeed = Math.round(Number(current.wind_speed_10m));
    const weatherCode = Number(current.weather_code ?? 0);
    const isDay = Number(current.is_day ?? 1);

    const high = Array.isArray(daily.temperature_2m_max) && daily.temperature_2m_max.length > 0
        ? Math.round(Number(daily.temperature_2m_max[0]))
        : temp;

    const low = Array.isArray(daily.temperature_2m_min) && daily.temperature_2m_min.length > 0
        ? Math.round(Number(daily.temperature_2m_min[0]))
        : temp;

    const themeInfo = getWeatherThemeInfo(weatherCode, isDay);

    return {
        city: cityLabel,
        country: countryLabel,
        temperature: temp,
        high: high,
        low: low,
        humidity: humidity,
        windSpeed: windSpeed,
        feelsLike: feelsLike,
        weatherCode: weatherCode,
        isDay: isDay,
        conditionText: themeInfo.conditionText,
        updatedAt: new Date().toISOString(),
        isCached: false
    };
}

/**
 * End-to-end helper: searches by city name and returns normalized weather data.
 */
export async function fetchWeatherByCity(rawCity) {
    const place = await geocodeCity(rawCity);
    return fetchForecastByCoordinates(place.latitude, place.longitude, place.city, place.country);
}

/**
 * End-to-end helper: fetches weather for GPS coordinates with reverse geocoding.
 */
export async function fetchWeatherByCoords(latitude, longitude) {
    const place = await reverseGeocodeCoordinates(latitude, longitude);
    return fetchForecastByCoordinates(latitude, longitude, place.city, place.country);
}

/**
 * Fallback helper: detects approximate user location via BigDataCloud client-side IP geolocation
 * when browser GPS permission is not granted on startup, then fetches live Open-Meteo weather.
 */
export async function fetchWeatherByIpLocation() {
    const url = 'https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en';

    const response = await fetch(url);
    if (!response.ok) {
        throw new Error('Unable to auto-detect your location.');
    }

    const data = await response.json();
    const latitude = Number(data.latitude);
    const longitude = Number(data.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        throw new Error('Could not determine location coordinates.');
    }

    const city = data.city || data.locality || data.principalSubdivision || 'Your Location';
    const country = data.countryName || '';

    return fetchForecastByCoordinates(latitude, longitude, city, country);
}
