
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const Student = require("./models/Student");
const Counter = require("./models/Counter");

const app = express();

app.use(cors());
app.use(express.json());

// ADMIN USER
const users = [];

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

// LOGIN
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
            token,
            username: user.username
        });

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            message: "Login failed"
        });
    }
});

// JWT AUTHENTICATION
function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Access denied. Token missing."
        });
    }

    try {
        const token = authHeader.split(" ")[1];

        req.user = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        next();

    } catch (error) {
        res.status(403).json({
            message: "Invalid or expired token"
        });
    }
}

// GET STUDENTS
app.get("/api/students", verifyToken, async (req, res) => {
    try {
        const students = await Student.find()
            .sort({ studentId: 1 })
            .lean();

        res.json({
            message: "Students retrieved successfully",
            user: req.user.username,
            students
        });

    } catch (error) {
        console.error("Get students error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve students"
        });
    }
});

// ADD STUDENT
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

        const cleanName = name.trim();
        const cleanCourse = course.trim();

        // CHECK DUPLICATES
        const existingStudent = await Student.findOne({
            name: {
                $regex: `^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
                $options: "i"
            },
            course: {
                $regex: `^${cleanCourse.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
                $options: "i"
            }
        });

        if (existingStudent) {
            return res.status(409).json({
                message: "Student already exists!"
            });
        }

        // GET NEXT STUDENT ID SAFELY
        const lastStudent = await Student.findOne()
            .sort({ studentId: -1 })
            .select("studentId");

        const lastId = lastStudent?.studentId || 0;

        const counter = await Counter.findOneAndUpdate(
            { _id: "studentId" },
            { $max: { sequence: lastId } },
            { new: true, upsert: true }
        );

        const updatedCounter = await Counter.findOneAndUpdate(
            { _id: "studentId" },
            { $inc: { sequence: 1 } },
            { new: true }
        );

        const newStudent = new Student({
            studentId: updatedCounter.sequence,
            name: cleanName,
            course: cleanCourse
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
        console.error("Delete error:", error.message);

        res.status(500).json({
            message: "Failed to delete student"
        });
    }
});

// START SERVER
const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        if (!process.env.JWT_SECRET || !process.env.MONGO_URI) {
            throw new Error("Required environment variables are missing");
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
