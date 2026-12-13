function createGuessGame() {
    const form = document.getElementById('guessForm');
    const input = document.getElementById('guessInput');
    const statusElement = document.getElementById('guessStatus');
    const historyElement = document.getElementById('guessHistory');
    const bestElement = document.getElementById('guessBest');
    const resetButton = document.getElementById('guessReset');

    const min = 1;
    const max = 100;
    let target, attempts, over;
    let active = false;

    function updateBest() {
        const best = getLowScore('guess');
        bestElement.textContent = best ? `Best: ${best} guesses` : 'Best: -';
    }

    function newGame() {
        target = Math.floor(Math.random() * (max - min + 1)) + min;
        attempts = 0;
        over = false;
        input.value = '';
        input.disabled = false;
        historyElement.textContent = '';
        statusElement.textContent = `I'm thinking of a number from ${min} to ${max}.`;
        updateBest();
        input.focus();
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!active || over) return;
        const value = Number(input.value);
        if (!Number.isInteger(value) || value < min || value > max) {
            statusElement.textContent = `Enter a whole number from ${min} to ${max}.`;
            return;
        }
        attempts++;
        input.value = '';
        if (value === target) {
            over = true;
            input.disabled = true;
            const record = setLowScore('guess', attempts);
            statusElement.textContent = `Correct! ${target} in ${attempts} guesses.${record ? ' New best!' : ''}`;
            updateBest();
        } else {
            const hint = value < target ? 'Too low' : 'Too high';
            statusElement.textContent = `${hint}! Try again.`;
            historyElement.textContent += `${historyElement.textContent ? ', ' : ''}${value}`;
        }
    });

    resetButton.addEventListener('click', () => { if (active) newGame(); });

    return {
        start() { active = true; newGame(); },
        stop() { active = false; }
    };
}
