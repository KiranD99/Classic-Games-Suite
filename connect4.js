function createConnectFourGame() {
    const boardElement = document.getElementById('c4Board');
    const statusElement = document.getElementById('c4Status');
    const tallyElement = document.getElementById('c4Tally');
    const modeSelect = document.getElementById('c4Mode');
    const resetButton = document.getElementById('c4Reset');

    const ROWS = 6;
    const COLS = 7;
    const columnOrder = [3, 2, 4, 1, 5, 0, 6]; // centre first: better pruning and play
    const cpuDepth = 4;

    // Every possible group of four cells, precomputed once.
    const windows = [];
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            [[0, 1], [1, 0], [1, 1], [1, -1]].forEach(([dr, dc]) => {
                const w = [];
                for (let k = 0; k < 4; k++) w.push([r + dr * k, c + dc * k]);
                if (w.every(([rr, cc]) => rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS)) windows.push(w);
            });
        }
    }

    let board, current, over, locked;
    let tally = { R: 0, Y: 0, T: 0 };
    let timer = null;
    let active = false;

    // Build columns once: each column is a clickable button holding six cells.
    const columns = [];
    const cellEls = [];
    for (let c = 0; c < COLS; c++) {
        const col = document.createElement('button');
        col.type = 'button';
        col.className = 'c4-col';
        col.setAttribute('aria-label', `Drop in column ${c + 1}`);
        col.addEventListener('click', () => handleColumn(c));
        for (let r = 0; r < ROWS; r++) {
            const cell = document.createElement('div');
            cell.className = 'c4-cell';
            col.appendChild(cell);
            cellEls[r * COLS + c] = cell;
        }
        boardElement.appendChild(col);
        columns.push(col);
    }

    const isCpu = () => modeSelect.value === 'cpu';
    const names = () => ({
        R: isCpu() ? 'You (Red)' : 'Red',
        Y: isCpu() ? 'Computer (Yellow)' : 'Yellow'
    });

    function emptyBoard() {
        return Array.from({ length: ROWS }, () => Array(COLS).fill(''));
    }

    function dropRow(b, c) {
        for (let r = ROWS - 1; r >= 0; r--) if (b[r][c] === '') return r;
        return -1;
    }

    function findWin(b) {
        for (const w of windows) {
            const p = b[w[0][0]][w[0][1]];
            if (p && w.every(([r, c]) => b[r][c] === p)) return { player: p, cells: w };
        }
        return null;
    }

    function render() {
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                const el = cellEls[r * COLS + c];
                el.className = 'c4-cell' + (board[r][c] === 'R' ? ' red' : board[r][c] === 'Y' ? ' yellow' : '');
            }
        }
    }

    function updateTally() {
        const n = names();
        tallyElement.textContent = `${n.R}: ${tally.R} | ${n.Y}: ${tally.Y} | Draws: ${tally.T}`;
    }

    function turnStatus() {
        const n = names();
        statusElement.textContent = isCpu() && current === 'Y'
            ? 'Computer is thinking...'
            : `${n[current]}'s turn`;
    }

    function newRound() {
        clearTimeout(timer);
        board = emptyBoard();
        current = 'R';
        over = false;
        locked = false;
        render();
        updateTally();
        turnStatus();
    }

    function playColumn(c) {
        const r = dropRow(board, c);
        if (r < 0) return;
        board[r][c] = current;
        render();

        const win = findWin(board);
        if (win) {
            over = true;
            tally[current]++;
            win.cells.forEach(([rr, cc]) => cellEls[rr * COLS + cc].classList.add('win'));
            statusElement.textContent = `${names()[current]} wins!`;
            updateTally();
        } else if (board[0].every(v => v !== '')) {
            over = true;
            tally.T++;
            statusElement.textContent = "It's a draw!";
            updateTally();
        } else {
            current = current === 'R' ? 'Y' : 'R';
            turnStatus();
            if (isCpu() && current === 'Y') {
                locked = true;
                timer = setTimeout(() => {
                    locked = false;
                    if (active && !over) playColumn(chooseCpuColumn());
                }, 450);
            }
        }
    }

    function handleColumn(c) {
        if (!active || over || locked) return;
        if (dropRow(board, c) < 0) return;
        playColumn(c);
    }

    // ----- Computer opponent (minimax with alpha-beta pruning, Yellow maximises) -----
    function evaluate(b) {
        let score = 0;
        for (let r = 0; r < ROWS; r++) if (b[r][3] === 'Y') score += 3; else if (b[r][3] === 'R') score -= 3;
        for (const w of windows) {
            let y = 0, red = 0;
            for (const [r, c] of w) {
                if (b[r][c] === 'Y') y++;
                else if (b[r][c] === 'R') red++;
            }
            if (y && red) continue;
            if (y === 3) score += 5;
            else if (y === 2) score += 2;
            if (red === 3) score -= 6;
            else if (red === 2) score -= 2;
        }
        return score;
    }

    function search(b, depth, alpha, beta, maximizing) {
        const win = findWin(b);
        if (win) return (win.player === 'Y' ? 1 : -1) * (100000 + depth);
        if (depth === 0 || b[0].every(v => v !== '')) return depth === 0 ? evaluate(b) : 0;

        const player = maximizing ? 'Y' : 'R';
        let best = maximizing ? -Infinity : Infinity;
        for (const c of columnOrder) {
            const r = dropRow(b, c);
            if (r < 0) continue;
            b[r][c] = player;
            const s = search(b, depth - 1, alpha, beta, !maximizing);
            b[r][c] = '';
            if (maximizing) { best = Math.max(best, s); alpha = Math.max(alpha, s); }
            else { best = Math.min(best, s); beta = Math.min(beta, s); }
            if (alpha >= beta) break;
        }
        return best;
    }

    function chooseCpuColumn() {
        let bestScore = -Infinity;
        let bestCol = null;
        for (const c of columnOrder) {
            const r = dropRow(board, c);
            if (r < 0) continue;
            board[r][c] = 'Y';
            const s = search(board, cpuDepth - 1, -Infinity, Infinity, false);
            board[r][c] = '';
            if (s > bestScore) { bestScore = s; bestCol = c; }
        }
        return bestCol;
    }

    resetButton.addEventListener('click', () => { if (active) newRound(); });
    modeSelect.addEventListener('change', () => {
        tally = { R: 0, Y: 0, T: 0 };
        newRound();
        modeSelect.blur();
    });

    return {
        start() { active = true; newRound(); },
        stop() { active = false; clearTimeout(timer); }
    };
}
