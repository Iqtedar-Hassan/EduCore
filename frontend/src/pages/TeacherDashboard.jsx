import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const TeacherDashboard = () => {
    const [stats, setStats] = useState({ courses: 0, students: 0, pending: 0 });
    const [myEnrollments, setMyEnrollments] = useState([]);
    const [loading, setLoading] = useState(true);

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const config = { headers: { 'role-id': user.role_id } };

    useEffect(() => {
        Promise.all([
            axios.get(`http://localhost:5000/api/teacher/stats/${user.user_id}`, config),
            axios.get(`http://localhost:5000/api/teacher/my-enrollments/${user.user_id}`, config)
        ]).then(([statsRes, enrollRes]) => {
            setStats(statsRes.data);
            setMyEnrollments(enrollRes.data);
            setLoading(false);
        }).catch(err => {
            console.error(err);
            setLoading(false);
        });
    }, []);

    // Group enrollments by course for display
    const courseGroups = myEnrollments.reduce((acc, e) => {
        const key = e.course_name;
        if (!acc[key]) acc[key] = { course_name: e.course_name, course_code: e.course_code, students: [] };
        acc[key].students.push(e);
        return acc;
    }, {});

    return (
        <div>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="fw-bold m-0">Teacher Portal</h2>
                    <p className="text-muted small mb-0">Welcome, {user.username} — Showing your assigned courses only</p>
                </div>
            </div>

            {/* Stats */}
            <div className="row g-4 mb-4">
                <div className="col-md-4">
                    <div className="glass-card stat-card border-start border-4 border-primary">
                        <div>
                            <div className="text-muted small fw-bold">MY COURSES</div>
                            <h3 className="fw-bold mb-0">{loading ? '...' : stats.courses}</h3>
                        </div>
                        <div className="stat-icon bg-primary-soft text-primary"><i className="fas fa-book-open"></i></div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="glass-card stat-card border-start border-4 border-info">
                        <div>
                            <div className="text-muted small fw-bold">MY STUDENTS</div>
                            <h3 className="fw-bold mb-0">{loading ? '...' : stats.students}</h3>
                        </div>
                        <div className="stat-icon bg-info-soft text-info"><i className="fas fa-users"></i></div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="glass-card stat-card border-start border-4 border-warning">
                        <div>
                            <div className="text-muted small fw-bold">PENDING GRADING</div>
                            <h3 className="fw-bold mb-0">{loading ? '...' : stats.pending}</h3>
                        </div>
                        <div className="stat-icon bg-warning-soft text-warning"><i className="fas fa-pen-nib"></i></div>
                    </div>
                </div>
            </div>

            <div className="row g-4">
                {/* My Students — grouped by course */}
                <div className="col-md-8">
                    <div className="glass-card h-100">
                        <h5 className="fw-bold mb-3">
                            <i className="fas fa-users me-2 text-primary"></i>
                            My Students (by Course)
                        </h5>
                        {Object.keys(courseGroups).length === 0 && !loading && (
                            <p className="text-muted text-center py-3">
                                No students assigned to your courses yet.<br/>
                                <small>Ask admin to enroll students in your courses.</small>
                            </p>
                        )}
                        {Object.values(courseGroups).map((group, i) => (
                            <div key={i} className="mb-4">
                                <div className="d-flex align-items-center gap-2 mb-2">
                                    <span className="badge bg-primary">{group.course_code}</span>
                                    <strong>{group.course_name}</strong>
                                    <span className="badge bg-light text-dark border ms-auto">{group.students.length} students</span>
                                </div>
                                <div className="table-responsive">
                                    <table className="table table-sm align-middle mb-0">
                                        <thead className="table-light">
                                            <tr><th>Name</th><th>Reg #</th></tr>
                                        </thead>
                                        <tbody>
                                            {group.students.map((s, j) => (
                                                <tr key={j}>
                                                    <td className="fw-bold">{s.student_name}</td>
                                                    <td className="small text-muted">{s.reg_no}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Actions */}
                <div className="col-md-4">
                    <div className="glass-card h-100">
                        <h5 className="fw-bold mb-3"><i className="fas fa-bolt me-2 text-warning"></i>Quick Actions</h5>
                        <div className="d-grid gap-3">
                            <Link to="/attendance" className="btn btn-outline-primary text-start p-3 border-2 rounded-3">
                                <i className="fas fa-clipboard-check me-3"></i> Mark Attendance
                            </Link>
                            <Link to="/results" className="btn btn-outline-success text-start p-3 border-2 rounded-3">
                                <i className="fas fa-poll-h me-3"></i> Manage Results
                            </Link>
                            <Link to="/courses" className="btn btn-outline-info text-start p-3 border-2 rounded-3">
                                <i className="fas fa-book me-3"></i> View Courses
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TeacherDashboard;
