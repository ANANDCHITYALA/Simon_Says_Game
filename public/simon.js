// let gameSeq = [];
// let userSeq = [];
// let colors = ["yellow", "pink", "blue", "sky"];
// let levelCount = 0;

// let variables = {
//     level: 0,
//     start: "false"
// };

// let h2 = document.querySelector("h2");
// let scoreDisplay = document.getElementById("score");

// // Start game (keyboard + mobile click)
// document.addEventListener("keydown", startGame);
// document.addEventListener("click", startGame);

// function startGame() {
//     if (variables.start == "false") {
//         variables.start = "true"
//         levelUp();
//     }
// }

// // Level up
// function levelUp() {
//     userSeq = [];
//     variables.level++;

//       if (variables.level > levelCount) { ///storing highest level
//         levelCount = variables.level;

//     }

//     h2.innerText = `Level ${variables.level}`;
//     // scoreDisplay.innerText = `Score: ${variables.level}`;

//     let randomNumber = Math.floor(Math.random() * colors.length);
//     let randomColor = colors[randomNumber];
//     let tagSelection = document.querySelector(`#${randomColor}`);

//     // let randomColor = colors[Math.floor(Math.random() * 4)];
//     gameSeq.push(randomColor);
//     console.log(gameSeq);

//      flashColor(tagSelection);
//      console.log(tagSelection);
// }

// function flashColor(tagSelection) {
//     tagSelection.classList.add("flash");
//     setTimeout(function () {
//         tagSelection.classList.remove("flash");
//     }, 500);
// }





// // Button click
// let buttons = document.querySelectorAll(".btn");

// buttons.forEach(btn => {
//     btn.addEventListener("click", function () {

//         if (!variables.start) return;

//         let color = this.id;

//         flashColor(this);
//         userSeq.push(color);

//         check(userSeq.length - 1);
//     });
// });

// // Check logic
// function check(index) {
//     if (userSeq[index] === gameSeq[index]) {

//         if (userSeq.length === gameSeq.length) {
//             setTimeout(levelUp, 600);
//         }

//     } else {
//         gameOver();
//     }
// }

// // Game over
// function gameOver() {

//     h2.innerHTML = `❌ Game Over at Level <b>${variables.level}</b><br>Press any key to restart`;

//     // red flash background
//     document.body.style.backgroundColor = "red";
//     setTimeout(() => {
//         document.body.style.backgroundColor = "";
//     }, 300);

//     // send score to backend
//     document.getElementById("finalScore").value = variables.level;
//     document.getElementById("scoreForm").submit();

//     reset();
// }

// // Reset game
// function reset() {
//      variables.level = 0;
//     variables.start = "false";
//     gameSeq = [];
//     userSeq = [];
// }




// ================= STATE ================= //

let gameSeq = [];
let userSeq = [];
const colors = ["yellow", "pink", "blue", "sky"];

let level = 0;
let started = false;

// ================= DOM ================= //

const heading = document.querySelector("h2");
const buttons = document.querySelectorAll(".btn");
const scoreInput = document.getElementById("finalScore");
const scoreForm = document.getElementById("scoreForm");

// ================= START GAME ================= //

document.addEventListener("keydown", startGame);
document.addEventListener("click", startGame);

function startGame() {
    if (!started) {
        started = true;
        levelUp();
    }
}

// ================= LEVEL ================= //

function levelUp() {
    userSeq = [];
    level++;

    updateHeading(`Level ${level}`);

    const randomColor = getRandomColor();
    gameSeq.push(randomColor);

    playSequence();
}

// ================= HELPERS ================= //

function getRandomColor() {
    const index = Math.floor(Math.random() * colors.length);
    return colors[index];
}

function updateHeading(text) {
    heading.innerText = text;
}

// ================= SEQUENCE ================= //

function playSequence() {
    let i = 0;

    const interval = setInterval(() => {
        const color = gameSeq[i];
        const btn = document.getElementById(color);

        flash(btn);

        i++;
        if (i >= gameSeq.length) {
            clearInterval(interval);
        }
    }, 600);
}

// ================= FLASH ================= //

function flash(btn) {
    btn.classList.add("flash");
    setTimeout(() => btn.classList.remove("flash"), 300);
}

// ================= USER INPUT ================= //

buttons.forEach(btn => {
    btn.addEventListener("click", () => {
        if (!started) return;

        const color = btn.id;

        flash(btn);
        userSeq.push(color);

        checkAnswer(userSeq.length - 1);
    });
});

// ================= CHECK ================= //

function checkAnswer(index) {
    if (userSeq[index] === gameSeq[index]) {

        if (userSeq.length === gameSeq.length) {
            setTimeout(levelUp, 600);
        }

    } else {
        gameOver();
    }
}

// ================= GAME OVER ================= //

function gameOver() {
    updateHeading(
        `❌ Game Over at Level ${level}. Press any key to restart`
    );

    flashBackground();

    submitScore(level);
    resetGame();
}

// ================= UTIL ================= //

function flashBackground() {
    document.body.style.backgroundColor = "red";
    setTimeout(() => {
        document.body.style.backgroundColor = "";
    }, 300);
}

function submitScore(score) {
    scoreInput.value = score;
    scoreForm.submit();
}

// ================= RESET ================= //

function resetGame() {
    level = 0;
    started = false;
    gameSeq = [];
    userSeq = [];
}