// const express = require("express");
// const path = require("path");

// const app = express();
// const port = 3000;

// // In-memory storage (no DB)
// let users = [];

// // View engine setup
// app.set("view engine", "ejs");
// app.set("views", path.join(__dirname, "views"));

// // Middleware
// app.use(express.urlencoded({ extended: true }));
// app.use(express.static(path.join(__dirname, "public")));

// // ================= ROUTES ================= //

// // Home → Login page
// app.get("/", (req, res) => {
//     res.render("login", { error: null });
// });

// // Handle login
// app.post("/login", (req, res) => {
//     let { nickname } = req.body;

//     // validation
//     if (!nickname || nickname.trim() === "") {
//         return res.render("login", { error: "Nickname is required!" });
//     }

//     nickname = nickname.trim();

//     // check duplicate nickname
//     let exists = users.find(u => u.nickname === nickname);

//     if (exists) {
//         return res.render("login", {
//             error: "Nickname already used. Try another!"
//         });
//     }

//     // create new user
//     users.push({
//         nickname: nickname,
//         highScore: 0
//     });

//     res.redirect(`/game?nickname=${nickname}`);
// });

// // Game page
// app.get("/game", (req, res) => {
//     const { nickname } = req.query;

//     if (!nickname) {
//         return res.redirect("/");
//     }

//     res.render("game", { nickname });
// });

// // Save score

// app.post("/score", (req, res) => {
//     const { nickname, score } = req.body;

//     let user = users.find(u => u.nickname === nickname);

//     if (user) {
//         user.highScore = Math.max(user.highScore, Number(score)); // ✅ update only
//     }

//     res.redirect(`/leaderboard?nickname=${nickname}`); // ✅ keep user
// });

// // Leaderboard


// app.get("/leaderboard", (req, res) => {
//     const { nickname } = req.query;

//     let sortedUsers = [...users].sort(
//         (a, b) => b.highScore - a.highScore
//     );

//     res.render("leaderboard", {
//         users: sortedUsers,
//         nickname: nickname   // ✅ pass current user
//     });
// });

// // ================= SERVER ================= //

// app.listen(port, () => {
//     console.log(`🚀 Server running at http://localhost:${port}`);
// });





const express = require("express");
const path = require("path");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

// In-memory storage
let users = [];

// ================= CONFIG ================= //

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// ================= HELPERS ================= //

// Normalize nickname
function formatNickname(name) {
    return name.trim().toLowerCase();
}

// Find user
function findUser(nickname) {
    return users.find(user => user.nickname === nickname);
}

// too see the sql password developer entered in .env file is correct or not (professional way)

db.connect(err => {
    if (err) {
        console.log("❌ DB Error:", err);
        return;
    }

    // 🔥 Force check
    db.query("SELECT 1", (err) => {
        if (err) {
            console.log("❌ Query Error:", err);
        } else {
            console.log("✅ MySQL Fully Connected");
        }
    });
});

// ================= ROUTES ================= //

// Home → Login
app.get("/", (req, res) => {
    res.render("login", { error: null });
});

// Login
app.post("/login", (req, res) => {
    let { nickname } = req.body;

    if (!nickname || nickname.trim() === "") {
        return res.render("login", { error: "Nickname is required!" });
    }

    nickname = formatNickname(nickname);

    db.query(
        "SELECT * FROM users WHERE nickname = ?",
        [nickname],
        (err, result) => {

            if (result.length > 0) {
                return res.render("login", {
                    error: "Nickname already used!"
                });
            }

            db.query(
                "INSERT INTO users (nickname) VALUES (?)",
                [nickname],
                () => {
                   return res.redirect(`/game?nickname=${nickname}`);
                }
            );
        }
    );

    // res.redirect(`/game?nickname=${nickname}`);
});

// Game page
app.get("/game", (req, res) => {
    const { nickname } = req.query;

    if (!nickname) {
        return res.redirect("/");
    }

    db.query(
        "SELECT * FROM users WHERE nickname = ?",
        [nickname],
        (err, result) => {

            if (result.length === 0) {
                return res.redirect("/");
            }

            res.render("game", { nickname });
        }
    );
});

// Save score
app.post("/score", (req, res) => {
    const { nickname, score } = req.body;

    db.query(
        "UPDATE users SET highscore = GREATEST(highscore, ?) WHERE nickname = ?",
        [Number(score), nickname],
        () => {
            res.redirect(`/leaderboard?nickname=${nickname}`);
        }
    );
});

// Leaderboard
app.get("/leaderboard", (req, res) => {
    const { nickname } = req.query;

    db.query(
        "SELECT nickname, highscore FROM users ORDER BY highscore DESC LIMIT 10",
        (err, results) => {
            res.render("leaderboard", {
                users: results,
                nickname
            });
        }
    );
});

// ================= SERVER ================= //

app.listen(PORT, () => {
    console.log(`🚀 Server running on PORT ${PORT}`);
});