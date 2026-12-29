
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());

// Demo user
let users = [];

// Student records
let students = [
    { id: 1, name: "Ravi", course: "Java Full Stack" },
    { id: 2, name: "Kiran", course: "ReactJS" },
    { id: 3, name: "Suresh", course: "Angular" }
];

// Initialize demo user
async function initializeUser() {

    const hashedPassword = await bcrypt.hash(
        "admin123",
        10
    );

    users.push({
        id: 1,
        username: "admin",
        password: hashedPassword
    });
}

// LOGIN API
app.post("/api/login", async (req, res) => {

    const { username, password } = req.body;

    const user = users.find(
        u => u.username === username
    );

    if (!user) {
        return res.status(401).json({
            message: "Invalid username or password"
        });
    }

    const validPassword = await bcrypt.compare(
        password,
        user.password
    );

    if (!validPassword) {
        return res.status(401).json({
            message: "Invalid username or password"
        });
    }

    const token = jwt.sign(
        {
            id: user.id,
            username: user.username
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1h"
        }
    );

    res.json({
        message: "Login successful",
        token: token,
        username: user.username
    });
});

// JWT AUTHENTICATION MIDDLEWARE
function verifyToken(req, res, next) {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Access denied. Token missing."
        });
    }

    const token = authHeader.split(" ")[1];

    try {

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;

        next();

    } catch (error) {

        return res.status(403).json({
            message: "Invalid or expired token"
        });
    }
}

// GET STUDENTS
app.get("/api/students", verifyToken, (req, res) => {

    res.json({
        message: "Students retrieved successfully",
        user: req.user.username,
        students: students
    });
});

// ADD STUDENT
app.post("/api/students", verifyToken, (req, res) => {

    const { name, course } = req.body;

    if (
        typeof name !== "string" ||
        typeof course !== "string" ||
        !name.trim() ||
        !course.trim()
    ) {
        return res.status(400).json({
            message: "Valid name and course are required"
        });
    }

    const newStudent = {
        id: Date.now(),
        name: name.trim(),
        course: course.trim()
    };

    students.push(newStudent);

    res.status(201).json({
        message: "Student added successfully",
        student: newStudent
    });
});

// DELETE STUDENT
app.delete("/api/students/:id", verifyToken, (req, res) => {

    const id = Number(req.params.id);

    const initialLength = students.length;

    students = students.filter(
        student => student.id !== id
    );

    if (students.length === initialLength) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    res.json({
        message: "Student deleted successfully"
    });
});

// START SERVER
const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing in .env");
}

initializeUser().then(() => {

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });

}).catch(error => {
    console.error("Initialization failed:", error);
});
