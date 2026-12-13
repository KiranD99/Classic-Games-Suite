function createFlappyGame() {
    const canvas = document.getElementById('flappyCanvas');
    const ctx = canvas.getContext('2d');
    const scoreElement = document.getElementById('flappyScore');
    const bestElement = document.getElementById('flappyBest');
    const resetButton = document.getElementById('flappyReset');

    const W = canvas.width;
    const H = canvas.height;
    const groundH = 40;
    const birdX = 80;
    const birdR = 13;
    const gravity = 0.45;
    const flapPower = -7.4;
    const pipeW = 54;
    const gap = 140;
    const pipeSpacing = 190;
    const speed = 2.6;

    let bird, pipes, score, last;
    let state = 'ready'; // ready | running | paused | over
    let raf = null;
    let active = false;

    function init() {
        cancelAnimationFrame(raf);
        raf = null;
        bird = { y: H / 2 - 30, vy: 0 };
        pipes = [];
        score = 0;
        state = 'ready';
        updateScore();
        draw();
        drawOverlay(ctx, canvas, 'Flappy', 'Click, tap or press Space to flap');
    }

    function updateScore() {
        scoreElement.textContent = `Score: ${score}`;
        bestElement.textContent = `Best: ${getHighScore('flappy')}`;
    }

    function addPipe(x) {
        const top = randInt(60, H - groundH - gap - 60);
        pipes.push({ x, top, passed: false });
    }

    function draw() {
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#4fc3f7');
        sky.addColorStop(1, '#b3e5fc');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = '#43a047';
        pipes.forEach(p => {
            ctx.fillRect(p.x, 0, pipeW, p.top);
            ctx.fillRect(p.x, p.top + gap, pipeW, H - groundH - p.top - gap);
            ctx.fillStyle = '#2e7d32';
            ctx.fillRect(p.x - 3, p.top - 14, pipeW + 6, 14);
            ctx.fillRect(p.x - 3, p.top + gap, pipeW + 6, 14);
            ctx.fillStyle = '#43a047';
        });

        ctx.fillStyle = '#8d6e3f';
        ctx.fillRect(0, H - groundH, W, groundH);
        ctx.fillStyle = '#6fbf4a';
        ctx.fillRect(0, H - groundH, W, 8);

        ctx.save();
        ctx.translate(birdX, bird.y);
        ctx.rotate(Math.max(-0.5, Math.min(1.2, bird.vy / 10)));
        ctx.fillStyle = '#ffd54f';
        ctx.beginPath();
        ctx.arc(0, 0, birdR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(5, -4, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.fillRect(6, -5, 2, 2);
        ctx.fillStyle = '#ff7043';
        ctx.fillRect(10, 1, 9, 5);
        ctx.restore();
    }

    function endGame() {
        state = 'over';
        cancelAnimationFrame(raf);
        raf = null;
        const record = setHighScore('flappy', score);
        updateScore();
        draw();
        drawOverlay(ctx, canvas, 'Game Over',
            `Score: ${score}${record ? ' (new best!)' : ''} - click or press R`);
    }

    function step(f) {
        bird.vy += gravity * f;
        bird.y += bird.vy * f;

        if (!pipes.length || pipes[pipes.length - 1].x < W - pipeSpacing) addPipe(W + 20);
        pipes.forEach(p => (p.x -= speed * f));
        pipes = pipes.filter(p => p.x + pipeW > -10);

        for (const p of pipes) {
            if (!p.passed && p.x + pipeW < birdX - birdR) {
                p.passed = true;
                score++;
                updateScore();
            }
            const overlapX = birdX + birdR > p.x && birdX - birdR < p.x + pipeW;
            if (overlapX && (bird.y - birdR < p.top || bird.y + birdR > p.top + gap)) {
                endGame();
                return;
            }
        }
        if (bird.y + birdR > H - groundH || bird.y - birdR < -40) endGame();
    }

    function loop(now) {
        raf = null;
        if (!active || state !== 'running') return;
        const f = Math.min(2, (now - last) / 16.67);
        last = now;
        step(f);
        if (state !== 'running') return;
        draw();
        raf = requestAnimationFrame(loop);
    }

    function startLoop() {
        last = performance.now();
        if (!raf) raf = requestAnimationFrame(loop);
    }

    function flap() {
        if (!active) return;
        if (state === 'ready') {
            state = 'running';
            bird.vy = flapPower;
            startLoop();
        } else if (state === 'running') {
            bird.vy = flapPower;
        } else if (state === 'over') {
            init();
        } else if (state === 'paused') {
            togglePause();
        }
    }

    function togglePause() {
        if (state === 'running') {
            state = 'paused';
            cancelAnimationFrame(raf);
            raf = null;
            draw();
            drawOverlay(ctx, canvas, 'Paused', 'Press P or flap to resume');
        } else if (state === 'paused') {
            state = 'running';
            startLoop();
        }
    }

    canvas.addEventListener('mousedown', flap);
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); flap(); }, { passive: false });

    document.addEventListener('keydown', (e) => {
        if (!active) return;
        if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
            e.preventDefault();
            flap();
        } else if (e.key === 'p' || e.key === 'P') {
            togglePause();
        } else if ((e.key === 'r' || e.key === 'R') && state === 'over') {
            init();
        }
    });

    resetButton.addEventListener('click', () => { if (active) init(); });

    return {
        start() { active = true; init(); },
        stop() {
            active = false;
            cancelAnimationFrame(raf);
            raf = null;
        }
    };
}
