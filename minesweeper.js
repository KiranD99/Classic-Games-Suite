function createMinesweeperGame() {
    const boardElement = document.getElementById('mineBoard');
    const difficultySelect = document.getElementById('mineDifficulty');
    const flagsElement = document.getElementById('mineFlags');
    const statusElement = document.getElementById('mineStatus');
    const bestElement = document.getElementById('mineBest');
    const flagModeButton = document.getElementById('mineFlagMode');
    const resetButton = document.getElementById('mineReset');

    const levels = {
        easy: { rows: 9, cols: 9, mines: 10 },
        medium: { rows: 12, cols: 12, mines: 25 },
        hard: { rows: 16, cols: 16, mines: 50 }
    };

    let level, cells, rows, cols, mines;
    let started, over, revealedCount, flagCount, seconds, flagMode;
    let timer = null;
    let active = false;

    function neighbours(r, c) {
        const out = [];
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (!dr && !dc) continue;
                const nr = r + dr;
                const nc = c + dc;
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push([nr, nc]);
            }
        }
        return out;
    }

    function updateInfo() {
        flagsElement.textContent = `Mines left: ${mines - flagCount} | Time: ${seconds}s`;
        const best = getLowScore('mine-' + level);
        bestElement.textContent = best ? `Best (${level}): ${best}s` : `Best (${level}): -`;
    }

    function newGame() {
        clearInterval(timer);
        level = difficultySelect.value;
        ({ rows, cols, mines } = levels[level]);
        started = false;
        over = false;
        revealedCount = 0;
        flagCount = 0;
        seconds = 0;
        flagMode = false;
        flagModeButton.setAttribute('aria-pressed', 'false');
        statusElement.textContent = 'Click a square to start. Right-click (or Flag mode) to place a flag.';

        boardElement.innerHTML = '';
        // Cells shrink on narrow screens so even the 16-column board fits.
        boardElement.style.setProperty('--mine-cell', `min(30px, calc((100vw - 80px) / ${cols}))`);
        boardElement.style.gridTemplateColumns = `repeat(${cols}, var(--mine-cell))`;
        cells = [];
        for (let r = 0; r < rows; r++) {
            cells[r] = [];
            for (let c = 0; c < cols; c++) {
                const el = document.createElement('button');
                el.type = 'button';
                el.className = 'mine-cell';
                el.setAttribute('aria-label', `Row ${r + 1}, column ${c + 1}`);
                el.addEventListener('click', () => handleClick(r, c));
                el.addEventListener('contextmenu', (e) => { e.preventDefault(); toggleFlag(r, c); });
                boardElement.appendChild(el);
                cells[r][c] = { el, mine: false, adj: 0, revealed: false, flagged: false };
            }
        }
        updateInfo();
    }

    function placeMines(safeR, safeC) {
        const forbidden = new Set([safeR * cols + safeC]);
        neighbours(safeR, safeC).forEach(([r, c]) => forbidden.add(r * cols + c));
        const spots = [];
        for (let i = 0; i < rows * cols; i++) if (!forbidden.has(i)) spots.push(i);
        shuffleArray(spots).slice(0, mines).forEach(i => {
            cells[Math.floor(i / cols)][i % cols].mine = true;
        });
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                cells[r][c].adj = neighbours(r, c).filter(([nr, nc]) => cells[nr][nc].mine).length;
            }
        }
    }

    function paint(cell) {
        const el = cell.el;
        el.className = 'mine-cell';
        el.textContent = '';
        el.removeAttribute('data-n');
        if (cell.revealed) {
            el.classList.add('open');
            if (cell.mine) {
                el.textContent = '💣';
            } else if (cell.adj) {
                el.textContent = cell.adj;
                el.dataset.n = cell.adj;
            }
        } else if (cell.flagged) {
            el.textContent = '🚩';
        }
    }

    function reveal(r, c) {
        const stack = [[r, c]];
        while (stack.length) {
            const [cr, cc] = stack.pop();
            const cell = cells[cr][cc];
            if (cell.revealed || cell.flagged) continue;
            cell.revealed = true;
            revealedCount++;
            paint(cell);
            if (cell.adj === 0 && !cell.mine) neighbours(cr, cc).forEach(n => stack.push(n));
        }
    }

    function finish(won) {
        over = true;
        clearInterval(timer);
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const cell = cells[r][c];
                if (won && cell.mine && !cell.flagged) { cell.flagged = true; paint(cell); }
                else if (!won && cell.mine && !cell.flagged) { cell.revealed = true; paint(cell); cell.el.classList.add('boom'); }
            }
        }
        if (won) {
            flagCount = mines;
            const record = setLowScore('mine-' + level, seconds);
            statusElement.textContent = `You cleared the field in ${seconds}s!${record ? ' New best!' : ''}`;
        } else {
            statusElement.textContent = 'Boom! You hit a mine.';
        }
        updateInfo();
    }

    function handleClick(r, c) {
        if (!active || over) return;
        if (flagMode) { toggleFlag(r, c); return; }
        const cell = cells[r][c];
        if (cell.flagged || cell.revealed) return;

        if (!started) {
            started = true;
            placeMines(r, c);
            statusElement.textContent = 'Good luck!';
            timer = setInterval(() => { seconds++; updateInfo(); }, 1000);
        }

        if (cell.mine) {
            cell.revealed = true;
            paint(cell);
            finish(false);
            return;
        }
        reveal(r, c);
        if (revealedCount === rows * cols - mines) finish(true);
    }

    function toggleFlag(r, c) {
        if (!active || over) return;
        const cell = cells[r][c];
        if (cell.revealed) return;
        cell.flagged = !cell.flagged;
        flagCount += cell.flagged ? 1 : -1;
        paint(cell);
        updateInfo();
    }

    flagModeButton.addEventListener('click', () => {
        flagMode = !flagMode;
        flagModeButton.setAttribute('aria-pressed', String(flagMode));
    });
    difficultySelect.addEventListener('change', () => { newGame(); difficultySelect.blur(); });
    resetButton.addEventListener('click', () => { if (active) newGame(); });

    return {
        start() { active = true; newGame(); },
        stop() { active = false; clearInterval(timer); }
    };
}
