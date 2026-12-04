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