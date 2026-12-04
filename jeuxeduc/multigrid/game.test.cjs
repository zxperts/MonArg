const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createElement() {
    const classes = new Set();
    return {
        children: [], textContent: '', hidden: false, disabled: false, value: 0,
        classList: {
            add(...names) { names.forEach(name => classes.add(name)); },
            remove(...names) { names.forEach(name => classes.delete(name)); },
            contains(name) { return classes.has(name); },
            toggle() {}
        },
        addEventListener() {}, scrollIntoView() {}, getAnimations() { return []; },
        appendChild(child) { this.children.push(child); },
        removeChild(child) { this.children.splice(this.children.indexOf(child), 1); },
        set innerHTML(value) { this.children = []; }
    };
}

const elements = new Map();
const document = {
    getElementById(id) {
        if (!elements.has(id)) elements.set(id, createElement());
        return elements.get(id);
    },
    createElement,
    querySelectorAll() { return []; }
};
const timers = new Map();
let timerId = 0;
const context = vm.createContext({ document, console,
    setTimeout(callback) { timers.set(++timerId, callback); return timerId; },
    clearTimeout(id) { timers.delete(id); }, window: { addEventListener() {} },
    performance: { now() { return 10000; } }, Date, Math });
vm.runInContext(fs.readFileSync(path.join(__dirname, 'script.js'), 'utf8'), context);
const run = code => vm.runInContext(code, context);

assert.equal(run('gameMode'), 'series');
const expected = { 1: 1, 10: 2, 2: 2, 5: 2, 3: 3, 4: 3, 6: 6, 9: 6, 7: 7, 8: 8 };
for (let attempt = 0; attempt < 100; attempt++) {
    const series = run('createSeries()');
    assert.equal(series.length, 40);
    for (const [table, count] of Object.entries(expected)) {
        const matching = series.filter(step => step.table === Number(table));
        assert.equal(matching.length, count);
        assert.ok(matching.every(step => step.multiplier >= 1 && step.multiplier <= 10));
        const counts = Array.from({ length: 10 }, (_, index) => matching.filter(step => step.multiplier === index + 1).length);
        assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
    }
}
assert.equal(document.getElementById('grid').children.length, run('Math.ceil(steps[0].table * steps[0].multiplier / 10) * 10'));
for (let table = 1; table <= 10; table++) {
    for (let multiplier = 1; multiplier <= 10; multiplier++) {
        run(`updateGrid(${table}, ${multiplier})`);
        const cells = document.getElementById('grid').children;
        assert.equal(cells.length, Math.ceil(table * multiplier / 10) * 10);
        assert.equal(cells[cells.length - 1].textContent, cells.length);
        assert.ok(cells[table * multiplier - 1]);
    }
}
run('updateCalculationDisplay()');
run('lastChoiceTime = 8000; checkAnswer(-1, document.getElementById("grid").children[0])');
assert.equal(run('questionTimings[0].choices[0].seconds'), 2);
assert.equal(run('questionTimings[0].choices[0].correct'), false);
assert.equal(run('currentStepIndex'), 0);
assert.equal(run('errorCount'), 1);
run('checkAnswer(-1, document.getElementById("grid").children[0])');
assert.equal(run('errorCount'), 2);
assert.equal(run('calculationErrors.size'), 1);
assert.equal(run('calculationErrors.get(0).answers.length'), 2);
assert.equal(run('calculationErrors.get(0).table'), run('steps[0].table'));
assert.equal(run('calculationErrors.get(0).multiplier'), run('steps[0].multiplier'));
run('globalThis.finished = 0; globalThis.finalMessage = ""; showModal = message => { finished++; finalMessage = message; }');
for (let index = 0; index < 40; index++) {
    run('submitNumericAnswer = submitNumericAnswer; enteredAnswer = String(currentTable * steps[currentStepIndex].multiplier); submitNumericAnswer()');
    assert.equal(run('currentStepIndex'), index + 1);
    assert.equal(run('finished'), index === 39 ? 1 : 0);
}
assert.equal(document.getElementById('seriesProgress').value, 40);
assert.equal(run('questionTimings.length'), 40);
assert.equal(run('questionTimings[0].choices.length'), 3);
assert.equal(run('questionTimings[0].choices[2].correct'), true);
assert.ok(run('finalMessage.includes("Nombre d’erreurs : 2")'));
assert.equal(document.getElementById('answerKeys').disabled, true);
run('gameMode = "table"; currentTable = 7; startGame()');
assert.equal(run('steps.length'), 10);
assert.equal(run('steps.every(step => step.table === 7)'), true);
assert.equal(run('new Set(steps.map(step => step.multiplier)).size'), 10);
assert.equal(document.getElementById('grid').children.length, run('Math.ceil(7 * steps[0].multiplier / 10) * 10'));
run('gameMode = "series"; startGame()');
assert.equal(run('errorCount'), 0);
assert.equal(run('calculationErrors.size'), 0);
assert.equal(run('questionTimings.length'), 1);
assert.equal(run('questionTimings[0].choices.length'), 0);
assert.equal(run('steps.length'), 40);
assert.equal(run('currentStepIndex'), 0);
assert.equal(document.getElementById('answerKeys').disabled, false);
console.log('OK : quotas exacts, multiplicateurs équilibrés, 40 réponses, erreurs, mode manuel et redémarrage.');

run('expertMode = true; updateCalculationDisplay()');
const expectedAnswer = run('currentTable * steps[0].multiplier');
const correctCell = document.getElementById('grid').children[expectedAnswer - 1];
let removals = 0;
while (run('currentStepIndex') === 0) {
    assert.ok(++removals <= 13);
    const activeTimer = run('expertTimer');
    const callback = timers.get(activeTimer);
    assert.equal(typeof callback, 'function');
    timers.delete(activeTimer);
    callback();
    if (run('currentStepIndex') === 0) assert.equal(correctCell.classList.contains('removed-answer'), false);
}
assert.equal(run('currentStepIndex'), 1);
assert.equal(run('errorCount'), 1);
assert.equal(run('calculationErrors.get(0).answers[0]'), null);
assert.equal(run('questionTimings[0].choices[0].answer'), null);
assert.equal(run('questionTimings[0].choices[0].correct'), false);
assert.ok(document.getElementById('grid').children.every(cell => !cell.classList.contains('removed-answer')));
const previousTimer = run('expertTimer');
run('enteredAnswer = String(currentTable * steps[currentStepIndex].multiplier); submitNumericAnswer()');
assert.equal(timers.has(previousTimer), false);
const modeTimer = run('expertTimer');
run('answerMode = "keypad"; updateAnswerMode()');
assert.equal(timers.has(modeTimer), false);
assert.equal(run('expertTimer'), null);
run('answerMode = "grid"; updateAnswerMode(); expertMode = false; startExpertTimer()');
assert.equal(run('expertTimer'), null);
run('expertMode = true; gameMode = "table"; currentTable = 7; startGame()');
assert.equal(run('expertTimer'), null);
console.log('OK : mauvaises cases avant la bonne, expiration, restauration et annulation du minuteur.');