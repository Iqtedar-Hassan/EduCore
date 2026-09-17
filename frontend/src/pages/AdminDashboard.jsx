import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
    const [stats, setStats] = useState({ students: 0, teachers: 0, courses: 0, enrollments: 0, revenue: 0, avgGpa: 0 });
    const [deptData, setDeptData] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const config = { headers: { 'role-id': user.role_id } };

    useEffect(() => {
        Promise.all([
            axios.get('http://localhost:5000/api/analytics', config),
            axios.get('http://localhost:5000/api/charts/departments', config)
        ]).then(([statsRes, deptRes]) => {
            setStats(statsRes.data);
            setDeptData(deptRes.data);
            setLoading(false);
        }).catch(err => {
            console.error(err);
            setLoading(false);
        });
    }, []);

    const statCards = [
        { label: 'Total Students', value: stats.students, icon: 'fa-user-graduate', color: 'primary', link: '/students' },
        { label: 'Active Faculty', value: stats.teachers, icon: 'fa-chalkboard-teacher', color: 'success', link: '/teachers' },
        { label: 'Courses Offered', value: stats.courses, icon: 'fa-book', color: 'info', link: '/courses' },
        { label: 'Avg. System GPA', value: stats.avgGpa, icon: 'fa-star', color: 'warning', link: '/reports' },
    ];

    const maxCount = Math.max(...deptData.map(d => d.student_count), 1);

    return (
        <div>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="fw-bold m-0">Admin Control Center</h2>
                    <p className="text-muted small mb-0">Welcome back, {user.username}</p>
                </div>
            </div>

            {/* Stat Cards */}
            <div className="row g-4 mb-4">
                {statCards.map((card, i) => (
                    <div className="col-md-3" key={i}>
                        <Link to={card.link} style={{ textDecoration: 'none' }}>
                            <div className={`glass-card stat-card border-start border-4 border-${card.color} h-100`}>
                                <div>
                                    <div className={`text-${card.color} small fw-bold text-uppercase`}>{card.label}</div>
                                    <h3 className="fw-bold mb-0 mt-1">{loading ? '...' : card.value}</h3>
                                </div>
                                <div className={`stat-icon bg-${card.color}-soft text-${card.color}`}>
                                    <i className={`fas ${card.icon}`}></i>
                                </div>
                            </div>
                        </Link>
                    </div>
                ))}
            </div>

            <div className="row g-4 mb-4">
                {/* Revenue Card */}
                <div className="col-md-4">
                    <div className="glass-card h-100">
                        <h5 className="fw-bold mb-3"><i className="fas fa-wallet me-2 text-success"></i>Financial Overview</h5>
                        <div className="p-4 bg-light rounded-3 text-center">
                            <div className="text-muted small mb-1">Total Revenue Collected</div>
                            <h2 className="fw-bold text-success">Rs. {Number(stats.revenue || 0).toLocaleString()}</h2>
                        </div>
                        <Link to="/fees" className="btn btn-sm btn-outline-success w-100 mt-3">
                            <i className="fas fa-arrow-right me-1"></i> Manage Fees
                        </Link>
                    </div>
                </div>

                {/* Department Chart */}
                <div className="col-md-8">
                    <div className="glass-card h-100">
                        <h5 className="fw-bold mb-3"><i className="fas fa-chart-bar me-2 text-primary"></i>Students per Department</h5>
                        {deptData.map((d, i) => (
                            <div key={i} className="mb-2">
                                <div className="d-flex justify-content-between small mb-1">
                                    <span className="fw-bold">{d.dept_name}</span>
                                    <span className="text-muted">{d.student_count} students</span>
                                </div>
                                <div className="progress" style={{ height: '10px' }}>
                                    <div
                                        className="progress-bar bg-primary"
                                        style={{ width: `${(d.student_count / maxCount) * 100}%`, borderRadius: '5px' }}
                                    ></div>
                                </div>
                            </div>
                        ))}
                        {deptData.length === 0 && <p className="text-muted text-center">No department data</p>}
                    </div>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="glass-card">
                <h5 className="fw-bold mb-3"><i className="fas fa-bolt me-2 text-warning"></i>Quick Actions</h5>
                <div className="row g-3">
                    {[
                        { to: '/students', icon: 'fa-user-plus', label: 'Register Student', color: 'primary' },
                        { to: '/teachers', icon: 'fa-chalkboard-teacher', label: 'Add Teacher', color: 'success' },
                        { to: '/courses', icon: 'fa-book', label: 'Manage Courses', color: 'info' },
                        { to: '/enrollments', icon: 'fa-user-plus', label: 'Enrollment Desk', color: 'secondary' },
                        { to: '/fees', icon: 'fa-wallet', label: 'Financial Records', color: 'warning' },
                        { to: '/reports', icon: 'fa-chart-line', label: 'View Reports', color: 'danger' },
                    ].map((action, i) => (
                        <div className="col-md-4" key={i}>
                            <Link to={action.to} className={`btn btn-outline-${action.color} w-100 text-start p-3 border-2 rounded-3`}>
                                <i className={`fas ${action.icon} me-2`}></i>{action.label}
                            </Link>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
