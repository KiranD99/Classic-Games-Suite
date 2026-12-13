function createTetrisGame() {
    const canvas = document.getElementById('tetrisCanvas');
    const ctx = canvas.getContext('2d');
    const scoreElement = document.getElementById('tetrisScore');
    const bestElement = document.getElementById('tetrisBest');
    const resetButton = document.getElementById('tetrisReset');

    const COLS = 10;
    const ROWS = 20;
    const SIZE = 24;
    const BOARD_W = COLS * SIZE;

    const shapes = {
        I: { m: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], c: '#00bcd4' },
        O: { m: [[1, 1], [1, 1]], c: '#f1c40f' },
        T: { m: [[0, 1, 0], [1, 1, 1], [0, 0, 0]], c: '#9b59b6' },
        S: { m: [[0, 1, 1], [1, 1, 0], [0, 0, 0]], c: '#2ecc71' },
        Z: { m: [[1, 1, 0], [0, 1, 1], [0, 0, 0]], c: '#e74c3c' },
        J: { m: [[1, 0, 0], [1, 1, 1], [0, 0, 0]], c: '#3f51b5' },
        L: { m: [[0, 0, 1], [1, 1, 1], [0, 0, 0]], c: '#e67e22' }
    };
    const names = Object.keys(shapes);

    let grid, piece, next, score, lines, level, bag;
    let state = 'ready'; // ready | running | paused | over
    let timer = null;
    let active = false;

    function newBag() {
        bag = shuffleArray(names.slice());
    }

    function takeType() {
        if (!bag || !bag.length) newBag();
        return bag.pop();
    }

    function makePiece(type) {
        const s = shapes[type];
        return {
            m: s.m.map(r => r.slice()),
            c: s.c,
            x: Math.floor((COLS - s.m[0].length) / 2),
            y: 0
        };
    }

    function rotate(m) {
        return m[0].map((_, i) => m.map(r => r[i]).reverse());
    }

    function collides(m, x, y) {
        for (let r = 0; r < m.length; r++) {
            for (let c = 0; c < m[r].length; c++) {
                if (!m[r][c]) continue;
                const nx = x + c;
                const ny = y + r;
                if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
                if (ny >= 0 && grid[ny][nx]) return true;
            }
        }
        return false;
    }

    function init() {
        clearTimeout(timer);
        grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
        score = 0;
        lines = 0;
        level = 1;
        newBag();
        piece = makePiece(takeType());
        next = makePiece(takeType());
        state = 'ready';
        updateScore();
        draw();
        drawOverlay(ctx, canvas, 'Tetris', 'Press Space or tap to start');
    }

    function updateScore() {
        scoreElement.textContent = `Score: ${score} | Lines: ${lines} | Level: ${level}`;
        bestElement.textContent = `Best: ${getHighScore('tetris')}`;
    }

    function delay() {
        return Math.max(90, 800 - (level - 1) * 70);
    }

    function schedule() {
        clearTimeout(timer);
        timer = setTimeout(tick, delay());
    }

    function drawBlock(x, y, color, size) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, size, size);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
    }

    function ghostY() {
        let y = piece.y;
        while (!collides(piece.m, piece.x, y + 1)) y++;
        return y;
    }

    function draw() {
        ctx.fillStyle = '#0b0e17';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Board grid
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        for (let c = 1; c < COLS; c++) {
            ctx.beginPath();
            ctx.moveTo(c * SIZE + 0.5, 0);
            ctx.lineTo(c * SIZE + 0.5, ROWS * SIZE);
            ctx.stroke();
        }
        for (let r = 1; r < ROWS; r++) {
            ctx.beginPath();
            ctx.moveTo(0, r * SIZE + 0.5);
            ctx.lineTo(BOARD_W, r * SIZE + 0.5);
            ctx.stroke();
        }

        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (grid[r][c]) drawBlock(c * SIZE, r * SIZE, grid[r][c], SIZE);
            }
        }

        // Ghost piece
        if (state === 'running') {
            const gy = ghostY();
            ctx.globalAlpha = 0.25;
            piece.m.forEach((row, r) => row.forEach((v, c) => {
                if (v) drawBlock((piece.x + c) * SIZE, (gy + r) * SIZE, piece.c, SIZE);
            }));
            ctx.globalAlpha = 1;
        }

        piece.m.forEach((row, r) => row.forEach((v, c) => {
            if (v) drawBlock((piece.x + c) * SIZE, (piece.y + r) * SIZE, piece.c, SIZE);
        }));

        // Sidebar
        ctx.fillStyle = '#141a2b';
        ctx.fillRect(BOARD_W, 0, canvas.width - BOARD_W, canvas.height);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('NEXT', BOARD_W + (canvas.width - BOARD_W) / 2, 28);
        const bs = 18;
        const nw = next.m[0].length * bs;
        const ox = BOARD_W + (canvas.width - BOARD_W - nw) / 2;
        next.m.forEach((row, r) => row.forEach((v, c) => {
            if (v) drawBlock(ox + c * bs, 46 + r * bs, next.c, bs);
        }));
    }

    function lock() {
        piece.m.forEach((row, r) => row.forEach((v, c) => {
            const y = piece.y + r;
            if (v && y >= 0) grid[y][piece.x + c] = piece.c;
        }));

        let cleared = 0;
        for (let r = ROWS - 1; r >= 0; r--) {
            if (grid[r].every(v => v)) {
                grid.splice(r, 1);
                grid.unshift(Array(COLS).fill(0));
                cleared++;
                r++;
            }
        }
        if (cleared) {
            score += [0, 100, 300, 500, 800][cleared] * level;
            lines += cleared;
            level = Math.floor(lines / 10) + 1;
        }

        piece = next;
        next = makePiece(takeType());
        updateScore();
        if (collides(piece.m, piece.x, piece.y)) endGame();
    }

    function endGame() {
        state = 'over';
        clearTimeout(timer);
        const record = setHighScore('tetris', score);
        updateScore();
        draw();
        drawOverlay(ctx, canvas, 'Game Over',
            `Score: ${score}${record ? ' (new best!)' : ''} - press R or Reset`);
    }

    function tick() {
        if (state !== 'running') return;
        if (!collides(piece.m, piece.x, piece.y + 1)) piece.y++;
        else lock();
        if (state !== 'running') return;
        draw();
        schedule();
    }

    function move(dx) {
        if (state !== 'running') return;
        if (!collides(piece.m, piece.x + dx, piece.y)) {
            piece.x += dx;
            draw();
        }
    }

    function softDrop() {
        if (state !== 'running') return;
        if (!collides(piece.m, piece.x, piece.y + 1)) {
            piece.y++;
            score += 1;
            updateScore();
            draw();
            schedule();
        } else {
            tick();
        }
    }

    function hardDrop() {
        if (state !== 'running') return;
        const gy = ghostY();
        score += (gy - piece.y) * 2;
        piece.y = gy;
        lock();
        if (state === 'running') {
            draw();
            schedule();
        }
    }

    function rotatePiece() {
        if (state !== 'running') return;
        const r = rotate(piece.m);
        for (const kick of [0, -1, 1, -2, 2]) {
            if (!collides(r, piece.x + kick, piece.y)) {
                piece.m = r;
                piece.x += kick;
                draw();
                return;
            }
        }
    }

    function begin() {
        state = 'running';
        draw();
        schedule();
    }

    function togglePause() {
        if (state === 'running') {
            state = 'paused';
            clearTimeout(timer);
            draw();
            drawOverlay(ctx, canvas, 'Paused', 'Press P to resume');
        } else if (state === 'paused') {
            begin();
        }
    }

    document.addEventListener('keydown', (e) => {
        if (!active) return;
        const k = e.key;
        if (state === 'ready' && (k === ' ' || k === 'Enter')) { e.preventDefault(); begin(); return; }
        if (state === 'over' && (k === 'r' || k === 'R')) { init(); return; }
        if (k === 'p' || k === 'P') { togglePause(); return; }
        switch (k) {
            case 'ArrowLeft': case 'a': case 'A': e.preventDefault(); move(-1); break;
            case 'ArrowRight': case 'd': case 'D': e.preventDefault(); move(1); break;
            case 'ArrowDown': case 's': case 'S': e.preventDefault(); softDrop(); break;
            case 'ArrowUp': case 'w': case 'W': e.preventDefault(); rotatePiece(); break;
            case ' ': e.preventDefault(); hardDrop(); break;
        }
    });

    // Touch: tap rotates, swipe left/right moves, swipe down hard-drops.
    let touchStart = null;
    canvas.addEventListener('touchstart', (e) => {
        touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    canvas.addEventListener('touchend', (e) => {
        if (!touchStart) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - touchStart.x;
        const dy = t.clientY - touchStart.y;
        touchStart = null;
        if (state === 'ready') { begin(); return; }
        if (state === 'over') { init(); return; }
        if (state === 'paused') { togglePause(); return; }
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) rotatePiece();
        else if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1);
        else if (dy > 0) hardDrop();
    });

    resetButton.addEventListener('click', () => { if (active) init(); });

    return {
        start() { active = true; init(); },
        stop() { active = false; clearTimeout(timer); }
    };
}
