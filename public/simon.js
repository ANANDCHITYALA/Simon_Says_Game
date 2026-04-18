// ================= STATE ================= //

let gameSeq = [];
let userSeq = [];

let level = 0;
let started = false;
let acceptingInput = false;

// ================= DOM ================= //

const heading = document.querySelector("h2");
const buttons = document.querySelectorAll(".btn");
const gameContainer = document.querySelector(".game-container");
const gameOverScreen = document.getElementById("gameOverScreen");
const finalScoreText = document.getElementById("finalScoreText");
const restartButton = document.getElementById("restartBtn");
const routeTransition = document.getElementById("routeTransition");

let audioContext;

// ================= START GAME ================= //

document.addEventListener("keydown", startGame);
gameContainer.addEventListener("click", startGame);

async function startGame() {
    if (started) return;

    try {
        started = true;
        hideGameOverScreen();
        playTone(440, 0.08);

        const data = await sendGameRequest("/game/start", {});
        level = data.level;
        gameSeq = data.sequence;
        userSeq = [];

        updateHeading(`Level ${level}`);
        playSequence();
    } catch (err) {
        resetGame();
        updateHeading("Could not start the game. Please refresh and try again.");
    }
}

// ================= SERVER ================= //

async function sendGameRequest(url, body) {
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        throw new Error("Game request failed");
    }

    return response.json();
}

// ================= HELPERS ================= //

function updateHeading(text) {
    heading.innerText = text;
}

// ================= SEQUENCE ================= //

function playSequence() {
    let i = 0;
    acceptingInput = false;

    const interval = setInterval(() => {
        const color = gameSeq[i];
        const btn = document.getElementById(color);

        flash(btn);

        i++;
        if (i >= gameSeq.length) {
            clearInterval(interval);
            acceptingInput = true;
        }
    }, 600);
}

// ================= FLASH ================= //

function flash(btn) {
    btn.classList.add("flash");
    btn.classList.add("pressed");
    playButtonSound(btn.id);
    setTimeout(() => {
        btn.classList.remove("flash");
        btn.classList.remove("pressed");
    }, 300);
}

// ================= USER INPUT ================= //

buttons.forEach(btn => {
    btn.addEventListener("click", async () => {
        if (!started || !acceptingInput) return;

        const color = btn.id;

        flash(btn);
        userSeq.push(color);
        acceptingInput = false;

        try {
            await checkAnswer(color);
        } catch (err) {
            resetGame();
            updateHeading("Connection lost. Press any key to start again.");
        }
    });
});

// ================= CHECK ================= //

async function checkAnswer(color) {
    const data = await sendGameRequest("/game/input", { color });

    if (data.gameOver) {
        gameOver(data.level, data.redirect);
        return;
    }

    if (data.levelComplete) {
        acceptingInput = false;
        level = data.level;
        gameSeq = data.sequence;
        userSeq = [];

        setTimeout(() => {
            updateHeading(`Level ${level}`);
            playSequence();
        }, 600);
    } else {
        acceptingInput = true;
    }
}

// ================= GAME OVER ================= //

function gameOver(finalLevel, redirectUrl) {
    updateHeading(
        `Game Over at Level ${finalLevel}`
    );

    playGameOverSound();
    flashBackground();
    resetGame();
    showGameOverScreen(finalLevel);
}

// ================= UTIL ================= //

function flashBackground() {
    document.body.classList.add("danger-flash");
    setTimeout(() => {
        document.body.classList.remove("danger-flash");
    }, 300);
}

function getAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }

    return audioContext;
}

function playTone(frequency, duration) {
    const context = getAudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.frequency.value = frequency;
    oscillator.type = "sine";
    gain.gain.setValueAtTime(0.08, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
}

function playButtonSound(color) {
    const tones = {
        yellow: 329,
        pink: 392,
        blue: 523,
        sky: 659
    };

    playTone(tones[color] || 440, 0.12);
}

function playGameOverSound() {
    playTone(180, 0.18);
    setTimeout(() => playTone(120, 0.22), 120);
}

function showGameOverScreen(finalLevel) {
    finalScoreText.innerText = `You reached Level ${finalLevel}`;
    gameOverScreen.hidden = false;
}

function hideGameOverScreen() {
    gameOverScreen.hidden = true;
}

restartButton.addEventListener("click", startGame);

document.querySelectorAll("[data-route-transition='leaderboard']").forEach(link => {
    link.addEventListener("click", (event) => {
        event.preventDefault();
        playRouteTransition(link.href);
    });
});

function playRouteTransition(targetUrl) {
    routeTransition.hidden = false;
    document.body.classList.add("to-leaderboard");
    playTone(392, 0.08);
    setTimeout(() => playTone(523, 0.08), 160);
    setTimeout(() => {
        window.location.href = targetUrl;
    }, 980);
}

// ================= RESET ================= //

function resetGame() {
    level = 0;
    started = false;
    acceptingInput = false;
    gameSeq = [];
    userSeq = [];
}
