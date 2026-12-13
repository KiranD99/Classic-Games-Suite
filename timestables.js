function createTimesTablesGame() {
    const tableSelect = document.getElementById('tablesSelect');
    const questionElement = document.getElementById('tablesQuestion');
    const optionsElement = document.getElementById('tablesOptions');
    const statusElement = document.getElementById('tablesStatus');
    const reviewElement = document.getElementById('tablesReview');
    const bestElement = document.getElementById('tablesBest');
    const startButton = document.getElementById('tablesStart');

    const total = 10;
    let asked, correct, wrongList, answer, locked, running;
    let timer = null;
    let active = false;

    function updateBest() {
        bestElement.textContent = `Best score: ${getHighScore('timestables')} / ${total}`;
    }

    function makeOptions(a, b) {
        const right = a * b;
        const opts = new Set([right]);
        const candidates = [right + a, right - a, right + b, right - b, right + 1, right - 1, right + 10, right - 10];
        shuffleArray(candidates).forEach(v => { if (v > 0 && opts.size < 4) opts.add(v); });
        while (opts.size < 4) opts.add(randInt(1, 144));
        return shuffleArray(Array.from(opts));
    }

    function nextQuestion() {
        if (asked === total) { finish(); return; }
        const table = tableSelect.value === 'mix' ? randInt(2, 12) : Number(tableSelect.value);
        const other = randInt(1, 12);
        const [a, b] = Math.random() < 0.5 ? [table, other] : [other, table];
        answer = a * b;
        questionElement.textContent = `${a} × ${b} = ?`;
        questionElement.dataset.text = `${a} × ${b}`;
        locked = false;
        optionsElement.innerHTML = '';
        makeOptions(a, b).forEach(v => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'option-btn';
            btn.textContent = v;
            btn.addEventListener('click', () => choose(v, btn));
            optionsElement.appendChild(btn);
        });
        statusElement.textContent = `Question ${asked + 1} of ${total}`;
    }

    function choose(value, btn) {
        if (!active || !running || locked) return;
        locked = true;
        asked++;
        if (value === answer) {
            correct++;
            btn.classList.add('right');
        } else {
            btn.classList.add('wrong');
            wrongList.push(`${questionElement.dataset.text} = ${answer}`);
            Array.from(optionsElement.children).forEach(b => {
                if (Number(b.textContent) === answer) b.classList.add('right');
            });
        }
        timer = setTimeout(nextQuestion, 800);
    }

    function finish() {
        running = false;
        const record = setHighScore('timestables', correct);
        questionElement.textContent = `You scored ${correct} / ${total}`;
        optionsElement.innerHTML = '';
        statusElement.textContent = correct === total
            ? `Perfect score!${record ? ' New best!' : ''}`
            : `Nice work.${record ? ' New best!' : ''} Review your misses below.`;
        reviewElement.innerHTML = wrongList.length
            ? '<strong>To practise:</strong> ' + wrongList.join(' &middot; ')
            : '';
        updateBest();
    }

    function begin() {
        clearTimeout(timer);
        asked = 0;
        correct = 0;
        wrongList = [];
        running = true;
        reviewElement.textContent = '';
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
    tableSelect.addEventListener('change', () => { tableSelect.blur(); if (active) begin(); });

    return {
        start() {
            active = true;
            running = false;
            questionElement.textContent = 'Ready?';
            optionsElement.innerHTML = '';
            reviewElement.textContent = '';
            statusElement.textContent = 'Pick a table and press Start. Keys 1-4 also answer.';
            updateBest();
        },
        stop() {
            active = false;
            running = false;
            clearTimeout(timer);
        }
    };
}
