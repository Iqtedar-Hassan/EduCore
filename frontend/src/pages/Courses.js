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
    width: '90%', maxWidth: '520px',
    background: '#fff',
    borderRadius: '16px',
    overflow: 'hidden',
    boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
};

const Courses = () => {
    const [courses, setCourses] = useState([]);
    const [depts, setDepts] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [alert, setAlert] = useState({ show: false, msg: '', type: 'success' });
    const [formData, setFormData] = useState({ course_id: '', course_code: '', course_name: '', credit_hours: 3, dept_id: '' });

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const config = { headers: { 'role-id': user.role_id } };
    const isAdmin = parseInt(user.role_id) === 1;

    useEffect(() => {
        fetchCourses();
        axios.get('http://localhost:5000/api/departments').then(r => setDepts(r.data));
    }, []);

    const showAlert = (msg, type = 'success') => {
        setAlert({ show: true, msg, type });
        setTimeout(() => setAlert({ show: false, msg: '', type: 'success' }), 4000);
    };

    const fetchCourses = async () => {
        try {
            const isTeacher = parseInt(user.role_id) === 2;
            const url = isTeacher 
                ? `http://localhost:5000/api/teacher/my-courses/${user.user_id}`
                : 'http://localhost:5000/api/courses';
            const res = await axios.get(url, config);
            setCourses(res.data);
        } catch (err) { showAlert('Failed to load courses', 'danger'); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editMode) {
                await axios.put(`http://localhost:5000/api/courses/${formData.course_id}`, formData, config);
                showAlert('Course updated successfully!');
            } else {
                await axios.post('http://localhost:5000/api/courses', formData, config);
                showAlert('Course added successfully!');
            }
            setShowModal(false);
            fetchCourses();
            resetForm();
        } catch (err) { showAlert(err.response?.data?.message || 'Operation failed', 'danger'); }
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Delete course "${name}"? All related enrollments and results will also be removed.`)) return;
        try {
            await axios.delete(`http://localhost:5000/api/courses/${id}`, config);
            showAlert('Course deleted successfully!');
            fetchCourses();
        } catch (err) { showAlert(err.response?.data?.message || 'Delete failed', 'danger'); }
    };

    const resetForm = () => {
        setFormData({ course_id: '', course_code: '', course_name: '', credit_hours: 3, dept_id: depts[0]?.dept_id || '' });
        setEditMode(false);
    };

    const openEdit = (c) => {
        setFormData({ course_id: c.course_id, course_code: c.course_code, course_name: c.course_name, credit_hours: c.credit_hours, dept_id: c.dept_id });
        setEditMode(true);
        setShowModal(true);
    };

    return (
        <div className="glass-card">
            {alert.show && <div className={`alert alert-${alert.type} mb-3`}>{alert.msg}</div>}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h4 className="fw-bold"><i className="fas fa-book me-2 text-info"></i>Course Catalog</h4>
                {isAdmin && (
                    <button className="btn btn-info text-white" onClick={() => { resetForm(); setShowModal(true); }}>
                        <i className="fas fa-plus me-2"></i>Add Course
                    </button>
                )}
            </div>

            <div className="table-responsive">
                <table className="table table-hover align-middle">
                    <thead className="table-light">
                        <tr><th>Code</th><th>Course Name</th><th>Department</th><th>Credits</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                        {courses.map(c => (
                            <tr key={c.course_id}>
                                <td className="fw-bold text-info">{c.course_code}</td>
                                <td>{c.course_name}</td>
                                <td><span className="badge bg-light text-dark border">{c.dept_name}</span></td>
                                <td className="text-center"><span className="badge bg-light text-primary border">{c.credit_hours} hrs</span></td>
                                <td>
                                    {isAdmin && (
                                        <>
                                            <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(c)}><i className="fas fa-edit"></i></button>
                                            <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(c.course_id, c.course_name)}><i className="fas fa-trash"></i></button>
                                        </>
                                    )}
                                    {!isAdmin && <span className="text-muted small">View Only</span>}
                                </td>
                            </tr>
                        ))}
                        {courses.length === 0 && <tr><td colSpan="5" className="text-center text-muted py-4">No courses found</td></tr>}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
                    <div style={dialogStyle}>
                        <div className="p-3 fw-bold text-white d-flex justify-content-between align-items-center" style={{ background: '#0dcaf0' }}>
                            <span><i className="fas fa-book me-2"></i>{editMode ? 'Edit Course' : 'Add New Course'}</span>
                            <button className="btn-close btn-close-white" onClick={() => setShowModal(false)}></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="p-4">
                                <div className="mb-3">
                                    <label className="form-label fw-bold small">Course Code *</label>
                                    <input className="form-control" required placeholder="e.g. CS-301" value={formData.course_code}
                                        onChange={e => setFormData({ ...formData, course_code: e.target.value })} disabled={editMode} />
                                    {editMode && <small className="text-muted">Course code cannot be changed</small>}
                                </div>
                                <div className="mb-3">
                                    <label className="form-label fw-bold small">Course Name *</label>
                                    <input className="form-control" required placeholder="e.g. Data Structures" value={formData.course_name}
                                        onChange={e => setFormData({ ...formData, course_name: e.target.value })} />
                                </div>
                                <div className="mb-3">
                                    <label className="form-label fw-bold small">Department *</label>
                                    <select className="form-select" required value={formData.dept_id}
                                        onChange={e => setFormData({ ...formData, dept_id: e.target.value })}>
                                        <option value="">Select Department</option>
                                        {depts.map(d => <option key={d.dept_id} value={d.dept_id}>{d.dept_name}</option>)}
                                    </select>
                                </div>
                                <div className="mb-3">
                                    <label className="form-label fw-bold small">Credit Hours</label>
                                    <select className="form-select" value={formData.credit_hours}
                                        onChange={e => setFormData({ ...formData, credit_hours: e.target.value })}>
                                        <option value={1}>1</option><option value={2}>2</option>
                                        <option value={3}>3</option><option value={4}>4</option>
                                    </select>
                                </div>
                            </div>
                            <div className="px-4 pb-4 d-flex justify-content-end gap-2">
                                <button type="button" className="btn btn-light border" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-info text-white px-4">
                                    <i className="fas fa-save me-2"></i>{editMode ? 'Update Course' : 'Add Course'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Courses;
