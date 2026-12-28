<<<<<<< HEAD
const crypto = require("node:crypto");
const path = require("node:path");
const { promisify } = require("node:util");
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");

const scrypt = promisify(crypto.scrypt);
const app = express();
const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "crud_tasking",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

const allowedOrigin = process.env.CORS_ORIGIN || "http://localhost:3000";
app.use(cors({
    origin: (origin, callback) => {
        callback(null, !origin || origin === allowedOrigin);
    }
}));
app.use(express.json({ limit: "10kb" }));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/script.js", (req, res) => {
    res.sendFile(path.join(__dirname, "script.js"));
});

function validateUser(body, passwordRequired) {
    const errors = {};

    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return { errors: { body: "A JSON object is required." } };
    }

    const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
    const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
    const emailID = typeof body.emailID === "string" ? body.emailID.trim().toLowerCase() : "";
    const password = body.password;

    if (!firstName || firstName.length > 100) {
        errors.firstName = "First name is required and must be 100 characters or fewer.";
    }

    if (!lastName || lastName.length > 100) {
        errors.lastName = "Last name is required and must be 100 characters or fewer.";
    }

    if (emailID.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailID)) {
        errors.emailID = "Enter a valid email address (maximum 254 characters).";
    }

    if (passwordRequired && typeof password !== "string") {
        errors.password = "Password is required.";
    } else if (password !== undefined && password !== "" && typeof password !== "string") {
        errors.password = "Password must be text.";
    } else if (typeof password === "string" && password !== "" &&
        (password.length < 8 || password.length > 128)) {
        errors.password = "Password must be between 8 and 128 characters.";
    }

    if (passwordRequired && typeof password === "string" && password.length === 0) {
        errors.password = "Password is required.";
    }

    return {
        errors,
        user: { firstName, lastName, emailID, password }
    };
}

async function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const derivedKey = await scrypt(password, salt, 64);
    return `scrypt$${salt}$${derivedKey.toString("hex")}`;
}

function parseUserId(value) {
    if (!/^[1-9]\d*$/.test(value)) {
        return null;
    }

    const id = Number(value);
    return Number.isSafeInteger(id) ? id : null;
}

app.post("/api/users", async (req, res, next) => {
    const { errors, user } = validateUser(req.body, true);

    if (Object.keys(errors).length > 0) {
        return res.status(400).json({
            success: false,
            message: "Please correct the invalid fields.",
            errors
        });
    }

    try {
        const passwordHash = await hashPassword(user.password);
        const [result] = await db.execute(
            `INSERT INTO users (firstName, lastName, emailID, passwordHash)
             VALUES (?, ?, ?, ?)`,
            [user.firstName, user.lastName, user.emailID, passwordHash]
        );

        return res.status(201).json({
            success: true,
            message: "User registered successfully.",
            user: {
                id: result.insertId,
                firstName: user.firstName,
                lastName: user.lastName,
                emailID: user.emailID
            }
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        return next(error);
    }
});

app.get("/api/users", async (req, res, next) => {
    try {
        const [users] = await db.execute(
            `SELECT id, firstName, lastName, emailID, createdAt
             FROM users
             ORDER BY id DESC`
        );

        return res.status(200).json({ success: true, users });
    } catch (error) {
        return next(error);
    }
});

app.put("/api/users/:id", async (req, res, next) => {
    const id = parseUserId(req.params.id);
    if (id === null) {
        return res.status(400).json({ success: false, message: "User ID must be a positive integer." });
    }

    const { errors, user } = validateUser(req.body, false);
    if (Object.keys(errors).length > 0) {
        return res.status(400).json({
            success: false,
            message: "Please correct the invalid fields.",
            errors
        });
    }

    try {
        const values = [user.firstName, user.lastName, user.emailID];
        let sql = "UPDATE users SET firstName = ?, lastName = ?, emailID = ?";

        if (user.password) {
            sql += ", passwordHash = ?";
            values.push(await hashPassword(user.password));
        }

        sql += " WHERE id = ?";
        values.push(id);

        const [result] = await db.execute(sql, values);
        if (result.affectedRows === 0) {
            const [existingUsers] = await db.execute("SELECT id FROM users WHERE id = ?", [id]);
            if (existingUsers.length === 0) {
                return res.status(404).json({ success: false, message: "User not found." });
            }
        }

        return res.status(200).json({ success: true, message: "User updated successfully." });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Another account already uses this email."
            });
        }

        return next(error);
    }
});

app.delete("/api/users/:id", async (req, res, next) => {
    const id = parseUserId(req.params.id);
    if (id === null) {
        return res.status(400).json({ success: false, message: "User ID must be a positive integer." });
    }

    try {
        const [result] = await db.execute("DELETE FROM users WHERE id = ?", [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        return res.status(200).json({ success: true, message: "User deleted successfully." });
    } catch (error) {
        return next(error);
    }
});

app.use("/api", (req, res) => {
    res.status(404).json({ success: false, message: "API endpoint not found." });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
        return res.status(400).json({
            success: false,
            message: "Request body must contain valid JSON."
        });
    }

    if (error.status === 413) {
        return res.status(413).json({
            success: false,
            message: "Request body is too large."
        });
    }

    console.error("Request failed:", error);
    return res.status(500).json({
        success: false,
        message: "An unexpected server error occurred."
    });
});

async function startServer() {
    await db.execute("SELECT 1");
    await db.execute(`
        CREATE TABLE IF NOT EXISTS users (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            firstName VARCHAR(100) NOT NULL,
            lastName VARCHAR(100) NOT NULL,
            emailID VARCHAR(254) NOT NULL UNIQUE,
            passwordHash VARCHAR(255) NOT NULL,
            createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    `);

    const port = Number(process.env.PORT || 3000);
    app.listen(port, () => {
        console.log(`Server is running at http://localhost:${port}`);
    });
}

if (require.main === module) {
    startServer().catch(async (error) => {
        console.error("Could not start the server. Check your MySQL settings:", error.message);
        await db.end();
        process.exitCode = 1;
    });
}

module.exports = { app, startServer };
=======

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
>>>>>>> c52ce43f20a464f6673406606edd5098285aa7d1
