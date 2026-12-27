
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MySQL Connection
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "crud task"
});

// Database connection
db.connect((error) => {

    if (error) {
        console.error("Database connection failed:", error);
    } else {
        console.log("Connected to MySQL database successfully");
    }

});

// Register API
app.post("/register", (req, res) => {

    const { firstName, lastName, email, password } = req.body;

    const insSql = `
        INSERT INTO users
        (firstName, lastName, emailId, password)
        VALUES (?, ?, ?, ?)
    `;

    db.query(insSql, [firstName, lastName, email, password],
        (error, result) => {

            if (error) {
                console.error("Database error:", error);

                return res.status(500).json({
                    message: "Database error"
                });
            }

            return res.status(201).json({
                message: "User registered successfully",
                userId: result.insertId
            });

        });

});

// Retrieve registered users
app.get("/users", (req, res) => {

    const sql = `
        SELECT firstName, lastName, emailId
        FROM users
    `;

    db.query(sql, (error, rows) => {

        if (error) {
            console.error("Database error:", error);

            return res.status(500).json({
                message: "Could not retrieve users"
            });
        }

        return res.status(200).json(rows);

    });

});

// Start server
app.listen(3000, () => {
    console.log("Server is running on http://localhost:3000");
});
