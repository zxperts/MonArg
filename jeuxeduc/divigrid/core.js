const divisorWeights = [3, 5, 8, 8, 6, 13, 16, 16, 13, 4, 4, 4];
const expertFactors = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 20, 25, 30, 40, 50, 100];

function allowedFactors(maxFactor) {
    return maxFactor === 1000 ? expertFactors : Array.from({ length: maxFactor }, (_, index) => index + 1);
}

function factorPairs(number, maxFactor = 12) {
    const pairs = [];
    const factors = allowedFactors(maxFactor);
    for (const first of factors) {
        const second = number / first;
        if (first <= second && factors.includes(second)) pairs.push({ first, second });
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

function createFactorSeries(expert = false) {
    if (expert) {
        const products = new Map();
        for (const first of expertFactors) {
            for (const second of expertFactors) {
                const number = first * second;
                if (number > 144 && number <= 1000 && !products.has(number)) {
                    products.set(number, { number, sourceTable: first });
                }
            }
        }
        return shuffleArray([...products.values()]).slice(0, 12);
    }
    const targets = new Set();
    const series = [];
    while (series.length < 12) {
        const first = drawDivisor();
        const minimum = 1;
        const maximum = 12;
        const available = Array.from({ length: maximum - minimum + 1 }, (_, index) => index + minimum)
            .filter(second => !targets.has(first * second));
        if (!available.length) continue;
        const second = available[Math.floor(Math.random() * available.length)];
        const number = first * second;
        targets.add(number);
        series.push({ number, sourceTable: first });
    }
    return series;
}

function factorChoices(number, maxFactor = 12) {
    const correct = factorPairs(number, maxFactor);
    const wrong = [];
    const maxProduct = maxFactor === 12 ? 144 : 1000;
    const factors = allowedFactors(maxFactor);
    for (const first of factors) {
        for (const second of factors) {
            if (first <= second && first * second <= maxProduct && first * second !== number) wrong.push({ first, second });
        }
    }
    return shuffleArray([...correct, ...shuffleArray(wrong).slice(0, Math.max(6, 12 - correct.length))]);
}