import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Students = () => {
    const [students, setStudents] = useState([]);
    const [depts, setDepts] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [alert, setAlert] = useState({ show: false, msg: '', type: 'success' });
    const [formData, setFormData] = useState({
        student_id: '', username: '', password: '', email: '',
        dept_id: '', reg_no: '', full_name: '', dob: '', gender: 'Male', current_gpa: 0
    });

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const config = { headers: { 'role-id': user.role_id } };
    const isAdmin = parseInt(user.role_id) === 1;

    useEffect(() => {
        fetchStudents();
        axios.get('http://localhost:5000/api/departments').then(r => setDepts(r.data));
    }, []);

    const showAlert = (msg, type = 'success') => {
        setAlert({ show: true, msg, type });
        setTimeout(() => setAlert({ show: false, msg: '', type: 'success' }), 4000);
    };

    const fetchStudents = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/students', config);
            setStudents(res.data);
        } catch (err) { showAlert(err.response?.data?.message || 'Failed to load students', 'danger'); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editMode) {
                await axios.put(`http://localhost:5000/api/students/${formData.student_id}`, formData, config);
                showAlert('Student updated successfully!');
            } else {
                await axios.post('http://localhost:5000/api/students', formData, config);
                showAlert('Student registered successfully!');
            }
            setShowModal(false);
            fetchStudents();
            resetForm();
        } catch (err) { showAlert(err.response?.data?.message || 'Operation failed', 'danger'); }
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Delete student "${name}"? This will also remove all their records.`)) return;
        try {
            await axios.delete(`http://localhost:5000/api/students/${id}`, config);
            showAlert('Student deleted successfully!');
            fetchStudents();
        } catch (err) { showAlert(err.response?.data?.message || 'Delete failed', 'danger'); }
    };

    const resetForm = () => {
        setFormData({ student_id: '', username: '', password: '', email: '', dept_id: depts[0]?.dept_id || '', reg_no: '', full_name: '', dob: '', gender: 'Male', current_gpa: 0 });
        setEditMode(false);
    };

    const openEdit = (s) => {
        setFormData({ student_id: s.student_id, username: s.username, password: '', email: s.email, dept_id: s.dept_id, reg_no: s.reg_no, full_name: s.full_name, dob: s.dob ? s.dob.split('T')[0] : '', gender: s.gender, current_gpa: s.current_gpa });
        setEditMode(true);
        setShowModal(true);
    };

    /* ── Shared modal overlay style ── */
    const overlayStyle = {
        position: 'fixed', top: 0, left: 0,
        width: '100vw', height: '100vh',
        backgroundColor: 'rgba(0,0,0,0.65)',
        zIndex: 9999,
        overflowY: 'auto', overflowX: 'hidden',
    };
    const dialogStyle = {
        margin: '40px auto 60px',
        width: '90%', maxWidth: '720px',
        background: '#fff',
        borderRadius: '16px',
        overflow: 'hidden',
        boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
    };

    return (
        <div className="glass-card">
            {alert.show && <div className={`alert alert-${alert.type} d-flex align-items-center mb-3`}>{alert.msg}</div>}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h4 className="fw-bold"><i className="fas fa-user-graduate me-2 text-primary"></i>Student Registry</h4>
                {isAdmin && (
                    <button className="btn btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
                        <i className="fas fa-plus me-2"></i>Register Student
                    </button>
                )}
            </div>

            <div className="table-responsive">
                <table className="table table-hover align-middle">
                    <thead className="table-light">
                        <tr>
                            <th>Reg #</th><th>Full Name</th><th>Department</th>
                            <th>GPA</th><th>Email</th><th>Gender</th>
                            {isAdmin && <th>Actions</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {students.map(s => (
                            <tr key={s.student_id}>
                                <td className="fw-bold text-primary">{s.reg_no}</td>
                                <td className="fw-bold">{s.full_name}</td>
                                <td><span className="badge bg-light text-dark border">{s.dept_name}</span></td>
                                <td>
                                    <span className={`badge ${parseFloat(s.current_gpa) >= 3 ? 'bg-success' : parseFloat(s.current_gpa) >= 2 ? 'bg-warning text-dark' : 'bg-secondary'}`}>
                                        {parseFloat(s.current_gpa).toFixed(2)}
                                    </span>
                                </td>
                                <td className="small text-muted">{s.email}</td>
                                <td className="small">{s.gender}</td>
                                {isAdmin && (
                                    <td>
                                        <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(s)}><i className="fas fa-edit"></i></button>
                                        <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(s.student_id, s.full_name)}><i className="fas fa-trash"></i></button>
                                    </td>
                                )}
                            </tr>
                        ))}
                        {students.length === 0 && <tr><td colSpan="7" className="text-center text-muted py-4">No students found</td></tr>}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
                    <div style={dialogStyle}>
                        <div className="p-3 fw-bold text-white d-flex justify-content-between align-items-center" style={{ background: '#4361ee' }}>
                            <span><i className="fas fa-user-graduate me-2"></i>{editMode ? 'Edit Student' : 'Register New Student'}</span>
                            <button className="btn-close btn-close-white" onClick={() => setShowModal(false)}></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="p-4">
                                <div className="row g-3">
                                    {!editMode && (
                                        <>
                                            <div className="col-md-6">
                                                <label className="form-label fw-bold small">Username *</label>
                                                <input className="form-control" required placeholder="e.g. john.doe" value={formData.username}
                                                    onChange={e => setFormData({ ...formData, username: e.target.value })} />
                                            </div>
                                            <div className="col-md-6">
                                                <label className="form-label fw-bold small">Password *</label>
                                                <input type="password" className="form-control" required value={formData.password}
                                                    onChange={e => setFormData({ ...formData, password: e.target.value })} />
                                            </div>
                                            <div className="col-12">
                                                <label className="form-label fw-bold small">Email *</label>
                                                <input type="email" className="form-control" required placeholder="student@edu.pk" value={formData.email}
                                                    onChange={e => setFormData({ ...formData, email: e.target.value })} />
                                            </div>
                                        </>
                                    )}
                                    <div className="col-md-6">
                                        <label className="form-label fw-bold small">Full Name *</label>
                                        <input className="form-control" required value={formData.full_name}
                                            onChange={e => setFormData({ ...formData, full_name: e.target.value })} />
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label fw-bold small">Registration No. *</label>
                                        <input className="form-control" required placeholder="FA22-BSE-001" value={formData.reg_no}
                                            onChange={e => setFormData({ ...formData, reg_no: e.target.value })} disabled={editMode} />
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label fw-bold small">Department *</label>
                                        <select className="form-select" required value={formData.dept_id}
                                            onChange={e => setFormData({ ...formData, dept_id: e.target.value })}>
                                            <option value="">Select Department</option>
                                            {depts.map(d => <option key={d.dept_id} value={d.dept_id}>{d.dept_name}</option>)}
                                        </select>
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label fw-bold small">Gender</label>
                                        <select className="form-select" value={formData.gender}
                                            onChange={e => setFormData({ ...formData, gender: e.target.value })}>
                                            <option>Male</option><option>Female</option><option>Other</option>
                                        </select>
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label fw-bold small">Date of Birth</label>
                                        <input type="date" className="form-control" value={formData.dob}
                                            onChange={e => setFormData({ ...formData, dob: e.target.value })} />
                                    </div>
                                    {editMode && (
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold small">Current GPA</label>
                                            <input type="number" step="0.01" min="0" max="4" className="form-control" value={formData.current_gpa}
                                                onChange={e => setFormData({ ...formData, current_gpa: e.target.value })} />
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="px-4 pb-4 d-flex justify-content-end gap-2">
                                <button type="button" className="btn btn-light border" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary px-4">
                                    <i className="fas fa-save me-2"></i>{editMode ? 'Update Student' : 'Register Student'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Students;
