function createSnakeGame() {
    const canvas = document.getElementById('snakeCanvas');
    const ctx = canvas.getContext('2d');
    const scoreElement = document.getElementById('snakeScore');
    const bestElement = document.getElementById('snakeBest');
    const resetButton = document.getElementById('snakeReset');

    const gridSize = 20;
    const cols = canvas.width / gridSize;
    const rows = canvas.height / gridSize;

    let active = false;
    let state = 'ready'; // ready | running | paused | over
    let snake, food, dir, queue, score;
    let timer = null;

    function init() {
        clearTimeout(timer);
        snake = [{ x: Math.floor(cols / 2), y: Math.floor(rows / 2) }];
        dir = { x: 0, y: 0 };
        queue = [];
        score = 0;
        food = placeFood();
        state = 'ready';
        updateScore();
        draw();
        drawOverlay(ctx, canvas, 'Snake', 'Press an arrow key / WASD or swipe to start');
    }

    function placeFood() {
        const free = [];
        for (let x = 0; x < cols; x++) {
            for (let y = 0; y < rows; y++) {
                if (!snake.some(s => s.x === x && s.y === y)) free.push({ x, y });
            }
        }
        return free.length ? free[Math.floor(Math.random() * free.length)] : null;
    }

    function updateScore() {
        scoreElement.textContent = `Score: ${score}`;
        bestElement.textContent = `Best: ${getHighScore('snake')}`;
    }

    function schedule() {
        clearTimeout(timer);
        const delay = Math.max(60, 110 - Math.floor(score / 50) * 5);
        timer = setTimeout(tick, delay);
    }

    function draw() {
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = 'green';
        snake.forEach(segment => {
            ctx.fillRect(segment.x * gridSize, segment.y * gridSize, gridSize - 2, gridSize - 2);
        });

        if (food) {
            ctx.fillStyle = 'red';
            ctx.fillRect(food.x * gridSize, food.y * gridSize, gridSize - 2, gridSize - 2);
        }
    }

    function endGame(title) {
        state = 'over';
        clearTimeout(timer);
        const record = setHighScore('snake', score);
        updateScore();
        draw();
        drawOverlay(ctx, canvas, title,
            `Score: ${score}${record ? ' (new best!)' : ''} - press R or Reset`);
    }

    function tick() {
        if (state !== 'running') return;

        if (queue.length) dir = queue.shift();
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

        if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows) {
            endGame('Game Over');
            return;
        }

        const eating = food && head.x === food.x && head.y === food.y;
        // The tail moves away this tick unless we are eating, so exclude it from the check.
        const body = eating ? snake : snake.slice(0, -1);
        if (body.some(s => s.x === head.x && s.y === head.y)) {
            endGame('Game Over');
            return;
        }

        snake.unshift(head);
        if (eating) {
            score += 10;
            food = placeFood();
            updateScore();
            if (!food) {
                endGame('You Win!');
                return;
            }
        } else {
            snake.pop();
        }

        draw();
        schedule();
    }

    function queueDirection(d) {
        if (state !== 'ready' && state !== 'running') return;
        const last = queue.length ? queue[queue.length - 1] : dir;
        if (d.x === last.x && d.y === last.y) return;
        if ((last.x || last.y) && d.x === -last.x && d.y === -last.y) return; // no 180 turns
        if (queue.length >= 2) return;
        queue.push(d);
        if (state === 'ready') {
            state = 'running';
            draw();
            schedule();
        }
    }

    function togglePause() {
        if (state === 'running') {
            state = 'paused';
            clearTimeout(timer);
            draw();
            drawOverlay(ctx, canvas, 'Paused', 'Press Space or P to resume');
        } else if (state === 'paused') {
            state = 'running';
            draw();
            schedule();
        }
    }

    const keyDirs = {
        ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 }, W: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 }, S: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, A: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 }, D: { x: 1, y: 0 }
    };

    document.addEventListener('keydown', (e) => {
        if (!active) return;
        if (keyDirs[e.key]) {
            e.preventDefault();
            queueDirection(keyDirs[e.key]);
        } else if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
            e.preventDefault();
            togglePause();
        } else if ((e.key === 'r' || e.key === 'R') && state === 'over') {
            init();
        }
    });

    // Swipe controls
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
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) {
            if (state === 'over') init(); else togglePause();
            return;
        }
        if (Math.abs(dx) > Math.abs(dy)) queueDirection({ x: dx > 0 ? 1 : -1, y: 0 });
        else queueDirection({ x: 0, y: dy > 0 ? 1 : -1 });
    });

    resetButton.addEventListener('click', () => { if (active) init(); });

    return {
        start() { active = true; init(); },
        stop() { active = false; clearTimeout(timer); }
    };
}
