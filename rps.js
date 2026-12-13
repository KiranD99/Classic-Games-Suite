function createRpsGame() {
    const choiceButtons = document.querySelectorAll('#rpsChoices button');
    const scoreElement = document.getElementById('rpsScore');
    const resultElement = document.getElementById('rpsResult');
    const bestElement = document.getElementById('rpsBest');
    const resetButton = document.getElementById('rpsReset');

    const options = [
        { name: 'Rock', icon: '🪨', beats: 'Scissors' },
        { name: 'Paper', icon: '📄', beats: 'Rock' },
        { name: 'Scissors', icon: '✂️', beats: 'Paper' }
    ];
    const target = 3; // first to 3 wins the match

    let player, cpu, over;
    let active = false;

    function render() {
        scoreElement.textContent = `You ${player} - ${cpu} Computer`;
        bestElement.textContent = `Matches won: ${getHighScore('rpsWins')}`;
    }

    function newMatch() {
        player = 0;
        cpu = 0;
        over = false;
        resultElement.textContent = 'First to 3 wins. Pick your move!';
        choiceButtons.forEach(b => (b.disabled = false));
        render();
    }

    function play(index) {
        if (!active || over) return;
        const mine = options[index];
        const theirs = options[Math.floor(Math.random() * options.length)];
        let outcome;
        if (mine.name === theirs.name) {
            outcome = 'Draw!';
        } else if (mine.beats === theirs.name) {
            player++;
            outcome = 'You win the round!';
        } else {
            cpu++;
            outcome = 'Computer wins the round.';
        }
        resultElement.textContent = `${mine.icon} vs ${theirs.icon} - ${outcome}`;

        if (player === target || cpu === target) {
            over = true;
            choiceButtons.forEach(b => (b.disabled = true));
            if (player === target) {
                setHighScore('rpsWins', getHighScore('rpsWins') + 1);
                resultElement.textContent += ' You won the match!';
            } else {
                resultElement.textContent += ' Computer won the match.';
            }
        }
        render();
    }

    choiceButtons.forEach((b, i) => b.addEventListener('click', () => play(i)));
    resetButton.addEventListener('click', () => { if (active) newMatch(); });

    return {
        start() { active = true; newMatch(); },
        stop() { active = false; }
    };
}
