function createSudokuGame() {
    const boardElement = document.getElementById('sudokuBoard');
    const padElement = document.getElementById('sudokuPad');
    const modeSelect = document.getElementById('sudokuMode');
    const statusElement = document.getElementById('sudokuStatus');
    const bestElement = document.getElementById('sudokuBest');
    const newButton = document.getElementById('sudokuNew');

    const modes = {
        '4': { n: 4, bh: 2, bw: 2, clues: 8 },
        easy: { n: 9, bh: 3, bw: 3, clues: 40 },
        medium: { n: 9, bh: 3, bw: 3, clues: 33 },
        hard: { n: 9, bh: 3, bw: 3, clues: 28 }
    };

    let mode, n, bh, bw;
    let grid, given, solution, selected, seconds, solved;
    let cellEls = [];
    let timer = null;
    let active = false;

    // ----- Puzzle generation -----
    function candidates(g, r, c) {
        const used = new Set();
        for (let i = 0; i < n; i++) {
            used.add(g[r][i]);
            used.add(g[i][c]);
        }
        const br = r - (r % bh);
        const bc = c - (c % bw);
        for (let i = 0; i < bh; i++) for (let j = 0; j < bw; j++) used.add(g[br + i][bc + j]);
        const out = [];
        for (let v = 1; v <= n; v++) if (!used.has(v)) out.push(v);
        return out;
    }

    function pickCell(g) {
        let best = null;
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                if (g[r][c]) continue;
                const cand = candidates(g, r, c);
                if (!best || cand.length < best.cand.length) best = { r, c, cand };
                if (best.cand.length <= 1) return best;
            }
        }
        return best;
    }

    // Counts solutions, stopping at `limit`.
    function countSolutions(g, limit) {
        const cell = pickCell(g);
        if (!cell) return 1;
        let total = 0;
        for (const v of cell.cand) {
            g[cell.r][cell.c] = v;
            total += countSolutions(g, limit - total);
            g[cell.r][cell.c] = 0;
            if (total >= limit) break;
        }
        return total;
    }

    function fillRandom(g) {
        const cell = pickCell(g);
        if (!cell) return true;
        for (const v of shuffleArray(cell.cand.slice())) {
            g[cell.r][cell.c] = v;
            if (fillRandom(g)) return true;
            g[cell.r][cell.c] = 0;
        }
        return false;
    }

    function generate() {
        const full = Array.from({ length: n }, () => Array(n).fill(0));
        fillRandom(full);
        const puzzle = full.map(row => row.slice());
        const order = shuffleArray(Array.from({ length: n * n }, (_, i) => i));
        let remaining = n * n;
        for (const i of order) {
            if (remaining <= modes[mode].clues) break;
            const r = Math.floor(i / n);
            const c = i % n;
            const keep = puzzle[r][c];
            puzzle[r][c] = 0;
            const copy = puzzle.map(row => row.slice());
            if (countSolutions(copy, 2) !== 1) puzzle[r][c] = keep; // would be ambiguous
            else remaining--;
        }
        return { puzzle, full };
    }

    // ----- UI -----
    function buildBoard() {
        boardElement.innerHTML = '';
        boardElement.style.gridTemplateColumns = `repeat(${n}, var(--sudoku-cell))`;
        boardElement.classList.toggle('small', n === 4);
        cellEls = [];
        for (let r = 0; r < n; r++) {
            cellEls[r] = [];
            for (let c = 0; c < n; c++) {
                const el = document.createElement('button');
                el.type = 'button';
                el.className = 'sudoku-cell';
                if ((c + 1) % bw === 0 && c < n - 1) el.classList.add('box-right');
                if ((r + 1) % bh === 0 && r < n - 1) el.classList.add('box-bottom');
                el.setAttribute('aria-label', `Row ${r + 1}, column ${c + 1}`);
                el.addEventListener('click', () => select(r, c));
                boardElement.appendChild(el);
                cellEls[r][c] = el;
            }
        }
        padElement.innerHTML = '';
        for (let v = 1; v <= n; v++) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'pad-key';
            b.textContent = v;
            b.addEventListener('click', () => enter(v));
            padElement.appendChild(b);
        }
        const erase = document.createElement('button');
        erase.type = 'button';
        erase.className = 'pad-key';
        erase.textContent = '⌫';
        erase.setAttribute('aria-label', 'Erase');
        erase.addEventListener('click', () => enter(0));
        padElement.appendChild(erase);
    }

    function conflicts(r, c) {
        const v = grid[r][c];
        if (!v) return false;
        for (let i = 0; i < n; i++) {
            if (i !== c && grid[r][i] === v) return true;
            if (i !== r && grid[i][c] === v) return true;
        }
        const br = r - (r % bh);
        const bc = c - (c % bw);
        for (let i = 0; i < bh; i++) {
            for (let j = 0; j < bw; j++) {
                const rr = br + i;
                const cc = bc + j;
                if ((rr !== r || cc !== c) && grid[rr][cc] === v) return true;
            }
        }
        return false;
    }

    function render() {
        const selVal = selected ? grid[selected.r][selected.c] : 0;
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                const el = cellEls[r][c];
                el.textContent = grid[r][c] || '';
                el.classList.toggle('given', given[r][c]);
                el.classList.toggle('selected', !!selected && selected.r === r && selected.c === c);
                el.classList.toggle('peer', !!selected && (selected.r === r || selected.c === c));
                el.classList.toggle('same', !!selVal && grid[r][c] === selVal);
                el.classList.toggle('conflict', conflicts(r, c));
            }
        }
        const best = getLowScore('sudoku-' + mode);
        bestElement.textContent = best ? `Best: ${formatTime(best)}` : 'Best: -';
    }

    function formatTime(s) {
        return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    }

    function select(r, c) {
        if (!active) return;
        selected = { r, c };
        render();
    }

    function enter(v) {
        if (!active || solved || !selected) return;
        const { r, c } = selected;
        if (given[r][c]) return;
        grid[r][c] = v;
        render();
        checkSolved();
    }

    function checkSolved() {
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                if (!grid[r][c] || conflicts(r, c)) return;
            }
        }
        solved = true;
        clearInterval(timer);
        const record = setLowScore('sudoku-' + mode, seconds);
        statusElement.textContent = `Solved in ${formatTime(seconds)}!${record ? ' New best!' : ''}`;
        render();
    }

    function newGame() {
        clearInterval(timer);
        mode = modeSelect.value;
        ({ n, bh, bw } = modes[mode]);
        statusElement.textContent = 'Generating puzzle...';
        const { puzzle, full } = generate();
        grid = puzzle.map(row => row.slice());
        given = puzzle.map(row => row.map(v => v !== 0));
        solution = full;
        selected = null;
        solved = false;
        seconds = 0;
        buildBoard();
        render();
        statusElement.textContent = `Time: ${formatTime(0)}`;
        timer = setInterval(() => {
            seconds++;
            if (!solved) statusElement.textContent = `Time: ${formatTime(seconds)}`;
        }, 1000);
    }

    document.addEventListener('keydown', (e) => {
        if (!active || !selected) return;
        if (/^[1-9]$/.test(e.key) && Number(e.key) <= n) { enter(Number(e.key)); return; }
        if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { e.preventDefault(); enter(0); return; }
        const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
        if (d) {
            e.preventDefault();
            selected = {
                r: Math.max(0, Math.min(n - 1, selected.r + d[0])),
                c: Math.max(0, Math.min(n - 1, selected.c + d[1]))
            };
            render();
        }
    });

    modeSelect.addEventListener('change', () => { newGame(); modeSelect.blur(); });
    newButton.addEventListener('click', () => { if (active) newGame(); });

    return {
        start() { active = true; newGame(); },
        stop() { active = false; clearInterval(timer); }
    };
}
