function createSimonGame() {
    const pads = Array.from(document.querySelectorAll('#simonPads .pad'));
    const statusElement = document.getElementById('simonStatus');
    const bestElement = document.getElementById('simonBest');
    const startButton = document.getElementById('simonStart');

    const frequencies = [329.6, 261.6, 220, 164.8];
    let sequence = [];
    let position = 0;
    let state = 'idle'; // idle | show | input | wait | over
    let timers = [];
    let audio = null;
    let active = false;

    function later(fn, ms) {
        timers.push(setTimeout(fn, ms));
    }

    function clearTimers() {
        timers.forEach(clearTimeout);
        timers = [];
    }

    function beep(i, ms) {
        try {
            audio = audio || new (window.AudioContext || window.webkitAudioContext)();
            const osc = audio.createOscillator();
            const gain = audio.createGain();
            osc.frequency.value = frequencies[i];
            osc.type = 'sine';
            gain.gain.value = 0.15;
            osc.connect(gain);
            gain.connect(audio.destination);
            osc.start();
            osc.stop(audio.currentTime + ms / 1000);
        } catch (e) { /* audio unavailable: ignore */ }
    }

    function flash(i, ms) {
        pads[i].classList.add('lit');
        beep(i, ms);
        later(() => pads[i].classList.remove('lit'), ms);
    }

    function updateBest() {
        bestElement.textContent = `Best: ${getHighScore('simon')}`;
    }

    function nextRound() {
        sequence.push(Math.floor(Math.random() * 4));
        state = 'show';
        statusElement.textContent = `Round ${sequence.length}: watch...`;
        const gap = Math.max(300, 600 - sequence.length * 20);
        sequence.forEach((p, k) => later(() => flash(p, gap * 0.6), 700 + k * gap));
        later(() => {
            state = 'input';
            position = 0;
            statusElement.textContent = `Round ${sequence.length}: your turn!`;
        }, 700 + sequence.length * gap);
    }

    function press(i) {
        if (!active || state !== 'input') return;
        flash(i, 200);
        if (i !== sequence[position]) {
            state = 'over';
            const reached = sequence.length - 1;
            const record = setHighScore('simon', reached);
            statusElement.textContent = `Wrong! You reached round ${reached}.${record ? ' New best!' : ''}`;
            updateBest();
            return;
        }
        position++;
        if (position === sequence.length) {
            state = 'wait';
            later(nextRound, 900);
        }
    }

    function newGame() {
        clearTimers();
        sequence = [];
        position = 0;
        pads.forEach(p => p.classList.remove('lit'));
        updateBest();
        nextRound();
    }

    pads.forEach((p, i) => p.addEventListener('click', () => press(i)));
    startButton.addEventListener('click', () => { if (active) newGame(); });

    return {
        start() {
            active = true;
            clearTimers();
            sequence = [];
            state = 'idle';
            statusElement.textContent = 'Press Start and repeat the pattern.';
            updateBest();
        },
        stop() {
            active = false;
            clearTimers();
            pads.forEach(p => p.classList.remove('lit'));
        }
    };
}
