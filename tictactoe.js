function createTicTacToe() {
    const boardElement = document.getElementById('board');
    const statusElement = document.getElementById('status');
    const resetButton = document.getElementById('reset');
    const modeSelect = document.getElementById('tttMode');
    const tallyElement = document.getElementById('tttTally');

    const lines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
        [0, 4, 8], [2, 4, 6]             // Diagonals
    ];

    let board, current, over, locked;
    let tally = { X: 0, O: 0, T: 0 };
    let timer = null;
    let active = false;

    // Build the board once.
    const cells = [];
    for (let i = 0; i < 9; i++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell';
        cell.setAttribute('aria-label', `Cell ${i + 1}`);
        cell.addEventListener('click', () => handleCell(i));
        boardElement.appendChild(cell);
        cells.push(cell);
    }

    const isCpu = () => modeSelect.value === 'cpu';

    function findWinner(b) {
        for (const line of lines) {
            const [a, c, d] = line;
            if (b[a] && b[a] === b[c] && b[a] === b[d]) return { player: b[a], line };
        }
        return null;
    }

    function updateTally() {
        const o = isCpu() ? 'Computer (O)' : 'O';
        tallyElement.textContent = `X: ${tally.X} | ${o}: ${tally.O} | Ties: ${tally.T}`;
    }

    function setTurnStatus() {
        if (isCpu()) {
            statusElement.textContent = current === 'X' ? 'Your turn (X)' : 'Computer (O) is thinking...';
        } else {
            statusElement.textContent = `Player ${current}'s turn`;
        }
    }

    function newRound() {
        clearTimeout(timer);
        board = Array(9).fill('');
        current = 'X';
        over = false;
        locked = false;
        cells.forEach(c => {
            c.textContent = '';
            c.classList.remove('win');
        });
        updateTally();
        setTurnStatus();
    }

    function place(i) {
        board[i] = current;
        cells[i].textContent = current;

        const result = findWinner(board);
        if (result) {
            over = true;
            tally[current]++;
            result.line.forEach(idx => cells[idx].classList.add('win'));
            statusElement.textContent = isCpu()
                ? (current === 'X' ? 'You win!' : 'Computer wins!')
                : `Player ${current} wins!`;
            updateTally();
        } else if (board.every(c => c !== '')) {
            over = true;
            tally.T++;
            statusElement.textContent = "It's a tie!";
            updateTally();
        } else {
            current = current === 'X' ? 'O' : 'X';
            setTurnStatus();
            if (isCpu() && current === 'O') {
                locked = true;
                timer = setTimeout(() => {
                    locked = false;
                    if (active && !over) place(chooseCpuMove());
                }, 400);
            }
        }
    }

    function handleCell(i) {
        if (!active || over || locked || board[i] !== '') return;
        place(i);
    }

    // Minimax from O's point of view: +1 O wins, -1 X wins, 0 tie.
    function minimax(b, player) {
        const w = findWinner(b);
        if (w) return w.player === 'O' ? 1 : -1;
        if (b.every(c => c !== '')) return 0;
        let best = player === 'O' ? -Infinity : Infinity;
        for (let i = 0; i < 9; i++) {
            if (b[i] !== '') continue;
            b[i] = player;
            const score = minimax(b, player === 'O' ? 'X' : 'O');
            b[i] = '';
            best = player === 'O' ? Math.max(best, score) : Math.min(best, score);
        }
        return best;
    }

    function chooseCpuMove() {
        const empty = board.map((v, i) => (v === '' ? i : -1)).filter(i => i >= 0);
        // Occasionally blunder so the computer is beatable.
        if (Math.random() < 0.2) return empty[Math.floor(Math.random() * empty.length)];
        let bestScore = -Infinity;
        let bestMoves = [];
        empty.forEach(i => {
            board[i] = 'O';
            const s = minimax(board, 'X');
            board[i] = '';
            if (s > bestScore) { bestScore = s; bestMoves = [i]; }
            else if (s === bestScore) bestMoves.push(i);
        });
        return bestMoves[Math.floor(Math.random() * bestMoves.length)];
    }

    resetButton.addEventListener('click', () => { if (active) newRound(); });
    modeSelect.addEventListener('change', () => {
        tally = { X: 0, O: 0, T: 0 };
        newRound();
        modeSelect.blur();
    });

    return {
        start() { active = true; newRound(); },
        stop() { active = false; clearTimeout(timer); }
    };
}
