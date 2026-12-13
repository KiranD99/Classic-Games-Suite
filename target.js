function createTargetGame() {
    const targetElement = document.getElementById('targetNumber');
    const tilesElement = document.getElementById('targetTiles');
    const opButtons = Array.from(document.querySelectorAll('#targetOps button'));
    const logElement = document.getElementById('targetLog');
    const statusElement = document.getElementById('targetStatus');
    const bestElement = document.getElementById('targetBest');
    const undoButton = document.getElementById('targetUndo');
    const solutionButton = document.getElementById('targetSolution');
    const newButton = document.getElementById('targetNew');

    const symbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };
    let tiles, history, log, target, solution;
    let first, op, solved;
    let active = false;

    function apply(a, o, b) {
        if (o === '+') return a + b;
        if (o === '*') return a * b;
        if (o === '-') return a > b ? a - b : null;
        if (o === '/') return b !== 0 && a % b === 0 ? a / b : null;
        return null;
    }

    // Build a puzzle that is guaranteed solvable by walking forward from the numbers.
    function makePuzzle() {
        for (let attempt = 0; attempt < 500; attempt++) {
            const large = shuffleArray([25, 50, 75, 100]).slice(0, 2);
            const small = [randInt(1, 10), randInt(1, 10), randInt(1, 10), randInt(1, 10)];
            const nums = large.concat(small);
            let pool = nums.slice();
            const path = [];
            const steps = randInt(3, 5);
            for (let s = 0; s < steps; s++) {
                let done = false;
                for (let tries = 0; tries < 30 && !done; tries++) {
                    const i = randInt(0, pool.length - 1);
                    let j = randInt(0, pool.length - 1);
                    if (i === j) continue;
                    const o = ['+', '-', '*', '/'][randInt(0, 3)];
                    // Skip pointless steps such as x * 1 or x / 1.
                    if ((o === '*' || o === '/') && (pool[i] === 1 || pool[j] === 1)) continue;
                    const res = apply(pool[i], o, pool[j]);
                    if (res === null || res < 1) continue;
                    path.push(`${pool[i]} ${symbols[o]} ${pool[j]} = ${res}`);
                    pool = pool.filter((_, k) => k !== i && k !== j).concat(res);
                    done = true;
                }
                if (!done) break;
            }
            const result = pool[pool.length - 1];
            if (path.length >= 3 && result >= 100 && result <= 999 && !nums.includes(result)) {
                return { nums, target: result, path };
            }
        }
        return { nums: [2, 50, 3, 4, 5, 6], target: 100, path: ['50 × 2 = 100'] };
    }

    function render() {
        targetElement.textContent = target;
        tilesElement.innerHTML = '';
        tiles.forEach((v, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'num-tile';
            if (i === first) b.classList.add('selected');
            if (v === target) b.classList.add('hit');
            b.textContent = v;
            b.addEventListener('click', () => clickTile(i));
            tilesElement.appendChild(b);
        });
        opButtons.forEach(b => b.classList.toggle('selected', b.dataset.op === op));
        logElement.textContent = log.length ? log.join('   |   ') : 'Pick a number, an operation, then another number.';
        bestElement.textContent = `Puzzles solved: ${getHighScore('targetSolved')}`;
    }

    function newPuzzle() {
        const p = makePuzzle();
        tiles = p.nums.slice();
        target = p.target;
        solution = p.path;
        history = [];
        log = [];
        first = null;
        op = null;
        solved = false;
        statusElement.textContent = 'Combine the numbers to reach the target. Each number is used once.';
        render();
    }

    function clickTile(i) {
        if (!active || solved) return;
        if (first === null || op === null) {
            first = first === i ? null : i;
            render();
            return;
        }
        if (i === first) return;
        let a = tiles[first];
        let b = tiles[i];
        let res = apply(a, op, b);
        if (res === null && (op === '-' || op === '/')) {
            // Allow either order, as long as the result is valid.
            res = apply(b, op, a);
            if (res !== null) [a, b] = [b, a];
        }
        if (res === null) {
            statusElement.textContent = 'That would not give a positive whole number. Try another.';
            return;
        }
        history.push({ tiles: tiles.slice(), log: log.slice() });
        log.push(`${a} ${symbols[op]} ${b} = ${res}`);
        tiles = tiles.filter((_, k) => k !== first && k !== i).concat(res);
        first = null;
        op = null;
        if (res === target) {
            solved = true;
            setHighScore('targetSolved', getHighScore('targetSolved') + 1);
            statusElement.textContent = `Solved! You reached ${target}.`;
        } else {
            statusElement.textContent = `${res} made. Keep going.`;
        }
        render();
    }

    opButtons.forEach(b => b.addEventListener('click', () => {
        if (!active || solved) return;
        if (first === null) {
            statusElement.textContent = 'Pick a number first.';
            return;
        }
        op = op === b.dataset.op ? null : b.dataset.op;
        render();
    }));

    undoButton.addEventListener('click', () => {
        if (!active || !history.length) return;
        const h = history.pop();
        tiles = h.tiles;
        log = h.log;
        first = null;
        op = null;
        solved = false;
        statusElement.textContent = 'Undone.';
        render();
    });

    solutionButton.addEventListener('click', () => {
        if (!active) return;
        statusElement.textContent = `One solution: ${solution.join(', ')}`;
    });

    newButton.addEventListener('click', () => { if (active) newPuzzle(); });

    return {
        start() { active = true; newPuzzle(); },
        stop() { active = false; }
    };
}
