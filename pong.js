function createPongGame() {
    const canvas = document.getElementById('pongCanvas');
    const ctx = canvas.getContext('2d');
    const scoreElement = document.getElementById('pongScore');
    const winsElement = document.getElementById('pongWins');
    const resetButton = document.getElementById('pongReset');
    const difficultySelect = document.getElementById('pongDifficulty');

    const W = canvas.width;
    const H = canvas.height;
    const paddleWidth = 10;
    const paddleHeight = 70;
    const ballSize = 10;
    const winScore = 5;
    const startSpeed = 5;
    const maxSpeed = 11;
    const keyboardSpeed = 6;

    // AI speed (px/frame) and the dead zone it tolerates before moving.
    const difficulties = {
        easy: { speed: 2.8, dead: 25 },
        medium: { speed: 4, dead: 12 },
        hard: { speed: 5.5, dead: 4 }
    };

    let active = false;
    let state = 'ready'; // ready | running | paused | over
    let player, ai, ball, raf = null;
    const keys = { up: false, down: false };

    function serve(direction) {
        const angle = (Math.random() * 2 - 1) * (Math.PI / 6);
        ball = {
            x: W / 2,
            y: H / 2,
            vx: direction * startSpeed * Math.cos(angle),
            vy: startSpeed * Math.sin(angle)
        };
    }

    function init() {
        cancelAnimationFrame(raf);
        raf = null;
        player = { x: 30, y: H / 2 - paddleHeight / 2, score: 0 };
        ai = { x: W - 30 - paddleWidth, y: H / 2 - paddleHeight / 2, score: 0 };
        serve(Math.random() < 0.5 ? 1 : -1);
        state = 'ready';
        updateScore();
        draw();
        drawOverlay(ctx, canvas, 'Pong', `First to ${winScore} wins - click or press Space to start`);
    }

    function updateScore() {
        scoreElement.textContent = `Player: ${player.score} | AI: ${ai.score}`;
        winsElement.textContent = `Total wins: ${getHighScore('pongWins')}`;
    }

    function draw() {
        ctx.fillStyle = 'black';
        ctx.fillRect(0, 0, W, H);

        ctx.strokeStyle = 'white';
        ctx.setLineDash([5, 15]);
        ctx.beginPath();
        ctx.moveTo(W / 2, 0);
        ctx.lineTo(W / 2, H);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'white';
        ctx.fillRect(player.x, player.y, paddleWidth, paddleHeight);
        ctx.fillRect(ai.x, ai.y, paddleWidth, paddleHeight);
        ctx.fillRect(ball.x - ballSize / 2, ball.y - ballSize / 2, ballSize, ballSize);
    }

    function clampPaddle(p) {
        if (p.y < 0) p.y = 0;
        if (p.y + paddleHeight > H) p.y = H - paddleHeight;
    }

    // Bounce off a paddle; the hit position sets the angle and speed ramps up.
    function bounce(paddle, direction) {
        const rel = (ball.y - (paddle.y + paddleHeight / 2)) / (paddleHeight / 2);
        const clamped = Math.max(-1, Math.min(1, rel));
        const angle = clamped * (Math.PI / 3);
        const speed = Math.min(Math.hypot(ball.vx, ball.vy) * 1.05, maxSpeed);
        ball.vx = direction * speed * Math.cos(angle);
        ball.vy = speed * Math.sin(angle);
    }

    function pointScored(scorer) {
        scorer.score++;
        if (scorer.score >= winScore) {
            state = 'over';
            const playerWon = scorer === player;
            if (playerWon) setHighScore('pongWins', getHighScore('pongWins') + 1);
            updateScore();
            draw();
            drawOverlay(ctx, canvas, playerWon ? 'You Win!' : 'AI Wins',
                'Press R or Reset to play again');
            return;
        }
        updateScore();
        // Serve towards the player who conceded.
        serve(scorer === ai ? -1 : 1);
    }

    function step() {
        if (keys.up) player.y -= keyboardSpeed;
        if (keys.down) player.y += keyboardSpeed;
        clampPaddle(player);

        ball.x += ball.vx;
        ball.y += ball.vy;

        const half = ballSize / 2;
        if (ball.y - half < 0) { ball.y = half; ball.vy = Math.abs(ball.vy); }
        if (ball.y + half > H) { ball.y = H - half; ball.vy = -Math.abs(ball.vy); }

        // AI: follow the ball only while it approaches, otherwise drift to centre.
        const cfg = difficulties[difficultySelect.value] || difficulties.medium;
        const target = ball.vx > 0 ? ball.y : H / 2;
        const diff = target - (ai.y + paddleHeight / 2);
        if (Math.abs(diff) > cfg.dead) {
            ai.y += Math.sign(diff) * Math.min(cfg.speed, Math.abs(diff));
        }
        clampPaddle(ai);

        // Paddle collisions
        if (ball.vx < 0 &&
            ball.x - half <= player.x + paddleWidth && ball.x + half >= player.x &&
            ball.y + half >= player.y && ball.y - half <= player.y + paddleHeight) {
            ball.x = player.x + paddleWidth + half;
            bounce(player, 1);
        } else if (ball.vx > 0 &&
            ball.x + half >= ai.x && ball.x - half <= ai.x + paddleWidth &&
            ball.y + half >= ai.y && ball.y - half <= ai.y + paddleHeight) {
            ball.x = ai.x - half;
            bounce(ai, -1);
        }

        if (ball.x + half < 0) pointScored(ai);
        else if (ball.x - half > W) pointScored(player);
    }

    function loop() {
        raf = null;
        if (!active || state !== 'running') return;
        step();
        draw();
        if (state === 'over') return;
        raf = requestAnimationFrame(loop);
    }

    function resume() {
        state = 'running';
        draw();
        if (!raf) raf = requestAnimationFrame(loop);
    }

    function pauseGame() {
        state = 'paused';
        cancelAnimationFrame(raf);
        raf = null;
        draw();
        drawOverlay(ctx, canvas, 'Paused', 'Press Space or P to resume');
    }

    function primaryAction() {
        if (state === 'ready' || state === 'paused') resume();
        else if (state === 'running') pauseGame();
        else if (state === 'over') init();
    }

    function movePlayerTo(clientY) {
        const p = canvasPoint(canvas, 0, clientY);
        player.y = p.y - paddleHeight / 2;
        clampPaddle(player);
        if (state !== 'running') draw();
    }

    canvas.addEventListener('mousemove', (e) => { if (active) movePlayerTo(e.clientY); });
    canvas.addEventListener('click', () => {
        if (active && state !== 'running') primaryAction();
    });
    canvas.addEventListener('touchstart', (e) => {
        if (!active) return;
        movePlayerTo(e.touches[0].clientY);
        if (state !== 'running') primaryAction();
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
        if (active) movePlayerTo(e.touches[0].clientY);
    }, { passive: true });

    document.addEventListener('keydown', (e) => {
        if (!active) return;
        switch (e.key) {
            case 'ArrowUp': case 'w': case 'W':
                keys.up = true; e.preventDefault(); break;
            case 'ArrowDown': case 's': case 'S':
                keys.down = true; e.preventDefault(); break;
            case ' ': case 'p': case 'P':
                e.preventDefault(); primaryAction(); break;
            case 'r': case 'R':
                if (state === 'over') init();
                break;
        }
    });
    document.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
        if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = false;
    });

    resetButton.addEventListener('click', () => { if (active) init(); });
    difficultySelect.addEventListener('change', () => difficultySelect.blur());

    return {
        start() { active = true; init(); },
        stop() {
            active = false;
            keys.up = keys.down = false;
            cancelAnimationFrame(raf);
            raf = null;
        }
    };
}
