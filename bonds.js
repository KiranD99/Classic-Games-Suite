function createBondsGame() {
    const targetSelect = document.getElementById('bondsTargetSelect');
    const targetElement = document.getElementById('bondsTarget');
    const gridElement = document.getElementById('bondsGrid');
    const barElement = document.getElementById('bondsBar');
    const scoreElement = document.getElementById('bondsScore');
    const statusElement = document.getElementById('bondsStatus');
    const bestElement = document.getElementById('bondsBest');
    const startButton = document.getElementById('bondsStart');

    const maxTime = 30;
    const tickMs = 100;
    let target, numbers, selected, score, timeLeft, running;
    let timer = null;
    let active = false;

    function render() {
        scoreElement.textContent = `Pairs: ${score}`;
        bestElement.textContent = `Best: ${getHighScore('bonds')}`;
        barElement.style.width = `${Math.max(0, (timeLeft / maxTime) * 100)}%`;
        barElement.classList.toggle('low', timeLeft < 8);
        targetElement.textContent = `Make ${target}`;
    }

    function newBoard() {
        const list = [];
        for (let i = 0; i < 2; i++) {
            const a = randInt(1, target - 1);
            list.push(a, target - a);
        }
        while (list.length < 12) list.push(randInt(1, target - 1));
        numbers = shuffleArray(list);
        selected = null;
        gridElement.innerHTML = '';
        numbers.forEach((v, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'bond-cell';
            b.textContent = v;
            b.addEventListener('click', () => pick(i, b));
            gridElement.appendChild(b);
        });
    }

    function pick(i, button) {
        if (!active || !running) return;
        if (selected === null) {
            selected = i;
            button.classList.add('selected');
            return;
        }
        if (selected === i) {
            selected = null;
            button.classList.remove('selected');
            return;
        }
        if (numbers[selected] + numbers[i] === target) {
            score++;
            timeLeft = Math.min(maxTime, timeLeft + 2);
            statusElement.textContent = `${numbers[selected]} + ${numbers[i]} = ${target}. +2 seconds!`;
            newBoard();
        } else {
            timeLeft -= 2;
            statusElement.textContent = `${numbers[selected]} + ${numbers[i]} = ${numbers[selected] + numbers[i]}. -2 seconds.`;
            gridElement.children[selected].classList.remove('selected');
            selected = null;
        }
        render();
    }

    function endGame() {
        running = false;
        clearInterval(timer);
        const record = setHighScore('bonds', score);
        statusElement.textContent = `Time's up! You found ${score} pairs.${record ? ' New best!' : ''}`;
        Array.from(gridElement.children).forEach(b => (b.disabled = true));
        timeLeft = 0;
        render();
    }

    function begin() {
        clearInterval(timer);
        target = Number(targetSelect.value);
        score = 0;
        timeLeft = maxTime;
        running = true;
        statusElement.textContent = 'Pick two numbers that add up to the target.';
        newBoard();
        render();
        timer = setInterval(() => {
            timeLeft -= tickMs / 1000;
            if (timeLeft <= 0) endGame();
            else render();
        }, tickMs);
    }

    startButton.addEventListener('click', () => { if (active) begin(); });
    targetSelect.addEventListener('change', () => targetSelect.blur());

    return {
        start() {
            active = true;
            running = false;
            target = Number(targetSelect.value);
            score = 0;
            timeLeft = maxTime;
            gridElement.innerHTML = '';
            statusElement.textContent = 'Choose a target and press Start. Correct pairs add time!';
            render();
        },
        stop() {
            active = false;
            running = false;
            clearInterval(timer);
        }
    };
}
