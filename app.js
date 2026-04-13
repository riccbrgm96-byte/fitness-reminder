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

// --- SVG gradient (defined in JS since SVG defs are needed) ---
const svg = document.querySelector('.timer-ring svg');
const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
gradient.setAttribute('id', 'gradient');
gradient.setAttribute('x1', '0%');
gradient.setAttribute('y1', '0%');
gradient.setAttribute('x2', '100%');
gradient.setAttribute('y2', '100%');
const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
stop1.setAttribute('offset', '0%');
stop1.setAttribute('stop-color', '#6C5CE7');
const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
stop2.setAttribute('offset', '100%');
stop2.setAttribute('stop-color', '#00CEC9');
gradient.appendChild(stop1);
gradient.appendChild(stop2);
defs.appendChild(gradient);
svg.insertBefore(defs, svg.firstChild);

// --- Circle circumference ---
const CIRCUMFERENCE = 2 * Math.PI * 90; // r=90
progressCircle.style.strokeDasharray = CIRCUMFERENCE;

// --- Audio context for notification sound ---
function playNotificationSound() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();

        // A pleasant two-tone chime
        const frequencies = [523.25, 659.25, 783.99]; // C5, E5, G5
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

        // Repeat after a short pause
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

// --- Request notification permission ---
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

    // Update progress ring
    const progress = remainingSeconds / TOTAL_SECONDS;
    const offset = CIRCUMFERENCE * progress;
    progressCircle.style.strokeDashoffset = CIRCUMFERENCE - offset;

    // Update page title
    document.title = isRunning || isPaused
        ? `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} — Fitness Reminder`
        : 'Fitness Reminder';
}

// --- Timer logic ---
function startTimer() {
    if (isRunning) return;

    requestNotificationPermission();
    isRunning = true;
    isPaused = false;

    startBtn.disabled = true;
    pauseBtn.disabled = false;
    pauseBtn.textContent = 'Pausa';

    statusEl.textContent = 'In corso...';
    statusEl.className = 'status running';
    timerDisplay.classList.add('pulse');

    timerInterval = setInterval(() => {
        remainingSeconds--;
        updateDisplay();

        if (remainingSeconds <= 0) {
            timerComplete();
        }
    }, 1000);
}

function pauseTimer() {
    if (!isRunning) return;

    if (!isPaused) {
        // Pause
        clearInterval(timerInterval);
        isPaused = true;
        isRunning = false;
        pauseBtn.textContent = 'Riprendi';
        statusEl.textContent = 'In pausa';
        statusEl.className = 'status paused';
        timerDisplay.classList.remove('pulse');
    } else {
        // Resume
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
    pauseBtn.textContent = 'Pausa';

    statusEl.textContent = 'Pronto per iniziare';
    statusEl.className = 'status';
    timerDisplay.classList.remove('pulse');
    timerContainer.classList.remove('alert');

    updateDisplay();
}

function timerComplete() {
    clearInterval(timerInterval);
    isRunning = false;
    isPaused = false;
    timerContainer.classList.add('alert');
    timerDisplay.classList.remove('pulse');

    // Show alert
    alertOverlay.classList.add('active');

    // Play sound and send notification
    playNotificationSound();
    sendBrowserNotification();

    statusEl.textContent = 'Fai i tuoi esercizi!';
    statusEl.className = 'status running';
}

function exerciseDone() {
    completedSets++;
    completedCountEl.textContent = completedSets;

    // Save to localStorage
    const today = new Date().toDateString();
    localStorage.setItem('fitnessReminder_date', today);
    localStorage.setItem('fitnessReminder_sets', completedSets);

    // Hide alert and reset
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
