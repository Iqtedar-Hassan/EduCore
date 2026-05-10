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
    width: '90%', maxWidth: '500px',
    background: '#fff',
    borderRadius: '16px',
    overflow: 'hidden',
    boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
};

const Departments = () => {
    const [depts, setDepts] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [alert, setAlert] = useState({ show: false, msg: '', type: 'success' });
    const [formData, setFormData] = useState({ dept_id: '', dept_name: '', dept_code: '', head_of_dept: '' });

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const config = { headers: { 'role-id': user.role_id } };
    const isAdmin = parseInt(user.role_id) === 1;

    useEffect(() => {
        fetchDepts();
    }, []);

    const showAlert = (msg, type = 'success') => {
        setAlert({ show: true, msg, type });
        setTimeout(() => setAlert({ show: false, msg: '', type: 'success' }), 4000);
    };

    const fetchDepts = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/departments');
            setDepts(res.data);
        } catch (err) { showAlert('Failed to load departments', 'danger'); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editMode) {
                await axios.put(`http://localhost:5000/api/departments/${formData.dept_id}`, formData, config);
                showAlert('Department updated successfully!');
            } else {
                await axios.post('http://localhost:5000/api/departments', formData, config);
                showAlert('Department added successfully!');
            }
            setShowModal(false);
            fetchDepts();
            resetForm();
        } catch (err) { showAlert(err.response?.data?.message || 'Operation failed', 'danger'); }
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Delete department "${name}"? This will fail if there are students or teachers in it.`)) return;
        try {
            await axios.delete(`http://localhost:5000/api/departments/${id}`, config);
            showAlert('Department deleted successfully!');
            fetchDepts();
        } catch (err) { showAlert(err.response?.data?.message || 'Delete failed', 'danger'); }
    };

    const resetForm = () => {
        setFormData({ dept_id: '', dept_name: '', dept_code: '', head_of_dept: '' });
        setEditMode(false);
    };

    const openEdit = (d) => {
        setFormData({ dept_id: d.dept_id, dept_name: d.dept_name, dept_code: d.dept_code, head_of_dept: d.head_of_dept });
        setEditMode(true);
        setShowModal(true);
    };

    return (
        <div className="glass-card">
            {alert.show && <div className={`alert alert-${alert.type} mb-3`}>{alert.msg}</div>}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h4 className="fw-bold"><i className="fas fa-building me-2 text-primary"></i>Department Management</h4>
                {isAdmin && (
                    <button className="btn btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
                        <i className="fas fa-plus me-2"></i>Add Department
                    </button>
                )}
            </div>

            <div className="table-responsive">
                <table className="table table-hover align-middle">
                    <thead className="table-light">
                        <tr><th>Code</th><th>Department Name</th><th>Head of Dept</th>{isAdmin && <th>Actions</th>}</tr>
                    </thead>
                    <tbody>
                        {depts.map(d => (
                            <tr key={d.dept_id}>
                                <td className="fw-bold text-primary">{d.dept_code}</td>
                                <td className="fw-bold">{d.dept_name}</td>
                                <td>{d.head_of_dept}</td>
                                {isAdmin && (
                                    <td>
                                        <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(d)}><i className="fas fa-edit"></i></button>
                                        <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(d.dept_id, d.dept_name)}><i className="fas fa-trash"></i></button>
                                    </td>
                                )}
                            </tr>
                        ))}
                        {depts.length === 0 && <tr><td colSpan="4" className="text-center text-muted py-4">No departments found</td></tr>}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
                    <div style={dialogStyle}>
                        <div className="p-3 fw-bold text-white d-flex justify-content-between align-items-center" style={{ background: '#4361ee' }}>
                            <span><i className="fas fa-building me-2"></i>{editMode ? 'Edit Department' : 'Add New Department'}</span>
                            <button className="btn-close btn-close-white" onClick={() => setShowModal(false)}></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="p-4">
                                <div className="mb-3">
                                    <label className="form-label fw-bold small">Department Name *</label>
                                    <input className="form-control" required placeholder="e.g. Software Engineering" value={formData.dept_name}
                                        onChange={e => setFormData({ ...formData, dept_name: e.target.value })} />
                                </div>
                                <div className="mb-3">
                                    <label className="form-label fw-bold small">Department Code *</label>
                                    <input className="form-control" required placeholder="e.g. SE" value={formData.dept_code}
                                        onChange={e => setFormData({ ...formData, dept_code: e.target.value })} />
                                </div>
                                <div className="mb-3">
                                    <label className="form-label fw-bold small">Head of Department *</label>
                                    <input className="form-control" required placeholder="e.g. Dr. John Doe" value={formData.head_of_dept}
                                        onChange={e => setFormData({ ...formData, head_of_dept: e.target.value })} />
                                </div>
                            </div>
                            <div className="px-4 pb-4 d-flex justify-content-end gap-2">
                                <button type="button" className="btn btn-light border" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary px-4">
                                    <i className="fas fa-save me-2"></i>{editMode ? 'Update' : 'Add Department'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Departments;
