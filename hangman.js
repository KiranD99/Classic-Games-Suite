function createHangmanGame() {
    const canvas = document.getElementById('hangmanCanvas');
    const ctx = canvas.getContext('2d');
    const wordElement = document.getElementById('hangmanWord');
    const statusElement = document.getElementById('hangmanStatus');
    const bestElement = document.getElementById('hangmanBest');
    const keyboardElement = document.getElementById('hangmanKeys');
    const resetButton = document.getElementById('hangmanReset');

    const words = [
        'javascript', 'keyboard', 'monitor', 'planet', 'rocket', 'garden', 'puzzle', 'bridge',
        'castle', 'dragon', 'forest', 'guitar', 'island', 'jungle', 'kitchen', 'lantern',
        'mountain', 'network', 'orchard', 'pirate', 'quartz', 'rainbow', 'shadow', 'thunder',
        'umbrella', 'volcano', 'window', 'yellow', 'zephyr', 'compass', 'diamond', 'engine'
    ];
    const maxWrong = 6;

    let word, guessed, wrong, over, streak;
    let active = false;
    streak = 0;

    // Build the on-screen keyboard once.
    const keyButtons = {};
    'abcdefghijklmnopqrstuvwxyz'.split('').forEach(letter => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'key';
        b.textContent = letter.toUpperCase();
        b.addEventListener('click', () => guess(letter));
        keyboardElement.appendChild(b);
        keyButtons[letter] = b;
    });

    function drawFigure() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = getComputedStyle(document.body).color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        const line = (x1, y1, x2, y2) => {
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        };
        // Gallows
        line(20, 200, 140, 200);
        line(50, 200, 50, 20);
        line(50, 20, 130, 20);
        line(130, 20, 130, 45);
        // Body parts, one per wrong guess
        if (wrong > 0) { ctx.beginPath(); ctx.arc(130, 60, 15, 0, Math.PI * 2); ctx.stroke(); }
        if (wrong > 1) line(130, 75, 130, 130);
        if (wrong > 2) line(130, 90, 108, 112);
        if (wrong > 3) line(130, 90, 152, 112);
        if (wrong > 4) line(130, 130, 112, 165);
        if (wrong > 5) line(130, 130, 148, 165);
    }

    function render() {
        wordElement.textContent = word
            .split('')
            .map(l => (guessed.has(l) || over ? l.toUpperCase() : '_'))
            .join(' ');
        drawFigure();
        bestElement.textContent = `Streak: ${streak} | Best streak: ${getHighScore('hangman')}`;
    }

    function newGame() {
        word = words[Math.floor(Math.random() * words.length)];
        guessed = new Set();
        wrong = 0;
        over = false;
        Object.values(keyButtons).forEach(b => (b.disabled = false));
        statusElement.textContent = `Wrong guesses left: ${maxWrong}`;
        render();
    }

    function guess(letter) {
        if (!active || over || guessed.has(letter)) return;
        guessed.add(letter);
        keyButtons[letter].disabled = true;

        if (!word.includes(letter)) wrong++;

        const solved = word.split('').every(l => guessed.has(l));
        if (solved) {
            over = true;
            streak++;
            setHighScore('hangman', streak);
            statusElement.textContent = 'You got it! Press New Word to continue.';
        } else if (wrong >= maxWrong) {
            over = true;
            streak = 0;
            statusElement.textContent = `Out of guesses! The word was "${word}".`;
        } else {
            statusElement.textContent = `Wrong guesses left: ${maxWrong - wrong}`;
        }
        render();
    }

    document.addEventListener('keydown', (e) => {
        if (!active || e.ctrlKey || e.metaKey || e.altKey) return;
        if (/^[a-zA-Z]$/.test(e.key)) guess(e.key.toLowerCase());
    });

    resetButton.addEventListener('click', () => { if (active) newGame(); });

    return {
        start() { active = true; streak = 0; newGame(); },
        stop() { active = false; }
    };
}
