# EduCore — Academic Database System Project Report
**Tech Stack:** React, Node.js, Express, MySQL

---

### 1. Database Architecture (3NF Normalization)
The `acadex_db` is designed to follow strict **Third Normal Form (3NF)** rules to prevent data redundancy and ensure referential integrity.

*   **1st Normal Form (1NF)**: All columns contain atomic values. Each table has a Primary Key.
*   **2nd Normal Form (2NF)**: All non-key attributes are fully dependent on the Primary Key.
*   **3rd Normal Form (3NF)**: Removed transitive dependencies (e.g., Department names are in `departments`, not duplicated in `students`).

### 2. Relational Schema & Relationships
*   **One-to-Many**: One department has many students; One teacher teaches many courses.
*   **Many-to-Many**: Students and Courses are linked via the `enrollments` junction table.
*   **Self-Relationship**: The `teachers` table includes `supervisor_id` to implement faculty hierarchy.

### 3. Database Concepts Implemented

#### SQL Views
*   `student_result_view`: Uses **INNER JOINs** to combine results, students, and courses for simplified reporting.
*   `attendance_summary_view`: Uses **GROUP BY** and **Aggregations** to calculate attendance percentages.

#### SQL Triggers
*   `trg_calculate_grading`: Automatically assigns a **Letter Grade** and **GP** whenever a new record is inserted into the `results` table.

#### Stored Procedures & Transactions
*   `sp_enroll_student_safe`: Implements a **SQL Transaction** with `COMMIT` and `ROLLBACK` to ensure data integrity during student registration.

#### Advanced Queries
*   The dashboard uses **Aggregate Functions** (`COUNT`, `SUM`) and **Subqueries** to fetch real-time analytics.

---

### 4. Implementation Details
*   **Backend**: Node.js/Express server using **raw SQL queries** (via `mysql2`) to provide transparent data flow for educational purposes.
*   **Frontend**: React-based dashboard with **Chart.js** for visual data representation and **Axios** for API communication.
