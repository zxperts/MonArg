const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const context = vm.createContext({ Math });
vm.runInContext('function shuffleArray(array) { for (let index = array.length - 1; index > 0; index--) { const other = Math.floor(Math.random() * (index + 1)); [array[index], array[other]] = [array[other], array[index]]; } return array; }', context);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'core.js'), 'utf8'), context);
const run = code => vm.runInContext(code, context);
assert.equal(run('divisorWeights.reduce((sum, weight) => sum + weight, 0)'), 100);
assert.equal(run('JSON.stringify(factorPairs(60))'), JSON.stringify([{ first: 5, second: 12 }, { first: 6, second: 10 }]));
for (let attempt = 0; attempt < 100; attempt++) {
    const series = run('createFactorSeries()');
    assert.equal(series.length, 12);
    assert.equal(new Set(series.map(step => step.number)).size, 12);
    for (const { number } of series) {
        const pairs = run(`factorPairs(${number})`);
        const choices = run(`factorChoices(${number})`);
        assert.ok(pairs.length > 0);
        assert.equal(choices.length, 12);
        assert.equal(new Set(choices.map(pair => `${pair.first}:${pair.second}`)).size, 12);
        assert.equal(choices.filter(pair => pair.first * pair.second === number).length, pairs.length);
        assert.ok(choices.every(pair => pair.first >= 1 && pair.second <= 12 && pair.first <= pair.second));
    }
}
console.log('OK : 12 nombres distincts, toutes les paires jusqu’à 12, distracteurs uniques, poids total de 100 %.');
for (let attempt = 0; attempt < 100; attempt++) {
    const series = run('createFactorSeries(true)');
    assert.equal(series.length, 12);
    assert.equal(new Set(series.map(step => step.number)).size, 12);
    for (const { number } of series) {
        assert.ok(number >= 145 && number <= 1000);
        const pairs = run(`factorPairs(${number}, 1000)`);
        const choices = run(`factorChoices(${number}, 1000)`);
        assert.ok(pairs.length > 0);
        const allowed = run('expertFactors');
        assert.ok(choices.every(pair => allowed.includes(pair.first) && allowed.includes(pair.second)
            && pair.first * pair.second <= 1000));
        assert.equal(choices.filter(pair => pair.first * pair.second === number).length, pairs.length);
        assert.ok(choices.length >= pairs.length + 6);
        assert.equal(new Set(choices.map(pair => `${pair.first}:${pair.second}`)).size, choices.length);
    }
}
assert.equal(run('JSON.stringify(factorPairs(1000, 1000))'), JSON.stringify([
    { first: 10, second: 100 }, { first: 20, second: 50 }, { first: 25, second: 40 }
]));
console.log('OK : mode Expert jusqu’à 1 000, toutes les paires et au moins six distracteurs.');