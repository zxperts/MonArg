const divisorWeights = [3, 5, 8, 8, 6, 13, 16, 16, 13, 4, 4, 4];

function factorPairs(number) {
    const pairs = [];
    for (let first = 1; first <= 12; first++) {
        for (let second = first; second <= 12; second++) {
            if (first * second === number) pairs.push({ first, second });
        }
    }
    return pairs;
}

function drawDivisor() {
    let remaining = Math.random() * 100;
    for (let index = 0; index < divisorWeights.length; index++) {
        remaining -= divisorWeights[index];
        if (remaining < 0) return index + 1;
    }
    return 12;
}

function createFactorSeries() {
    const targets = new Set();
    const series = [];
    while (series.length < 12) {
        const first = drawDivisor();
        const available = Array.from({ length: 12 }, (_, index) => index + 1)
            .filter(second => !targets.has(first * second));
        if (!available.length) continue;
        const second = available[Math.floor(Math.random() * available.length)];
        const number = first * second;
        targets.add(number);
        series.push({ number, sourceTable: first });
    }
    return series;
}

function factorChoices(number) {
    const correct = factorPairs(number);
    const wrong = [];
    for (let first = 1; first <= 12; first++) {
        for (let second = first; second <= 12; second++) {
            if (first * second !== number) wrong.push({ first, second });
        }
    }
    return shuffleArray([...correct, ...shuffleArray(wrong).slice(0, 12 - correct.length)]);
}