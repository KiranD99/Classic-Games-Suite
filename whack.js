function createWhackGame() {
    const holes = Array.from(document.querySelectorAll('#moleGrid .hole'));
    const scoreElement = document.getElementById('whackScore');
    const statusElement = document.getElementById('whackStatus');
    const bestElement = document.getElementById('whackBest');
    const startButton = document.getElementById('whackStart');

    const duration = 30;
    let score, timeLeft, moleIndex, running;
    let tickTimer = null;
    let moleTimer = null;
    let active = false;

    function render() {
        scoreElement.textContent = `Score: ${score} | Time: ${timeLeft}s`;
        bestElement.textContent = `Best: ${getHighScore('whack')}`;
    }

    function hideMole() {
        if (moleIndex >= 0) {
            holes[moleIndex].classList.remove('up');
            holes[moleIndex].textContent = '';
        }
        moleIndex = -1;
    }

    function popMole() {
        hideMole();
        if (!running) return;
        let next;
        do {
            next = Math.floor(Math.random() * holes.length);
        } while (next === moleIndex);
        moleIndex = next;
        holes[next].classList.add('up');
        holes[next].textContent = '🐹';
        const stay = Math.max(350, 850 - score * 12);
        moleTimer = setTimeout(popMole, stay);
    }

    function endGame() {
        running = false;
        clearInterval(tickTimer);
        clearTimeout(moleTimer);
        hideMole();
        const record = setHighScore('whack', score);
        statusElement.textContent = `Time's up! You whacked ${score}.${record ? ' New best!' : ''}`;
        render();
    }

    function begin() {
        clearInterval(tickTimer);
        clearTimeout(moleTimer);
        hideMole();
        score = 0;
        timeLeft = duration;
        running = true;
        statusElement.textContent = 'Whack the moles!';
        render();
        tickTimer = setInterval(() => {
            timeLeft--;
            render();
            if (timeLeft <= 0) endGame();
        }, 1000);
        popMole();
    }

    function whack(i) {
        if (!active || !running || i !== moleIndex) return;
        score++;
        clearTimeout(moleTimer);
        hideMole();
        render();
        moleTimer = setTimeout(popMole, 150);
    }

    holes.forEach((h, i) => h.addEventListener('click', () => whack(i)));
    startButton.addEventListener('click', () => { if (active) begin(); });

    return {
        start() {
            active = true;
            running = false;
            score = 0;
            timeLeft = duration;
            moleIndex = -1;
            statusElement.textContent = 'Press Start. You have 30 seconds.';
            render();
        },
        stop() {
            active = false;
            running = false;
            clearInterval(tickTimer);
            clearTimeout(moleTimer);
            hideMole();
        }
    };
}
