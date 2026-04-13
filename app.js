// --- State ---
const TOTAL_SECONDS = 45 * 60;
let remainingSeconds = TOTAL_SECONDS;
let timerInterval = null;
let isRunning = false;
let isPaused = false;
let completedSets = 0;

// --- DOM Elements ---
const minutesEl = document.getElementById('minutes');
const secondsEl = document.getElementById('seconds');
const statusEl = document.getElementById('status');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const alertOverlay = document.getElementById('alertOverlay');
const doneBtn = document.getElementById('doneBtn');
const completedCountEl = document.getElementById('completedCount');
const timerDisplay = document.querySelector('.timer-display');
const timerContainer = document.querySelector('.timer-container');
const progressCircle = document.querySelector('.timer-progress');
const pauseLabel = pauseBtn.querySelector('.pause-label');
const iconPause = pauseBtn.querySelector('.icon-pause');
const iconResume = pauseBtn.querySelector('.icon-resume');

// --- SVG gradient ---
const svg = document.querySelector('.timer-ring svg');
const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
gradient.setAttribute('id', 'timerGrad');
gradient.setAttribute('x1', '0%');
gradient.setAttribute('y1', '0%');
gradient.setAttribute('x2', '100%');
gradient.setAttribute('y2', '100%');
const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
stop1.setAttribute('offset', '0%');
stop1.setAttribute('stop-color', '#F97316');
const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
stop2.setAttribute('offset', '100%');
stop2.setAttribute('stop-color', '#EC4899');
gradient.appendChild(stop1);
gradient.appendChild(stop2);
defs.appendChild(gradient);
svg.insertBefore(defs, svg.firstChild);

// --- Circle circumference ---
const CIRCUMFERENCE = 2 * Math.PI * 88; // r=88
progressCircle.style.strokeDasharray = CIRCUMFERENCE;

// --- Audio context for notification sound ---
function playNotificationSound() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const frequencies = [523.25, 659.25, 783.99];
        frequencies.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.15);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.15 + 0.8);
            osc.start(ctx.currentTime + i * 0.15);
            osc.stop(ctx.currentTime + i * 0.15 + 0.8);
        });

        setTimeout(() => {
            const ctx2 = new (window.AudioContext || window.webkitAudioContext)();
            frequencies.forEach((freq, i) => {
                const osc = ctx2.createOscillator();
                const gain = ctx2.createGain();
                osc.connect(gain);
                gain.connect(ctx2.destination);
                osc.type = 'sine';
                osc.frequency.value = freq;
                gain.gain.setValueAtTime(0.3, ctx2.currentTime + i * 0.15);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx2.currentTime + i * 0.15 + 0.8);
                osc.start(ctx2.currentTime + i * 0.15);
                osc.stop(ctx2.currentTime + i * 0.15 + 0.8);
            });
        }, 1200);
    } catch (e) {
        // Audio not available
    }
}

// --- Notifications ---
function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
}

function sendBrowserNotification() {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Fitness Reminder', {
            body: '20 Squat + 10 Piegamenti!',
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">💪</text></svg>',
            requireInteraction: true
        });
    }
}

// --- Display ---
function updateDisplay() {
    const mins = Math.floor(remainingSeconds / 60);
    const secs = remainingSeconds % 60;
    minutesEl.textContent = String(mins).padStart(2, '0');
    secondsEl.textContent = String(secs).padStart(2, '0');

    const progress = remainingSeconds / TOTAL_SECONDS;
    const offset = CIRCUMFERENCE * progress;
    progressCircle.style.strokeDashoffset = CIRCUMFERENCE - offset;

    document.title = isRunning || isPaused
        ? `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} — Fitness Reminder`
        : 'Fitness Reminder';
}

// --- Pause button UI helper ---
function setPauseButton(mode) {
    if (mode === 'pause') {
        pauseLabel.textContent = 'Pausa';
        iconPause.style.display = '';
        iconResume.style.display = 'none';
    } else {
        pauseLabel.textContent = 'Riprendi';
        iconPause.style.display = 'none';
        iconResume.style.display = '';
    }
}

// --- Timer logic ---
function startTimer() {
    if (isRunning) return;

    requestNotificationPermission();
    isRunning = true;
    isPaused = false;

    startBtn.disabled = true;
    pauseBtn.disabled = false;
    setPauseButton('pause');

    statusEl.textContent = 'In corso...';
    statusEl.className = 'status running';
    timerDisplay.classList.add('pulse');
    timerContainer.classList.add('running');

    timerInterval = setInterval(() => {
        remainingSeconds--;
        updateDisplay();

        if (remainingSeconds <= 0) {
            timerComplete();
        }
    }, 1000);
}

function pauseTimer() {
    if (!isRunning && !isPaused) return;

    if (!isPaused) {
        clearInterval(timerInterval);
        isPaused = true;
        isRunning = false;
        setPauseButton('resume');
        statusEl.textContent = 'In pausa';
        statusEl.className = 'status paused';
        timerDisplay.classList.remove('pulse');
        timerContainer.classList.remove('running');
    } else {
        isPaused = false;
        startTimer();
    }
}

function resetTimer() {
    clearInterval(timerInterval);
    isRunning = false;
    isPaused = false;
    remainingSeconds = TOTAL_SECONDS;

    startBtn.disabled = false;
    pauseBtn.disabled = true;
    setPauseButton('pause');

    statusEl.textContent = 'Premi Avvia per iniziare';
    statusEl.className = 'status';
    timerDisplay.classList.remove('pulse');
    timerContainer.classList.remove('alert');
    timerContainer.classList.remove('running');

    updateDisplay();
}

function timerComplete() {
    clearInterval(timerInterval);
    isRunning = false;
    isPaused = false;
    timerContainer.classList.add('alert');
    timerContainer.classList.remove('running');
    timerDisplay.classList.remove('pulse');

    alertOverlay.classList.add('active');

    playNotificationSound();
    sendBrowserNotification();

    statusEl.textContent = 'Fai i tuoi esercizi!';
    statusEl.className = 'status running';
}

function exerciseDone() {
    completedSets++;
    completedCountEl.textContent = completedSets;

    const today = new Date().toDateString();
    localStorage.setItem('fitnessReminder_date', today);
    localStorage.setItem('fitnessReminder_sets', completedSets);

    alertOverlay.classList.remove('active');
    resetTimer();
}

// --- Load today's stats ---
function loadStats() {
    const savedDate = localStorage.getItem('fitnessReminder_date');
    const today = new Date().toDateString();

    if (savedDate === today) {
        completedSets = parseInt(localStorage.getItem('fitnessReminder_sets') || '0', 10);
    } else {
        completedSets = 0;
        localStorage.removeItem('fitnessReminder_date');
        localStorage.removeItem('fitnessReminder_sets');
    }

    completedCountEl.textContent = completedSets;
}

// --- Event listeners ---
startBtn.addEventListener('click', startTimer);
pauseBtn.addEventListener('click', pauseTimer);
resetBtn.addEventListener('click', resetTimer);
doneBtn.addEventListener('click', exerciseDone);

// --- Init ---
loadStats();
updateDisplay();
