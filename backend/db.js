const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "guardpay"
});

db.connect((err) => {
  if (err) {
    console.log("❌ MySQL connection failed:", err.message);
    return;
  }

  console.log("✅ MySQL Database Connected Successfully!");
});

module.exports = db;