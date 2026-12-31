
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const API = "https://student-management-backend-rpax.onrender.com/api";

function App() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(localStorage.getItem("token") || "");

  const [students, setStudents] = useState([]);
  const [name, setName] = useState("");
  const [course, setCourse] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  const showMessage = (text, type) => {
    setMessage(text);
    setMessageType(type);
  };

  // LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await axios.post(`${API}/login`, {
        username,
        password
      });

      const jwt = response.data.token;

      localStorage.setItem("token", jwt);
      setToken(jwt);

      showMessage("Login successful!", "success");
      await fetchStudents(jwt);

    } catch (error) {
      showMessage(
        error.response?.data?.message || "Login failed",
        "error"
      );
    }
  };

  // GET STUDENTS
  const fetchStudents = async (jwt = token) => {
    try {
      const response = await axios.get(`${API}/students`, {
        headers: {
          Authorization: `Bearer ${jwt}`
        }
      });

      const studentData = response.data.students;

      if (!Array.isArray(studentData)) {
        throw new Error("Invalid student data received from server");
      }

      setStudents(studentData);

    } catch (error) {
      showMessage(
        error.response?.data?.message || error.message || "Unable to fetch students",
        "error"
      );
    }
  };

  // LOAD STUDENTS
  useEffect(() => {
    if (token) {
      fetchStudents(token);
    }
  }, []);

  // ADD STUDENT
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

      await fetchStudents();

      showMessage(
        response.data.message || "Student added successfully!",
        "success"
      );

    } catch (error) {
      if (error.response?.status === 409) {
        showMessage("Student already exists!", "error");
      } else {
        showMessage(
          error.response?.data?.message || "Unable to add student",
          "error"
        );
      }
    }
  };

  // DELETE STUDENT
  const deleteStudent = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student?")) {
      return;
    }

    try {
      await axios.delete(`${API}/students/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      await fetchStudents();
      showMessage("Student deleted successfully!", "success");

    } catch (error) {
      showMessage(
        error.response?.data?.message || "Delete failed",
        "error"
      );
    }
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("token");
    setToken("");
    setStudents([]);
    setUsername("");
    setPassword("");
    showMessage("Logged out successfully!", "success");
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
        <div className="dashboard">

          <h2>Student Dashboard</h2>
          <p>JWT Authentication Successful!</p>

          <button onClick={logout}>Logout</button>

          <button onClick={() => fetchStudents()}>
            Refresh Students
          </button>

          <form onSubmit={addStudent} className="add-form">
            <h3>Add New Student</h3>

            <input
              type="text"
              placeholder="Student Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <input
              type="text"
              placeholder="Course"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              required
            />

            <button type="submit">Add Student</button>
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
              {students.length > 0 ? (
                students.map((student) => (
                  <tr key={student._id}>
                    <td>
                      {student.studentId ?? "Not assigned"}
                    </td>
                    <td>{student.name}</td>
                    <td>{student.course}</td>
                    <td>
                      <button
                        onClick={() => deleteStudent(student._id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4">No students found</td>
                </tr>
              )}
            </tbody>
          </table>

        </div>
      )}
    </div>
  );
}

export default App;
