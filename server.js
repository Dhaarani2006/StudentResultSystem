
const express = require("express");
const Database = require("better-sqlite3");

const app = express();
const db = new Database("students.db");

app.use(express.json());
app.use(express.static("public"));

db.exec(`
CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    rollno TEXT NOT NULL UNIQUE,
    m1 INTEGER NOT NULL,
    m2 INTEGER NOT NULL,
    m3 INTEGER NOT NULL,
    total INTEGER NOT NULL,
    average REAL NOT NULL,
    grade TEXT NOT NULL
)
`);

function getGrade(a, b, c) {
    const avg = (a + b + c) / 3;

    if (a < 35 || b < 35 || c < 35) return "FAIL";
    if (avg >= 90) return "A+";
    if (avg >= 75) return "A";
    if (avg >= 60) return "B";
    if (avg >= 50) return "C";
    return "D";
}

// Dashboard statistics
app.get("/api/dashboard", (req, res) => {
    const stats = db.prepare(`
        SELECT
        COUNT(*) AS totalStudents,
        AVG(average) AS averageMarks,
        SUM(CASE WHEN grade != 'FAIL' THEN 1 ELSE 0 END) AS passed
        FROM students
    `).get();

    const passRate = stats.totalStudents
        ? (stats.passed / stats.totalStudents) * 100
        : 0;

    res.json({
        totalStudents: stats.totalStudents,
        averageMarks: Number(stats.averageMarks || 0).toFixed(2),
        passRate: passRate.toFixed(1)
    });
});

// View all students
app.get("/api/students", (req, res) => {
    const students = db.prepare(
        "SELECT * FROM students ORDER BY id DESC"
    ).all();

    res.json(students);
});

// Add student and marks
app.post("/api/students", (req, res) => {
    const { name, rollno, m1, m2, m3 } = req.body;

    if (typeof name !== "string" || !name.trim() ||
        typeof rollno !== "string" || !rollno.trim()) {
        return res.status(400).json({
            message: "Enter student name and roll number."
        });
    }

    const marks = [m1, m2, m3];

    if (marks.some(m =>
        !Number.isInteger(m) || m < 0 || m > 100
    )) {
        return res.status(400).json({
            message: "Marks must be between 0 and 100."
        });
    }

    const [a, b, c] = marks;
    const total = a + b + c;
    const average = total / 3;
    const grade = getGrade(a, b, c);

    try {
        db.prepare(`
        INSERT INTO students
        (name, rollno, m1, m2, m3, total, average, grade)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            name.trim(), rollno.trim(),
            a, b, c, total, average, grade
        );

        res.json({ message: "Student added successfully!" });

    } catch (error) {
        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                message: "Roll number already exists."
            });
        }

        res.status(500).json({
            message: "Database error."
        });
    }
});

// Delete student
app.delete("/api/students/:id", (req, res) => {
    const result = db.prepare(
        "DELETE FROM students WHERE id = ?"
    ).run(Number(req.params.id));

    res.json({
        message: result.changes
            ? "Student deleted successfully."
            : "Student not found."
    });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`EduResult running on port ${PORT}`);
});
