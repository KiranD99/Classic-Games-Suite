function createFractionsGame() {
    const pieElement = document.getElementById('fractionsPie');
    const questionElement = document.getElementById('fractionsQuestion');
    const optionsElement = document.getElementById('fractionsOptions');
    const statusElement = document.getElementById('fractionsStatus');
    const bestElement = document.getElementById('fractionsBest');
    const startButton = document.getElementById('fractionsStart');

    const total = 10;
    let asked, correct, running, locked, answerIndex;
    let timer = null;
    let active = false;

    const same = (n1, d1, n2, d2) => n1 * d2 === n2 * d1;

    function updateBest() {
        bestElement.textContent = `Best score: ${getHighScore('fractions')} / ${total}`;
    }

    function showPie(n, d) {
        const pct = (n / d) * 100;
        pieElement.hidden = false;
        pieElement.style.background =
            `repeating-conic-gradient(from 0deg, rgba(0,0,0,0.4) 0deg 1.5deg, transparent 1.5deg ${360 / d}deg), ` +
            `conic-gradient(var(--accent) 0 ${pct}%, var(--cell-bg) ${pct}% 100%)`;
        pieElement.setAttribute('aria-label', `A circle cut into ${d} slices with ${n} shaded`);
    }

    // Random fractions whose value differs from the correct one.
    function distractors(n, d, count, denoms) {
        const out = [];
        let guard = 0;
        while (out.length < count && guard++ < 500) {
            const dd = denoms[randInt(0, denoms.length - 1)];
            const nn = randInt(1, dd - 1);
            if (same(nn, dd, n, d)) continue;
            if (out.some(o => same(o.n, o.d, nn, dd))) continue;
            out.push({ n: nn, d: dd });
        }
        return out;
    }

    function pickAnswer(options, correctIndex) {
        answerIndex = correctIndex;
        optionsElement.innerHTML = '';
        options.forEach((text, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'option-btn';
            b.textContent = text;
            b.addEventListener('click', () => choose(i, b));
            optionsElement.appendChild(b);
        });
    }

    function nextQuestion() {
        if (asked === total) { finish(); return; }
        locked = false;
        const mode = ['pie', 'equiv', 'decimal'][asked % 3];

        if (mode === 'pie') {
            const d = [2, 3, 4, 5, 6, 8][randInt(0, 5)];
            const n = randInt(1, d - 1);
            showPie(n, d);
            questionElement.textContent = 'What fraction is shaded?';
            const opts = shuffleArray([{ n, d }].concat(distractors(n, d, 3, [2, 3, 4, 5, 6, 8])));
            pickAnswer(opts.map(o => `${o.n}/${o.d}`), opts.findIndex(o => same(o.n, o.d, n, d)));
        } else if (mode === 'equiv') {
            pieElement.hidden = true;
            const d = [2, 3, 4, 5][randInt(0, 3)];
            const n = randInt(1, d - 1);
            const k = randInt(2, 4);
            questionElement.textContent = `Which fraction is equal to ${n}/${d}?`;
            const opts = shuffleArray([{ n: n * k, d: d * k }].concat(distractors(n, d, 3, [4, 6, 8, 10, 12])));
            pickAnswer(opts.map(o => `${o.n}/${o.d}`), opts.findIndex(o => same(o.n, o.d, n, d)));
        } else {
            pieElement.hidden = true;
            const pairs = [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [9, 10]];
            const [n, d] = pairs[randInt(0, pairs.length - 1)];
            questionElement.textContent = `Which decimal equals ${n}/${d}?`;
            const value = n / d;
            const set = new Set([value]);
            while (set.size < 4) {
                const v = Math.round((randInt(1, 9) / 10 + (Math.random() < 0.4 ? 0.05 : 0)) * 100) / 100;
                if (v > 0 && v < 1) set.add(v);
            }
            const list = shuffleArray(Array.from(set));
            pickAnswer(list.map(v => String(v)), list.indexOf(value));
        }
        statusElement.textContent = `Question ${asked + 1} of ${total}`;
    }

    function choose(i, btn) {
        if (!active || !running || locked) return;
        locked = true;
        asked++;
        if (i === answerIndex) {
            correct++;
            btn.classList.add('right');
        } else {
            btn.classList.add('wrong');
            optionsElement.children[answerIndex].classList.add('right');
        }
        timer = setTimeout(nextQuestion, 900);
    }

    function finish() {
        running = false;
        const record = setHighScore('fractions', correct);
        pieElement.hidden = true;
        optionsElement.innerHTML = '';
        questionElement.textContent = `You scored ${correct} / ${total}`;
        statusElement.textContent = correct === total
            ? `Perfect!${record ? ' New best!' : ''}`
            : `Well done.${record ? ' New best!' : ''} Press Start to try again.`;
        updateBest();
    }

    function begin() {
        clearTimeout(timer);
        asked = 0;
        correct = 0;
        running = true;
        updateBest();
        nextQuestion();
    }

    document.addEventListener('keydown', (e) => {
        if (!active || !running || locked) return;
        if (/^[1-4]$/.test(e.key)) {
            const btn = optionsElement.children[Number(e.key) - 1];
            if (btn) btn.click();
        }
    });

    startButton.addEventListener('click', () => { if (active) begin(); });

    return {
        start() {
            active = true;
            running = false;
            pieElement.hidden = true;
            optionsElement.innerHTML = '';
            questionElement.textContent = 'Ready?';
            statusElement.textContent = 'Match fractions, pictures and decimals. 10 questions. Keys 1-4 also answer.';
            updateBest();
        },
        stop() {
            active = false;
            running = false;
            clearTimeout(timer);
        }
    };
}
