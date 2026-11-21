/* =====================================================
   FOREKEY - WEATHER-POWERED TYPING ENGINE (js/typing.js)
   Generates weather passages, highlights characters,
   runs a 60s countdown timer, and computes WPM/Accuracy/Score.
===================================================== */

import { formatTime } from './utils.js';
import { getBestWpm, setBestWpm } from './storage.js';

const DEFAULT_PASSAGE =
    'Welcome to ForeKey! Search for any city above to turn its live weather forecast into a custom typing passage and test your speed today.';

const DURATION_SECONDS = 60;

let activePassage = DEFAULT_PASSAGE;
let remainingSeconds = DURATION_SECONDS;
let timerInterval = null;
let isRunning = false;
let isFinished = false;
let startedAtMs = 0;

// DOM Elements
let bestScoreEl;
let restartBtn;
let statusEl;
let textContainerEl;
let textEl;
let inputEl;
let timerEl;
let wpmEl;
let accuracyEl;
let scoreEl;
let resultEl;
let finalWpmEl;
let finalAccuracyEl;
let finalTimeEl;
let finalScoreEl;
let personalBestMsgEl;
let tryAgainBtn;

/**
 * Generates a natural 2-sentence typing passage (approx 130-180 chars)
 * from a normalized weather object.
 */
export function buildWeatherPassage(weather) {
    if (!weather || typeof weather !== 'object' || !weather.city) {
        return DEFAULT_PASSAGE;
    }

    const city = weather.city;
    const temp = weather.temperature;
    const condition = (weather.conditionText || 'clear skies').toLowerCase();
    const wind = weather.windSpeed;
    const humidity = weather.humidity;
    const high = weather.high;
    const low = weather.low;

    let windPhrase = `a gentle ${wind} km/h breeze`;
    if (wind >= 30) {
        windPhrase = `strong ${wind} km/h winds`;
    } else if (wind >= 15) {
        windPhrase = `a steady ${wind} km/h wind`;
    }

    let closingSentence = `Humidity is at ${humidity} percent with a high of ${high} degrees and a low of ${low} degrees today.`;
    if (condition.includes('rain') || condition.includes('drizzle') || condition.includes('thunder')) {
        closingSentence = `Keep an umbrella handy with ${humidity} percent humidity and temperatures ranging from ${low} to ${high} degrees.`;
    } else if (condition.includes('snow')) {
        closingSentence = `Bundle up warmly outside with ${humidity} percent humidity and temperatures between ${low} and ${high} degrees.`;
    } else if (condition.includes('sunny') || condition.includes('clear')) {
        closingSentence = `Step outside and enjoy the weather with ${humidity} percent humidity and a daily high of ${high} degrees.`;
    }

    return `${city} is ${temp} degrees with ${condition} and ${windPhrase}. ${closingSentence}`;
}

/**
 * Renders the active passage as individual <span> characters inside #typing-text.
 */
function renderPassageSpans(passageText) {
    if (!textEl) return;

    textEl.innerHTML = '';
    const chars = passageText.split('');

    chars.forEach((char, index) => {
        const span = document.createElement('span');
        span.textContent = char;
        if (index === 0) {
            span.classList.add('current');
        }
        textEl.appendChild(span);
    });
}

/**
 * Calculates live WPM, Accuracy, and Score based on current typed characters and elapsed time.
 */
function computeMetrics() {
    const typedValue = inputEl ? inputEl.value : '';
    const totalTyped = typedValue.length;

    let correctChars = 0;
    for (let i = 0; i < totalTyped && i < activePassage.length; i++) {
        if (typedValue[i] === activePassage[i]) {
            correctChars++;
        }
    }

    // Elapsed seconds (minimum 1 second so there is never division by zero)
    let elapsedSeconds = DURATION_SECONDS - remainingSeconds;
    if (startedAtMs > 0 && elapsedSeconds < 1) {
        elapsedSeconds = 1;
    }
    const safeElapsed = Math.max(1, elapsedSeconds);

    const wpm = totalTyped === 0
        ? 0
        : Math.round((totalTyped / 5) / (safeElapsed / 60));

    const accuracy = totalTyped === 0
        ? 100
        : Math.round((correctChars / totalTyped) * 100);

    const score = Math.round(wpm * (accuracy / 100) * 40);

    return {
        totalTyped,
        correctChars,
        elapsedSeconds: Math.max(1, DURATION_SECONDS - remainingSeconds),
        wpm,
        accuracy,
        score
    };
}

/**
 * Updates the live stats cards (#timer, #wpm, #accuracy, #typing-score).
 */
function updateLiveStatsDisplay() {
    if (!timerEl) return;

    const metrics = computeMetrics();
    timerEl.textContent = formatTime(remainingSeconds);
    wpmEl.textContent = String(metrics.wpm);
    accuracyEl.textContent = `${metrics.accuracy}%`;
    scoreEl.textContent = metrics.score.toLocaleString();
}

/**
 * Stops the countdown interval.
 */
function stopTimer() {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    isRunning = false;
}

/**
 * Finishes the typing test, locks input, displays final results, and updates personal best.
 */
function finishTest() {
    if (isFinished) return;
    isFinished = true;
    stopTimer();

    if (inputEl) {
        inputEl.disabled = true;
    }
    if (statusEl) {
        statusEl.textContent = 'Finished!';
    }

    const metrics = computeMetrics();
    const actualElapsed = Math.max(1, DURATION_SECONDS - remainingSeconds);

    // Update live stats to match final state
    if (timerEl) timerEl.textContent = formatTime(remainingSeconds);
    if (wpmEl) wpmEl.textContent = String(metrics.wpm);
    if (accuracyEl) accuracyEl.textContent = `${metrics.accuracy}%`;
    if (scoreEl) scoreEl.textContent = metrics.score.toLocaleString();

    // Update final result card
    if (finalWpmEl) finalWpmEl.textContent = String(metrics.wpm);
    if (finalAccuracyEl) finalAccuracyEl.textContent = `${metrics.accuracy}%`;
    if (finalTimeEl) finalTimeEl.textContent = formatTime(actualElapsed);
    if (finalScoreEl) finalScoreEl.textContent = metrics.score.toLocaleString();

    const previousBest = getBestWpm();
    if (metrics.wpm > previousBest && metrics.wpm > 0) {
        setBestWpm(metrics.wpm);
        if (bestScoreEl) {
            bestScoreEl.textContent = `${metrics.wpm} WPM`;
        }
        if (personalBestMsgEl) {
            personalBestMsgEl.textContent = `🎉 New Personal Best! You beat your previous record of ${previousBest} WPM!`;
        }
    } else {
        if (personalBestMsgEl) {
            personalBestMsgEl.textContent = 'Keep practicing to improve your personal best!';
        }
    }

    if (resultEl) {
        resultEl.hidden = false;
    }
}

/**
 * Starts the 1-second countdown timer on the first character typed.
 */
function startTimer() {
    if (isRunning || isFinished) return;

    isRunning = true;
    startedAtMs = Date.now();
    if (statusEl) {
        statusEl.textContent = 'Typing...';
    }

    timerInterval = setInterval(() => {
        remainingSeconds = Math.max(0, remainingSeconds - 1);
        updateLiveStatsDisplay();

        if (remainingSeconds === 0) {
            finishTest();
        }
    }, 1000);
}

/**
 * Handles character-by-character comparison whenever the user types or presses Backspace.
 */
function handleTypingInput() {
    if (isFinished || !inputEl || !textEl) return;

    let typedValue = inputEl.value;

    // Prevent typing beyond passage length
    if (typedValue.length > activePassage.length) {
        typedValue = typedValue.slice(0, activePassage.length);
        inputEl.value = typedValue;
    }

    // Start countdown on very first character typed
    if (!isRunning && typedValue.length > 0) {
        startTimer();
    }

    const spans = textEl.querySelectorAll('span');
    spans.forEach((span, index) => {
        span.classList.remove('correct', 'incorrect', 'current');

        if (index < typedValue.length) {
            if (typedValue[index] === activePassage[index]) {
                span.classList.add('correct');
            } else {
                span.classList.add('incorrect');
            }
        } else if (index === typedValue.length) {
            span.classList.add('current');
        }
    });

    updateLiveStatsDisplay();

    // Check if the user has reached the end of the passage
    if (typedValue.length >= activePassage.length) {
        finishTest();
    }
}

/**
 * Resets the typing test back to its initial 60-second ready state.
 */
export function resetTypingTest() {
    stopTimer();
    isFinished = false;
    remainingSeconds = DURATION_SECONDS;
    startedAtMs = 0;

    if (inputEl) {
        inputEl.value = '';
        inputEl.disabled = false;
    }

    if (statusEl) {
        statusEl.textContent = 'Ready to type';
    }

    if (timerEl) timerEl.textContent = formatTime(DURATION_SECONDS);
    if (wpmEl) wpmEl.textContent = '0';
    if (accuracyEl) accuracyEl.textContent = '100%';
    if (scoreEl) scoreEl.textContent = '0';

    if (resultEl) {
        resultEl.hidden = true;
    }

    renderPassageSpans(activePassage);
}

/**
 * Updates the typing passage from new weather data and resets the test state.
 */
export function updateTypingPassageFromWeather(weather) {
    activePassage = buildWeatherPassage(weather);
    resetTypingTest();
}

/**
 * Initializes the Typing Speed Test module and attaches DOM event listeners.
 */
export function initTypingTest() {
    textEl = document.getElementById('typing-text');
    inputEl = document.getElementById('typing-input');
    if (!textEl || !inputEl) {
        return;
    }

    bestScoreEl = document.getElementById('best-score');
    restartBtn = document.getElementById('restart-typing');
    statusEl = document.getElementById('typing-status');
    textContainerEl = document.getElementById('typing-text-container');
    timerEl = document.getElementById('timer');
    wpmEl = document.getElementById('wpm');
    accuracyEl = document.getElementById('accuracy');
    scoreEl = document.getElementById('typing-score');
    resultEl = document.getElementById('typing-result');
    finalWpmEl = document.getElementById('final-wpm');
    finalAccuracyEl = document.getElementById('final-accuracy');
    finalTimeEl = document.getElementById('final-time');
    finalScoreEl = document.getElementById('final-score');
    personalBestMsgEl = document.getElementById('personal-best-message');
    tryAgainBtn = document.getElementById('try-again-btn');

    // Load saved personal best WPM
    const savedBest = getBestWpm();
    if (bestScoreEl) {
        bestScoreEl.textContent = `${savedBest} WPM`;
    }

    // Clicking the passage box focuses the input textarea
    if (textContainerEl && inputEl) {
        textContainerEl.addEventListener('click', () => {
            if (!inputEl.disabled) {
                inputEl.focus();
            }
        });
    }

    // Listen to typing input
    if (inputEl) {
        inputEl.addEventListener('input', handleTypingInput);
        // Prevent pasting into the typing test input
        inputEl.addEventListener('paste', (e) => {
            e.preventDefault();
        });
    }

    // Restart buttons
    if (restartBtn) {
        restartBtn.addEventListener('click', () => {
            resetTypingTest();
            if (inputEl) inputEl.focus();
        });
    }

    if (tryAgainBtn) {
        tryAgainBtn.addEventListener('click', () => {
            resetTypingTest();
            if (inputEl) inputEl.focus();
        });
    }

    resetTypingTest();
}
