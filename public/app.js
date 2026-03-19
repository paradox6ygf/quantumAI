/*
 * Made by 6ygf | Paradox
 * Support server link: https://discord.gg/xmK5AeeCCb
 */

const videoElement = document.getElementById('input_video');
const canvasElement = document.getElementById('output_canvas');
const canvasCtx = canvasElement.getContext('2d');
const socket = io();

// UI Elements
const ui = {
    clock: document.getElementById('clock'),
    status: document.getElementById('security-status'),
    faceStat: document.getElementById('face-stat'),
    handStat: document.getElementById('hand-stat'),
    transcript: document.getElementById('transcript-text'),
    hud: document.getElementById('hud-interface'),
    start: document.getElementById('start-screen'),
    log: document.getElementById('action-log')
};

// Flags
let isLocked = true;
let faceVerified = false;
let handVerified = false;
let faceFrameCount = 0;
let handFrameCount = 0;

// Speech
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = new SpeechRecognition();
recognition.continuous = false; // We use restart loop
recognition.lang = 'en-US';

// --- SYSTEM START ---
// --- SYSTEM START ---
async function startSystem() {
    ui.start.classList.add('hidden');
    ui.hud.classList.remove('hidden');

    // SFX - Initial Impact
    sfx.playBootSound();

    // Clock
    setInterval(() => {
        ui.clock.innerText = new Date().toLocaleTimeString();
    }, 1000);

    // Init Logic
    await initMediaPipe();
    startListening();
}

function unlockSystem() {
    isLocked = false;
    ui.handStat.innerText = "VERIFIED";
    ui.status.innerText = "INITIATING TELEPORT PROTOCOL";
    ui.status.className = "status-lock"; // Keep red for tension
    ui.transcript.innerText = "TELEPORTATION SEQUENCE INITIALIZED...";

    // Play new Suspense BGM & Drop
    sfx.playAccessGranted();
    sfx.playSuspenseBGM(); // Horror ambience
    setTimeout(() => sfx.playBassDrop(), 500); // 0.5s delay impact

    speak("Identity verified. Initializing quantum teleportation sequence. Stand by for jump.");

    // Enlarge reticle or change state instead of hiding immediately?
    // Sharingan typically spins faster. Let's keep it visible for a moment?
    // User requested "teleport me... take 30s".
    // Let's keep reticle spinning for a bit.

    // 30 Second Countdown/Suspense
    let countdown = 30;
    const countTimer = setInterval(() => {
        countdown--;
        ui.status.innerText = `TELEPORT IN T-${countdown}s`;
        if (countdown <= 0) clearInterval(countTimer);

        // Add tension ticks
        if (countdown < 5) sfx.playBeep();
    }, 1000);

    // Teleport after 30s
    setTimeout(() => {
        clearInterval(countTimer);
        performTeleport();
    }, 30000);
}

// --- MEDIAPIPE ---
async function initMediaPipe() {
    ui.transcript.innerText = "LOADING VISION MODULES...";

    // FACE
    const faceDetection = new FaceDetection({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_detection/${file}` });
    faceDetection.setOptions({ model: 'short', minDetectionConfidence: 0.5 });
    faceDetection.onResults(onFaceResults);

    // HANDS
    const hands = new Hands({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}` });
    hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.5 });
    hands.onResults(onHandResults);

    // CAMERA
    const camera = new Camera(videoElement, {
        onFrame: async () => {
            await faceDetection.send({ image: videoElement });
            // Run hands always for robust detection, or conditionally
            // For "fix all errors", running parallel is safer than nested
            await hands.send({ image: videoElement });
        },
        width: 1280, height: 720
    });

    try {
        await camera.start();
        ui.transcript.innerText = "VISION ONLINE - SCANNING...";
    } catch (e) {
        ui.transcript.innerText = "CAMERA ERROR: " + e.message;
        console.error(e);
    }
}

// --- FACE LOGIC ---
function onFaceResults(results) {
    // Clear Canvas for redraw
    canvasElement.width = window.innerWidth;
    canvasElement.height = window.innerHeight;
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

    // Draw Camera Image (Faint)
    // canvasCtx.globalAlpha = 0.2;
    // canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
    // canvasCtx.globalAlpha = 1.0;

    if (!isLocked) return;

    if (results.detections.length > 0) {
        faceFrameCount++;
        const box = results.detections[0].boundingBox;

        // Draw Box
        drawFutureBox(box, faceVerified ? "VERIFIED" : "IDENTIFYING...", faceVerified ? "#00f3ff" : "#ff0000");

        if (faceFrameCount > 20 && !faceVerified) {
            faceVerified = true;
            ui.faceStat.innerText = "VERIFIED";
            ui.faceStat.style.color = "#00f3ff";
            ui.handStat.innerText = "SCANNING...";
            ui.handStat.classList.add("status-lock"); // Red blinking
            ui.transcript.innerText = "FACE ACCEPTED. SHOW HAND.";
            sfx.playBeep();
        }
    } else {
        // If face lost, maintain state for a bit? No, reset for security.
        // Actually, user said "after seeing face i have to show hand", 
        // implies sequential. But let's keep Verified true if they look away briefly?
        // Let's reset if lost for too long.
        // faceFrameCount = 0; 
    }

    canvasCtx.restore();
}

// --- HAND LOGIC ---
function onHandResults(results) {
    if (!isLocked) return;

    // Need to redraw over the same canvas context so we don't clear face
    // But MP runs async callback. This causes flickering if we clear in both.
    // Solution: We cleared in Face, so Hand just ADDS to it.
    // RISK: If Face finishes first, Hand draws. If Hand finishes first...
    // ideally we should combine results. But for now, let's just draw.

    if (results.multiHandLandmarks.length > 0) {
        // Draw Hand
        for (const landmarks of results.multiHandLandmarks) {
            drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, { color: '#00f3ff', lineWidth: 2 });
            drawLandmarks(canvasCtx, landmarks, { color: '#bc13fe', lineWidth: 1 });
        }

        if (faceVerified) {
            handFrameCount++;
            if (handFrameCount > 15 && !handVerified) {
                handVerified = true;
                unlockSystem();
            }
        }
    } else {
        handFrameCount = 0;
    }
}

function drawFutureBox(box, text, color) {
    const w = canvasElement.width;
    const h = canvasElement.height;
    // Box data comes from FaceDet which is relative 0-1
    // Need to handle mirror scan since we scaled video -1
    // Actually, drawing raw on canvas needs calculation.

    const bx = box.xCenter * w - (box.width * w / 2);
    const by = box.yCenter * h - (box.height * h / 2);
    const bw = box.width * w;
    const bh = box.height * h;

    // Invert X because video is mirrored via CSS, but canvas drawing isn't automatically
    // If we want it to match the user's view of themselves (mirror):
    const drawX = w - bx - bw; // Mirror X

    // Corners
    const lineLen = 20;
    canvasCtx.strokeStyle = color;
    canvasCtx.lineWidth = 3;

    // TL
    canvasCtx.beginPath(); canvasCtx.moveTo(drawX, by + lineLen); canvasCtx.lineTo(drawX, by); canvasCtx.lineTo(drawX + lineLen, by); canvasCtx.stroke();
    // TR
    canvasCtx.beginPath(); canvasCtx.moveTo(drawX + bw - lineLen, by); canvasCtx.lineTo(drawX + bw, by); canvasCtx.lineTo(drawX + bw, by + lineLen); canvasCtx.stroke();
    // BL
    canvasCtx.beginPath(); canvasCtx.moveTo(drawX, by + bh - lineLen); canvasCtx.lineTo(drawX, by + bh); canvasCtx.lineTo(drawX + lineLen, by + bh); canvasCtx.stroke();
    // BR
    canvasCtx.beginPath(); canvasCtx.moveTo(drawX + bw - lineLen, by + bh); canvasCtx.lineTo(drawX + bw, by + bh); canvasCtx.lineTo(drawX + bw, by + bh - lineLen); canvasCtx.stroke();

    // Text
    canvasCtx.fillStyle = color;
    canvasCtx.font = "bold 16px Orbitron";
    canvasCtx.fillText(text, drawX, by - 10);

    // Scan line
    const scanY = by + (Date.now() % 1000 / 1000) * bh;
    canvasCtx.fillStyle = color;
    canvasCtx.globalAlpha = 0.5;
    canvasCtx.fillRect(drawX, scanY, bw, 2);
    canvasCtx.globalAlpha = 1.0;
}

function unlockSystem() {
    isLocked = false;
    ui.handStat.innerText = "VERIFIED";
    ui.status.innerText = "INITIATING TELEPORT PROTOCOL";
    ui.status.className = "status-lock"; // Keep red for tension
    ui.transcript.innerText = "TELEPORTATION SEQUENCE INITIALIZED...";

    // Play new Suspense BGM
    sfx.playAccessGranted(); // Initial confirm
    sfx.playSuspenseBGM();

    speak("Identity verified. Initializing quantum teleportation sequence. Stand by for jump.");

    // Hide Reticle immediately
    document.querySelector('.reticle-container').style.display = 'none';

    // 30 Second Countdown/Suspense
    let countdown = 30;
    const countTimer = setInterval(() => {
        countdown--;
        ui.status.innerText = `TELEPORT IN T-${countdown}s`;
        if (countdown <= 0) clearInterval(countTimer);
    }, 1000);

    // Teleport after 30s
    setTimeout(() => {
        clearInterval(countTimer);
        performTeleport();
    }, 30000);
}

function performTeleport() {
    sfx.stopSuspense();
    sfx.startBGM(); // Switch to calm BGM

    // Hide Video/HUD layers
    document.getElementById('input_video').classList.add('hidden');
    document.getElementById('output_canvas').classList.add('hidden');
    ui.hud.classList.add('hidden');

    // Show NEW Dashboard
    const dashboard = document.getElementById('dashboard-layer');
    if (dashboard) {
        dashboard.classList.remove('hidden');
    } else {
        // Create if not exists (fallback)
        const d = document.createElement('div');
        d.id = 'dashboard-layer';
        d.style.cssText = `
            position: absolute; top: 0; left: 0; width: 100%; height: 100%;
            background: black; display: flex; align-items: center; justify-content: center;
            color: var(--neon-cyan); font-family: 'Orbitron'; font-size: 3em;
            z-index: 2000;
        `;
        d.innerHTML = "<div>QUANTUM OS <br><span style='font-size:0.5em'>SYSTEM ONLINE</span></div>";
        document.body.appendChild(d);
    }

    speak("Teleportation complete. Welcome to the Quantum Mainframe.");
    ui.status.className = "status-unlock";
}


// --- VISUALS ---
function setMicState(state) {
    const mic = document.getElementById('mic-indicator');
    if (!mic) return;

    mic.className = 'mic-icon'; // reset
    if (state === 'user') mic.classList.add('mic-active-user');
    if (state === 'ai') mic.classList.add('mic-active-ai');
}

// --- VOICE ---
function startListening() {
    try {
        recognition.start();
    } catch (e) { }
}

recognition.onstart = () => {
    setMicState('user');
};

recognition.onresult = (event) => {
    const text = event.results[0][0].transcript;
    ui.transcript.innerText = `YOU: ${text}`;
    ui.log.innerHTML = `[INPUT] ${text}<br>` + ui.log.innerHTML;
    // Set mic to idle while identifying/waiting for server
    setMicState('idle');
    socket.emit('quantum-input', text);
};

recognition.onend = () => {
    // If not speaking, reset. If speaking, AI state will handle it.
    if (!window.speechSynthesis.speaking) setMicState('idle');

    // Only restart if not speaking (TTS handles restart)
    if (window.speechSynthesis.speaking) return;
    setTimeout(startListening, 500);
};

// --- TTS ---
function speak(text) {
    recognition.stop();
    setMicState('ai'); // AI Glow

    const u = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find(v => v.name.includes('Male')) || voices[0];
    u.voice = v;
    u.rate = 1; u.pitch = 1;

    // Update main UI transcript
    ui.transcript.innerText = `QUANTUM: ${text}`;

    // Update dashboard transcript if it exists
    const dashTranscript = document.getElementById('dash-transcript');
    if (dashTranscript) {
        dashTranscript.innerText = `QUANTUM: ${text}`;
        // Animation
        dashTranscript.style.textShadow = "0 0 20px red";
        setTimeout(() => dashTranscript.style.textShadow = "none", 200);
    }

    u.onend = () => {
        setMicState('idle');
        startListening();
    };

    // Ensure we start speaking even if some browser issue
    try {
        window.speechSynthesis.speak(u);
    } catch (e) {
        console.error("TTS Error:", e);
        setMicState('idle');
        startListening(); // recover
    }
}

socket.on('quantum-reply', data => {
    speak(data.text);
});

// --- INTERACTION ---
document.addEventListener('keydown', () => {
    sfx.playTyping();
});

document.querySelectorAll('button, .cyber-btn').forEach(btn => {
    btn.addEventListener('mouseenter', () => sfx.playHover());
    btn.addEventListener('click', () => sfx.playClick());
});

window.onresize = () => {
    canvasElement.width = window.innerWidth;
    canvasElement.height = window.innerHeight;
};

// --- MANUAL INPUT ---
function sendManualCommand(inputId = 'cmd-input') {
    const input = document.getElementById(inputId);
    if (!input) return;
    const text = input.value.trim();
    if (text) {
        ui.transcript.innerText = `CMD: ${text}`;
        socket.emit('quantum-input', text);
        input.value = '';
        sfx.playClick();
    }
}

// Enter key support for both inputs
['cmd-input', 'dash-input'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
        el.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendManualCommand(id);
        });
    }
});

