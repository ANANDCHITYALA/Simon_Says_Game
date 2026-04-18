const nicknameInput = document.getElementById("nickname");
const generateButton = document.getElementById("genBtn");
const suggestions = document.getElementById("suggestions");
const loginForm = document.getElementById("loginForm");
const loginCard = document.querySelector(".login-card");
const storyNameLabel = document.getElementById("storyNameLabel");

let audioContext;
let submittingAfterStory = false;

generateButton.addEventListener("click", async () => {
    const response = await fetch("/generate-nickname");
    const data = await response.json();

    if (data.nickname) {
        nicknameInput.value = data.nickname;
        suggestions.innerHTML = "";
    }
});

nicknameInput.addEventListener("input", async () => {
    const query = nicknameInput.value.trim();

    if (!query) {
        suggestions.innerHTML = "";
        return;
    }

    const response = await fetch(`/suggest?query=${encodeURIComponent(query)}`);
    const names = await response.json();

    suggestions.innerHTML = "";
    names.forEach(user => {
        const item = document.createElement("li");
        item.innerText = user.nickname;
        suggestions.appendChild(item);
    });
});

suggestions.addEventListener("click", (event) => {
    if (event.target.tagName !== "LI") return;

    nicknameInput.value = event.target.innerText;
    suggestions.innerHTML = "";
});

loginForm.addEventListener("submit", (event) => {
    if (submittingAfterStory) return;
    if (!nicknameInput.value.trim()) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    event.preventDefault();
    playLoginStory();
});

function playLoginStory() {
    submittingAfterStory = true;
    storyNameLabel.innerText = nicknameInput.value.trim();
    suggestions.innerHTML = "";

    loginCard.classList.add("is-launching");
    document.body.classList.add("trailer-playing");

    setTimeout(() => playTone(196, 0.28, "sawtooth", 0.055), 240);
    setTimeout(() => playTone(294, 0.18, "triangle", 0.06), 2050);
    setTimeout(playBellSound, 5450);
    setTimeout(playEnvelopeOpenSound, 7350);
    setTimeout(playBombGrowl, 9000);
    setTimeout(playBlastSound, 11150);
    setTimeout(() => loginForm.submit(), 12750);
}

function getAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }

    return audioContext;
}

function playTone(frequency, duration, type = "sine", volume = 0.08) {
    const context = getAudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.frequency.value = frequency;
    oscillator.type = type;
    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
}

function playBellSound() {
    playTone(880, 0.18, "sine", 0.11);
    setTimeout(() => playTone(1174, 0.14, "sine", 0.08), 150);
    setTimeout(() => playTone(880, 0.16, "sine", 0.08), 320);
}

function playEnvelopeOpenSound() {
    playTone(220, 0.08, "triangle", 0.05);
    setTimeout(() => playTone(260, 0.08, "triangle", 0.05), 90);
}

function playBombGrowl() {
    playTone(90, 0.45, "sawtooth", 0.06);
    setTimeout(() => playTone(74, 0.4, "sawtooth", 0.05), 260);
}

function playBlastSound() {
    playTone(62, 0.5, "sawtooth", 0.16);
    setTimeout(() => playTone(46, 0.55, "square", 0.09), 120);
}
