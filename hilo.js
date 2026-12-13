function createHiLoGame() {
    const leftElement = document.getElementById('hiloLeft');
    const rightElement = document.getElementById('hiloRight');
    const choiceButtons = Array.from(document.querySelectorAll('#hiloChoices button'));
    const scoreElement = document.getElementById('hiloScore');
    const statusElement = document.getElementById('hiloStatus');
    const bestElement = document.getElementById('hiloBest');
    const startButton = document.getElementById('hiloStart');

    let left, right, score, lives, running;
    let timer = null;
    let active = false;

    function expression() {
        const op = ['+', '-', '*'][randInt(0, 2)];
        let a, b, value, text;
        if (op === '+') { a = randInt(5, 60); b = randInt(5, 60); value = a + b; text = `${a} + ${b}`; }
        else if (op === '-') { a = randInt(20, 99); b = randInt(2, a - 1); value = a - b; text = `${a} − ${b}`; }
        else { a = randInt(3, 12); b = randInt(3, 12); value = a * b; text = `${a} × ${b}`; }
        return { text, value };
    }

    function makePair() {
        const wantEqual = Math.random() < 0.15;
        for (let i = 0; i < 400; i++) {
            const l = expression();
            const r = expression();
            if (l.text === r.text) continue;
            const diff = Math.abs(l.value - r.value);
            if (wantEqual ? diff === 0 : diff >= 1 && diff <= 12) return [l, r];
        }
        return [expression(), expression()];
    }

    function render() {
        scoreElement.textContent = `Score: ${score} | Lives: ${'❤️'.repeat(lives) || '-'}`;
        bestElement.textContent = `Best: ${getHighScore('hilo')}`;
    }

    function nextRound() {
        [left, right] = makePair();
        leftElement.textContent = left.text;
        rightElement.textContent = right.text;
        leftElement.className = 'expr-card';
        rightElement.className = 'expr-card';
        choiceButtons.forEach(b => (b.disabled = false));
    }

    function answer(choice) {
        if (!active || !running) return;
        const truth = left.value === right.value ? 'equal' : left.value > right.value ? 'left' : 'right';
        choiceButtons.forEach(b => (b.disabled = true));
        leftElement.textContent = `${left.text} = ${left.value}`;
        rightElement.textContent = `${right.text} = ${right.value}`;
        if (choice === truth) {
            score++;
            statusElement.textContent = 'Correct!';
        } else {
            lives--;
            statusElement.textContent = 'Not quite.';
        }
        render();
        if (lives <= 0) {
            running = false;
            const record = setHighScore('hilo', score);
            statusElement.textContent = `Game over! You scored ${score}.${record ? ' New best!' : ''}`;
            render();
            return;
        }
        timer = setTimeout(nextRound, 900);
    }

    function begin() {
        clearTimeout(timer);
        score = 0;
        lives = 3;
        running = true;
        statusElement.textContent = 'Which side is bigger?';
        render();
        nextRound();
    }

    choiceButtons.forEach(b => b.addEventListener('click', () => answer(b.dataset.choice)));

    document.addEventListener('keydown', (e) => {
        if (!active || !running) return;
        const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'equal', '=': 'equal' };
        if (map[e.key] && !choiceButtons[0].disabled) {
            e.preventDefault();
            answer(map[e.key]);
        }
    });

    startButton.addEventListener('click', () => { if (active) begin(); });

    return {
        start() {
            active = true;
            running = false;
            score = 0;
            lives = 3;
            leftElement.textContent = '?';
            rightElement.textContent = '?';
            leftElement.className = 'expr-card';
            rightElement.className = 'expr-card';
            choiceButtons.forEach(b => (b.disabled = true));
            statusElement.textContent = 'Press Start. Pick the bigger side - or "Equal". 3 lives.';
            render();
        },
        stop() {
            active = false;
            running = false;
            clearTimeout(timer);
        }
    };
}
