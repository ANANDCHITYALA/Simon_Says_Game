const playRoute = document.getElementById("playRoute");

document.querySelectorAll("[data-play-route]").forEach(link => {
    link.addEventListener("click", (event) => {
        event.preventDefault();
        document.body.classList.add("returning-to-game");

        setTimeout(() => {
            window.location.href = link.href;
        }, 820);
    });
});
