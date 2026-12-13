// ---------- Shared helpers (used by every game) ----------
const STORAGE_PREFIX = 'classicGames.';

function getHighScore(key) {
    try {
        return Number(localStorage.getItem(STORAGE_PREFIX + key)) || 0;
    } catch (e) {
        return 0;
    }
}

// Saves the value only if it beats the stored one. Returns true on a new record.
function setHighScore(key, value) {
    if (value <= getHighScore(key)) return false;
    try {
        localStorage.setItem(STORAGE_PREFIX + key, String(value));
    } catch (e) { /* storage unavailable: ignore */ }
    return true;
}

// "Lower is better" scores (fewest moves/guesses). 0 means no record yet.
function getLowScore(key) {
    return getHighScore(key);
}

function setLowScore(key, value) {
    const current = getHighScore(key);
    if (current !== 0 && value >= current) return false;
    try {
        localStorage.setItem(STORAGE_PREFIX + key, String(value));
    } catch (e) { /* storage unavailable: ignore */ }
    return true;
}

function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

// Dim the canvas and show a title + subtitle (replaces blocking alert() calls).
function drawOverlay(ctx, canvas, title, subtitle) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 14);
    if (subtitle) {
        ctx.font = '15px Arial, sans-serif';
        ctx.fillText(subtitle, canvas.width / 2, canvas.height / 2 + 20);
    }
    ctx.restore();
}

// Convert a pointer/touch position into canvas coordinates (handles CSS scaling).
function canvasPoint(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (clientX - rect.left) * (canvas.width / rect.width),
        y: (clientY - rect.top) * (canvas.height / rect.height)
    };
}

// ---------- Game registry and switching ----------
const games = {
    snake: { button: 'snakeBtn', panel: 'snakeGame', instance: createSnakeGame() },
    tictactoe: { button: 'tictactoeBtn', panel: 'tictactoeGame', instance: createTicTacToe() },
    pong: { button: 'pongBtn', panel: 'pongGame', instance: createPongGame() },
    breakout: { button: 'breakoutBtn', panel: 'breakoutGame', instance: createBreakoutGame() },
    memory: { button: 'memoryBtn', panel: 'memoryGame', instance: createMemoryGame() },
    rps: { button: 'rpsBtn', panel: 'rpsGame', instance: createRpsGame() },
    simon: { button: 'simonBtn', panel: 'simonGame', instance: createSimonGame() },
    whack: { button: 'whackBtn', panel: 'whackGame', instance: createWhackGame() },
    hangman: { button: 'hangmanBtn', panel: 'hangmanGame', instance: createHangmanGame() },
    guess: { button: 'guessBtn', panel: 'guessGame', instance: createGuessGame() },
    connect4: { button: 'connect4Btn', panel: 'connect4Game', instance: createConnectFourGame() },
    tetris: { button: 'tetrisBtn', panel: 'tetrisGame', instance: createTetrisGame() },
    flappy: { button: 'flappyBtn', panel: 'flappyGame', instance: createFlappyGame() },
    g2048: { button: 'g2048Btn', panel: 'g2048Game', instance: createGame2048() },
    minesweeper: { button: 'minesweeperBtn', panel: 'minesweeperGame', instance: createMinesweeperGame() },
    sudoku: { button: 'sudokuBtn', panel: 'sudokuGame', instance: createSudokuGame() },
    mathsprint: { button: 'mathsprintBtn', panel: 'mathsprintGame', instance: createMathSprintGame() },
    timestables: { button: 'timestablesBtn', panel: 'timestablesGame', instance: createTimesTablesGame() },
    hilo: { button: 'hiloBtn', panel: 'hiloGame', instance: createHiLoGame() },
    bonds: { button: 'bondsBtn', panel: 'bondsGame', instance: createBondsGame() },
    target: { button: 'targetBtn', panel: 'targetGame', instance: createTargetGame() },
    mathmemory: { button: 'mathmemoryBtn', panel: 'mathmemoryGame', instance: createMathMemoryGame() },
    fractions: { button: 'fractionsBtn', panel: 'fractionsGame', instance: createFractionsGame() }
};

let currentGame = null;

function selectGame(name) {
    if (currentGame === name) return;
    if (currentGame) games[currentGame].instance.stop();

    Object.keys(games).forEach(key => {
        const g = games[key];
        const isSelected = key === name;
        document.getElementById(g.panel).classList.toggle('hidden', !isSelected);
        document.getElementById(g.button).setAttribute('aria-pressed', String(isSelected));
    });

    document.getElementById('welcome').classList.add('hidden');
    document.body.dataset.game = name;
    currentGame = name;
    games[name].instance.start();
}

Object.keys(games).forEach(key => {
    document.getElementById(games[key].button).addEventListener('click', () => selectGame(key));
});

// ---------- Dark mode ----------
const darkModeToggle = document.getElementById('darkModeToggle');

function applyDarkMode(isDark) {
    document.body.classList.toggle('dark-mode', isDark);
    darkModeToggle.textContent = isDark ? 'Toggle Light Mode' : 'Toggle Dark Mode';
    darkModeToggle.setAttribute('aria-pressed', String(isDark));
}

darkModeToggle.addEventListener('click', () => {
    const isDark = !document.body.classList.contains('dark-mode');
    applyDarkMode(isDark);
    try { localStorage.setItem('darkMode', isDark); } catch (e) { /* ignore */ }
});

let savedDark = false;
try { savedDark = localStorage.getItem('darkMode') === 'true'; } catch (e) { /* ignore */ }
applyDarkMode(savedDark);
