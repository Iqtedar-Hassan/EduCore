import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Reports = () => {
    const [resultsView, setResultsView] = useState([]);
    const [topStudents, setTopStudents] = useState([]);
    const [attendanceSummary, setAttendanceSummary] = useState([]);
    const [activeTab, setActiveTab] = useState('results');
    const [loading, setLoading] = useState(true);

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const config = { headers: { 'role-id': user.role_id } };

    useEffect(() => {
        Promise.all([
            axios.get('http://localhost:5000/api/reports/results-view', config),
            axios.get('http://localhost:5000/api/reports/top-students', config),
            axios.get('http://localhost:5000/api/reports/attendance-summary', config)
        ]).then(([rvRes, tsRes, atRes]) => {
            setResultsView(rvRes.data);
            setTopStudents(tsRes.data);
            setAttendanceSummary(atRes.data);
            setLoading(false);
        }).catch(err => {
            console.error(err);
            setLoading(false);
        });
    }, []);

    const gradeColor = (grade) => {
        if (grade === 'A+') return 'bg-success';
        if (grade === 'A') return 'bg-success';
        if (grade === 'B') return 'bg-primary';
        if (grade === 'C') return 'bg-info text-white';
        if (grade === 'D') return 'bg-warning text-dark';
        return 'bg-danger';
    };

    return (
        <div>
            <h2 className="fw-bold mb-4">University Analytical Reports</h2>

            {/* Tabs */}
            <div className="d-flex gap-2 mb-4">
                {[
                    { id: 'results', label: 'Results', icon: 'fa-poll-h', color: 'primary' },
                    { id: 'top', label: 'Top Students', icon: 'fa-trophy', color: 'warning' },
                    { id: 'attendance', label: 'Attendance', icon: 'fa-calendar-check', color: 'info' },
                ].map(tab => (
                    <button key={tab.id}
                        className={`btn ${activeTab === tab.id ? `btn-${tab.color}` : `btn-outline-${tab.color}`} border-2 px-4 py-2 fw-bold`}
                        onClick={() => setActiveTab(tab.id)}>
                        <i className={`fas ${tab.icon} me-2`}></i>{tab.label}
                    </button>
                ))}
            </div>

            {loading && <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>}

            {/* Academic Results Report */}
            {!loading && activeTab === 'results' && (
                <div className="glass-card">
                    <h5 className="fw-bold mb-4"><i className="fas fa-poll-h me-2 text-primary"></i>Student Academic Performance</h5>
                    <div className="table-responsive">
                        <table className="table table-hover align-middle">
                            <thead className="table-light">
                                <tr>
                                    <th>Reg #</th>
                                    <th>Student Name</th>
                                    <th>Course</th>
                                    <th>Marks</th>
                                    <th>Grade</th>
                                    <th>GP</th>
                                </tr>
                            </thead>
                            <tbody>
                                {resultsView.map((r, i) => (
                                    <tr key={i}>
                                        <td className="fw-bold text-primary">{r.reg_no}</td>
                                        <td className="fw-bold">{r.full_name}</td>
                                        <td>{r.course_name}</td>
                                        <td className="fw-bold">{r.marks_obtained}</td>
                                        <td><span className={`badge ${gradeColor(r.grade)}`}>{r.grade}</span></td>
                                        <td className="fw-bold">{r.gp}</td>
                                    </tr>
                                ))}
                                {resultsView.length === 0 && (
                                    <tr><td colSpan="6" className="text-center text-muted py-4">No results data available</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Top Students Report */}
            {!loading && activeTab === 'top' && (
                <div className="glass-card">
                    <h5 className="fw-bold mb-4"><i className="fas fa-trophy me-2 text-warning"></i>High Achievers List</h5>
                    <div className="row g-3">
                        {topStudents.map((s, i) => (
                            <div className="col-md-4" key={i}>
                                <div className="p-4 border rounded-3 bg-light position-relative overflow-hidden shadow-sm">
                                    <div className="position-absolute top-0 end-0 m-2">
                                        <span className="badge bg-warning text-dark px-3 py-2">#{i + 1} Rank</span>
                                    </div>
                                    <div className="fw-bold fs-5 text-dark mb-1">{s.full_name}</div>
                                    <div className="text-primary small fw-bold mb-1">{s.reg_no}</div>
                                    <div className="text-muted small mb-3">{s.dept_name}</div>
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="badge bg-success fs-6 px-4 py-2 shadow-sm">GPA: {s.current_gpa}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                        {topStudents.length === 0 && (
                            <div className="col-12 text-center text-muted py-4">No students identified as high achievers yet</div>
                        )}
                    </div>
                </div>
            )}

            {/* Attendance Summary Report */}
            {!loading && activeTab === 'attendance' && (
                <div className="glass-card">
                    <h5 className="fw-bold mb-4"><i className="fas fa-calendar-check me-2 text-info"></i>Detailed Attendance Summary</h5>
                    <div className="table-responsive">
                        <table className="table table-hover align-middle">
                            <thead className="table-light">
                                <tr>
                                    <th>Student</th>
                                    <th>Reg #</th>
                                    <th>Course</th>
                                    <th className="text-center">Total Classes</th>
                                    <th className="text-center">Attended</th>
                                    <th>Presence %</th>
                                </tr>
                            </thead>
                            <tbody>
                                {attendanceSummary.map((a, i) => (
                                    <tr key={i}>
                                        <td className="fw-bold">{a.full_name}</td>
                                        <td>{a.reg_no}</td>
                                        <td className="small">{a.course_name}</td>
                                        <td className="text-center fw-bold">{a.total_classes}</td>
                                        <td className="text-center text-success fw-bold">{a.present_count}</td>
                                        <td>
                                            <div className="d-flex align-items-center gap-2" style={{minWidth: '150px'}}>
                                                <div className="progress flex-grow-1" style={{height:'10px', borderRadius:'10px'}}>
                                                    <div
                                                        className={`progress-bar ${parseFloat(a.percentage) >= 75 ? 'bg-success' : 'bg-danger'}`}
                                                        style={{width: `${a.percentage}%`, borderRadius:'10px'}}>
                                                    </div>
                                                </div>
                                                <span className={`badge ${parseFloat(a.percentage) >= 75 ? 'bg-success' : 'bg-danger'} px-2 py-1`}>
                                                    {a.percentage}%
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {attendanceSummary.length === 0 && (
                                    <tr><td colSpan="6" className="text-center text-muted py-4">No attendance history found</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Reports;
