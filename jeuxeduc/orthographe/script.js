const elements = Object.fromEntries(['position', 'score', 'progress', 'game', 'results', 'prompt',
    'listen', 'answerForm', 'answer', 'validate', 'skip', 'feedback', 'next', 'resultTitle',
    'review', 'restart', 'wordEmoji', 'letterChoices', 'eraseLetter', 'voiceStatus',
    'dutchTranslation', 'englishTranslation'].map(name => [name, document.getElementById(name)]));
const speechAvailable = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let questions = [];
let answers = [];
let answered = false;
let nextQuestionTimer = null;
let preferredVoice = null;
let activeUtterance = null;
let masteredWords = new Set();
const translationCache = new Map();
let translationRequestId = 0;

function stopSpeech() {
    if (speechAvailable) window.speechSynthesis.cancel();
    activeUtterance = null;
}

function refreshVoice() {
    const frenchVoices = window.speechSynthesis.getVoices()
        .filter(voice => /^fr(?:[-_]|$)/i.test(voice.lang));
    function voicePriority(voice) {
        const description = `${voice.name} ${voice.voiceURI}`;
        let priority = 0;
        if (/premium/i.test(description)) priority += 200;
        else if (/enhanced|améliorée?|amelioree?/i.test(description)) priority += 100;
        if (/compact/i.test(description)) priority -= 50;
        if (/^fr[-_]FR$/i.test(voice.lang)) priority += 20;
        if (voice.default) priority += 5;
        return priority;
    }
    preferredVoice = frenchVoices.sort((first, second) => voicePriority(second) - voicePriority(first))[0] || null;
}

function advanceQuestion() {
    clearTimeout(nextQuestionTimer);
    nextQuestionTimer = null;
    if (!answered) return;
    if (questions.length === 0) showResults();
    else { showQuestion(); speakWord(); }
}

function getCurrentQuestion() {
    return questions[0];
}

function speakWord() {
    stopSpeech();
    elements.voiceStatus.textContent = '';
    speakDeviceWord();
}

function speakDeviceWord() {
    if (!speechAvailable) return;
    window.speechSynthesis.cancel();
    refreshVoice();
    const current = getCurrentQuestion();
    const utterance = new SpeechSynthesisUtterance(`${current.article} ${current.word}`);
    utterance.lang = preferredVoice ? preferredVoice.lang : 'fr-FR';
    utterance.rate = 0.9;
    if (preferredVoice) utterance.voice = preferredVoice;
    activeUtterance = utterance;
    utterance.onend = () => {
        if (activeUtterance === utterance) activeUtterance = null;
    };
    utterance.onerror = event => {
        if (activeUtterance === utterance) activeUtterance = null;
        if (event.error === 'not-allowed') {
            elements.feedback.textContent = 'Touchez le bouton Écouter pour lancer la lecture du mot.';
            return;
        }
        if (event.error !== 'interrupted' && event.error !== 'canceled') {
            elements.feedback.textContent = "Lecture vocale indisponible. Vérifiez qu'une voix française est installée et réessayez.";
        }
    };
    window.speechSynthesis.speak(utterance);
}

function updateLetterChoices() {
    const remaining = Array.from(elements.answer.value.normalize('NFC').toLocaleLowerCase('fr'));
    elements.letterChoices.querySelectorAll('button').forEach(button => {
        const index = remaining.indexOf(button.textContent);
        button.disabled = answered || index !== -1;
        if (index !== -1) remaining.splice(index, 1);
    });
    elements.eraseLetter.disabled = answered || !elements.answer.value;
}

function renderLetterChoices() {
    elements.letterChoices.replaceChildren();
    createLetterChoices(getCurrentQuestion().word).forEach(letter => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = letter;
        button.addEventListener('click', () => {
            if (answered || button.disabled) return;
            elements.answer.value += letter;
            updateLetterChoices();
        });
        elements.letterChoices.appendChild(button);
    });
    updateLetterChoices();
}

function showQuestion() {
    answered = false;
    if (questions.length === 0) {
        showResults();
        return;
    }
    const emoji = wordEmojis[getCurrentQuestion().word];
    elements.wordEmoji.textContent = emoji || '';
    elements.wordEmoji.hidden = !emoji;
    elements.position.textContent = `${masteredWords.size + 1} / 10`;
    elements.answer.value = '';
    elements.answer.disabled = false;
    elements.validate.disabled = false;
    elements.skip.disabled = false;
    elements.next.hidden = true;
    elements.feedback.textContent = '';
    elements.feedback.className = '';
    renderLetterChoices();
    updateWordHints(getCurrentQuestion().word);
}

function setAnswerValue(value) {
    elements.answer.value = value;
    updateLetterChoices();
}

function submitAnswer(skipped) {
    if (answered) return;
    const typed = elements.answer.value.trim();
    if (!skipped && !typed) return;
    const current = getCurrentQuestion();
    const correct = !skipped && acceptsAnswer(typed, current, spellingWords);
    answers.push({ word: current.word, typed: skipped ? '' : typed, correct });
    answered = true;

    if (correct) {
        masteredWords.add(current.word);
        questions.shift();
    } else {
        questions.push(questions.shift());
    }

    updateLetterChoices();
    elements.answer.disabled = true;
    elements.validate.disabled = true;
    elements.skip.disabled = true;
    elements.feedback.className = correct ? 'good' : 'bad';
    elements.feedback.textContent = correct
        ? `Bonne réponse ! ${normalizeAnswer(typed)}${normalizeAnswer(typed) !== current.word ? ` (homophone de ${current.word})` : ''}`
        : `${skipped ? 'Mot passé.' : 'Pas tout à fait.'} Ce mot revient en fin de liste. Le mot était : ${current.word}.`;
    elements.score.textContent = `${masteredWords.size} / 10`;
    elements.progress.value = masteredWords.size;
    elements.next.textContent = 'Mot suivant';
    elements.next.hidden = false;
    elements.next.focus();
    if (correct) nextQuestionTimer = setTimeout(advanceQuestion, 900);
}

function showResults() {
    stopSpeech();
    elements.game.hidden = true;
    elements.results.hidden = false;
    elements.resultTitle.textContent = `Votre résultat : ${masteredWords.size} / 10`;
    elements.review.replaceChildren();
    answers.forEach(answer => {
        const item = document.createElement('li');
        item.className = answer.correct ? 'good' : 'bad';
        item.textContent = answer.correct ? `${answer.typed} : correct` : `${answer.typed || 'Sans réponse'} → ${answer.word}`;
        elements.review.appendChild(item);
    });
    elements.restart.focus();
}

function restartGame() {
    clearTimeout(nextQuestionTimer);
    nextQuestionTimer = null;
    if (!speechAvailable) {
        elements.voiceStatus.textContent = 'Voix de l’appareil indisponible. Choisissez une voix externe.';
    }
    stopSpeech();
    questions = shuffleWords(spellingWords).slice(0, 10);
    masteredWords = new Set();
    answers = [];
    elements.game.hidden = false;
    elements.results.hidden = true;
    elements.score.textContent = '0 / 10';
    elements.progress.value = 0;
    elements.progress.max = 10;
    showQuestion();
}

async function translateWord(word, targetLanguage) {
    const cacheKey = `${word}|${targetLanguage}`;
    if (translationCache.has(cacheKey)) return translationCache.get(cacheKey);

    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=fr|${targetLanguage}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Translation unavailable');
    const data = await response.json();
    const translation = data?.responseData?.translatedText?.trim();
    if (!translation) throw new Error('Translation unavailable');
    translationCache.set(cacheKey, translation);
    return translation;
}

async function updateWordHints(word) {
    const requestId = ++translationRequestId;
    elements.dutchTranslation.textContent = 'Chargement…';
    elements.englishTranslation.textContent = 'Chargement…';

    const [dutch, english] = await Promise.allSettled([
        translateWord(word, 'nl'),
        translateWord(word, 'en')
    ]);

    if (requestId !== translationRequestId) return;
    elements.dutchTranslation.textContent = dutch.status === 'fulfilled' ? dutch.value : 'Indisponible';
    elements.englishTranslation.textContent = english.status === 'fulfilled' ? english.value : 'Unavailable';
}

elements.listen.addEventListener('click', speakWord);
elements.eraseLetter.addEventListener('click', () => {
    if (answered) return;
    elements.answer.value = Array.from(elements.answer.value).slice(0, -1).join('');
    updateLetterChoices();
});
elements.answerForm.addEventListener('submit', event => { event.preventDefault(); submitAnswer(false); });
elements.skip.addEventListener('click', () => submitAnswer(true));
elements.next.addEventListener('click', advanceQuestion);
elements.restart.addEventListener('click', restartGame);
if (speechAvailable) {
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoice);
    refreshVoice();
}
window.addEventListener('pagehide', () => {
    clearTimeout(nextQuestionTimer);
    stopSpeech();
});
restartGame();