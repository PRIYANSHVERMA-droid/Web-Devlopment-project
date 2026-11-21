# ForeKey — Weather Powered Speed Test

**ForeKey** is a responsive client-side web application built with vanilla **HTML5**, **CSS3**, and **ES6 JavaScript Modules**. It fetches real-time local weather for any searched city or GPS location, dynamically switches the page theme to match the live weather condition, generates a custom typing speed test passage from the weather report, and includes playable offline arcade games (**Tic-Tac-Toe** and **Snake**) backed by a **Service Worker**.

---

## ✨ Key Features

1. **Live Weather Dashboard**
   - Search any city worldwide or use your current GPS coordinates (`navigator.geolocation`).
   - Displays temperature, daily high/low, humidity, wind speed, "feels like" temperature, and condition icon.
   - Caches the latest weather data in `localStorage` with a saved timestamp for offline viewing.

2. **Dynamic Weather Themes**
   - Automatically switches CSS custom property palettes on `document.body` based on Open-Meteo WMO weather codes and day/night status:
     - ☀️ **Sunny / Clear Day** (`theme-sunny`)
     - ⛅ **Cloudy / Overcast / Foggy** (`theme-cloudy`)
     - 🌧️ **Rainy / Drizzle** (`theme-rainy`)
     - ❄️ **Snowy** (`theme-snowy`)
     - ⛈️ **Stormy / Thunderstorm** (`theme-stormy`)
     - 🌙 **Clear Night** (`theme-night`)

3. **Weather-Powered Typing Speed Test**
   - Converts the active city's live weather forecast into a natural 2-sentence typing passage.
   - Real-time character-by-character comparison (`.correct`, `.incorrect`, `.current`) with full Backspace support.
   - 60-second countdown timer starting on the first keystroke, computing live **WPM**, **Accuracy (%)**, and **Score**, and persisting your **Personal Best WPM** in `localStorage`.

4. **Playable Offline Games & PWA App Shell**
   - **Tic-Tac-Toe**: 2-player X/O grid with win triplet highlighting, draw detection, and instant reset.
   - **Snake**: 20×20 HTML5 Canvas grid loop supporting Arrow keys, WASD, and on-screen mobile D-pad controls with high score persistence.
   - **Service Worker (`sw.js`)**: Pre-caches the entire static application shell (`forekey-v1`) so the app loads and works even without an internet connection.

---

## 🌐 External APIs Used (No API Keys Required)

- **Open-Meteo Geocoding API**: `https://geocoding-api.open-meteo.com/v1/search`
- **Open-Meteo Weather Forecast API**: `https://api.open-meteo.com/v1/forecast`
- **BigDataCloud Reverse Geocoding API**: `https://api.bigdatacloud.net/data/reverse-geocode-client`

---

## 📁 Folder Structure

```text
ForeKey/
├── index.html              # Semantic HTML5 layout & DOM structure
├── manifest.json           # PWA Web App Manifest
├── sw.js                   # Service Worker for offline app-shell caching
├── readme.md               # Project documentation
├── assets/
│   └── logo.png            # ForeKey brand icon
├── css/
│   ├── style.css           # Core variables, weather card, typing card, and layout
│   ├── themes.css          # 6 weather color palettes & reduced-motion support
│   ├── games.css           # Tic-Tac-Toe grid and Snake canvas/D-pad styles
│   └── responsive.css      # Tablet (768px) and mobile (480px) breakpoints
├── js/
│   ├── app.js              # Main ES module wiring navigation, weather, typing & games
│   ├── geolocation.js      # Promise wrapper for browser GPS coordinates
│   ├── offline.js          # Online/offline banner & Service Worker registration
│   ├── storage.js          # Safe localStorage wrapper for scores & cached weather
│   ├── themes.js           # WMO weather code to theme class & icon mapper
│   ├── typing.js           # Weather passage generator & 60s typing test engine
│   ├── utils.js            # String sanitizer & time/timestamp formatters
│   └── weather.js          # Open-Meteo & reverse-geocoding API integration
└── games/
    ├── tic-tac-toe.js      # 2-player Tic-Tac-Toe logic
    └── snake.js            # HTML5 Canvas Snake game
```

---

## 🚀 How to Run Locally

Because ForeKey uses standard **ES6 Modules** (`<script type="module">`) and a **Service Worker** (`sw.js`), open it through a local HTTP server rather than double-clicking `index.html` via `file://`:

### Option 1: VS Code Live Server
1. Open the project folder in **Visual Studio Code**.
2. Install the **Live Server** extension.
3. Right-click `index.html` and choose **"Open with Live Server"**.

### Option 2: Python Built-in HTTP Server
Run the following command in the project root terminal:
```bash
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.
