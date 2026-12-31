
const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
    studentId: {
        type: Number,
        required: true,
        unique: true
    },

    name: {
        type: String,
        required: true,
        trim: true
    },

    course: {
        type: String,
        required: true,
        trim: true
    }
});

module.exports = mongoose.model("Student", studentSchema);

