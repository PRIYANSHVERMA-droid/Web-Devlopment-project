/* =====================================================
   FOREKEY - SNAKE GAME (games/snake.js)
   20x20 grid canvas Snake game with keyboard & D-pad controls
===================================================== */

import { getSnakeBest, setSnakeBest } from '../js/storage.js';

const GRID_COUNT = 20;
const CELL_SIZE = 20; // 400x400 canvas
const TICK_MS = 130;

let canvas;
let ctx;
let scoreEl;
let bestScoreEl;
let messageEl;
let startBtn;
let windowEl;

let snake = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let food = { x: 12, y: 10 };
let score = 0;
let bestScore = 0;
let gameLoopId = null;
let isPlaying = false;

/**
 * Checks whether the Snake game window is currently visible.
 */
function isSnakeWindowOpen() {
    return Boolean(windowEl && !windowEl.hidden);
}

/**
 * Spawns food on a random unoccupied grid cell.
 */
function spawnFood() {
    const freeCells = [];

    for (let x = 0; x < GRID_COUNT; x++) {
        for (let y = 0; y < GRID_COUNT; y++) {
            const occupied = snake.some((segment) => segment.x === x && segment.y === y);
            if (!occupied) {
                freeCells.push({ x, y });
            }
        }
    }

    if (freeCells.length === 0) {
        return;
    }

    const randomIndex = Math.floor(Math.random() * freeCells.length);
    food = freeCells[randomIndex];
}

/**
 * Draws the board grid, food, and snake segments on the 400x400 canvas.
 */
function drawBoard() {
    if (!ctx || !canvas) return;

    // Background
    ctx.fillStyle = '#1e2533';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle grid dots for visual clarity
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    for (let x = 0; x < GRID_COUNT; x++) {
        for (let y = 0; y < GRID_COUNT; y++) {
            ctx.fillRect(x * CELL_SIZE + 9, y * CELL_SIZE + 9, 2, 2);
        }
    }

    // Draw food (red circle)
    ctx.fillStyle = '#ed4961';
    ctx.beginPath();
    ctx.arc(
        food.x * CELL_SIZE + CELL_SIZE / 2,
        food.y * CELL_SIZE + CELL_SIZE / 2,
        CELL_SIZE / 2 - 2,
        0,
        Math.PI * 2
    );
    ctx.fill();

    // Draw snake segments
    snake.forEach((segment, index) => {
        ctx.fillStyle = index === 0 ? '#13a77c' : '#24c898';
        ctx.fillRect(
            segment.x * CELL_SIZE + 1,
            segment.y * CELL_SIZE + 1,
            CELL_SIZE - 2,
            CELL_SIZE - 2
        );
    });
}

/**
 * Stops the Snake interval loop.
 */
export function stopSnakeGame() {
    if (gameLoopId !== null) {
        clearInterval(gameLoopId);
        gameLoopId = null;
    }
    isPlaying = false;
}

/**
 * Ends the game on wall or self collision.
 */
function handleGameOver() {
    stopSnakeGame();

    if (score > bestScore) {
        bestScore = score;
        setSnakeBest(bestScore);
        if (bestScoreEl) {
            bestScoreEl.textContent = String(bestScore);
        }
    }

    if (messageEl) {
        messageEl.textContent = `Game Over! Final Score: ${score}. Press Start to play again.`;
    }
    if (startBtn) {
        startBtn.textContent = 'Play Again';
    }
}

/**
 * Advances the snake by one grid cell every tick.
 */
function gameTick() {
    if (!isPlaying) return;

    direction = { ...nextDirection };

    const newHead = {
        x: snake[0].x + direction.x,
        y: snake[0].y + direction.y
    };

    // Wall collision check
    if (
        newHead.x < 0 ||
        newHead.x >= GRID_COUNT ||
        newHead.y < 0 ||
        newHead.y >= GRID_COUNT
    ) {
        handleGameOver();
        return;
    }

    // Self collision check
    const hitSelf = snake.some((segment) => segment.x === newHead.x && segment.y === newHead.y);
    if (hitSelf) {
        handleGameOver();
        return;
    }

    snake.unshift(newHead);

    // Check if food was eaten
    if (newHead.x === food.x && newHead.y === food.y) {
        score += 10;
        if (scoreEl) {
            scoreEl.textContent = String(score);
        }
        if (score > bestScore) {
            bestScore = score;
            setSnakeBest(bestScore);
            if (bestScoreEl) {
                bestScoreEl.textContent = String(bestScore);
            }
        }
        spawnFood();
    } else {
        snake.pop();
    }

    drawBoard();
}

/**
 * Updates the queued movement direction while preventing 180-degree self-reversals.
 */
function setDirection(dirName) {
    if (dirName === 'up' && direction.y !== 1) {
        nextDirection = { x: 0, y: -1 };
    } else if (dirName === 'down' && direction.y !== -1) {
        nextDirection = { x: 0, y: 1 };
    } else if (dirName === 'left' && direction.x !== 1) {
        nextDirection = { x: -1, y: 0 };
    } else if (dirName === 'right' && direction.x !== -1) {
        nextDirection = { x: 1, y: 0 };
    }
}

/**
 * Resets Snake state and starts a fresh game loop.
 */
export function startSnakeGame() {
    stopSnakeGame();

    snake = [
        { x: 6, y: 10 },
        { x: 5, y: 10 },
        { x: 4, y: 10 }
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;

    if (scoreEl) {
        scoreEl.textContent = '0';
    }
    if (messageEl) {
        messageEl.textContent = 'Use Arrow keys, WASD, or the buttons below to move!';
    }
    if (startBtn) {
        startBtn.textContent = 'Restart Game';
    }

    spawnFood();
    drawBoard();

    isPlaying = true;
    gameLoopId = setInterval(gameTick, TICK_MS);
}

/**
 * Prepares the initial idle board without starting the movement timer.
 */
export function resetSnakePreview() {
    stopSnakeGame();

    snake = [
        { x: 6, y: 10 },
        { x: 5, y: 10 },
        { x: 4, y: 10 }
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    food = { x: 13, y: 10 };
    score = 0;

    if (scoreEl) {
        scoreEl.textContent = '0';
    }
    if (messageEl) {
        messageEl.textContent = 'Press Start to play.';
    }
    if (startBtn) {
        startBtn.textContent = 'Start Game';
    }

    drawBoard();
}

/**
 * Initializes the Snake game canvas, high score, keyboard, and on-screen controls.
 */
export function initSnakeGame() {
    canvas = document.getElementById('snake-canvas');
    if (!canvas) {
        return;
    }

    scoreEl = document.getElementById('snake-score');
    bestScoreEl = document.getElementById('snake-best-score');
    messageEl = document.getElementById('snake-message');
    startBtn = document.getElementById('start-snake');
    windowEl = document.getElementById('snake-window');

    if (canvas) {
        ctx = canvas.getContext('2d');
    }

    bestScore = getSnakeBest();
    if (bestScoreEl) {
        bestScoreEl.textContent = String(bestScore);
    }

    if (startBtn) {
        startBtn.addEventListener('click', startSnakeGame);
    }

    // On-screen D-pad controls
    const controlButtons = document.querySelectorAll('.snake-controls button[data-direction]');
    controlButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const dir = btn.getAttribute('data-direction');
            if (!isPlaying && isSnakeWindowOpen()) {
                startSnakeGame();
            }
            setDirection(dir);
        });
    });

    // Keyboard controls (Arrow keys + WASD)
    window.addEventListener('keydown', (event) => {
        if (!isSnakeWindowOpen()) return;

        // Ignore when typing in an input or textarea
        const activeTag = document.activeElement ? document.activeElement.tagName : '';
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
            return;
        }

        const key = event.key;
        let dir = null;

        if (key === 'ArrowUp' || key === 'w' || key === 'W') {
            dir = 'up';
        } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
            dir = 'down';
        } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
            dir = 'left';
        } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
            dir = 'right';
        }

        if (dir) {
            event.preventDefault();
            if (!isPlaying) {
                startSnakeGame();
            }
            setDirection(dir);
        }
    });

    resetSnakePreview();
}
