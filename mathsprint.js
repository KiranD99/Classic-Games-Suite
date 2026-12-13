function createMathSprintGame() {
    const opBoxes = Array.from(document.querySelectorAll('#sprintOps input'));
    const difficultySelect = document.getElementById('sprintDifficulty');
    const questionElement = document.getElementById('sprintQuestion');
    const form = document.getElementById('sprintForm');
    const input = document.getElementById('sprintInput');
    const scoreElement = document.getElementById('sprintScore');
    const statusElement = document.getElementById('sprintStatus');
    const bestElement = document.getElementById('sprintBest');
    const startButton = document.getElementById('sprintStart');

    const duration = 60;
    const levels = {
        easy: { add: 20, mul: 5, div: 5 },
        medium: { add: 100, mul: 12, div: 12 },
        hard: { add: 500, mul: 20, div: 15 }
    };

    let running, score, streak, correct, wrong, timeLeft, answer, askedAt;
    let timer = null;
    let active = false;

    function selectedOps() {
        let ops = opBoxes.filter(b => b.checked).map(b => b.value);
        if (!ops.length) {
            opBoxes[0].checked = true;
            ops = [opBoxes[0].value];
        }
        return ops;
    }

    function makeQuestion() {
        const L = levels[difficultySelect.value];
        const ops = selectedOps();
        const op = ops[randInt(0, ops.length - 1)];
        let a, b;
        switch (op) {
            case '+':
                a = randInt(2, L.add); b = randInt(2, L.add);
                answer = a + b; questionElement.textContent = `${a} + ${b} = ?`; break;
            case '-':
                a = randInt(2, L.add); b = randInt(1, a);
                answer = a - b; questionElement.textContent = `${a} − ${b} = ?`; break;
            case '*':
                a = randInt(2, L.mul); b = randInt(2, L.mul);
                answer = a * b; questionElement.textContent = `${a} × ${b} = ?`; break;
            default: {
                b = randInt(2, L.div);
                const q = randInt(2, L.div);
                a = b * q;
                answer = q; questionElement.textContent = `${a} ÷ ${b} = ?`;
            }
        }
        askedAt = Date.now();
    }

    function render() {
        scoreElement.textContent = `Score: ${score} | Streak: ${streak} | Time: ${timeLeft}s`;
        bestElement.textContent = `Best: ${getHighScore('mathsprint')}`;
    }

    function setControlsLocked(locked) {
        opBoxes.forEach(b => (b.disabled = locked));
        difficultySelect.disabled = locked;
    }

    function endGame() {
        running = false;
        clearInterval(timer);
        input.disabled = true;
        setControlsLocked(false);
        const total = correct + wrong;
        const accuracy = total ? Math.round((correct / total) * 100) : 0;
        const record = setHighScore('mathsprint', score);
        questionElement.textContent = "Time's up!";
        statusElement.textContent =
            `Score ${score} - ${correct} correct, ${wrong} wrong (${accuracy}% accuracy).${record ? ' New best!' : ''}`;
        render();
    }

    function begin() {
        clearInterval(timer);
        selectedOps();
        score = 0; streak = 0; correct = 0; wrong = 0;
        timeLeft = duration;
        running = true;
        setControlsLocked(true);
        input.disabled = false;
        input.value = '';
        statusElement.textContent = 'Type the answer and press Enter.';
        makeQuestion();
        render();
        input.focus();
        timer = setInterval(() => {
            timeLeft--;
            render();
            if (timeLeft <= 0) endGame();
        }, 1000);
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!active || !running || input.value.trim() === '') return;
        if (Number(input.value) === answer) {
            streak++;
            correct++;
            const speedBonus = Date.now() - askedAt < 3000 ? 5 : 0;
            score += 10 + Math.min(streak - 1, 5) * 2 + speedBonus;
            statusElement.textContent = speedBonus ? 'Correct! Speed bonus!' : 'Correct!';
        } else {
            streak = 0;
            wrong++;
            statusElement.textContent = `Not quite - the answer was ${answer}.`;
        }
        input.value = '';
        makeQuestion();
        render();
    });

    startButton.addEventListener('click', () => { if (active) begin(); });

    return {
        start() {
            active = true;
            running = false;
            score = 0; streak = 0; timeLeft = duration;
            questionElement.textContent = 'Ready?';
            statusElement.textContent = 'Choose operations and a level, then press Start. You have 60 seconds.';
            input.disabled = true;
            setControlsLocked(false);
            render();
        },
        stop() {
            active = false;
            running = false;
            clearInterval(timer);
            setControlsLocked(false);
        }
    };
}
