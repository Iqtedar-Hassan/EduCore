import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Attendance = () => {
    const [myEnrollments, setMyEnrollments] = useState([]);
    const [attendanceRecords, setAttendanceRecords] = useState([]);
    const [studentAttendance, setStudentAttendance] = useState([]);
    const [alert, setAlert] = useState({ show: false, msg: '', type: 'success' });
    const [formData, setFormData] = useState({
        enrollment_id: '',
        attendance_date: new Date().toISOString().split('T')[0],
        status: 'Present'
    });

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const config = { headers: { 'role-id': user.role_id } };
    const isTeacher = parseInt(user.role_id) === 2;
    const isStudent = parseInt(user.role_id) === 3;

    useEffect(() => {
        if (isTeacher) fetchTeacherData();
        if (isStudent) {
            axios.get(`http://localhost:5000/api/student/my-attendance/${user.user_id}`, config)
                .then(r => setStudentAttendance(r.data))
                .catch(() => showAlert('Failed to load attendance', 'danger'));
        }
    }, []);

    const fetchTeacherData = () => {
        Promise.all([
            axios.get(`http://localhost:5000/api/teacher/my-enrollments/${user.user_id}`, config),
            axios.get(`http://localhost:5000/api/teacher/my-attendance-records/${user.user_id}`, config)
        ]).then(([enrollRes, attRes]) => {
            setMyEnrollments(enrollRes.data);
            setAttendanceRecords(attRes.data);
        }).catch(console.error);
    };

    const showAlert = (msg, type = 'success') => {
        setAlert({ show: true, msg, type });
        setTimeout(() => setAlert({ show: false, msg: '', type: 'success' }), 4000);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.enrollment_id) return showAlert('Please select a student/course', 'warning');
        try {
            await axios.post('http://localhost:5000/api/attendance', formData, config);
            showAlert(`Attendance marked as "${formData.status}" — record saved.`);
            // Refresh attendance records
            const res = await axios.get(`http://localhost:5000/api/teacher/my-attendance-records/${user.user_id}`, config);
            setAttendanceRecords(res.data);
        } catch (err) {
            showAlert(err.response?.data?.message || 'Failed to mark attendance', 'danger');
        }
    };

    // Student stats
    const presentCount = studentAttendance.filter(a => a.status === 'Present').length;
    const absentCount  = studentAttendance.filter(a => a.status === 'Absent').length;
    const lateCount    = studentAttendance.filter(a => a.status === 'Late').length;
    const pct = studentAttendance.length > 0 ? Math.round((presentCount / studentAttendance.length) * 100) : 0;

    const statusBadge = (s) => {
        if (s === 'Present') return 'bg-success';
        if (s === 'Late')    return 'bg-warning text-dark';
        return 'bg-danger';
    };

    return (
        <div>
            {alert.show && (
                <div className={`alert alert-${alert.type} mb-3 d-flex align-items-center`}>
                    <i className={`fas fa-${alert.type === 'success' ? 'check-circle' : 'exclamation-circle'} me-2`}></i>
                    {alert.msg}
                </div>
            )}

            {/* ── TEACHER VIEW ── */}
            {isTeacher && (
                <>
                    {/* Mark Attendance Form */}
                    <div className="glass-card mb-4">
                        <h4 className="fw-bold mb-4">
                            <i className="fas fa-clipboard-check me-2 text-primary"></i>Mark Attendance
                        </h4>
                        <form onSubmit={handleSubmit}>
                            <div className="row g-3 align-items-end">
                                <div className="col-md-5">
                                    <label className="form-label fw-bold small">Student — Course (your students only) *</label>
                                    <select className="form-select" value={formData.enrollment_id}
                                        onChange={e => setFormData({ ...formData, enrollment_id: e.target.value })}>
                                        <option value="">-- Select Student & Course --</option>
                                        {myEnrollments.map(e => (
                                            <option key={e.enrollment_id} value={e.enrollment_id}>
                                                {e.student_name} ({e.reg_no}) — {e.course_name}
                                            </option>
                                        ))}
                                    </select>
                                    {myEnrollments.length === 0 && (
                                        <small className="text-muted">No students assigned to your courses yet.</small>
                                    )}
                                </div>
                                <div className="col-md-3">
                                    <label className="form-label fw-bold small">Date *</label>
                                    <input type="date" className="form-control" value={formData.attendance_date}
                                        onChange={e => setFormData({ ...formData, attendance_date: e.target.value })} />
                                </div>
                                <div className="col-md-2">
                                    <label className="form-label fw-bold small">Status</label>
                                    <select className="form-select" value={formData.status}
                                        onChange={e => setFormData({ ...formData, status: e.target.value })}>
                                        <option value="Present">Present</option>
                                        <option value="Absent">Absent</option>
                                        <option value="Late">Late</option>
                                    </select>
                                </div>
                                <div className="col-md-2">
                                    <button type="submit" className="btn btn-primary w-100">
                                        <i className="fas fa-save me-1"></i> Save
                                    </button>
                                </div>
                            </div>

                        </form>
                    </div>

                    {/* Attendance Records Table */}
                    <div className="glass-card">
                        <h5 className="fw-bold mb-3">
                            <i className="fas fa-list-alt me-2 text-primary"></i>
                            Attendance Records — My Students ({attendanceRecords.length} records)
                        </h5>
                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <thead className="table-light">
                                    <tr><th>Date</th><th>Student</th><th>Reg #</th><th>Course</th><th>Status</th></tr>
                                </thead>
                                <tbody>
                                    {attendanceRecords.map((a, i) => (
                                        <tr key={i}>
                                            <td className="fw-bold small">
                                                {new Date(a.attendance_date).toLocaleDateString('en-PK', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                                            </td>
                                            <td>{a.student_name}</td>
                                            <td><span className="badge bg-light text-dark border">{a.reg_no}</span></td>
                                            <td className="small">{a.course_name}</td>
                                            <td><span className={`badge ${statusBadge(a.status)}`}>{a.status}</span></td>
                                        </tr>
                                    ))}
                                    {attendanceRecords.length === 0 && (
                                        <tr><td colSpan="5" className="text-center text-muted py-3">No attendance records yet — mark attendance above</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {/* ── STUDENT VIEW ── */}
            {isStudent && (
                <>
                    {/* Summary Cards */}
                    <div className="row g-3 mb-4">
                        <div className="col-md-3">
                            <div className="glass-card stat-card border-start border-4 border-success">
                                <div>
                                    <div className="text-muted small fw-bold">ATTENDANCE %</div>
                                    <h3 className={`fw-bold mb-0 ${pct >= 75 ? 'text-success' : 'text-danger'}`}>{pct}%</h3>
                                </div>
                                <div className={`stat-icon ${pct >= 75 ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'}`}>
                                    <i className="fas fa-chart-pie"></i>
                                </div>
                            </div>
                        </div>
                        <div className="col-md-3">
                            <div className="glass-card stat-card border-start border-4 border-primary">
                                <div><div className="text-muted small fw-bold">PRESENT</div><h3 className="fw-bold mb-0 text-primary">{presentCount}</h3></div>
                                <div className="stat-icon bg-primary-soft text-primary"><i className="fas fa-check-circle"></i></div>
                            </div>
                        </div>
                        <div className="col-md-3">
                            <div className="glass-card stat-card border-start border-4 border-danger">
                                <div><div className="text-muted small fw-bold">ABSENT</div><h3 className="fw-bold mb-0 text-danger">{absentCount}</h3></div>
                                <div className="stat-icon bg-danger-soft text-danger"><i className="fas fa-times-circle"></i></div>
                            </div>
                        </div>
                        <div className="col-md-3">
                            <div className="glass-card stat-card border-start border-4 border-warning">
                                <div><div className="text-muted small fw-bold">LATE</div><h3 className="fw-bold mb-0 text-warning">{lateCount}</h3></div>
                                <div className="stat-icon bg-warning-soft text-warning"><i className="fas fa-clock"></i></div>
                            </div>
                        </div>
                    </div>

                    <div className="glass-card">
                        <h4 className="fw-bold mb-3"><i className="fas fa-calendar-alt me-2 text-primary"></i>My Attendance History</h4>
                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <thead className="table-light">
                                    <tr><th>Date</th><th>Course</th><th>Status</th></tr>
                                </thead>
                                <tbody>
                                    {studentAttendance.map((a, i) => (
                                        <tr key={i}>
                                            <td className="fw-bold">
                                                {new Date(a.attendance_date).toLocaleDateString('en-PK', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                                            </td>
                                            <td>{a.course_name}</td>
                                            <td><span className={`badge ${statusBadge(a.status)}`}>{a.status}</span></td>
                                        </tr>
                                    ))}
                                    {studentAttendance.length === 0 && (
                                        <tr><td colSpan="3" className="text-center text-muted py-4">No attendance records yet</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default Attendance;
