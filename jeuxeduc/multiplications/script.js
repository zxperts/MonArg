const columns = 6;
const workArea = document.getElementById('written-work');
const feedback = document.getElementById('feedback');
const scoreDisplay = document.getElementById('score');
const streakDisplay = document.getElementById('streak');

let currentProblem;
let score = 0;
let streak = 0;

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeDigitRow(label, expected, offset = 0, isSum = false) {
    const row = document.createElement('div');
    row.className = `work-row${isSum ? ' sum-row' : ''}`;

    const rowLabel = document.createElement('span');
    rowLabel.className = 'row-label';
    rowLabel.textContent = label;
    row.appendChild(rowLabel);

    const grid = document.createElement('div');
    grid.className = 'digit-grid';
    const digits = String(expected);
    for (let column = 0; column < columns; column++) {
        const digitPosition = columns - column - 1;
        const input = document.createElement('input');
        input.className = 'digit-cell';
        input.type = 'text';
        input.inputMode = 'numeric';
        input.autocomplete = 'off';
        input.maxLength = 1;
        input.setAttribute('aria-label', `${label}, colonne ${columns - column}`);

        const isActive = digitPosition >= offset && digitPosition < offset + digits.length;
        if (isActive) {
            const expectedIndex = digits.length - 1 - (digitPosition - offset);
            input.dataset.expected = digits[expectedIndex];
            input.addEventListener('input', handleDigitInput);
            input.addEventListener('keydown', handleDigitKeydown);
        } else {
            input.disabled = true;
            input.tabIndex = -1;
            input.classList.add('is-fixed');
            if (digitPosition < offset) input.value = '0';
            else input.value = '';
        }

        grid.appendChild(input);
    }

    row.appendChild(grid);
    return row;
}

function createProblem() {
    const digits = Number(document.querySelector('input[name="mode"]:checked').value);
    const multiplicand = randomInt(1200, 9999);
    const multiplier = digits === 1 ? randomInt(2, 9) : randomInt(11, 99);
    const multiplierDigits = String(multiplier).split('').reverse();
    const partials = multiplierDigits.map((digit, offset) => ({
        value: multiplicand * Number(digit),
        offset,
        label: offset === 0 ? '× unités' : '× dizaines'
    }));

    currentProblem = { multiplicand, multiplier, partials, result: multiplicand * multiplier };
    document.getElementById('multiplicand').textContent = multiplicand;
    document.getElementById('multiplier').textContent = multiplier;
    workArea.replaceChildren();

    if (digits === 2) {
        partials.forEach(partial => {
            workArea.appendChild(makeDigitRow(partial.label, partial.value, partial.offset));
        });
    }

    workArea.appendChild(makeDigitRow('Résultat', currentProblem.result, 0, true));
    feedback.textContent = 'Remplis les cases, puis vérifie ton calcul.';
    feedback.className = 'feedback';
    document.getElementById('check-answer').disabled = false;
    document.getElementById('show-correction').disabled = false;
}

function getActiveInputs() {
    return [...workArea.querySelectorAll('input.digit-cell:not(:disabled)')];
}

function handleDigitInput(event) {
    const input = event.currentTarget;
    input.value = input.value.replace(/[^0-9]/g, '').slice(-1);
    input.classList.remove('is-correct', 'is-incorrect');
    feedback.textContent = 'Remplis les cases, puis vérifie ton calcul.';
    feedback.className = 'feedback';

    if (input.value) {
        const rowInputs = [...input.closest('.work-row').querySelectorAll('input:not(:disabled)')];
        const nextInput = rowInputs[rowInputs.indexOf(input) + 1];
        if (nextInput) nextInput.focus();
    }
}

function handleDigitKeydown(event) {
    if (event.key !== 'Backspace' || event.currentTarget.value) return;
    const rowInputs = [...event.currentTarget.closest('.work-row').querySelectorAll('input:not(:disabled)')];
    const previousInput = rowInputs[rowInputs.indexOf(event.currentTarget) - 1];
    if (previousInput) previousInput.focus();
}

function checkAnswer() {
    const inputs = getActiveInputs();
    const emptyInput = inputs.find(input => !input.value);
    if (emptyInput) {
        feedback.textContent = 'Complète toutes les cases avant de vérifier.';
        feedback.className = 'feedback error';
        emptyInput.focus();
        return;
    }

    let allCorrect = true;
    inputs.forEach(input => {
        const correct = input.value === input.dataset.expected;
        input.classList.toggle('is-correct', correct);
        input.classList.toggle('is-incorrect', !correct);
        allCorrect &&= correct;
    });

    if (!allCorrect) {
        streak = 0;
        streakDisplay.textContent = streak;
        feedback.textContent = 'Il y a une erreur. Vérifie les retenues et l’alignement.';
        feedback.className = 'feedback error';
        const firstWrong = inputs.find(input => input.value !== input.dataset.expected);
        firstWrong.focus();
        return;
    }

    score++;
    streak++;
    scoreDisplay.textContent = score;
    streakDisplay.textContent = streak;
    feedback.textContent = 'Exact ! Tous les produits et le résultat sont corrects.';
    feedback.className = 'feedback success';
    inputs.forEach(input => { input.disabled = true; });
    document.getElementById('check-answer').disabled = true;
    document.getElementById('show-correction').disabled = true;
}

function showCorrection() {
    getActiveInputs().forEach(input => {
        input.value = input.dataset.expected;
        input.classList.remove('is-incorrect');
        input.classList.add('is-correct');
        input.disabled = true;
    });
    feedback.textContent = `Correction : ${currentProblem.multiplicand} × ${currentProblem.multiplier} = ${currentProblem.result}.`;
    feedback.className = 'feedback success';
    document.getElementById('check-answer').disabled = true;
    document.getElementById('show-correction').disabled = true;
}

document.getElementById('new-exercise').addEventListener('click', createProblem);
document.getElementById('check-answer').addEventListener('click', checkAnswer);
document.getElementById('show-correction').addEventListener('click', showCorrection);
document.querySelectorAll('input[name="mode"]').forEach(input => {
    input.addEventListener('change', createProblem);
});
document.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.target.matches('button')) checkAnswer();
});

createProblem();