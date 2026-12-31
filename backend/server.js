
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const Student = require("./models/Student");
const Counter = require("./models/Counter");

const app = express();

// MIDDLEWARE
app.use(cors());
app.use(express.json());

// DEMO USER
let users = [];

// CREATE ADMIN USER
async function initializeUser() {
    const existingUser = users.find(
        user => user.username === "admin"
    );

    if (!existingUser) {
        const hashedPassword = await bcrypt.hash("admin123", 10);

        users.push({
            id: 1,
            username: "admin",
            password: hashedPassword
        });
    }
}

// LOGIN API
app.post("/api/login", async (req, res) => {
    try {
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

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            message: "Login failed"
        });
    }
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

// GET ALL STUDENTS
app.get("/api/students", verifyToken, async (req, res) => {
    try {
        const students = await Student.find().sort({
            studentId: 1
        });

        res.json({
            message: "Students retrieved successfully",
            user: req.user.username,
            students: students
        });

    } catch (error) {
        console.error("Get students error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve students"
        });
    }
});


// ADD NEW STUDENT
app.post("/api/students", verifyToken, async (req, res) => {
    try {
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

        // Check duplicate student
        const existingStudent = await Student.findOne({
            name: {
                $regex: `^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
                $options: "i"
            },
            course: {
                $regex: `^${course.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
                $options: "i"
            }
        });

        if (existingStudent) {
            return res.status(409).json({
                message: "Student already exists!"
            });
        }

        // Generate next sequential ID
        const counter = await Counter.findOneAndUpdate(
            { _id: "studentId" },
            { $inc: { sequence: 1 } },
            { new: true, upsert: true }
        );

        // Create student
        const newStudent = new Student({
            studentId: counter.sequence,
            name: name.trim(),
            course: course.trim()
        });

        await newStudent.save();

        res.status(201).json({
            message: "Student added successfully",
            student: newStudent
        });

    } catch (error) {
        console.error("Add student error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Duplicate student or ID detected!"
            });
        }

        res.status(500).json({
            message: "Failed to add student"
        });
    }
});


// DELETE STUDENT
app.delete("/api/students/:id", verifyToken, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid student ID"
            });
        }

        const deletedStudent = await Student.findByIdAndDelete(
            req.params.id
        );

        if (!deletedStudent) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.json({
            message: "Student deleted successfully"
        });

    } catch (error) {
        console.error("Delete student error:", error.message);

        res.status(500).json({
            message: "Failed to delete student"
        });
    }
});

// START SERVER
const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing");
        }

        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing");
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected successfully");

        await initializeUser();

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
}

startServer();
