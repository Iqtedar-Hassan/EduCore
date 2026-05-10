import React, { useState, useEffect } from 'react';
import axios from 'axios';

const overlayStyle = {
    position: 'fixed', top: 0, left: 0,
    width: '100vw', height: '100vh',
    backgroundColor: 'rgba(0,0,0,0.65)',
    zIndex: 9999, overflowY: 'auto', overflowX: 'hidden',
};
const dialogStyle = {
    margin: '40px auto 60px', width: '90%', maxWidth: '460px',
    background: '#fff', borderRadius: '16px', overflow: 'hidden',
    boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
};

const Results = () => {
    const [myEnrollments, setMyEnrollments] = useState([]);
    const [myResults, setMyResults] = useState([]);
    const [studentResults, setStudentResults] = useState([]);
    const [alert, setAlert] = useState({ show: false, msg: '', type: 'success' });
    const [formData, setFormData] = useState({ enrollment_id: '', marks_obtained: '' });
    const [editModal, setEditModal] = useState({ show: false, result_id: null, enrollment_id: null, marks: '' });

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const config = { headers: { 'role-id': user.role_id } };
    const isTeacher = parseInt(user.role_id) === 2;
    const isStudent = parseInt(user.role_id) === 3;

    useEffect(() => {
        if (isTeacher) {
            fetchTeacherData();
        }
        if (isStudent) {
            axios.get(`http://localhost:5000/api/student/my-results/${user.user_id}`, config)
                .then(r => setStudentResults(r.data));
        }
    }, []);

    const fetchTeacherData = () => {
        Promise.all([
            axios.get(`http://localhost:5000/api/teacher/my-enrollments/${user.user_id}`, config),
            axios.get(`http://localhost:5000/api/teacher/my-results/${user.user_id}`, config)
        ]).then(([enrollRes, resultsRes]) => {
            setMyEnrollments(enrollRes.data);
            setMyResults(resultsRes.data);
        }).catch(console.error);
    };

    const showAlert = (msg, type = 'success') => {
        setAlert({ show: true, msg, type });
        setTimeout(() => setAlert({ show: false, msg: '', type: 'success' }), 4000);
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!formData.enrollment_id || formData.marks_obtained === '')
            return showAlert('Select an enrollment and enter marks', 'warning');
        try {
            await axios.post('http://localhost:5000/api/results', formData, config);
            showAlert('Result saved successfully!');
            setFormData({ enrollment_id: '', marks_obtained: '' });
            fetchTeacherData();
        } catch (err) { showAlert(err.response?.data?.message || 'Failed to save result', 'danger'); }
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        try {
            await axios.put(`http://localhost:5000/api/results/${editModal.result_id}`,
                { marks_obtained: editModal.marks, enrollment_id: editModal.enrollment_id }, config);
            showAlert('Result updated successfully!');
            setEditModal({ show: false, result_id: null, enrollment_id: null, marks: '' });
            fetchTeacherData();
        } catch (err) { showAlert(err.response?.data?.message || 'Update failed', 'danger'); }
    };

    const handleDelete = async (result_id) => {
        if (!window.confirm('Delete this result? Student GPA will be recalculated.')) return;
        try {
            await axios.delete(`http://localhost:5000/api/results/${result_id}`, config);
            showAlert('Result deleted. GPA recalculated.');
            fetchTeacherData();
        } catch (err) { showAlert(err.response?.data?.message || 'Delete failed', 'danger'); }
    };

    const gradeColor = (g) => {
        if (!g) return 'bg-secondary';
        if (g === 'A') return 'bg-success';
        if (g === 'B') return 'bg-primary';
        if (g === 'C') return 'bg-warning text-dark';
        return 'bg-danger';
    };

    // Enrollments that don't yet have a result
    const ungraded = myEnrollments.filter(e => !myResults.find(r => r.enrollment_id === e.enrollment_id));

    // Student CGPA
    const validResults = studentResults.filter(r => r.gp !== null);
    const cgpa = validResults.length > 0
        ? (validResults.reduce((a, r) => a + parseFloat(r.gp), 0) / validResults.length).toFixed(2)
        : '0.00';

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
                    {/* Upload Form */}
                    <div className="glass-card mb-4">
                        <h4 className="fw-bold mb-4">
                            <i className="fas fa-poll-h me-2 text-success"></i>Upload Marks
                        </h4>
                        <form onSubmit={handleUpload}>
                            <div className="row g-3 align-items-end">
                                <div className="col-md-6">
                                    <label className="form-label fw-bold small">Student — Course (ungraded only) *</label>
                                    <select className="form-select" value={formData.enrollment_id}
                                        onChange={e => setFormData({ ...formData, enrollment_id: e.target.value })}>
                                        <option value="">-- Select Enrollment --</option>
                                        {ungraded.map(e => (
                                            <option key={e.enrollment_id} value={e.enrollment_id}>
                                                {e.student_name} ({e.reg_no}) — {e.course_name}
                                            </option>
                                        ))}
                                    </select>
                                    {ungraded.length === 0 && (
                                        <small className="text-success"><i className="fas fa-check me-1"></i>All students are graded!</small>
                                    )}
                                </div>
                                <div className="col-md-4">
                                    <label className="form-label fw-bold small">Marks (0–100) *</label>
                                    <input type="number" className="form-control" min="0" max="100" step="0.5"
                                        placeholder="Enter marks..." value={formData.marks_obtained}
                                        onChange={e => setFormData({ ...formData, marks_obtained: e.target.value })} />
                                </div>
                                <div className="col-md-2">
                                    <button type="submit" className="btn btn-success w-100">
                                        <i className="fas fa-upload me-1"></i> Upload
                                    </button>
                                </div>
                            </div>

                        </form>
                    </div>

                    {/* Results Table */}
                    <div className="glass-card">
                        <h5 className="fw-bold mb-3">
                            <i className="fas fa-table me-2 text-primary"></i>
                            Uploaded Results — My Students ({myResults.length} records)
                        </h5>
                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <thead className="table-light">
                                    <tr>
                                        <th>Student</th><th>Reg #</th><th>Course</th>
                                        <th>Marks</th><th>Grade</th><th>GP</th><th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {myResults.map((r, i) => (
                                        <tr key={i}>
                                            <td className="fw-bold">{r.student_name}</td>
                                            <td><span className="badge bg-light text-dark border">{r.reg_no}</span></td>
                                            <td><span className="small">{r.course_name}</span></td>
                                            <td className="fw-bold">{r.marks_obtained}</td>
                                            <td><span className={`badge ${gradeColor(r.grade)}`}>{r.grade}</span></td>
                                            <td className="fw-bold">{r.gp}</td>
                                            <td>
                                                <button className="btn btn-sm btn-outline-primary me-1"
                                                    onClick={() => setEditModal({ show: true, result_id: r.result_id, enrollment_id: r.enrollment_id, marks: r.marks_obtained })}
                                                    title="Edit Marks">
                                                    <i className="fas fa-edit"></i>
                                                </button>
                                                <button className="btn btn-sm btn-outline-danger"
                                                    onClick={() => handleDelete(r.result_id)}
                                                    title="Delete Result">
                                                    <i className="fas fa-trash"></i>
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {myResults.length === 0 && (
                                        <tr><td colSpan="7" className="text-center text-muted py-3">No results uploaded yet</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Edit Modal */}
                    {editModal.show && (
                        <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) setEditModal({ ...editModal, show: false }); }}>
                            <div style={dialogStyle}>
                                <div className="p-3 fw-bold text-white d-flex justify-content-between align-items-center" style={{ background: '#4361ee' }}>
                                    <span><i className="fas fa-edit me-2"></i>Update Marks</span>
                                    <button className="btn-close btn-close-white" onClick={() => setEditModal({ ...editModal, show: false })}></button>
                                </div>
                                <form onSubmit={handleUpdate}>
                                    <div className="p-4">
                                        <label className="form-label fw-bold small">New Marks (0–100) *</label>
                                        <input type="number" className="form-control form-control-lg" min="0" max="100" step="0.5"
                                            autoFocus value={editModal.marks}
                                            onChange={e => setEditModal({ ...editModal, marks: e.target.value })} />
                                        <small className="text-muted">Enter the revised marks obtained by the student.</small>
                                    </div>
                                    <div className="px-4 pb-4 d-flex justify-content-end gap-2">
                                        <button type="button" className="btn btn-light border" onClick={() => setEditModal({ ...editModal, show: false })}>Cancel</button>
                                        <button type="submit" className="btn btn-primary px-4">
                                            <i className="fas fa-save me-2"></i>Update
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* ── STUDENT VIEW ── */}
            {isStudent && (
                <>
                    <div className="row g-3 mb-4">
                        <div className="col-md-4">
                            <div className="glass-card stat-card border-start border-4 border-success">
                                <div>
                                    <div className="text-muted small fw-bold">CGPA</div>
                                    <h3 className="fw-bold mb-0 text-success">{cgpa}</h3>
                                </div>
                                <div className="stat-icon bg-success-soft text-success"><i className="fas fa-star"></i></div>
                            </div>
                        </div>
                        <div className="col-md-4">
                            <div className="glass-card stat-card border-start border-4 border-primary">
                                <div>
                                    <div className="text-muted small fw-bold">ENROLLED</div>
                                    <h3 className="fw-bold mb-0">{studentResults.length}</h3>
                                </div>
                                <div className="stat-icon bg-primary-soft text-primary"><i className="fas fa-book"></i></div>
                            </div>
                        </div>
                        <div className="col-md-4">
                            <div className="glass-card stat-card border-start border-4 border-info">
                                <div>
                                    <div className="text-muted small fw-bold">GRADED</div>
                                    <h3 className="fw-bold mb-0">{validResults.length}</h3>
                                </div>
                                <div className="stat-icon bg-info-soft text-info"><i className="fas fa-graduation-cap"></i></div>
                            </div>
                        </div>
                    </div>
                    <div className="glass-card">
                        <h4 className="fw-bold mb-3"><i className="fas fa-graduation-cap me-2 text-primary"></i>My Academic Results</h4>
                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <thead className="table-light">
                                    <tr><th>Course</th><th>Code</th><th>Credits</th><th>Marks</th><th>Grade</th><th>GP</th></tr>
                                </thead>
                                <tbody>
                                    {studentResults.map((r, i) => (
                                        <tr key={i}>
                                            <td className="fw-bold">{r.course_name}</td>
                                            <td><span className="badge bg-light text-dark border">{r.course_code}</span></td>
                                            <td>{r.credit_hours}</td>
                                            <td>{r.marks_obtained !== null ? r.marks_obtained : <span className="text-muted fst-italic">Pending</span>}</td>
                                            <td>{r.grade ? <span className={`badge ${gradeColor(r.grade)}`}>{r.grade}</span> : <span className="badge bg-secondary">N/A</span>}</td>
                                            <td className="fw-bold">{r.gp !== null ? r.gp : '—'}</td>
                                        </tr>
                                    ))}
                                    {studentResults.length === 0 && (
                                        <tr><td colSpan="6" className="text-center text-muted py-4">No enrollments found</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="mt-3 p-3 bg-light rounded border text-end">
                            <strong>CGPA: <span className="text-success fs-5">{cgpa}</span></strong>
                            <br /><small className="text-muted">Based on {validResults.length} graded course(s)</small>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default Results;
