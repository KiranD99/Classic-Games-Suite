function createMemoryGame() {
    const boardElement = document.getElementById('memoryBoard');
    const statusElement = document.getElementById('memoryStatus');
    const bestElement = document.getElementById('memoryBest');
    const resetButton = document.getElementById('memoryReset');

    const symbols = ['🍎', '🍌', '🍇', '🍒', '🍋', '🍉', '🥝', '🍓'];
    let cards, firstIndex, locked, moves, matched, timer;
    let active = false;

    function shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    function updateStatus(message) {
        statusElement.textContent = message || `Moves: ${moves} | Pairs: ${matched}/${symbols.length}`;
        const best = getLowScore('memory');
        bestElement.textContent = best ? `Best: ${best} moves` : 'Best: -';
    }

    function render(i) {
        const c = cards[i];
        c.el.textContent = c.flipped || c.done ? c.symbol : '?';
        c.el.classList.toggle('flipped', c.flipped);
        c.el.classList.toggle('done', c.done);
        c.el.setAttribute('aria-label', c.flipped || c.done ? c.symbol : 'Hidden card');
    }

    function newGame() {
        clearTimeout(timer);
        boardElement.innerHTML = '';
        firstIndex = null;
        locked = false;
        moves = 0;
        matched = 0;
        cards = shuffle([...symbols, ...symbols]).map((symbol, i) => {
            const el = document.createElement('button');
            el.type = 'button';
            el.className = 'memory-card';
            el.addEventListener('click', () => flip(i));
            boardElement.appendChild(el);
            return { symbol, el, flipped: false, done: false };
        });
        cards.forEach((_, i) => render(i));
        updateStatus();
    }

    function flip(i) {
        const c = cards[i];
        if (!active || locked || c.flipped || c.done) return;
        c.flipped = true;
        render(i);

        if (firstIndex === null) {
            firstIndex = i;
            return;
        }

        moves++;
        const a = cards[firstIndex];
        if (a.symbol === c.symbol) {
            a.flipped = c.flipped = false;
            a.done = c.done = true;
            matched++;
            render(firstIndex);
            render(i);
            firstIndex = null;
            if (matched === symbols.length) {
                const record = setLowScore('memory', moves);
                updateStatus(`You won in ${moves} moves!${record ? ' New best!' : ''}`);
            } else {
                updateStatus();
            }
        } else {
            locked = true;
            const prev = firstIndex;
            firstIndex = null;
            updateStatus();
            timer = setTimeout(() => {
                cards[prev].flipped = false;
                c.flipped = false;
                render(prev);
                render(i);
                locked = false;
            }, 800);
        }
    }

    resetButton.addEventListener('click', () => { if (active) newGame(); });

    return {
        start() { active = true; newGame(); },
        stop() { active = false; clearTimeout(timer); }
    };
}
