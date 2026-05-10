import React, { useState, useEffect } from 'react';
import axios from 'axios';

const overlayStyle = {
    position: 'fixed', top: 0, left: 0,
    width: '100vw', height: '100vh',
    backgroundColor: 'rgba(0,0,0,0.65)',
    zIndex: 9999,
    overflowY: 'auto', overflowX: 'hidden',
};
const dialogStyle = {
    margin: '40px auto 60px',
    width: '90%', maxWidth: '540px',
    background: '#fff',
    borderRadius: '16px',
    overflow: 'hidden',
    boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
};

const Enrollments = () => {
    const [enrollments, setEnrollments] = useState([]);
    const [students, setStudents] = useState([]);
    const [courses, setCourses] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [alert, setAlert] = useState({ show: false, msg: '', type: 'success' });
    const [formData, setFormData] = useState({ student_id: '', course_id: '', teacher_id: '' });

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const config = { headers: { 'role-id': user.role_id } };

    useEffect(() => { fetchAll(); }, []);

    const showAlert = (msg, type = 'success') => {
        setAlert({ show: true, msg, type });
        setTimeout(() => setAlert({ show: false, msg: '', type: 'success' }), 4000);
    };

    const fetchAll = async () => {
        try {
            const [enRes, stRes, coRes, teRes] = await Promise.all([
                axios.get('http://localhost:5000/api/enrollments', config),
                axios.get('http://localhost:5000/api/students', config),
                axios.get('http://localhost:5000/api/courses'),
                axios.get('http://localhost:5000/api/teachers', config)
            ]);
            setEnrollments(enRes.data);
            setStudents(stRes.data);
            setCourses(coRes.data);
            setTeachers(teRes.data);
        } catch (err) { showAlert('Failed to load data', 'danger'); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.student_id || !formData.course_id || !formData.teacher_id)
            return showAlert('Please select student, course, and teacher', 'warning');
        try {
            await axios.post('http://localhost:5000/api/enrollments', formData, config);
            showAlert('Student enrolled successfully!');
            setShowModal(false);
            setFormData({ student_id: '', course_id: '', teacher_id: '' });
            fetchAll();
        } catch (err) { showAlert(err.response?.data?.message || 'Enrollment failed', 'danger'); }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Remove this enrollment? All related attendance and results will also be deleted.')) return;
        try {
            await axios.delete(`http://localhost:5000/api/enrollments/${id}`, config);
            showAlert('Enrollment removed successfully!');
            fetchAll();
        } catch (err) { showAlert(err.response?.data?.message || 'Delete failed', 'danger'); }
    };

    return (
        <div className="glass-card">
            {alert.show && <div className={`alert alert-${alert.type} mb-3`}>{alert.msg}</div>}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h4 className="fw-bold"><i className="fas fa-user-plus me-2 text-primary"></i>Enrollment Management</h4>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                    <i className="fas fa-plus me-2"></i>New Enrollment
                </button>
            </div>

            {/* Summary */}
            <div className="row g-3 mb-4">
                <div className="col-md-4">
                    <div className="p-3 bg-light rounded-3 text-center border">
                        <div className="text-muted small">Total Enrollments</div>
                        <h3 className="fw-bold text-primary mb-0">{enrollments.length}</h3>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="p-3 bg-light rounded-3 text-center border">
                        <div className="text-muted small">Students Enrolled</div>
                        <h3 className="fw-bold text-success mb-0">{new Set(enrollments.map(e => e.student_id)).size}</h3>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="p-3 bg-light rounded-3 text-center border">
                        <div className="text-muted small">Active Courses</div>
                        <h3 className="fw-bold text-info mb-0">{new Set(enrollments.map(e => e.course_id)).size}</h3>
                    </div>
                </div>
            </div>

            <div className="table-responsive">
                <table className="table table-hover align-middle">
                    <thead className="table-light">
                        <tr><th>#</th><th>Student</th><th>Reg #</th><th>Course</th><th>Teacher</th><th>Date</th><th>Action</th></tr>
                    </thead>
                    <tbody>
                        {enrollments.map((e, i) => (
                            <tr key={e.enrollment_id}>
                                <td className="text-muted small">{i + 1}</td>
                                <td className="fw-bold">{e.student_name}</td>
                                <td><span className="badge bg-light text-primary border">{e.reg_no}</span></td>
                                <td>{e.course_name} <small className="text-muted">({e.course_code})</small></td>
                                <td><span className="badge bg-light text-dark border">{e.teacher_name}</span></td>
                                <td className="small text-muted">{new Date(e.enrollment_date).toLocaleDateString()}</td>
                                <td>
                                    <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(e.enrollment_id)}>
                                        <i className="fas fa-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {enrollments.length === 0 && <tr><td colSpan="7" className="text-center text-muted py-4">No enrollments yet</td></tr>}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
                    <div style={dialogStyle}>
                        <div className="p-3 fw-bold text-white d-flex justify-content-between align-items-center" style={{ background: '#4361ee' }}>
                            <span><i className="fas fa-user-plus me-2"></i>Enroll Student in Course</span>
                            <button className="btn-close btn-close-white" onClick={() => setShowModal(false)}></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="p-4">
                                <div className="mb-3">
                                    <label className="form-label fw-bold small">Select Student *</label>
                                    <select className="form-select" required value={formData.student_id}
                                        onChange={e => setFormData({ ...formData, student_id: e.target.value })}>
                                        <option value="">-- Choose Student --</option>
                                        {students.map(s => (
                                            <option key={s.student_id} value={s.student_id}>
                                                {s.full_name} ({s.reg_no})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="mb-3">
                                    <label className="form-label fw-bold small">Select Course *</label>
                                    <select className="form-select" required value={formData.course_id}
                                        onChange={e => setFormData({ ...formData, course_id: e.target.value })}>
                                        <option value="">-- Choose Course --</option>
                                        {courses.map(c => (
                                            <option key={c.course_id} value={c.course_id}>
                                                {c.course_name} ({c.course_code})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="mb-3">
                                    <label className="form-label fw-bold small">Assign Teacher *</label>
                                    <select className="form-select" required value={formData.teacher_id}
                                        onChange={e => setFormData({ ...formData, teacher_id: e.target.value })}>
                                        <option value="">-- Choose Teacher --</option>
                                        {teachers.map(t => (
                                            <option key={t.teacher_id} value={t.teacher_id}>
                                                {t.full_name} — {t.designation}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="px-4 pb-4 d-flex justify-content-end gap-2">
                                <button type="button" className="btn btn-light border" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary px-4">
                                    <i className="fas fa-check me-2"></i>Enroll Now
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Enrollments;
