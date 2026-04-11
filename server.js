
const express = require("express");
const path = require("path");
const crypto = require("crypto");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

// ================= CONFIG ================= //

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ================= HELPERS ================= //

const colors = ["yellow", "pink", "blue", "sky"];
const activeGames = new Map();
const sessions = new Map();

// Normalize nickname
function formatNickname(name) {
    return name
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase())
    .replace(/([a-zA-Z])([0-9])/g, "$1_$2")
    .replace(/([0-9])([a-zA-Z])/g, "$1_$2");
}

function generateNickname() {
    const names = ["Player", "Hero", "Gamer", "Ninja", "Pro"];
    const num = Math.floor(Math.random() * 1000);

    return `${names[Math.floor(Math.random() * names.length)]}_${num}`;
}

function getRandomColor() {
    return colors[Math.floor(Math.random() * colors.length)];
}

function addLevel(game) {
    game.level++;
    game.inputIndex = 0;
    game.sequence.push(getRandomColor());
}

function saveGameResult(nickname, score, callback) {
    db.query(
        "INSERT INTO game_scores (nickname, score) VALUES (?, ?)",
        [nickname, score],
        (insertErr) => {
            if (insertErr) return callback(insertErr);

            db.query(
                "UPDATE users SET highscore = GREATEST(COALESCE(highscore, 0), ?), games_played = COALESCE(games_played, 0) + 1 WHERE nickname = ?",
                [score, nickname],
                callback
            );
        }
    );
}

function ensureDatabaseSchema() {
    db.query(
        `CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nickname VARCHAR(255) NOT NULL UNIQUE,
            highscore INT NOT NULL DEFAULT 0,
            games_played INT NOT NULL DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        (err) => {
            if (err) return console.log("Users table setup error:", err);

            db.query("ALTER TABLE users ADD COLUMN highscore INT NOT NULL DEFAULT 0", (alterErr) => {
                if (alterErr && alterErr.code !== "ER_DUP_FIELDNAME") {
                    console.log("highscore column setup error:", alterErr);
                }
            });

            db.query("ALTER TABLE users ADD COLUMN games_played INT NOT NULL DEFAULT 0", (alterErr) => {
                if (alterErr && alterErr.code !== "ER_DUP_FIELDNAME") {
                    console.log("games_played column setup error:", alterErr);
                }
            });
        }
    );

    db.query(
        `CREATE TABLE IF NOT EXISTS game_scores (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nickname VARCHAR(255) NOT NULL,
            score INT NOT NULL,
            played_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX (nickname)
        )`,
        (err) => {
            if (err) console.log("Game scores table setup error:", err);
        }
    );
}

function generateUniqueNickname(callback) {
    const nickname = generateNickname();

    db.query(
        "SELECT nickname FROM users WHERE nickname = ?",
        [nickname],
        (err, result) => {
            if (err) return callback(err);
            if (result.length > 0) return generateUniqueNickname(callback);

            callback(null, nickname);
        }
    );
}

function getCookies(req) {
    return (req.headers.cookie || "")
        .split(";")
        .filter(Boolean)
        .reduce((cookies, cookie) => {
            const [key, ...valueParts] = cookie.trim().split("=");
            cookies[key] = decodeURIComponent(valueParts.join("="));
            return cookies;
        }, {});
}

function getSessionToken(req) {
    return getCookies(req).simon_session;
}

function getSessionNickname(req) {
    const token = getSessionToken(req);
    return token ? sessions.get(token) : null;
}

function createSession(res, nickname) {
    const token = crypto.randomBytes(24).toString("hex");
    sessions.set(token, nickname);
    res.setHeader("Set-Cookie", `simon_session=${token}; HttpOnly; SameSite=Lax; Path=/`);
}

function clearSession(req, res) {
    const token = getSessionToken(req);
    if (token) {
        sessions.delete(token);
        activeGames.delete(token);
    }
    res.setHeader("Set-Cookie", "simon_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0");
}

function redirectToGame(res) {
    res.redirect("/game");
}

function redirectToLeaderboard(res) {
    res.redirect("/leaderboard");
}

function saveScoreAndRespond(nickname, score, res) {
    saveGameResult(nickname, score, (err) => {
        if (err) {
            return res.status(500).json({ error: "Could not save score" });
        }

        res.json({
            gameOver: true,
            level: score,
            redirect: "/leaderboard"
        });
    });
}

function saveScoreAndRedirect(nickname, score, res) {
    saveGameResult(nickname, score, (err) => {
        if (err) {
            return res.status(500).send("Could not save score");
        }

        redirectToLeaderboard(res);
    });
}

db.query("SELECT 1", (err) => {
    if (err) {
        console.log("❌ DB Error:", err);
        return;
    }

    // 🔥 Force check
    ensureDatabaseSchema();
    console.log("MySQL Fully Connected");
    if (false) db.query("SELECT 1", (err) => {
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
            if (err) {
                return res.render("login", {
                    error: "Login failed. Please try again."
                });
            }

            if (result.length > 0) {
                createSession(res, nickname);
                return redirectToGame(res);
            }

            db.query(
                "INSERT INTO users (nickname) VALUES (?)",
                [nickname],
                (insertErr) => {
                    if (insertErr) {
                        if (insertErr.code === "ER_DUP_ENTRY") {
                            createSession(res, nickname);
                            return redirectToGame(res);
                        }

                        return res.render("login", {
                            error: "Login failed. Please try again."
                        });
                    }

                    createSession(res, nickname);
                    return redirectToGame(res);
                }
            );
        }
    );


});

app.get("/logout", (req, res) => {
    clearSession(req, res);
    res.redirect("/");
});

app.get("/generate-nickname", (req, res) => {
    generateUniqueNickname((err, nickname) => {
        if (err) return res.status(500).json({ error: "Could not generate nickname" });

        res.json({ nickname });
    });
});

app.get("/suggest", (req, res) => {
    const query = req.query.query;

    if (!query) {
        return res.json([]);
    }

    db.query(
        "SELECT nickname FROM users WHERE nickname LIKE ? LIMIT 5",
        [`${query}%`],
        (err, results) => {
            if (err) return res.json([]);

            res.json(results);
        }
    );
});

// Game page
app.get("/game", (req, res) => {
    const nickname = getSessionNickname(req);

    if (!nickname) {
        return res.redirect("/");
    }

    db.query(
        "SELECT * FROM users WHERE nickname = ?",
        [nickname],
        (err, result) => {
            if (err) {
                return res.redirect("/");
            }

            if (result.length === 0) {
                return res.redirect("/");
            }

            res.render("game", { nickname });
        }
    );
});

// Start a server-verified game
app.post("/game/start", (req, res) => {
    const nickname = getSessionNickname(req);
    const token = getSessionToken(req);

    if (!nickname || !token) {
        return res.status(403).json({ error: "Invalid player" });
    }

    db.query(
        "SELECT * FROM users WHERE nickname = ?",
        [nickname],
        (err, result) => {
            if (err || result.length === 0) {
                return res.status(403).json({ error: "Invalid player" });
            }

            const game = {
                nickname,
                level: 0,
                inputIndex: 0,
                sequence: []
            };

            addLevel(game);
            activeGames.set(token, game);

            res.json({
                level: game.level,
                sequence: game.sequence
            });
        }
    );
});

// Verify each player move on the server
app.post("/game/input", (req, res) => {
    const token = getSessionToken(req);
    const nickname = getSessionNickname(req);
    const { color } = req.body;
    const game = token ? activeGames.get(token) : null;

    if (!nickname || !game || !colors.includes(color)) {
        return res.status(400).json({ error: "Invalid game input" });
    }

    const expectedColor = game.sequence[game.inputIndex];

    if (color !== expectedColor) {
        const finalScore = game.level;

        activeGames.delete(token);
        return saveScoreAndRespond(nickname, finalScore, res);
    }

    game.inputIndex++;

    if (game.inputIndex === game.sequence.length) {
        addLevel(game);

        return res.json({
            correct: true,
            levelComplete: true,
            level: game.level,
            sequence: game.sequence
        });
    }

    res.json({ correct: true });
});

// Legacy route kept as a safe fallback; it no longer trusts browser scores.
app.post("/score", (req, res) => {
    const token = getSessionToken(req);
    const nickname = getSessionNickname(req);
    const game = token ? activeGames.get(token) : null;

    if (!game) {
        return redirectToLeaderboard(res);
    }

    const finalScore = game.level;
    activeGames.delete(token);
    saveScoreAndRedirect(nickname, finalScore, res);
});

// Leaderboard
app.get("/leaderboard", (req, res) => {
    const nickname = getSessionNickname(req);

    db.query(
        "SELECT nickname, highscore, games_played FROM users ORDER BY highscore DESC LIMIT 10",
        (err, results) => {
            if (err) {
                return res.status(500).send("Could not load leaderboard");
            }

            if (!nickname) {
                return res.render("leaderboard", {
                    users: results,
                    nickname,
                    scoreHistory: []
                });
            }

            db.query(
                "SELECT score, played_at FROM game_scores WHERE nickname = ? ORDER BY played_at DESC LIMIT 10",
                [nickname],
                (historyErr, historyResults) => {
                    res.render("leaderboard", {
                        users: results,
                        nickname,
                        scoreHistory: historyErr ? [] : historyResults
                    });
                }
            );
        }
    );
});

// ================= SERVER ================= //

app.listen(PORT, () => {
    console.log(`🚀 Server running on PORT ${PORT}`);
});
