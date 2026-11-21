/* =====================================================
   FOREKEY - TIC-TAC-TOE GAME (games/tic-tac-toe.js)
   2-player X/O grid game with win/draw detection
===================================================== */

const WINNING_TRIPLETS = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
];

let boardState = Array(9).fill('');
let currentPlayer = 'X';
let gameActive = true;

let messageEl;
let cellButtons = [];
let resetBtn;

/**
 * Checks if any of the 8 winning triplets are completed by the same player.
 * Returns the winning triplet indices array or null.
 */
function findWinningTriplet() {
    for (let i = 0; i < WINNING_TRIPLETS.length; i++) {
        const [a, b, c] = WINNING_TRIPLETS[i];
        if (
            boardState[a] !== '' &&
            boardState[a] === boardState[b] &&
            boardState[a] === boardState[c]
        ) {
            return [a, b, c];
        }
    }
    return null;
}

/**
 * Handles a click on one of the 9 Tic-Tac-Toe cells.
 */
function handleCellClick(event) {
    const cellBtn = event.currentTarget;
    const cellIndex = Number(cellBtn.getAttribute('data-cell'));

    if (!gameActive || isNaN(cellIndex) || boardState[cellIndex] !== '') {
        return;
    }

    // Record move
    boardState[cellIndex] = currentPlayer;
    cellBtn.textContent = currentPlayer;
    cellBtn.classList.add(currentPlayer === 'X' ? 'x' : 'o');

    // Check for win
    const winningCells = findWinningTriplet();
    if (winningCells) {
        gameActive = false;
        winningCells.forEach((index) => {
            if (cellButtons[index]) {
                cellButtons[index].classList.add('win');
            }
        });
        cellButtons.forEach((btn) => {
            btn.disabled = true;
        });
        if (messageEl) {
            messageEl.textContent = `🎉 Player ${currentPlayer} wins!`;
        }
        return;
    }

    // Check for draw (all 9 cells filled)
    const isDraw = boardState.every((cell) => cell !== '');
    if (isDraw) {
        gameActive = false;
        cellButtons.forEach((btn) => {
            btn.disabled = true;
        });
        if (messageEl) {
            messageEl.textContent = "🤝 It's a draw!";
        }
        return;
    }

    // Switch turn
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    if (messageEl) {
        messageEl.textContent = `Player ${currentPlayer}'s turn`;
    }
}

/**
 * Resets the Tic-Tac-Toe board to a clean starting state.
 */
export function resetTicTacToe() {
    boardState = Array(9).fill('');
    currentPlayer = 'X';
    gameActive = true;

    cellButtons.forEach((btn) => {
        btn.textContent = '';
        btn.disabled = false;
        btn.classList.remove('x', 'o', 'win');
    });

    if (messageEl) {
        messageEl.textContent = "Player X's turn";
    }
}

/**
 * Initializes the Tic-Tac-Toe game controls and cell buttons.
 */
export function initTicTacToe() {
    const boardEl = document.getElementById('tic-tac-toe-board');
    if (!boardEl) {
        return;
    }

    messageEl = document.getElementById('tic-tac-toe-message');
    resetBtn = document.getElementById('reset-tic-tac-toe');

    if (boardEl) {
        cellButtons = Array.from(boardEl.querySelectorAll('.tic-cell'));
        cellButtons.forEach((btn) => {
            btn.addEventListener('click', handleCellClick);
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', resetTicTacToe);
    }

    resetTicTacToe();
}
