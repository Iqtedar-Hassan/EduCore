import React from 'react';
import axios from 'axios';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import StudentDashboard from './pages/StudentDashboard';
import Students from './pages/Students';
import Teachers from './pages/Teachers';
import Courses from './pages/Courses';
import Enrollments from './pages/Enrollments';
import Reports from './pages/Reports';
import Attendance from './pages/Attendance';
import Results from './pages/Results';
import Fees from './pages/Fees';
import Departments from './pages/Departments';
import './styles/style.css';

const Sidebar = () => {
    const location = useLocation();
    const role = localStorage.getItem('role') || 'Student';

    return (
        <div className="sidebar">
            <h2 className="text-gradient fw-bold">EduCore</h2>
            <div className="nav flex-column">
                <Link to="/dashboard" className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}>
                    <i className="fas fa-home me-2"></i> Dashboard
                </Link>

                {/* ADMIN ONLY LINKS */}
                {role === 'Admin' && (
                    <>
                        <Link to="/students" className={`nav-link ${location.pathname === '/students' ? 'active' : ''}`}>
                            <i className="fas fa-user-graduate me-2"></i> Student Registry
                        </Link>
                        <Link to="/teachers" className={`nav-link ${location.pathname === '/teachers' ? 'active' : ''}`}>
                            <i className="fas fa-chalkboard-teacher me-2"></i> Faculty Desk
                        </Link>
                        <Link to="/courses" className={`nav-link ${location.pathname === '/courses' ? 'active' : ''}`}>
                            <i className="fas fa-book me-2"></i> Course Catalog
                        </Link>
                        <Link to="/enrollments" className={`nav-link ${location.pathname === '/enrollments' ? 'active' : ''}`}>
                            <i className="fas fa-user-plus me-2"></i> Enrollment Desk
                        </Link>
                        <Link to="/fees" className={`nav-link ${location.pathname === '/fees' ? 'active' : ''}`}>
                            <i className="fas fa-wallet me-2"></i> Financial Records
                        </Link>
                        <Link to="/departments" className={`nav-link ${location.pathname === '/departments' ? 'active' : ''}`}>
                            <i className="fas fa-building me-2"></i> University Depts
                        </Link>
                        <Link to="/reports" className={`nav-link ${location.pathname === '/reports' ? 'active' : ''}`}>
                            <i className="fas fa-chart-line me-2"></i> Analytical Reports
                        </Link>
                    </>
                )}

                {/* TEACHER ONLY LINKS */}
                {role === 'Teacher' && (
                    <>
                        <Link to="/attendance" className={`nav-link ${location.pathname === '/attendance' ? 'active' : ''}`}>
                            <i className="fas fa-clipboard-check me-2"></i> Attendance
                        </Link>
                        <Link to="/results" className={`nav-link ${location.pathname === '/results' ? 'active' : ''}`}>
                            <i className="fas fa-poll-h me-2"></i> Manage Results
                        </Link>
                    </>
                )}

                {/* STUDENT ONLY LINKS */}
                {role === 'Student' && (
                    <>
                        <Link to="/attendance" className={`nav-link ${location.pathname === '/attendance' ? 'active' : ''}`}>
                            <i className="fas fa-calendar-alt me-2"></i> My Attendance
                        </Link>
                        <Link to="/results" className={`nav-link ${location.pathname === '/results' ? 'active' : ''}`}>
                            <i className="fas fa-graduation-cap me-2"></i> My Results
                        </Link>
                        <Link to="/fees" className={`nav-link ${location.pathname === '/fees' ? 'active' : ''}`}>
                            <i className="fas fa-wallet me-2"></i> Fee Status
                        </Link>
                    </>
                )}

                <Link to="/" onClick={() => localStorage.clear()} className="nav-link text-danger mt-5">
                    <i className="fas fa-sign-out-alt me-2"></i> Logout
                </Link>
            </div>
        </div>
    );
};

// Component to handle Dashboard redirection based on role
const RoleBasedDashboard = () => {
    const role = localStorage.getItem('role');
    if (role === 'Admin') return <AdminDashboard />;
    if (role === 'Teacher') return <TeacherDashboard />;
    if (role === 'Student') return <StudentDashboard />;
    return <Navigate to="/" />;
};

// Route Protection Component
const ProtectedRoute = ({ children, allowedRoles }) => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const roleMap = { 1: 'Admin', 2: 'Teacher', 3: 'Student' };
    const userRoleName = roleMap[user.role_id];

    if (!user.role_id) return <Navigate to="/" />;
    if (!allowedRoles.includes(userRoleName)) {
        return <Navigate to="/dashboard" />;
    }
    return children;
};

// Global Axios Error Handling
axios.interceptors.response.use(
    response => response,
    error => {
        if (error.response) {
            const status = error.response.status;
            if (status === 403) alert("Security Alert: You do not have permission for this operation.");
            else if (status === 401) alert("Session Expired: Please login again.");
            else alert(error.response.data.message || "System Error: Database operation failed.");
        } else {
            alert("Network Error: Could not connect to the server.");
        }
        return Promise.reject(error);
    }
);

function App() {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<Login />} />
                <Route path="/*" element={
                    <div className="d-flex">
                        <Sidebar />
                        <div className="main-content flex-grow-1">
                            <Routes>
                                <Route path="/dashboard" element={<RoleBasedDashboard />} />
                                
                                {/* Protected Routes */}
                                <Route path="/students" element={<ProtectedRoute allowedRoles={['Admin', 'Teacher']}><Students /></ProtectedRoute>} />
                                <Route path="/teachers" element={<ProtectedRoute allowedRoles={['Admin']}><Teachers /></ProtectedRoute>} />
                                <Route path="/courses" element={<ProtectedRoute allowedRoles={['Admin', 'Teacher']}><Courses /></ProtectedRoute>} />
                                <Route path="/enrollments" element={<ProtectedRoute allowedRoles={['Admin']}><Enrollments /></ProtectedRoute>} />
                                <Route path="/reports" element={<ProtectedRoute allowedRoles={['Admin']}><Reports /></ProtectedRoute>} />
                                <Route path="/attendance" element={<ProtectedRoute allowedRoles={['Teacher', 'Student']}><Attendance /></ProtectedRoute>} />
                                <Route path="/results" element={<ProtectedRoute allowedRoles={['Teacher', 'Student']}><Results /></ProtectedRoute>} />
                                <Route path="/fees" element={<ProtectedRoute allowedRoles={['Admin', 'Student']}><Fees /></ProtectedRoute>} />
                                <Route path="/departments" element={<ProtectedRoute allowedRoles={['Admin']}><Departments /></ProtectedRoute>} />
                                
                                {/* Fallback */}
                                <Route path="*" element={<Navigate to="/dashboard" />} />
                            </Routes>
                        </div>
                    </div>
                } />
            </Routes>
        </Router>
    );
}

export default App;
