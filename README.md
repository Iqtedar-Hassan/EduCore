# EduCore — Smart Academic & Campus Management System

### 🎓  Database Systems Project

**EduCore** is a comprehensive university management portal designed to showcase advanced database concepts integrated with a modern full-stack architecture. Built using **React.js**, **Express.js**, and **MySQL**, the project emphasizes relational integrity, role-based authorization, and analytical reporting.

---

### 🌟 Key Features

#### 🛡️ Role-Based Access Control (RBAC)
The system implements a multi-tier authorization layer to ensure data security and role-specific functionality:
*   **Admin Portal**: Full control over students, teachers, departments, and financial records. Access to global system analytics and reports.
*   **Teacher Portal**: Focused on academic management, including attendance tracking, result entry, and course scheduling.
*   **Student Portal**: Personalized dashboard for viewing grades, attendance history, and fee status.

#### 📊 Database Excellence (MySQL)
*   **3NF Normalization**: Optimized schema for zero data redundancy.
*   **Automated Grading**: SQL Triggers handle automatic GPA and grade calculation based on marks.
*   **Stored Procedures**: Used for safe, transactional student enrollments.
*   **Analytical Views**: Pre-computed views for complex reports like `student_result_view`.
*   **Self-Join Relationship**: Implemented for teacher supervision/hierarchy logic.

#### ⚡ Modern Web Stack
*   **React + Chart.js**: Dynamic, glassmorphic UI with real-time data visualization.
*   **Express Middleware**: Lightweight backend route protection for secure API access.
*   **Simple & Educational**: Implementation avoids complex libraries (no JWT/Bcrypt) to remain viva-friendly and easy to explain.

---

### 🚀 Setup Instructions

#### 1. Database Configuration
1.  Open **MySQL Workbench** or any SQL client.
2.  Execute the script located at `sql/acadex_db.sql`.
3.  (Optional) Verify connection settings in `backend/db.js`.

#### 2. Backend Installation
```bash
cd backend
npm install
node server.js
```
*The server will start on `http://localhost:5000`.*

#### 3. Frontend Installation
```bash
cd frontend
npm install
npm start
```
*The application will open on `http://localhost:3000` (or `3001`).*

---

### 🔑 Test Credentials

| Role | Username | Password |
| :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` |
| **Teacher** | `Ihtisham` | `pass123` |
| **Student** | `iqtedar.Hassan` | `pass123` |

---

### 🛠️ Project Structure
*   `backend/`: Express.js server, MySQL connection, and protected API routes.
*   `frontend/`: React components, Role-based routing, and Dashboard layouts.
*   `sql/`: Complete database schema, triggers, views, and sample data.
