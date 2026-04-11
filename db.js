require("dotenv").config(); //it should be a first line is mandatory
const mysql = require("mysql2");

// const db = mysql.createConnection({
//     host: "localhost",
//     user: "root",
//    
//     database: "Simon_Says_Game"
// });

const db = mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
        rejectUnauthorized: false   // 🔥 REQUIRED for Aiven
    }
});

db.connect(err => {
    if (err) {
        console.log("❌ DB Connection Error:", err);
    } else {
        console.log("✅ MySQL Connected");
    }
});

module.exports = db;
