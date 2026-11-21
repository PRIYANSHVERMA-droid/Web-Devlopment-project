/* =====================================================
   FOREKEY - WEATHER THEME MAPPER (js/themes.js)
   Maps Open-Meteo WMO weather codes & day/night state
   to CSS theme classes, readable text, and emoji icons.
===================================================== */

const THEME_CLASSES = [
    'theme-sunny',
    'theme-cloudy',
    'theme-rainy',
    'theme-snowy',
    'theme-stormy',
    'theme-night'
];

/**
 * Maps a WMO weather code and isDay (1 = day, 0 = night)
 * to a theme class, condition label, and weather icon.
 */
export function getWeatherThemeInfo(weatherCode, isDay = 1) {
    const code = Number(weatherCode);
    const daytime = Number(isDay) !== 0;

    // 0, 1: Clear Sky / Mostly Sunny (or Clear Night)
    if (code === 0 || code === 1) {
        if (!daytime) {
            return {
                themeClass: 'theme-night',
                conditionText: code === 0 ? 'Clear Night' : 'Mostly Clear Night',
                icon: '🌙'
            };
        }
        return {
            themeClass: 'theme-sunny',
            conditionText: code === 0 ? 'Clear Sky' : 'Mostly Sunny',
            icon: '☀️'
        };
    }

    // 2, 3, 45, 48: Partly Cloudy / Overcast / Foggy
    if (code === 2) {
        return {
            themeClass: 'theme-cloudy',
            conditionText: 'Partly Cloudy',
            icon: '⛅'
        };
    }
    if (code === 3) {
        return {
            themeClass: 'theme-cloudy',
            conditionText: 'Overcast',
            icon: '☁️'
        };
    }
    if (code === 45 || code === 48) {
        return {
            themeClass: 'theme-cloudy',
            conditionText: 'Foggy',
            icon: '☁️'
        };
    }

    // 51-67, 80-82: Drizzle / Rainy / Rain Showers
    if (code >= 51 && code <= 57) {
        return {
            themeClass: 'theme-rainy',
            conditionText: 'Light Drizzle',
            icon: '🌧️'
        };
    }
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
        return {
            themeClass: 'theme-rainy',
            conditionText: code >= 80 ? 'Rain Showers' : 'Rainy',
            icon: '🌧️'
        };
    }

    // 71-77, 85-86: Snowfall / Snow Showers
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
        return {
            themeClass: 'theme-snowy',
            conditionText: code >= 85 ? 'Snow Showers' : 'Snowfall',
            icon: '❄️'
        };
    }

    // 95, 96, 99: Thunderstorm
    if (code === 95 || code === 96 || code === 99) {
        return {
            themeClass: 'theme-stormy',
            conditionText: 'Thunderstorm',
            icon: '⛈️'
        };
    }

    // Default fallback
    return {
        themeClass: daytime ? 'theme-sunny' : 'theme-night',
        conditionText: daytime ? 'Mostly Sunny' : 'Clear Night',
        icon: daytime ? '☀️' : '🌙'
    };
}

/**
 * Applies the matching weather theme class to document.body.
 */
export function applyWeatherTheme(weatherCode, isDay = 1) {
    const info = getWeatherThemeInfo(weatherCode, isDay);

    if (document.body) {
        THEME_CLASSES.forEach((cls) => {
            document.body.classList.remove(cls);
        });
        document.body.classList.add(info.themeClass);
    }

    return info;
}
