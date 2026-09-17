const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

require("dotenv").config();
const db = require('./db');


const app = express();
app.use(cors());
app.use(bodyParser.json());

db.query("SELECT 1")
    .then(() => console.log("✅ MySQL connected"))
    .catch(err => console.error("❌ MySQL failed:", err));

// ─── ROLE MIDDLEWARE ──────────────────────────────────────────────────────────
const checkRole = (roles) => (req, res, next) => {
    const roleId = parseInt(req.headers['role-id']);
    if (!roleId) return res.status(401).json({ message: 'Unauthorized: No role provided' });
    if (!roles.includes(roleId)) return res.status(403).json({ message: 'Forbidden: Insufficient permissions' });
    next();
};

// ─── AUTH ─────────────────────────────────────────────────────────────────────
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [rows] = await db.query(
            'SELECT u.*, r.role_name FROM users u JOIN roles r ON u.role_id = r.role_id WHERE u.username = ? AND u.password = ?',
            [username, password]
        );
        if (rows.length > 0) {
            res.json({ success: true, user: rows[0] });
        } else {
            res.json({ success: false, message: 'Invalid username or password' });
        }
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ success: false, message: 'Server error during login' });
    }
});

// ─── ANALYTICS (Admin) ────────────────────────────────────────────────────────
app.get('/api/analytics', checkRole([1]), async (req, res) => {
    try {
        const [[{ count: students }]] = await db.query('SELECT COUNT(*) as count FROM students');
        const [[{ count: teachers }]] = await db.query('SELECT COUNT(*) as count FROM teachers');
        const [[{ count: courses }]] = await db.query('SELECT COUNT(*) as count FROM courses');
        const [[{ count: enrollments }]] = await db.query('SELECT COUNT(*) as count FROM enrollments');
        const [[{ total }]] = await db.query("SELECT COALESCE(SUM(amount),0) as total FROM fees WHERE payment_status='Paid'");
        const [[{ avg }]] = await db.query('SELECT COALESCE(AVG(current_gpa),0) as avg FROM students');
        res.json({ students, teachers, courses, enrollments, revenue: total, avgGpa: parseFloat(avg).toFixed(2) });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message });
    }
});

// ─── CHART DATA ───────────────────────────────────────────────────────────────
app.get('/api/charts/departments', checkRole([1]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT d.dept_name, COUNT(s.student_id) as student_count
            FROM departments d
            LEFT JOIN students s ON d.dept_id = s.dept_id
            GROUP BY d.dept_id, d.dept_name
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── DEPARTMENTS ─────────────────────────────────────────────────────────────
app.get('/api/departments', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM departments ORDER BY dept_name');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.post('/api/departments', checkRole([1]), async (req, res) => {
    const { dept_name, dept_code, head_of_dept } = req.body;
    try {
        await db.query(
            'INSERT INTO departments (dept_name, dept_code, head_of_dept) VALUES (?, ?, ?)',
            [dept_name, dept_code, head_of_dept]
        );
        res.json({ success: true, message: 'Department added successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.put('/api/departments/:id', checkRole([1]), async (req, res) => {
    const { dept_name, dept_code, head_of_dept } = req.body;
    try {
        await db.query(
            'UPDATE departments SET dept_name=?, dept_code=?, head_of_dept=? WHERE dept_id=?',
            [dept_name, dept_code, head_of_dept, req.params.id]
        );
        res.json({ success: true, message: 'Department updated successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.delete('/api/departments/:id', checkRole([1]), async (req, res) => {
    try {
        const id = req.params.id;
        // 1. Check for dependencies first to give a nice error message
        const [[{ count: sCount }]] = await db.query('SELECT COUNT(*) as count FROM students WHERE dept_id=?', [id]);
        const [[{ count: tCount }]] = await db.query('SELECT COUNT(*) as count FROM teachers WHERE dept_id=?', [id]);
        const [[{ count: cCount }]] = await db.query('SELECT COUNT(*) as count FROM courses WHERE dept_id=?', [id]);

        if (sCount > 0 || tCount > 0 || cCount > 0) {
            let msg = 'Cannot delete department: It still has ';
            const parts = [];
            if (sCount > 0) parts.push(`${sCount} student(s)`);
            if (tCount > 0) parts.push(`${tCount} teacher(s)`);
            if (cCount > 0) parts.push(`${cCount} course(s)`);
            return res.status(400).json({ message: msg + parts.join(', ') + '. Please remove or reassign them first.' });
        }

        await db.query('DELETE FROM departments WHERE dept_id=?', [id]);
        res.json({ success: true, message: 'Department deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Database Error: ' + err.message });
    }
});

// ─── STUDENTS CRUD ────────────────────────────────────────────────────────────
app.get('/api/students', checkRole([1, 2]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT s.student_id, s.reg_no, s.full_name, s.dob, s.gender, s.current_gpa,
                   s.dept_id, s.user_id, d.dept_name, u.email, u.username
            FROM students s
            JOIN departments d ON s.dept_id = d.dept_id
            JOIN users u ON s.user_id = u.user_id
            ORDER BY s.full_name
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.post('/api/students', checkRole([1]), async (req, res) => {
    const { username, password, email, dept_id, reg_no, full_name, dob, gender } = req.body;
    if (!username || !password || !email || !dept_id || !reg_no || !full_name) {
        return res.status(400).json({ message: 'All fields are required' });
    }
    try {
        const [existing] = await db.query('SELECT user_id FROM users WHERE username = ? OR email = ?', [username, email]);
        if (existing.length > 0) return res.status(400).json({ message: 'Username or email already exists' });

        const [regCheck] = await db.query('SELECT student_id FROM students WHERE reg_no = ?', [reg_no]);
        if (regCheck.length > 0) return res.status(400).json({ message: 'Registration number already exists' });

        const [userResult] = await db.query(
            'INSERT INTO users (username, password, email, role_id) VALUES (?, ?, ?, 3)',
            [username, password, email]
        );
        await db.query(
            'INSERT INTO students (user_id, dept_id, reg_no, full_name, dob, gender) VALUES (?, ?, ?, ?, ?, ?)',
            [userResult.insertId, dept_id, reg_no, full_name, dob || null, gender || 'Male']
        );
        res.json({ success: true, message: 'Student registered successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.put('/api/students/:id', checkRole([1]), async (req, res) => {
    const { full_name, dept_id, current_gpa, dob, gender } = req.body;
    try {
        await db.query(
            'UPDATE students SET full_name=?, dept_id=?, current_gpa=?, dob=?, gender=? WHERE student_id=?',
            [full_name, dept_id, current_gpa || 0, dob || null, gender || 'Male', req.params.id]
        );
        res.json({ success: true, message: 'Student updated successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.delete('/api/students/:id', checkRole([1]), async (req, res) => {
    try {
        const [student] = await db.query('SELECT user_id FROM students WHERE student_id=?', [req.params.id]);
        if (!student.length) return res.status(404).json({ message: 'Student not found' });
        await db.query('DELETE FROM users WHERE user_id=?', [student[0].user_id]);
        res.json({ success: true, message: 'Student deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── TEACHERS CRUD ────────────────────────────────────────────────────────────
app.get('/api/teachers', checkRole([1]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT t.teacher_id, t.full_name, t.designation, t.salary, t.dept_id, t.user_id,
                   d.dept_name, u.email, u.username
            FROM teachers t
            JOIN departments d ON t.dept_id = d.dept_id
            JOIN users u ON t.user_id = u.user_id
            ORDER BY t.full_name
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.post('/api/teachers', checkRole([1]), async (req, res) => {
    const { username, password, email, dept_id, full_name, designation, salary } = req.body;
    if (!username || !password || !email || !full_name) {
        return res.status(400).json({ message: 'All fields are required' });
    }
    try {
        const [existing] = await db.query('SELECT user_id FROM users WHERE username=? OR email=?', [username, email]);
        if (existing.length > 0) return res.status(400).json({ message: 'Username or email already exists' });

        const [userResult] = await db.query(
            'INSERT INTO users (username, password, email, role_id) VALUES (?, ?, ?, 2)',
            [username, password, email]
        );
        await db.query(
            'INSERT INTO teachers (user_id, dept_id, full_name, designation, salary) VALUES (?, ?, ?, ?, ?)',
            [userResult.insertId, dept_id, full_name, designation || 'Lecturer', salary || 0]
        );
        res.json({ success: true, message: 'Teacher added successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.put('/api/teachers/:id', checkRole([1]), async (req, res) => {
    const { full_name, designation, salary, dept_id } = req.body;
    try {
        await db.query(
            'UPDATE teachers SET full_name=?, designation=?, salary=?, dept_id=? WHERE teacher_id=?',
            [full_name, designation, salary, dept_id, req.params.id]
        );
        res.json({ success: true, message: 'Teacher updated successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.delete('/api/teachers/:id', checkRole([1]), async (req, res) => {
    try {
        const [teacher] = await db.query('SELECT user_id FROM teachers WHERE teacher_id=?', [req.params.id]);
        if (!teacher.length) return res.status(404).json({ message: 'Teacher not found' });
        await db.query('DELETE FROM users WHERE user_id=?', [teacher[0].user_id]);
        res.json({ success: true, message: 'Teacher deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── COURSES CRUD ─────────────────────────────────────────────────────────────
app.get('/api/courses', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT c.course_id, c.course_code, c.course_name, c.credit_hours, c.dept_id, d.dept_name
            FROM courses c
            JOIN departments d ON c.dept_id = d.dept_id
            ORDER BY c.course_name
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Teacher's specific courses
app.get('/api/teacher/my-courses/:userId', checkRole([2]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT DISTINCT c.course_id, c.course_code, c.course_name, c.credit_hours, d.dept_name
            FROM courses c
            JOIN enrollments e ON c.course_id = e.course_id
            JOIN teachers t ON e.teacher_id = t.teacher_id
            JOIN departments d ON c.dept_id = d.dept_id
            WHERE t.user_id = ?
            ORDER BY c.course_name
        `, [req.params.userId]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.post('/api/courses', checkRole([1]), async (req, res) => {
    const { course_code, course_name, credit_hours, dept_id } = req.body;
    if (!course_code || !course_name || !dept_id) return res.status(400).json({ message: 'All fields required' });
    try {
        const [exists] = await db.query('SELECT course_id FROM courses WHERE course_code=?', [course_code]);
        if (exists.length > 0) return res.status(400).json({ message: 'Course code already exists' });
        await db.query(
            'INSERT INTO courses (course_code, course_name, credit_hours, dept_id) VALUES (?, ?, ?, ?)',
            [course_code, course_name, credit_hours || 3, dept_id]
        );
        res.json({ success: true, message: 'Course added successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.put('/api/courses/:id', checkRole([1, 2]), async (req, res) => {
    const { course_name, credit_hours, dept_id } = req.body;
    try {
        await db.query(
            'UPDATE courses SET course_name=?, credit_hours=?, dept_id=? WHERE course_id=?',
            [course_name, credit_hours, dept_id, req.params.id]
        );
        res.json({ success: true, message: 'Course updated successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.delete('/api/courses/:id', checkRole([1]), async (req, res) => {
    try {
        await db.query('DELETE FROM courses WHERE course_id=?', [req.params.id]);
        res.json({ success: true, message: 'Course deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── ENROLLMENTS ──────────────────────────────────────────────────────────────
app.get('/api/enrollments', checkRole([1, 2]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT e.enrollment_id, e.enrollment_date,
                   s.student_id, s.full_name as student_name, s.reg_no,
                   c.course_id, c.course_name, c.course_code,
                   t.teacher_id, t.full_name as teacher_name
            FROM enrollments e
            JOIN students s ON e.student_id = s.student_id
            JOIN courses c ON e.course_id = c.course_id
            JOIN teachers t ON e.teacher_id = t.teacher_id
            ORDER BY e.enrollment_date DESC
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.post('/api/enrollments', checkRole([1]), async (req, res) => {
    const { student_id, course_id, teacher_id } = req.body;
    try {
        const [dup] = await db.query('SELECT enrollment_id FROM enrollments WHERE student_id=? AND course_id=?', [student_id, course_id]);
        if (dup.length > 0) return res.status(400).json({ message: 'Student is already enrolled in this course' });
        await db.query('INSERT INTO enrollments (student_id, course_id, teacher_id) VALUES (?, ?, ?)', [student_id, course_id, teacher_id]);
        res.json({ success: true, message: 'Student enrolled successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.delete('/api/enrollments/:id', checkRole([1]), async (req, res) => {
    try {
        await db.query('DELETE FROM enrollments WHERE enrollment_id=?', [req.params.id]);
        res.json({ success: true, message: 'Enrollment removed successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── ATTENDANCE ───────────────────────────────────────────────────────────────
app.get('/api/attendance', checkRole([1, 2]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT a.attendance_id, a.attendance_date, a.status,
                   s.full_name as student_name, s.reg_no,
                   c.course_name
            FROM attendance a
            JOIN enrollments e ON a.enrollment_id = e.enrollment_id
            JOIN students s ON e.student_id = s.student_id
            JOIN courses c ON e.course_id = c.course_id
            ORDER BY a.attendance_date DESC
            LIMIT 100
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.post('/api/attendance', checkRole([2]), async (req, res) => {
    const { enrollment_id, attendance_date, status } = req.body;
    if (!enrollment_id || !attendance_date || !status) return res.status(400).json({ message: 'All fields required' });
    try {
        await db.query(
            'INSERT INTO attendance (enrollment_id, attendance_date, status) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE status=VALUES(status)',
            [enrollment_id, attendance_date, status]
        );
        res.json({ success: true, message: `Attendance marked as ${status}` });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Student attendance view
app.get('/api/student/my-attendance/:userId', checkRole([3]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT a.attendance_id, a.attendance_date, a.status, c.course_name
            FROM attendance a
            JOIN enrollments e ON a.enrollment_id = e.enrollment_id
            JOIN students s ON e.student_id = s.student_id
            JOIN courses c ON e.course_id = c.course_id
            WHERE s.user_id = ?
            ORDER BY a.attendance_date DESC
        `, [req.params.userId]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── RESULTS ─────────────────────────────────────────────────────────────────
app.get('/api/results', checkRole([1, 2]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT r.result_id, r.marks_obtained, r.grade, r.gp,
                   s.full_name as student_name, s.reg_no,
                   c.course_name, e.enrollment_id
            FROM results r
            JOIN enrollments e ON r.enrollment_id = e.enrollment_id
            JOIN students s ON e.student_id = s.student_id
            JOIN courses c ON e.course_id = c.course_id
            ORDER BY s.full_name
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.post('/api/results', checkRole([2]), async (req, res) => {
    const { enrollment_id, marks_obtained } = req.body;
    if (!enrollment_id || marks_obtained === undefined || marks_obtained === '') {
        return res.status(400).json({ message: 'Enrollment and marks are required' });
    }
    const marks = parseFloat(marks_obtained);
    if (marks < 0 || marks > 100) return res.status(400).json({ message: 'Marks must be between 0 and 100' });
    try {
        await db.query(
            'INSERT INTO results (enrollment_id, marks_obtained) VALUES (?, ?) ON DUPLICATE KEY UPDATE marks_obtained=VALUES(marks_obtained)',
            [enrollment_id, marks]
        );
        // Update student GPA
        await db.query(`
            UPDATE students s
            SET current_gpa = (
                SELECT COALESCE(AVG(r.gp), 0)
                FROM results r
                JOIN enrollments e ON r.enrollment_id = e.enrollment_id
                WHERE e.student_id = s.student_id
            )
            WHERE s.student_id = (
                SELECT student_id FROM enrollments WHERE enrollment_id = ?
            )
        `, [enrollment_id]);
        res.json({ success: true, message: 'Result saved and GPA updated' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Student results view (using SQL JOIN)
app.get('/api/student/my-results/:userId', checkRole([3]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT c.course_name, c.course_code, c.credit_hours,
                   r.marks_obtained, r.grade, r.gp, e.enrollment_id
            FROM students s
            JOIN enrollments e ON s.student_id = e.student_id
            JOIN courses c ON e.course_id = c.course_id
            LEFT JOIN results r ON e.enrollment_id = r.enrollment_id
            WHERE s.user_id = ?
            ORDER BY c.course_name
        `, [req.params.userId]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── FEES ─────────────────────────────────────────────────────────────────────
app.get('/api/fees', checkRole([1]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT f.fee_id, f.amount, f.due_date, f.payment_status,
                   s.full_name as student_name, s.reg_no, s.student_id
            FROM fees f
            JOIN students s ON f.student_id = s.student_id
            ORDER BY f.due_date DESC
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.post('/api/fees', checkRole([1]), async (req, res) => {
    const { student_id, amount, due_date, payment_status } = req.body;
    if (!student_id || !amount || !due_date) return res.status(400).json({ message: 'Student, amount and due date are required' });
    try {
        await db.query(
            "INSERT INTO fees (student_id, amount, due_date, payment_status) VALUES (?, ?, ?, ?)",
            [student_id, amount, due_date, payment_status || 'Pending']
        );
        res.json({ success: true, message: 'Fee record created' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.put('/api/fees/:id', checkRole([1]), async (req, res) => {
    const { payment_status, amount, due_date } = req.body;
    try {
        await db.query(
            "UPDATE fees SET payment_status=?, amount=COALESCE(?,amount), due_date=COALESCE(?,due_date) WHERE fee_id=?",
            [payment_status || 'Paid', amount || null, due_date || null, req.params.id]
        );
        res.json({ success: true, message: 'Fee record updated' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.delete('/api/fees/:id', checkRole([1]), async (req, res) => {
    try {
        await db.query('DELETE FROM fees WHERE fee_id=?', [req.params.id]);
        res.json({ success: true, message: 'Fee record deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.get('/api/student/my-fees/:userId', checkRole([3]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT f.fee_id, f.amount, f.due_date, f.payment_status
            FROM fees f
            JOIN students s ON f.student_id = s.student_id
            WHERE s.user_id = ?
            ORDER BY f.due_date DESC
        `, [req.params.userId]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── REPORTS (SQL VIEW + SUBQUERIES) ─────────────────────────────────────────
app.get('/api/reports/results-view', checkRole([1]), async (req, res) => {
    try {
        // Uses the student_result_view (SQL VIEW demonstration)
        const [rows] = await db.query('SELECT * FROM student_result_view ORDER BY full_name');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.get('/api/reports/top-students', checkRole([1]), async (req, res) => {
    try {
        // SQL SUBQUERY demonstration
        const [rows] = await db.query(`
            SELECT s.reg_no, s.full_name, s.current_gpa, d.dept_name
            FROM students s
            JOIN departments d ON s.dept_id = d.dept_id
            WHERE s.current_gpa > (SELECT AVG(current_gpa) FROM students WHERE current_gpa > 0)
            ORDER BY s.current_gpa DESC
            LIMIT 10
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.get('/api/reports/attendance-summary', checkRole([1, 2]), async (req, res) => {
    try {
        // GROUP BY + AGGREGATE FUNCTIONS
        const [rows] = await db.query(`
            SELECT s.full_name, s.reg_no, c.course_name,
                   COUNT(a.attendance_id) as total_classes,
                   SUM(CASE WHEN a.status='Present' THEN 1 ELSE 0 END) as present_count,
                   ROUND((SUM(CASE WHEN a.status='Present' THEN 1 ELSE 0 END) / COUNT(a.attendance_id)) * 100, 1) as percentage
            FROM students s
            JOIN enrollments e ON s.student_id = e.student_id
            JOIN courses c ON e.course_id = c.course_id
            JOIN attendance a ON e.enrollment_id = a.enrollment_id
            GROUP BY s.student_id, c.course_id
            ORDER BY s.full_name
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── TEACHER STATS ────────────────────────────────────────────────────────────
app.get('/api/teacher/stats/:userId', checkRole([2]), async (req, res) => {
    try {
        const [[{ courses }]] = await db.query(`
            SELECT COUNT(DISTINCT e.course_id) as courses
            FROM enrollments e
            JOIN teachers t ON e.teacher_id = t.teacher_id
            WHERE t.user_id = ?
        `, [req.params.userId]);
        const [[{ students }]] = await db.query(`
            SELECT COUNT(DISTINCT e.student_id) as students
            FROM enrollments e
            JOIN teachers t ON e.teacher_id = t.teacher_id
            WHERE t.user_id = ?
        `, [req.params.userId]);
        const [[{ pending }]] = await db.query(`
            SELECT COUNT(*) as pending
            FROM enrollments e
            JOIN teachers t ON e.teacher_id = t.teacher_id
            LEFT JOIN results r ON e.enrollment_id = r.enrollment_id
            WHERE t.user_id = ? AND r.result_id IS NULL
        `, [req.params.userId]);
        res.json({ courses, students, pending });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── TEACHER PROFILE ──────────────────────────────────────────────────────────
app.get('/api/teacher/profile/:userId', checkRole([2]), async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT t.* FROM teachers t WHERE t.user_id = ?',
            [req.params.userId]
        );
        res.json(rows[0] || {});
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── TEACHER'S OWN ENROLLMENTS (filtered) ─────────────────────────────────────
app.get('/api/teacher/my-enrollments/:userId', checkRole([2]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT e.enrollment_id, e.enrollment_date,
                   s.student_id, s.full_name as student_name, s.reg_no,
                   c.course_id, c.course_name, c.course_code,
                   t.teacher_id, t.full_name as teacher_name
            FROM enrollments e
            JOIN students s ON e.student_id = s.student_id
            JOIN courses c ON e.course_id = c.course_id
            JOIN teachers t ON e.teacher_id = t.teacher_id
            WHERE t.user_id = ?
            ORDER BY c.course_name, s.full_name
        `, [req.params.userId]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── TEACHER'S OWN RESULTS ────────────────────────────────────────────────────
app.get('/api/teacher/my-results/:userId', checkRole([2]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT r.result_id, r.marks_obtained, r.grade, r.gp,
                   s.full_name as student_name, s.reg_no,
                   c.course_name, c.course_code, e.enrollment_id
            FROM results r
            JOIN enrollments e ON r.enrollment_id = e.enrollment_id
            JOIN students s ON e.student_id = s.student_id
            JOIN courses c ON e.course_id = c.course_id
            JOIN teachers t ON e.teacher_id = t.teacher_id
            WHERE t.user_id = ?
            ORDER BY c.course_name, s.full_name
        `, [req.params.userId]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── UPDATE RESULT ────────────────────────────────────────────────────────────
app.put('/api/results/:id', checkRole([2]), async (req, res) => {
    const { marks_obtained, enrollment_id } = req.body;
    const marks = parseFloat(marks_obtained);
    if (isNaN(marks) || marks < 0 || marks > 100)
        return res.status(400).json({ message: 'Marks must be between 0 and 100' });
    try {
        await db.query('UPDATE results SET marks_obtained=? WHERE result_id=?', [marks, req.params.id]);
        // Recalculate student GPA
        await db.query(`
            UPDATE students s
            SET current_gpa = (
                SELECT COALESCE(AVG(r.gp), 0)
                FROM results r
                JOIN enrollments e ON r.enrollment_id = e.enrollment_id
                WHERE e.student_id = s.student_id
            )
            WHERE s.student_id = (
                SELECT student_id FROM enrollments WHERE enrollment_id = ?
            )
        `, [enrollment_id]);
        res.json({ success: true, message: 'Result updated and GPA recalculated' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── DELETE RESULT ────────────────────────────────────────────────────────────
app.delete('/api/results/:id', checkRole([2]), async (req, res) => {
    try {
        const [result] = await db.query(
            'SELECT e.student_id FROM results r JOIN enrollments e ON r.enrollment_id=e.enrollment_id WHERE r.result_id=?',
            [req.params.id]
        );
        await db.query('DELETE FROM results WHERE result_id=?', [req.params.id]);
        if (result.length > 0) {
            await db.query(`
                UPDATE students SET current_gpa = (
                    SELECT COALESCE(AVG(r.gp), 0)
                    FROM results r
                    JOIN enrollments e ON r.enrollment_id = e.enrollment_id
                    WHERE e.student_id = ?
                ) WHERE student_id = ?
            `, [result[0].student_id, result[0].student_id]);
        }
        res.json({ success: true, message: 'Result deleted and GPA recalculated' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── TEACHER'S OWN ATTENDANCE RECORDS ─────────────────────────────────────────
app.get('/api/teacher/my-attendance-records/:userId', checkRole([2]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT a.attendance_id, a.attendance_date, a.status,
                   s.full_name as student_name, s.reg_no,
                   c.course_name, c.course_code
            FROM attendance a
            JOIN enrollments e ON a.enrollment_id = e.enrollment_id
            JOIN students s ON e.student_id = s.student_id
            JOIN courses c ON e.course_id = c.course_id
            JOIN teachers t ON e.teacher_id = t.teacher_id
            WHERE t.user_id = ?
            ORDER BY a.attendance_date DESC, c.course_name
            LIMIT 200
        `, [req.params.userId]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── STUDENT PROFILE ─────────────────────────────────────────────────────────
app.get('/api/student/profile/:userId', checkRole([3]), async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT s.*, d.dept_name, u.email, u.username
            FROM students s
            JOIN departments d ON s.dept_id = d.dept_id
            JOIN users u ON s.user_id = u.user_id
            WHERE s.user_id = ?
        `, [req.params.userId]);
        res.json(rows[0] || {});
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`✅ EduCore Backend running on port ${PORT}`);
});
