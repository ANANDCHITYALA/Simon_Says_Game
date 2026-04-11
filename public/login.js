const nicknameInput = document.getElementById("nickname");
const generateButton = document.getElementById("genBtn");
const suggestions = document.getElementById("suggestions");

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
