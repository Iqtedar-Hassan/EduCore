import React, { useState, useEffect } from 'react';
import axios from 'axios';

const overlayStyle = {
    position: 'fixed', top: 0, left: 0,
    width: '100vw', height: '100vh',
    backgroundColor: 'rgba(0,0,0,0.65)',
    zIndex: 9999,
    overflowY: 'auto', overflowX: 'hidden',
};
const dialogStyle = (maxWidth = '560px') => ({
    margin: '40px auto 60px',
    width: '90%', maxWidth,
    background: '#fff',
    borderRadius: '16px',
    overflow: 'hidden',
    boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
});

const Teachers = () => {
    const [teachers, setTeachers] = useState([]);
    const [depts, setDepts] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [alert, setAlert] = useState({ show: false, msg: '', type: 'success' });
    const [formData, setFormData] = useState({
        teacher_id: '', username: '', password: '', email: '',
        dept_id: '', full_name: '', designation: 'Lecturer', salary: ''
    });

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const config = { headers: { 'role-id': user.role_id } };

    useEffect(() => {
        fetchTeachers();
        axios.get('http://localhost:5000/api/departments').then(r => setDepts(r.data));
    }, []);

    const showAlert = (msg, type = 'success') => {
        setAlert({ show: true, msg, type });
        setTimeout(() => setAlert({ show: false, msg: '', type: 'success' }), 4000);
    };

    const fetchTeachers = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/teachers', config);
            setTeachers(res.data);
        } catch (err) { showAlert(err.response?.data?.message || 'Failed to load teachers', 'danger'); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editMode) {
                await axios.put(`http://localhost:5000/api/teachers/${formData.teacher_id}`, formData, config);
                showAlert('Teacher updated successfully!');
            } else {
                await axios.post('http://localhost:5000/api/teachers', formData, config);
                showAlert('Teacher added successfully!');
            }
            setShowModal(false);
            fetchTeachers();
            resetForm();
        } catch (err) { showAlert(err.response?.data?.message || 'Operation failed', 'danger'); }
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Delete teacher "${name}"? This will remove their account and all assignments.`)) return;
        try {
            await axios.delete(`http://localhost:5000/api/teachers/${id}`, config);
            showAlert('Teacher deleted successfully!');
            fetchTeachers();
        } catch (err) { showAlert(err.response?.data?.message || 'Delete failed', 'danger'); }
    };

    const resetForm = () => {
        setFormData({ teacher_id: '', username: '', password: '', email: '', dept_id: depts[0]?.dept_id || '', full_name: '', designation: 'Lecturer', salary: '' });
        setEditMode(false);
    };

    const openEdit = (t) => {
        setFormData({ teacher_id: t.teacher_id, username: t.username, password: '', email: t.email, dept_id: t.dept_id, full_name: t.full_name, designation: t.designation, salary: t.salary });
        setEditMode(true);
        setShowModal(true);
    };

    return (
        <div className="glass-card">
            {alert.show && <div className={`alert alert-${alert.type} mb-3`}>{alert.msg}</div>}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h4 className="fw-bold"><i className="fas fa-chalkboard-teacher me-2 text-success"></i>Faculty Management</h4>
                <button className="btn btn-success" onClick={() => { resetForm(); setShowModal(true); }}>
                    <i className="fas fa-plus me-2"></i>Add Teacher
                </button>
            </div>

            <div className="table-responsive">
                <table className="table table-hover align-middle">
                    <thead className="table-light">
                        <tr><th>Full Name</th><th>Designation</th><th>Department</th><th>Salary</th><th>Email</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                        {teachers.map(t => (
                            <tr key={t.teacher_id}>
                                <td className="fw-bold">{t.full_name}</td>
                                <td><span className="badge bg-light text-dark border">{t.designation}</span></td>
                                <td>{t.dept_name}</td>
                                <td className="text-success fw-bold">Rs. {Number(t.salary).toLocaleString()}</td>
                                <td className="small text-muted">{t.email}</td>
                                <td>
                                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(t)}><i className="fas fa-edit"></i></button>
                                    <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(t.teacher_id, t.full_name)}><i className="fas fa-trash"></i></button>
                                </td>
                            </tr>
                        ))}
                        {teachers.length === 0 && <tr><td colSpan="6" className="text-center text-muted py-4">No teachers found</td></tr>}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
                    <div style={dialogStyle('720px')}>
                        <div className="p-3 fw-bold text-white d-flex justify-content-between align-items-center" style={{ background: '#198754' }}>
                            <span><i className="fas fa-chalkboard-teacher me-2"></i>{editMode ? 'Edit Faculty Member' : 'Add New Faculty Member'}</span>
                            <button className="btn-close btn-close-white" onClick={() => setShowModal(false)}></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="p-4">
                                <div className="row g-3">
                                    {!editMode && (
                                        <>
                                            <div className="col-md-6">
                                                <label className="form-label fw-bold small">Username *</label>
                                                <input className="form-control" required placeholder="e.g. dr.smith" value={formData.username}
                                                    onChange={e => setFormData({ ...formData, username: e.target.value })} />
                                            </div>
                                            <div className="col-md-6">
                                                <label className="form-label fw-bold small">Password *</label>
                                                <input type="password" className="form-control" required value={formData.password}
                                                    onChange={e => setFormData({ ...formData, password: e.target.value })} />
                                            </div>
                                            <div className="col-12">
                                                <label className="form-label fw-bold small">Email *</label>
                                                <input type="email" className="form-control" required placeholder="teacher@edu.pk" value={formData.email}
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
                                        <label className="form-label fw-bold small">Designation</label>
                                        <select className="form-select" value={formData.designation}
                                            onChange={e => setFormData({ ...formData, designation: e.target.value })}>
                                            <option>Professor</option>
                                            <option>Associate Professor</option>
                                            <option>Assistant Professor</option>
                                            <option>Lecturer</option>
                                        </select>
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
                                        <label className="form-label fw-bold small">Monthly Salary (PKR)</label>
                                        <input type="number" className="form-control" placeholder="e.g. 80000" value={formData.salary}
                                            onChange={e => setFormData({ ...formData, salary: e.target.value })} />
                                    </div>
                                </div>
                            </div>
                            <div className="px-4 pb-4 d-flex justify-content-end gap-2">
                                <button type="button" className="btn btn-light border" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-success px-4">
                                    <i className="fas fa-save me-2"></i>{editMode ? 'Update Teacher' : 'Add Teacher'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Teachers;
