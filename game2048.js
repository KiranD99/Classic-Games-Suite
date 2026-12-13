function createGame2048() {
    const boardElement = document.getElementById('g2048Board');
    const scoreElement = document.getElementById('g2048Score');
    const bestElement = document.getElementById('g2048Best');
    const statusElement = document.getElementById('g2048Status');
    const resetButton = document.getElementById('g2048Reset');

    const N = 4;
    let grid, score, won, over;
    let active = false;

    const tiles = [];
    for (let i = 0; i < N * N; i++) {
        const t = document.createElement('div');
        t.className = 'tile';
        boardElement.appendChild(t);
        tiles.push(t);
    }

    function render() {
        for (let r = 0; r < N; r++) {
            for (let c = 0; c < N; c++) {
                const v = grid[r][c];
                const t = tiles[r * N + c];
                t.textContent = v || '';
                t.dataset.value = v;
            }
        }
        scoreElement.textContent = `Score: ${score}`;
        bestElement.textContent = `Best: ${getHighScore('g2048')}`;
    }

    function spawn() {
        const empty = [];
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!grid[r][c]) empty.push([r, c]);
        if (!empty.length) return;
        const [r, c] = empty[randInt(0, empty.length - 1)];
        grid[r][c] = Math.random() < 0.9 ? 2 : 4;
    }

    function newGame() {
        grid = Array.from({ length: N }, () => Array(N).fill(0));
        score = 0;
        won = false;
        over = false;
        spawn();
        spawn();
        statusElement.textContent = 'Join the tiles to reach 2048!';
        render();
    }

    // Slide one line towards index 0, merging equal neighbours once.
    function slide(line) {
        const vals = line.filter(v => v);
        let gain = 0;
        for (let i = 0; i < vals.length - 1; i++) {
            if (vals[i] === vals[i + 1]) {
                vals[i] *= 2;
                gain += vals[i];
                vals.splice(i + 1, 1);
            }
        }
        while (vals.length < N) vals.push(0);
        return { line: vals, gain };
    }

    function lineCoords(dir) {
        const lines = [];
        for (let i = 0; i < N; i++) {
            const coords = [];
            for (let j = 0; j < N; j++) {
                if (dir === 'left') coords.push([i, j]);
                else if (dir === 'right') coords.push([i, N - 1 - j]);
                else if (dir === 'up') coords.push([j, i]);
                else coords.push([N - 1 - j, i]);
            }
            lines.push(coords);
        }
        return lines;
    }

    function canMove() {
        for (let r = 0; r < N; r++) {
            for (let c = 0; c < N; c++) {
                if (!grid[r][c]) return true;
                if (c + 1 < N && grid[r][c] === grid[r][c + 1]) return true;
                if (r + 1 < N && grid[r][c] === grid[r + 1][c]) return true;
            }
        }
        return false;
    }

    function move(dir) {
        if (!active || over) return;
        let changed = false;
        let gained = 0;
        lineCoords(dir).forEach(coords => {
            const before = coords.map(([r, c]) => grid[r][c]);
            const { line, gain } = slide(before);
            gained += gain;
            coords.forEach(([r, c], k) => {
                if (grid[r][c] !== line[k]) changed = true;
                grid[r][c] = line[k];
            });
        });
        if (!changed) return;

        score += gained;
        spawn();
        setHighScore('g2048', score);

        if (!won && grid.some(row => row.includes(2048))) {
            won = true;
            statusElement.textContent = 'You made 2048! Keep going for a higher score.';
        }
        if (!canMove()) {
            over = true;
            statusElement.textContent = `Game over! Final score: ${score}.`;
        }
        render();
    }

    const keyDirs = {
        ArrowLeft: 'left', a: 'left', A: 'left',
        ArrowRight: 'right', d: 'right', D: 'right',
        ArrowUp: 'up', w: 'up', W: 'up',
        ArrowDown: 'down', s: 'down', S: 'down'
    };

    document.addEventListener('keydown', (e) => {
        if (!active || !keyDirs[e.key]) return;
        e.preventDefault();
        move(keyDirs[e.key]);
    });

    let touchStart = null;
    boardElement.addEventListener('touchstart', (e) => {
        touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    boardElement.addEventListener('touchend', (e) => {
        if (!touchStart) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - touchStart.x;
        const dy = t.clientY - touchStart.y;
        touchStart = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
        else move(dy > 0 ? 'down' : 'up');
    });

    resetButton.addEventListener('click', () => { if (active) newGame(); });

    return {
        start() { active = true; newGame(); },
        stop() { active = false; }
    };
}
