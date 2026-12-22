
let students = [];

// Change dashboard page
function showPage(page) {

    document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
    });

    document.getElementById(page).classList.remove("hidden");

    document.querySelectorAll(".nav").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    const titles = {
        dashboard: "Dashboard",
        students: "Students",
        marks: "Marks Entry",
        results: "Results",
        merit: "Merit List"
    };

    document.getElementById("pageTitle").textContent = titles[page];

    if (page === "dashboard") loadDashboard();
    if (page === "students") renderStudents();
    if (page === "results") renderResults();
    if (page === "merit") renderMerit();
}

// Navigation
document.querySelectorAll(".nav").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

// Load dashboard statistics
async function loadDashboard() {

    try {
        const response = await fetch("/api/dashboard");
        const stats = await response.json();

        document.getElementById("totalStudents").textContent =
            stats.totalStudents;

        document.getElementById("averageMarks").textContent =
            stats.averageMarks;

        document.getElementById("passRate").textContent =
            stats.passRate + "%";

        updatePerformance();

    } catch (error) {
        console.error(error);
    }
}

// Get student data
async function loadStudents() {

    const response = await fetch("/api/students");

    if (!response.ok) {
        throw new Error("Unable to load students");
    }

    students = await response.json();
}

// Save new student
document.getElementById("studentForm").addEventListener(
    "submit", async function(event) {

    event.preventDefault();

    const data = {
        name: document.getElementById("name").value.trim(),
        rollno: document.getElementById("rollno").value.trim(),
        m1: Number(document.getElementById("m1").value),
        m2: Number(document.getElementById("m2").value),
        m3: Number(document.getElementById("m3").value)
    };

    try {
        const response = await fetch("/api/students", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) throw new Error(result.message);

        alert(result.message);

        this.reset();

        await loadStudents();
        loadDashboard();

        showPage("students");

    } catch (error) {
        alert(error.message);
    }
});

// Search and display students
async function renderStudents() {

    await loadStudents();

    const search = document.getElementById("search").value
        .toLowerCase();

    const filtered = students.filter(s =>
        s.name.toLowerCase().includes(search) ||
        s.rollno.toLowerCase().includes(search)
    );

    const table = document.getElementById("studentTable");

    table.innerHTML = "";

    filtered.forEach(s => {

        const row = document.createElement("tr");

        [s.name, s.rollno, s.total, s.grade].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const action = document.createElement("td");
        const button = document.createElement("button");

        button.textContent = "Delete";
        button.className = "delete-btn";

        button.onclick = () => deleteStudent(s.id);

        action.appendChild(button);
        row.appendChild(action);

        table.appendChild(row);
    });
}

// Delete student
async function deleteStudent(id) {

    if (!confirm("Delete this student?")) return;

    const response = await fetch("/api/students/" + id, {
        method: "DELETE"
    });

    if (response.ok) {
        await loadStudents();
        renderStudents();
        loadDashboard();
    }
}

// Display results
async function renderResults() {

    await loadStudents();

    const table = document.getElementById("resultTable");

    table.innerHTML = "";

    students.forEach(s => {

        const row = document.createElement("tr");

        [
            s.name, s.rollno, s.m1, s.m2, s.m3,
            s.total, s.average.toFixed(2), s.grade
        ].forEach(value => {

            const cell = document.createElement("td");
            cell.textContent = value;

            if (value === s.grade) cell.className = "grade";

            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}

// Display merit list
async function renderMerit() {

    await loadStudents();

    const sorted = students
        .filter(s => s.grade !== "FAIL")
        .sort((a, b) => b.total - a.total);

    const table = document.getElementById("meritTable");

    table.innerHTML = "";

    sorted.forEach((s, index) => {

        const row = document.createElement("tr");

        [index + 1, s.name, s.rollno,
         s.total, s.average.toFixed(2)].forEach(value => {

            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}

// Performance chart
async function updatePerformance() {

    await loadStudents();

    const counts = [
        students.filter(s => s.grade === "A+").length,
        students.filter(s => s.grade === "A").length,
        students.filter(s => ["B", "C"].includes(s.grade)).length,
        students.filter(s => s.grade === "D" || s.grade === "FAIL").length
    ];

    const total = students.length || 1;

    ["A", "B", "C", "D"].forEach((key, index) => {

        document.getElementById("count" + key).textContent =
            counts[index];

        document.getElementById("bar" + key).style.width =
            (counts[index] / total * 100) + "%";
    });
}

// Initial dashboard
loadDashboard();
