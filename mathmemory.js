function createMathMemoryGame() {
    const boardElement = document.getElementById('mmBoard');
    const statusElement = document.getElementById('mmStatus');
    const bestElement = document.getElementById('mmBest');
    const resetButton = document.getElementById('mmReset');

    const pairCount = 8;
    let cards, firstIndex, locked, moves, matched;
    let timer = null;
    let active = false;

    function makePairs() {
        const used = new Set();
        const pairs = [];
        while (pairs.length < pairCount) {
            let text, value;
            const type = randInt(0, 2);
            if (type === 0) {
                const a = randInt(2, 9), b = randInt(2, 9);
                text = `${a} × ${b}`; value = a * b;
            } else if (type === 1) {
                const a = randInt(10, 50), b = randInt(5, 40);
                text = `${a} + ${b}`; value = a + b;
            } else {
                const a = randInt(20, 80), b = randInt(5, 19);
                text = `${a} − ${b}`; value = a - b;
            }
            if (used.has(value)) continue;
            used.add(value);
            pairs.push({ id: pairs.length, text, value: String(value) });
        }
        return pairs;
    }

    function updateStatus(message) {
        statusElement.textContent = message || `Moves: ${moves} | Pairs: ${matched}/${pairCount}`;
        const best = getLowScore('mathmemory');
        bestElement.textContent = best ? `Best: ${best} moves` : 'Best: -';
    }

    function render(i) {
        const c = cards[i];
        const open = c.flipped || c.done;
        c.el.textContent = open ? c.label : '?';
        c.el.classList.toggle('flipped', c.flipped);
        c.el.classList.toggle('done', c.done);
        c.el.setAttribute('aria-label', open ? c.label : 'Hidden card');
    }

    function newGame() {
        clearTimeout(timer);
        boardElement.innerHTML = '';
        firstIndex = null;
        locked = false;
        moves = 0;
        matched = 0;
        const deck = [];
        makePairs().forEach(p => {
            deck.push({ id: p.id, label: p.text });
            deck.push({ id: p.id, label: p.value });
        });
        cards = shuffleArray(deck).map((d, i) => {
            const el = document.createElement('button');
            el.type = 'button';
            el.className = 'memory-card text';
            el.addEventListener('click', () => flip(i));
            boardElement.appendChild(el);
            return { id: d.id, label: d.label, el, flipped: false, done: false };
        });
        cards.forEach((_, i) => render(i));
        updateStatus();
    }

    function flip(i) {
        const c = cards[i];
        if (!active || locked || c.flipped || c.done) return;
        c.flipped = true;
        render(i);
        if (firstIndex === null) { firstIndex = i; return; }

        moves++;
        const a = cards[firstIndex];
        if (a.id === c.id) {
            a.flipped = c.flipped = false;
            a.done = c.done = true;
            matched++;
            render(firstIndex);
            render(i);
            firstIndex = null;
            if (matched === pairCount) {
                const record = setLowScore('mathmemory', moves);
                updateStatus(`You matched them all in ${moves} moves!${record ? ' New best!' : ''}`);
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
            }, 1000);
        }
    }

    resetButton.addEventListener('click', () => { if (active) newGame(); });

    return {
        start() { active = true; newGame(); },
        stop() { active = false; clearTimeout(timer); }
    };
}
