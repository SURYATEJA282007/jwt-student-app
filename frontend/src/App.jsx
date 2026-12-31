import React, { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const API = "https://student-management-backend-rpax.onrender.com/api";

function App() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [token, setToken] = useState(
    localStorage.getItem("token") || ""
  );

  const [students, setStudents] = useState([]);
  const [name, setName] = useState("");
  const [course, setCourse] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  // Notification
  const showMessage = (text, type) => {
    setMessage(text);
    setMessageType(type);
  };

  // Login
  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await axios.post(
        `${API}/login`,
        { username, password }
      );

      const receivedToken = response.data.token;

      localStorage.setItem("token", receivedToken);
      setToken(receivedToken);

      showMessage("Login successful!", "success");

      await fetchStudents(receivedToken);
    } catch (error) {
      showMessage(
        error.response?.data?.message || "Login failed",
        "error"
      );
    }
  };

  // Get students
  const fetchStudents = async (jwtToken = token) => {
    try {
      const response = await axios.get(
        `${API}/students`,
        {
          headers: {
            Authorization: `Bearer ${jwtToken}`
          }
        }
      );

      setStudents(response.data.students);
    } catch (error) {
      showMessage(
        error.response?.data?.message ||
        "Unable to fetch students",
        "error"
      );
    }
  };

  // Automatically load students after login
  useEffect(() => {
    if (token) {
      fetchStudents(token);
    }
  }, []);

  // Add student
  const addStudent = async (e) => {
    e.preventDefault();

    try {
      const response = await axios.post(
        `${API}/students`,
        {
          name: name.trim(),
          course: course.trim()
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setName("");
      setCourse("");

      showMessage(
        response.data.message || "Student added successfully!",
        "success"
      );

      await fetchStudents();

    } catch (error) {
      if (error.response?.status === 409) {
        showMessage(
          "⚠️ Student already exists! Duplicate record not allowed.",
          "error"
        );
      } else {
        showMessage(
          error.response?.data?.message || "Unable to add student",
          "error"
        );
      }
    }
  };

  // Delete student
  const deleteStudent = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student?")) {
      return;
    }

    try {
      await axios.delete(
        `${API}/students/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      await fetchStudents();

      showMessage("Student deleted successfully!", "success");

    } catch (error) {
      showMessage(
        error.response?.data?.message || "Delete failed",
        "error"
      );
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    setToken("");
    setStudents([]);
    setUsername("");
    setPassword("");

    showMessage("Logged out successfully", "success");
  };

  return (
    <div className="container">

      <h1>Secure Student Management</h1>

      {message && (
        <div className={`notification ${messageType}`}>
          {message}
        </div>
      )}

      {!token ? (
        <form onSubmit={handleLogin} className="login">

          <h2>User Login</h2>

          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit">Login</button>

        </form>
      ) : (
        <div>

          <h2>Student Dashboard</h2>

          <p>JWT Authentication Successful!</p>

          <button onClick={logout}>
            Logout
          </button>

          <button onClick={() => fetchStudents()}>
            Get Students
          </button>

          <form onSubmit={addStudent} className="add-form">

            <h3>Add New Student</h3>

            <input
              placeholder="Student Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <input
              placeholder="Course"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              required
            />

            <button type="submit">
              Add Student
            </button>

          </form>

          <h3>Student List</h3>

          <table>
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Name</th>
                <th>Course</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {students.map((student, index) => (
                <tr key={student._id || student.id}>
                  <td>{student.studentId ?? "Not assigned"}</td>
                  <td>{student.name}</td>
                  <td>{student.course}</td>
                  <td>
                    <button
                      onClick={() =>
                        deleteStudent(student._id || student.id)
                      }
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

        </div>
      )}

    </div>
  );
}

export default App;