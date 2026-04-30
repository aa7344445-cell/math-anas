// State
let currentLevel = 'easy'; // easy, medium, hard, custom
let score = 0;
let currentQuestion = {};
let timer;
let timeLeft;
let maxTime = 15; // 15 seconds per question
let isAnswering = false;
let selectedCharacter = '🦄';
let customTables = [];

// Audio context for procedural sounds
const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContext();

function playSound(type) {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    if (type === 'success') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(400, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.3);
    } else if (type === 'wrong') {
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(200, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(150, audioCtx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.2);
    } else if (type === 'click') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(600, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.1);
    }
}

// DOM Elements
const startScreen = document.getElementById('start-screen');
const gameScreen = document.getElementById('game-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const settingsScreen = document.getElementById('settings-screen');
const leaderboardScreen = document.getElementById('leaderboard-screen');
const questionEl = document.getElementById('question');
const answersContainer = document.getElementById('answers-container');
const timerBar = document.getElementById('timer-bar');
const starContainer = document.getElementById('star-container');
const finalScoreEl = document.getElementById('final-score');
const levelIndicator = document.getElementById('level-indicator');
const characterReaction = document.getElementById('character-reaction');
const mainCharacterDisplay = document.getElementById('main-character-display');
const tableSelector = document.getElementById('table-selector');
const customStartBtn = document.getElementById('custom-start-btn');

function showScreen(screen) {
    [startScreen, gameScreen, gameOverScreen, settingsScreen, leaderboardScreen].forEach(s => {
        if(s) s.classList.remove('active');
    });
    screen.classList.add('active');
}

function startGame(level) {
    playSound('click');
    currentLevel = level;
    score = 0;
    updateStars();
    
    levelIndicator.textContent = `Level: ${level.charAt(0).toUpperCase() + level.slice(1)}`;
    showScreen(gameScreen);
    nextQuestion();
}

function updateStars() {
    // Show up to 5 stars, or just text if more
    if (score <= 5) {
        starContainer.textContent = '⭐'.repeat(score);
    } else {
        starContainer.textContent = `⭐ x ${score}`;
    }
}

function generateQuestion() {
    let num1, num2;

    if (currentLevel === 'custom' && customTables.length > 0) {
        // Pick a random custom table
        num1 = customTables[Math.floor(Math.random() * customTables.length)];
        // Multiply by 1-12
        num2 = Math.floor(Math.random() * 12) + 1;
        // Randomly swap so it's not always Table x N
        if (Math.random() > 0.5) {
            let temp = num1;
            num1 = num2;
            num2 = temp;
        }
    } else {
        let maxFactor = 5;
        if (currentLevel === 'medium') maxFactor = 10;
        if (currentLevel === 'hard' || currentLevel === 'custom') maxFactor = 12; // fallback

        num1 = Math.floor(Math.random() * maxFactor) + 1;
        num2 = Math.floor(Math.random() * maxFactor) + 1;
    }

    const answer = num1 * num2;

    const answers = [answer];
    while (answers.length < 4) {
        // Generate a plausible wrong answer
        let wrongAnswer = answer;
        const variation = Math.floor(Math.random() * 3);
        if (variation === 0) {
            wrongAnswer = (num1 + (Math.random() > 0.5 ? 1 : -1)) * num2;
        } else if (variation === 1) {
            wrongAnswer = num1 * (num2 + (Math.random() > 0.5 ? 1 : -1));
        } else {
            wrongAnswer = answer + (Math.floor(Math.random() * 10) - 5);
        }
        
        if (wrongAnswer > 0 && !answers.includes(wrongAnswer)) {
            answers.push(wrongAnswer);
        }
    }

    // Shuffle answers
    answers.sort(() => Math.random() - 0.5);

    return { num1, num2, answer, answers };
}

function nextQuestion() {
    isAnswering = false;
    currentQuestion = generateQuestion();
    questionEl.textContent = `${currentQuestion.num1} × ${currentQuestion.num2}`;
    characterReaction.textContent = selectedCharacter;
    characterReaction.style.transform = 'translateX(-50%) scale(1)';

    answersContainer.innerHTML = '';
    
    // Assign random fun colors to buttons
    const colors = ['#ff7f50', '#70a1ff', '#2ed573', '#eccc68'];
    colors.sort(() => Math.random() - 0.5);

    currentQuestion.answers.forEach((ans, index) => {
        const btn = document.createElement('button');
        btn.className = 'answer-btn';
        btn.textContent = ans;
        btn.style.backgroundColor = 'white'; // default
        btn.onclick = () => handleAnswer(ans, btn);
        answersContainer.appendChild(btn);
    });

    startTimer();
}

function startTimer() {
    clearInterval(timer);
    timeLeft = maxTime;
    updateTimerBar();

    timer = setInterval(() => {
        timeLeft -= 0.1;
        updateTimerBar();

        if (timeLeft <= 0) {
            clearInterval(timer);
            handleAnswer(-1, null); // Time out
        }
    }, 100);
}

function updateTimerBar() {
    const percentage = (timeLeft / maxTime) * 100;
    timerBar.style.width = `${Math.max(0, percentage)}%`;
    
    if (percentage > 50) {
        timerBar.style.backgroundColor = '#2ed573';
    } else if (percentage > 20) {
        timerBar.style.backgroundColor = '#eccc68';
    } else {
        timerBar.style.backgroundColor = '#ff4757';
    }
}

function handleAnswer(selectedAnswer, btnElement) {
    if (isAnswering) return;
    isAnswering = true;
    clearInterval(timer);

    const isCorrect = selectedAnswer === currentQuestion.answer;

    if (isCorrect) {
        playSound('success');
        if (btnElement) btnElement.classList.add('correct');
        score++;
        updateStars();
        characterReaction.textContent = '😍';
        characterReaction.style.transform = 'translateX(-50%) scale(1.2)';
        
        // Confetti effect
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#ff8b94', '#f8b195', '#f67280', '#c06c84']
        });

        setTimeout(() => {
            nextQuestion();
        }, 1500);
    } else {
        playSound('wrong');
        if (btnElement) btnElement.classList.add('wrong');
        characterReaction.textContent = '😬';
        
        // Find and highlight correct answer
        const buttons = answersContainer.querySelectorAll('.answer-btn');
        buttons.forEach(b => {
            if (parseInt(b.textContent) === currentQuestion.answer) {
                b.classList.add('correct');
            }
        });

        setTimeout(() => {
            endGame();
        }, 2000);
    }
}

function endGame() {
    showScreen(gameOverScreen);
    finalScoreEl.textContent = score;
    saveScore(currentLevel, score);
    if (score > 0) {
        confetti({
            particleCount: 150,
            spread: 100,
            origin: { y: 0.5 }
        });
    }
}

function showStartScreen() {
    playSound('click');
    showScreen(startScreen);
    // Refresh custom start button visibility
    customStartBtn.style.display = customTables.length > 0 ? 'inline-block' : 'none';
}

// --- Leaderboard Logic ---
function saveScore(level, newScore) {
    if (newScore === 0) return;
    let scores = JSON.parse(localStorage.getItem('mathMagicScores')) || { easy: [], medium: [], hard: [], custom: [] };
    if (!scores[level]) scores[level] = [];
    
    scores[level].push(newScore);
    // Sort descending and keep top 5
    scores[level].sort((a, b) => b - a);
    scores[level] = scores[level].slice(0, 5);
    
    localStorage.setItem('mathMagicScores', JSON.stringify(scores));
}

function showLeaderboard() {
    playSound('click');
    showScreen(leaderboardScreen);
    
    const scores = JSON.parse(localStorage.getItem('mathMagicScores')) || { easy: [], medium: [], hard: [] };
    
    ['easy', 'medium', 'hard'].forEach(lvl => {
        const ul = document.getElementById(`lb-${lvl}`);
        if(ul) {
            ul.innerHTML = '';
            const lvlScores = scores[lvl] || [];
            if (lvlScores.length === 0) {
                ul.innerHTML = '<li>No scores yet</li>';
            } else {
                lvlScores.forEach((s, idx) => {
                    const li = document.createElement('li');
                    li.innerHTML = `<span>#${idx+1}</span><span>${s} ⭐</span>`;
                    ul.appendChild(li);
                });
            }
        }
    });
}

// --- Settings Logic ---
function selectCharacter(char) {
    playSound('click');
    selectedCharacter = char;
    mainCharacterDisplay.textContent = char;
    document.querySelectorAll('.char-btn').forEach(btn => {
        btn.classList.toggle('selected', btn.textContent === char);
    });
}

function initSettings() {
    // Generate custom table checkboxes
    for (let i = 1; i <= 12; i++) {
        const label = document.createElement('label');
        label.className = 'table-cb-label';
        label.innerHTML = `<input type="checkbox" value="${i}"> ${i}s`;
        
        label.querySelector('input').addEventListener('change', function() {
            playSound('click');
            if (this.checked) {
                label.classList.add('checked');
                if(!customTables.includes(i)) customTables.push(i);
            } else {
                label.classList.remove('checked');
                customTables = customTables.filter(t => t !== i);
            }
        });
        
        tableSelector.appendChild(label);
    }
}

// Initialize things on load
initSettings();

// Ensure audio context is started on first interaction
document.body.addEventListener('click', () => {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}, { once: true });
