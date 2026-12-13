function createBreakoutGame() {
    const canvas = document.getElementById('breakoutCanvas');
    const ctx = canvas.getContext('2d');
    const scoreElement = document.getElementById('breakoutScore');
    const bestElement = document.getElementById('breakoutBest');
    const resetButton = document.getElementById('breakoutReset');

    const W = canvas.width;
    const H = canvas.height;
    const paddleWidth = 80;
    const paddleHeight = 10;
    const ballRadius = 7;
    const brickRowCount = 5;
    const brickColumnCount = 9;
    const brickWidth = 48;
    const brickHeight = 20;
    const brickPadding = 4;
    const brickOffset = 10;
    const ballSpeed = 4.5;
    const paddleKeySpeed = 7;
    const startLives = 3;
    const rowColors = ['#e74c3c', '#e67e22', '#f1c40f', '#2ecc71', '#0095DD'];

    let active = false;
    let state = 'ready'; // ready | running | paused | over | won
    let paddleX, ball, bricks, score, lives, raf = null;
    const keys = { left: false, right: false };

    function buildBricks() {
        bricks = [];
        for (let c = 0; c < brickColumnCount; c++) {
            bricks[c] = [];
            for (let r = 0; r < brickRowCount; r++) {
                bricks[c][r] = {
                    x: c * (brickWidth + brickPadding) + brickOffset,
                    y: r * (brickHeight + brickPadding) + brickOffset,
                    status: 1
                };
            }
        }
    }

    function resetBall() {
        ball = { x: paddleX + paddleWidth / 2, y: H - paddleHeight - ballRadius, vx: 0, vy: 0 };
    }

    function init() {
        cancelAnimationFrame(raf);
        raf = null;
        paddleX = (W - paddleWidth) / 2;
        score = 0;
        lives = startLives;
        buildBricks();
        resetBall();
        state = 'ready';
        updateScore();
        draw();
        drawOverlay(ctx, canvas, 'Breakout', 'Click or press Space to launch the ball');
    }

    function updateScore() {
        scoreElement.textContent = `Score: ${score} | Lives: ${lives}`;
        bestElement.textContent = `Best: ${getHighScore('breakout')}`;
    }

    function draw() {
        ctx.clearRect(0, 0, W, H);

        for (let c = 0; c < brickColumnCount; c++) {
            for (let r = 0; r < brickRowCount; r++) {
                const b = bricks[c][r];
                if (b.status === 1) {
                    ctx.fillStyle = rowColors[r % rowColors.length];
                    ctx.fillRect(b.x, b.y, brickWidth, brickHeight);
                }
            }
        }

        ctx.fillStyle = '#0095DD';
        ctx.fillRect(paddleX, H - paddleHeight, paddleWidth, paddleHeight);

        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ballRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#0095DD';
        ctx.fill();
        ctx.closePath();
    }

    function clampPaddle() {
        if (paddleX < 0) paddleX = 0;
        if (paddleX + paddleWidth > W) paddleX = W - paddleWidth;
    }

    function launch() {
        const angle = (Math.random() * 2 - 1) * (Math.PI / 6);
        ball.vx = ballSpeed * Math.sin(angle);
        ball.vy = -ballSpeed * Math.cos(angle);
        state = 'running';
        if (!raf) raf = requestAnimationFrame(loop);
    }

    function finish(won) {
        state = won ? 'won' : 'over';
        const record = setHighScore('breakout', score);
        updateScore();
        draw();
        drawOverlay(ctx, canvas, won ? 'You Win!' : 'Game Over',
            `Score: ${score}${record ? ' (new best!)' : ''} - press R or Reset`);
    }

    function hitBrick() {
        for (let c = 0; c < brickColumnCount; c++) {
            for (let r = 0; r < brickRowCount; r++) {
                const b = bricks[c][r];
                if (b.status !== 1) continue;
                // Circle vs rectangle
                const nx = Math.max(b.x, Math.min(ball.x, b.x + brickWidth));
                const ny = Math.max(b.y, Math.min(ball.y, b.y + brickHeight));
                const dx = ball.x - nx;
                const dy = ball.y - ny;
                if (dx * dx + dy * dy >= ballRadius * ballRadius) continue;

                // Reflect on the axis of least penetration (side hit vs top/bottom hit).
                if (Math.abs(dx) > Math.abs(dy)) ball.vx = dx > 0 ? Math.abs(ball.vx) : -Math.abs(ball.vx);
                else ball.vy = dy >= 0 ? Math.abs(ball.vy) : -Math.abs(ball.vy);

                b.status = 0;
                score += 10;
                updateScore();
                return true; // only one brick per frame
            }
        }
        return false;
    }

    function step() {
        if (keys.left) paddleX -= paddleKeySpeed;
        if (keys.right) paddleX += paddleKeySpeed;
        clampPaddle();

        if (state === 'ready') {
            ball.x = paddleX + paddleWidth / 2;
            return;
        }

        ball.x += ball.vx;
        ball.y += ball.vy;

        if (ball.x + ballRadius > W) { ball.x = W - ballRadius; ball.vx = -Math.abs(ball.vx); }
        if (ball.x - ballRadius < 0) { ball.x = ballRadius; ball.vx = Math.abs(ball.vx); }
        if (ball.y - ballRadius < 0) { ball.y = ballRadius; ball.vy = Math.abs(ball.vy); }

        // Paddle: the hit position controls the rebound angle.
        if (ball.vy > 0 &&
            ball.y + ballRadius >= H - paddleHeight && ball.y - ballRadius < H &&
            ball.x >= paddleX - ballRadius && ball.x <= paddleX + paddleWidth + ballRadius) {
            const rel = (ball.x - (paddleX + paddleWidth / 2)) / (paddleWidth / 2);
            const angle = Math.max(-1, Math.min(1, rel)) * (Math.PI / 3);
            const speed = Math.hypot(ball.vx, ball.vy);
            ball.vx = speed * Math.sin(angle);
            ball.vy = -speed * Math.cos(angle);
            ball.y = H - paddleHeight - ballRadius;
        } else if (ball.y - ballRadius > H) {
            lives--;
            updateScore();
            if (lives <= 0) {
                finish(false);
            } else {
                state = 'ready';
                resetBall();
            }
            return;
        }

        hitBrick();
        if (bricks.every(col => col.every(b => b.status === 0))) finish(true);
    }

    function loop() {
        raf = null;
        if (!active) return;
        if (state !== 'ready' && state !== 'running') return;
        step();
        if (state === 'over' || state === 'won') return;
        draw();
        raf = requestAnimationFrame(loop);
    }

    function primaryAction() {
        if (state === 'ready') {
            launch();
        } else if (state === 'running') {
            state = 'paused';
            cancelAnimationFrame(raf);
            raf = null;
            draw();
            drawOverlay(ctx, canvas, 'Paused', 'Press Space or P to resume');
        } else if (state === 'paused') {
            state = 'running';
            raf = requestAnimationFrame(loop);
        } else {
            init();
        }
    }

    function movePaddleTo(clientX) {
        const p = canvasPoint(canvas, clientX, 0);
        paddleX = p.x - paddleWidth / 2;
        clampPaddle();
        if (state === 'ready') ball.x = paddleX + paddleWidth / 2;
        if (state !== 'running') draw();
    }

    canvas.addEventListener('mousemove', (e) => { if (active) movePaddleTo(e.clientX); });
    canvas.addEventListener('click', () => {
        if (active && state !== 'running') primaryAction();
    });
    canvas.addEventListener('touchstart', (e) => {
        if (!active) return;
        movePaddleTo(e.touches[0].clientX);
        if (state !== 'running') primaryAction();
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
        if (active) movePaddleTo(e.touches[0].clientX);
    }, { passive: true });

    document.addEventListener('keydown', (e) => {
        if (!active) return;
        switch (e.key) {
            case 'ArrowLeft': case 'a': case 'A':
                keys.left = true; e.preventDefault(); break;
            case 'ArrowRight': case 'd': case 'D':
                keys.right = true; e.preventDefault(); break;
            case ' ': case 'p': case 'P':
                e.preventDefault(); primaryAction(); break;
            case 'r': case 'R':
                if (state === 'over' || state === 'won') init();
                break;
        }
    });
    document.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    });

    resetButton.addEventListener('click', () => { if (active) init(); });

    return {
        start() { active = true; init(); },
        stop() {
            active = false;
            keys.left = keys.right = false;
            cancelAnimationFrame(raf);
            raf = null;
        }
    };
}
