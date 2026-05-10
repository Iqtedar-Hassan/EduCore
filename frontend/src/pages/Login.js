import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Login = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            console.log("Sending Login Request:", { username, password });
            const res = await axios.post('http://localhost:5000/api/login', { username, password });

            if (res.data.success) {
                // Map role_id to role_name for the Sidebar
                const roles = { 1: 'Admin', 2: 'Teacher', 3: 'Student' };
                const userRole = roles[parseInt(res.data.user.role_id)] || 'Student';

                localStorage.setItem('role', userRole);
                localStorage.setItem('user', JSON.stringify(res.data.user));
                navigate('/dashboard');
            } else {
                alert(res.data.message || 'Invalid credentials');
            }
        } catch (err) {
            console.error("Login Error:", err);
            alert('Server error. Please try again later.');
        }
    };

    return (
        <div className="login-container">
            <div className="login-card text-center">
                <i className="fas fa-graduation-cap fa-3x text-primary mb-3"></i>
                <h2 className="fw-bold">EduCore</h2>
                <p className="text-muted mb-4">Smart Academic Management</p>

                <form onSubmit={handleSubmit}>
                    <div className="mb-3 text-start">
                        <label className="form-label small">Username</label>
                        <input
                            type="text"
                            className="form-control"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="admin"
                            required
                        />
                    </div>
                    <div className="mb-4 text-start">
                        <label className="form-label small">Password</label>
                        <input
                            type="password"
                            className="form-control"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="admin123"
                            required
                        />
                    </div>
                    <button type="submit" className="btn btn-primary w-100 py-2 fw-bold">Sign In</button>
                </form>
                <div className="mt-3 text-muted small">Forget Password ?</div>
            </div>
        </div>
    );
};

export default Login;
