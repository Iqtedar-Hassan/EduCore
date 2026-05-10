import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const StudentDashboard = () => {
    const [results, setResults] = useState([]);
    const [fees, setFees] = useState([]);
    const [profile, setProfile] = useState({});
    const [loading, setLoading] = useState(true);

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const config = { headers: { 'role-id': user.role_id } };

    useEffect(() => {
        Promise.all([
            axios.get(`http://localhost:5000/api/student/my-results/${user.user_id}`, config),
            axios.get(`http://localhost:5000/api/student/my-fees/${user.user_id}`, config),
            axios.get(`http://localhost:5000/api/student/profile/${user.user_id}`, config),
        ]).then(([resultsRes, feesRes, profileRes]) => {
            setResults(resultsRes.data);
            setFees(feesRes.data);
            setProfile(profileRes.data);
            setLoading(false);
        }).catch(err => {
            console.error(err);
            setLoading(false);
        });
    }, []);

    const gpa = results.length > 0
        ? (results.filter(r => r.gp !== null).reduce((acc, r) => acc + parseFloat(r.gp || 0), 0) / results.filter(r => r.gp !== null).length).toFixed(2)
        : '0.00';
    const feeStatus = fees.length > 0 ? fees[0].payment_status : 'N/A';
    const pendingFees = fees.filter(f => f.payment_status === 'Pending').length;

    return (
        <div>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="fw-bold m-0">Student Portal</h2>
                    <p className="text-muted small mb-0">Welcome, {profile.full_name || user.username}</p>
                </div>
                {profile.reg_no && (
                    <span className="badge bg-primary px-3 py-2">{profile.reg_no}</span>
                )}
            </div>

            {/* Stat Cards */}
            <div className="row g-4 mb-4">
                <div className="col-md-3">
                    <div className="glass-card stat-card border-start border-4 border-success">
                        <div>
                            <div className="text-muted small fw-bold">CURRENT GPA</div>
                            <h3 className="fw-bold mb-0 text-success">{loading ? '...' : gpa}</h3>
                        </div>
                        <div className="stat-icon bg-success-soft text-success"><i className="fas fa-star"></i></div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="glass-card stat-card border-start border-4 border-primary">
                        <div>
                            <div className="text-muted small fw-bold">ENROLLED COURSES</div>
                            <h3 className="fw-bold mb-0">{loading ? '...' : results.length}</h3>
                        </div>
                        <div className="stat-icon bg-primary-soft text-primary"><i className="fas fa-book"></i></div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="glass-card stat-card border-start border-4 border-info">
                        <div>
                            <div className="text-muted small fw-bold">DEPARTMENT</div>
                            <h6 className="fw-bold mb-0 mt-1">{loading ? '...' : (profile.dept_name || 'N/A')}</h6>
                        </div>
                        <div className="stat-icon bg-info-soft text-info"><i className="fas fa-university"></i></div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className={`glass-card stat-card border-start border-4 ${pendingFees > 0 ? 'border-danger' : 'border-success'}`}>
                        <div>
                            <div className="text-muted small fw-bold">FEE STATUS</div>
                            <h5 className={`fw-bold mb-0 mt-1 ${pendingFees > 0 ? 'text-danger' : 'text-success'}`}>
                                {loading ? '...' : (pendingFees > 0 ? `${pendingFees} Pending` : 'Cleared')}
                            </h5>
                        </div>
                        <div className={`stat-icon ${pendingFees > 0 ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success'}`}>
                            <i className="fas fa-file-invoice-dollar"></i>
                        </div>
                    </div>
                </div>
            </div>

            <div className="row g-4">
                {/* Academic Results */}
                <div className="col-md-7">
                    <div className="glass-card h-100">
                        <h5 className="fw-bold mb-3"><i className="fas fa-graduation-cap me-2 text-primary"></i>Academic Performance</h5>
                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <thead className="table-light">
                                    <tr>
                                        <th>Course</th>
                                        <th>Credits</th>
                                        <th>Marks</th>
                                        <th>Grade</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {results.map((r, i) => (
                                        <tr key={i}>
                                            <td className="fw-bold">{r.course_name}</td>
                                            <td>{r.credit_hours}</td>
                                            <td>{r.marks_obtained !== null ? r.marks_obtained : <span className="text-muted">Pending</span>}</td>
                                            <td>
                                                {r.grade
                                                    ? <span className={`badge ${r.grade === 'A' ? 'bg-success' : r.grade === 'B' ? 'bg-primary' : r.grade === 'C' ? 'bg-warning text-dark' : 'bg-danger'}`}>{r.grade}</span>
                                                    : <span className="badge bg-secondary">N/A</span>
                                                }
                                            </td>
                                        </tr>
                                    ))}
                                    {results.length === 0 && (
                                        <tr><td colSpan="4" className="text-center text-muted py-3">No course enrollments found</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Quick Links + Fee Info */}
                <div className="col-md-5">
                    <div className="glass-card mb-4">
                        <h5 className="fw-bold mb-3"><i className="fas fa-wallet me-2 text-warning"></i>Fee Summary</h5>
                        {fees.map((f, i) => (
                            <div key={i} className="d-flex justify-content-between align-items-center p-2 border rounded mb-2">
                                <div>
                                    <div className="fw-bold small">Rs. {Number(f.amount).toLocaleString()}</div>
                                    <div className="text-muted" style={{fontSize:'11px'}}>Due: {new Date(f.due_date).toLocaleDateString()}</div>
                                </div>
                                <span className={`badge ${f.payment_status === 'Paid' ? 'bg-success' : 'bg-danger'}`}>
                                    {f.payment_status}
                                </span>
                            </div>
                        ))}
                        {fees.length === 0 && <p className="text-muted text-center small">No fee records</p>}
                    </div>
                    <div className="glass-card">
                        <h5 className="fw-bold mb-3"><i className="fas fa-link me-2 text-info"></i>Quick Access</h5>
                        <div className="d-grid gap-2">
                            <Link to="/results" className="btn btn-outline-primary text-start p-3 border-2 rounded-3">
                                <i className="fas fa-poll-h me-2"></i> View All Results
                            </Link>
                            <Link to="/attendance" className="btn btn-outline-info text-start p-3 border-2 rounded-3">
                                <i className="fas fa-calendar-check me-2"></i> Attendance History
                            </Link>
                            <Link to="/fees" className="btn btn-outline-warning text-start p-3 border-2 rounded-3">
                                <i className="fas fa-receipt me-2"></i> Fee Vouchers
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StudentDashboard;
