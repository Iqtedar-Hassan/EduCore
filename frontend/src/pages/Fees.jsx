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

const EMPTY = { fee_id: null, student_id: '', amount: '', due_date: '', payment_status: 'Pending' };

const Fees = () => {
    const [fees, setFees] = useState([]);
    const [students, setStudents] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [alert, setAlert] = useState({ show: false, msg: '', type: 'success' });
    const [formData, setFormData] = useState(EMPTY);

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const config = { headers: { 'role-id': user.role_id } };
    const isAdmin = parseInt(user.role_id) === 1;

    useEffect(() => {
        fetchFees();
        if (isAdmin) axios.get('http://localhost:5000/api/students', config).then(r => setStudents(r.data));
    }, []);

    const showAlert = (msg, type = 'success') => {
        setAlert({ show: true, msg, type });
        setTimeout(() => setAlert({ show: false, msg: '', type: 'success' }), 4000);
    };

    const fetchFees = async () => {
        try {
            const url = isAdmin
                ? 'http://localhost:5000/api/fees'
                : `http://localhost:5000/api/student/my-fees/${user.user_id}`;
            const res = await axios.get(url, config);
            setFees(res.data);
        } catch (err) { showAlert('Failed to load fees', 'danger'); }
    };

    const openCreate = () => { setFormData(EMPTY); setEditMode(false); setShowModal(true); };

    const openEdit = (f) => {
        setFormData({
            fee_id: f.fee_id, student_id: f.student_id,
            amount: f.amount,
            due_date: f.due_date ? f.due_date.split('T')[0] : '',
            payment_status: f.payment_status
        });
        setEditMode(true);
        setShowModal(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            if (editMode) {
                await axios.put(`http://localhost:5000/api/fees/${formData.fee_id}`,
                    { amount: formData.amount, due_date: formData.due_date, payment_status: formData.payment_status }, config);
                showAlert('Fee record updated!');
            } else {
                await axios.post('http://localhost:5000/api/fees', formData, config);
                showAlert('Fee record created!');
            }
            setShowModal(false);
            setFormData(EMPTY);
            fetchFees();
        } catch (err) { showAlert(err.response?.data?.message || 'Operation failed', 'danger'); }
    };

    const handleMarkPaid = async (id) => {
        try {
            await axios.put(`http://localhost:5000/api/fees/${id}`, { payment_status: 'Paid' }, config);
            showAlert('Marked as Paid!');
            fetchFees();
        } catch { showAlert('Update failed', 'danger'); }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this fee record?')) return;
        try {
            await axios.delete(`http://localhost:5000/api/fees/${id}`, config);
            showAlert('Fee record deleted!');
            fetchFees();
        } catch { showAlert('Delete failed', 'danger'); }
    };

    const totalAmount   = fees.reduce((a, f) => a + parseFloat(f.amount || 0), 0);
    const paidAmount    = fees.filter(f => f.payment_status === 'Paid').reduce((a, f) => a + parseFloat(f.amount || 0), 0);
    const pendingAmount = totalAmount - paidAmount;

    const editingStudent = fees.find(f => f.fee_id === formData.fee_id);

    return (
        <div className="glass-card">
            {alert.show && (
                <div className={`alert alert-${alert.type} d-flex align-items-center mb-3`}>
                    <i className={`fas fa-${alert.type === 'success' ? 'check-circle' : 'exclamation-circle'} me-2`}></i>
                    {alert.msg}
                </div>
            )}

            <div className="d-flex justify-content-between align-items-center mb-4">
                <h4 className="fw-bold mb-0">
                    <i className="fas fa-file-invoice-dollar me-2 text-warning"></i>
                    {isAdmin ? 'Financial Records Management' : 'My Fee Status'}
                </h4>
                {isAdmin && (
                    <button className="btn btn-warning text-white fw-bold" onClick={openCreate}>
                        <i className="fas fa-plus me-2"></i>Create Fee Record
                    </button>
                )}
            </div>

            {isAdmin && (
                <div className="row g-3 mb-4">
                    <div className="col-md-4">
                        <div className="p-3 bg-light rounded-3 border text-center">
                            <div className="text-muted small mb-1">Total Billed</div>
                            <h5 className="fw-bold text-dark mb-0">Rs. {totalAmount.toLocaleString()}</h5>
                        </div>
                    </div>
                    <div className="col-md-4">
                        <div className="p-3 rounded-3 border text-center" style={{ background: '#d1fae5' }}>
                            <div className="text-muted small mb-1">Collected</div>
                            <h5 className="fw-bold text-success mb-0">Rs. {paidAmount.toLocaleString()}</h5>
                        </div>
                    </div>
                    <div className="col-md-4">
                        <div className="p-3 rounded-3 border text-center" style={{ background: '#fee2e2' }}>
                            <div className="text-muted small mb-1">Pending</div>
                            <h5 className="fw-bold text-danger mb-0">Rs. {pendingAmount.toLocaleString()}</h5>
                        </div>
                    </div>
                </div>
            )}

            <div className="table-responsive">
                <table className="table table-hover align-middle">
                    <thead className="table-light">
                        <tr>
                            {isAdmin && <th>Student</th>}
                            {isAdmin && <th>Reg #</th>}
                            <th>Amount</th><th>Due Date</th><th>Status</th>
                            {isAdmin && <th>Actions</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {fees.map(f => (
                            <tr key={f.fee_id}>
                                {isAdmin && <td className="fw-bold">{f.student_name}</td>}
                                {isAdmin && <td><span className="badge bg-light text-dark border">{f.reg_no}</span></td>}
                                <td className="fw-bold">Rs. {Number(f.amount).toLocaleString()}</td>
                                <td className="small">{new Date(f.due_date).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                                <td><span className={`badge ${f.payment_status === 'Paid' ? 'bg-success' : 'bg-danger'}`}>{f.payment_status}</span></td>
                                {isAdmin && (
                                    <td>
                                        <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(f)} title="Edit"><i className="fas fa-edit"></i></button>
                                        {f.payment_status === 'Pending' && (
                                            <button className="btn btn-sm btn-success me-1" onClick={() => handleMarkPaid(f.fee_id)}><i className="fas fa-check me-1"></i>Paid</button>
                                        )}
                                        <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(f.fee_id)}><i className="fas fa-trash"></i></button>
                                    </td>
                                )}
                            </tr>
                        ))}
                        {fees.length === 0 && (
                            <tr><td colSpan="6" className="text-center text-muted py-4">No fee records found</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
                    <div style={dialogStyle}>
                        <div className="p-3 fw-bold text-white d-flex justify-content-between align-items-center" style={{ background: '#ffc107', color: '#000' }}>
                            <span style={{ color: '#000' }}><i className="fas fa-file-invoice-dollar me-2"></i>{editMode ? 'Edit Fee Record' : 'Create Fee Record'}</span>
                            <button className="btn-close" onClick={() => setShowModal(false)}></button>
                        </div>
                        <form onSubmit={handleSave}>
                            <div className="p-4">
                                {!editMode && (
                                    <div className="mb-3">
                                        <label className="form-label fw-bold small">Student *</label>
                                        <select className="form-select" required value={formData.student_id}
                                            onChange={e => setFormData({ ...formData, student_id: e.target.value })}>
                                            <option value="">-- Select Student --</option>
                                            {students.map(s => (
                                                <option key={s.student_id} value={s.student_id}>{s.full_name} ({s.reg_no})</option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                                {editMode && editingStudent && (
                                    <div className="mb-3 p-2 bg-light rounded border small text-muted">
                                        Editing fee for: <strong>{editingStudent.student_name}</strong>
                                    </div>
                                )}
                                <div className="mb-3">
                                    <label className="form-label fw-bold small">Amount (PKR) *</label>
                                    <input type="number" className="form-control" required placeholder="e.g. 45000"
                                        value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} />
                                </div>
                                <div className="mb-3">
                                    <label className="form-label fw-bold small">Due Date *</label>
                                    <input type="date" className="form-control" required
                                        value={formData.due_date} onChange={e => setFormData({ ...formData, due_date: e.target.value })} />
                                </div>
                                <div className="mb-3">
                                    <label className="form-label fw-bold small">Payment Status</label>
                                    <select className="form-select" value={formData.payment_status}
                                        onChange={e => setFormData({ ...formData, payment_status: e.target.value })}>
                                        <option value="Pending">Pending</option>
                                        <option value="Paid">Paid</option>
                                    </select>
                                </div>
                            </div>
                            <div className="px-4 pb-4 d-flex justify-content-end gap-2">
                                <button type="button" className="btn btn-light border" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-warning px-4 fw-bold">
                                    <i className="fas fa-save me-2"></i>{editMode ? 'Update Record' : 'Create Record'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Fees;
