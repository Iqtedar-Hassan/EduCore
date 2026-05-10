-- ========================================================
-- PROJECT: EduCore - Smart Academic & Campus Management System
-- DATABASE: acadex_db 
-- ========================================================

DROP DATABASE IF EXISTS acadex_db;
CREATE DATABASE acadex_db;
USE acadex_db;

-- 1. ROLES & USERS (Security & Authentication)
CREATE TABLE roles (
    role_id INT PRIMARY KEY AUTO_INCREMENT,
    role_name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    role_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_role FOREIGN KEY (role_id) REFERENCES roles(role_id)
);

-- 2. DEPARTMENTS
CREATE TABLE departments (
    dept_id INT PRIMARY KEY AUTO_INCREMENT,
    dept_name VARCHAR(100) NOT NULL UNIQUE,
    dept_code VARCHAR(10) NOT NULL UNIQUE,
    head_of_dept VARCHAR(100) NOT NULL
);

-- 3. TEACHERS & STUDENTS
CREATE TABLE teachers (
    teacher_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT UNIQUE NOT NULL,
    dept_id INT NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    designation VARCHAR(50),
    salary DECIMAL(10,2) CHECK (salary > 0),
    supervisor_id INT NULL, -- Self Join Relationship
    CONSTRAINT fk_teacher_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_teacher_dept FOREIGN KEY (dept_id) REFERENCES departments(dept_id),
    CONSTRAINT fk_teacher_super FOREIGN KEY (supervisor_id) REFERENCES teachers(teacher_id)
);

CREATE TABLE students (
    student_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT UNIQUE NOT NULL,
    dept_id INT NOT NULL,
    reg_no VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    dob DATE,
    gender ENUM('Male', 'Female', 'Other'),
    current_gpa DECIMAL(3,2) DEFAULT 0.00 CHECK (current_gpa BETWEEN 0 AND 4.0),
    CONSTRAINT fk_student_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_student_dept FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);

-- 4. COURSES & ENROLLMENTS
CREATE TABLE courses (
    course_id INT PRIMARY KEY AUTO_INCREMENT,
    dept_id INT NOT NULL,
    course_code VARCHAR(10) NOT NULL UNIQUE,
    course_name VARCHAR(100) NOT NULL,
    credit_hours INT NOT NULL CHECK (credit_hours BETWEEN 1 AND 4),
    CONSTRAINT fk_course_dept FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);

CREATE TABLE enrollments (
    enrollment_id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    course_id INT NOT NULL,
    teacher_id INT NOT NULL,
    enrollment_date DATE DEFAULT (CURRENT_DATE),
    CONSTRAINT fk_en_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
    CONSTRAINT fk_en_course FOREIGN KEY (course_id) REFERENCES courses(course_id) ON DELETE CASCADE,
    CONSTRAINT fk_en_teacher FOREIGN KEY (teacher_id) REFERENCES teachers(teacher_id) ON DELETE CASCADE,
    UNIQUE(student_id, course_id) -- UNIQUE constraint
);

-- 5. ATTENDANCE, RESULTS & FEES
CREATE TABLE attendance (
    attendance_id INT PRIMARY KEY AUTO_INCREMENT,
    enrollment_id INT NOT NULL,
    attendance_date DATE NOT NULL,
    status ENUM('Present', 'Absent', 'Late') DEFAULT 'Present',
    CONSTRAINT fk_att_enroll FOREIGN KEY (enrollment_id) REFERENCES enrollments(enrollment_id) ON DELETE CASCADE,
    UNIQUE(enrollment_id, attendance_date)
);

CREATE TABLE results (
    result_id INT PRIMARY KEY AUTO_INCREMENT,
    enrollment_id INT UNIQUE NOT NULL,
    marks_obtained DECIMAL(5,2) NOT NULL CHECK (marks_obtained BETWEEN 0 AND 100),
    grade VARCHAR(2),
    gp DECIMAL(3,2),
    CONSTRAINT fk_res_enroll FOREIGN KEY (enrollment_id) REFERENCES enrollments(enrollment_id) ON DELETE CASCADE
);

CREATE TABLE fees (
    fee_id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    due_date DATE NOT NULL,
    payment_status ENUM('Paid', 'Pending') DEFAULT 'Pending',
    CONSTRAINT fk_fee_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE
);

-- 6. VIEWS (Database Concepts)

-- View for Student Result Analysis
CREATE VIEW student_result_view AS
SELECT 
    s.reg_no, s.full_name, c.course_name, r.marks_obtained, r.grade, r.gp
FROM students s
JOIN enrollments e ON s.student_id = e.student_id
JOIN courses c ON e.course_id = c.course_id
JOIN results r ON e.enrollment_id = r.enrollment_id;

-- View for Attendance Percentage
CREATE VIEW attendance_summary_view AS
SELECT 
    s.reg_no, s.full_name, c.course_name,
    COUNT(a.attendance_id) as total_classes,
    SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as attended,
    (SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) / COUNT(a.attendance_id)) * 100 as percentage
FROM students s
JOIN enrollments e ON s.student_id = e.student_id
JOIN courses c ON e.course_id = c.course_id
JOIN attendance a ON e.enrollment_id = a.enrollment_id
GROUP BY s.student_id, c.course_id;

-- 7. TRIGGERS (Advanced Database Concepts)

DELIMITER //
CREATE TRIGGER trg_calculate_grading_insert
BEFORE INSERT ON results
FOR EACH ROW
BEGIN
    IF NEW.marks_obtained >= 90 THEN SET NEW.grade = 'A+', NEW.gp = 4.0;
    ELSEIF NEW.marks_obtained >= 80 THEN SET NEW.grade = 'A', NEW.gp = 3.7;
    ELSEIF NEW.marks_obtained >= 70 THEN SET NEW.grade = 'B', NEW.gp = 3.0;
    ELSEIF NEW.marks_obtained >= 60 THEN SET NEW.grade = 'C', NEW.gp = 2.5;
    ELSEIF NEW.marks_obtained >= 50 THEN SET NEW.grade = 'D', NEW.gp = 2.0;
    ELSE SET NEW.grade = 'F', NEW.gp = 0.0;
    END IF;
END //

CREATE TRIGGER trg_calculate_grading_update
BEFORE UPDATE ON results
FOR EACH ROW
BEGIN
    IF NEW.marks_obtained >= 90 THEN SET NEW.grade = 'A+', NEW.gp = 4.0;
    ELSEIF NEW.marks_obtained >= 80 THEN SET NEW.grade = 'A', NEW.gp = 3.7;
    ELSEIF NEW.marks_obtained >= 70 THEN SET NEW.grade = 'B', NEW.gp = 3.0;
    ELSEIF NEW.marks_obtained >= 60 THEN SET NEW.grade = 'C', NEW.gp = 2.5;
    ELSEIF NEW.marks_obtained >= 50 THEN SET NEW.grade = 'D', NEW.gp = 2.0;
    ELSE SET NEW.grade = 'F', NEW.gp = 0.0;
    END IF;
END //
DELIMITER ;

-- 8. STORED PROCEDURES (Database Concepts)

DELIMITER //
CREATE PROCEDURE sp_enroll_student_safe(
    IN p_student_id INT, 
    IN p_course_id INT, 
    IN p_teacher_id INT
)
BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
    END;

    START TRANSACTION;
        INSERT INTO enrollments (student_id, course_id, teacher_id) 
        VALUES (p_student_id, p_course_id, p_teacher_id);
    COMMIT;
END //
DELIMITER ;

-- 9. SAMPLE DATA (Pakistani Context)

INSERT INTO roles (role_name) VALUES ('Admin'), ('Teacher'), ('Student');

INSERT INTO departments (dept_name, dept_code, head_of_dept) VALUES
('Faculty of Computing', 'FC',  'DR Musharaf'),
('Bio Medical',          'BME', 'Sir Ehsan Ullah'),
('FEAS',                 'RE',  'Sir Islam'),
('Media Sciences',       'DSS', 'Sir Sajid Qureshi'),
('Electrical dept',      'OOP', 'Sir Zabeeh'),
('Islamic dept',         'DS',  'Sir Ahmed Hamidi');

-- 1 Admin
INSERT INTO users (username, password, email, role_id) VALUES ('admin', 'admin123', 'admin@educore.edu', 1);

-- Teachers
INSERT INTO users (username, password, email, role_id) VALUES 
('Shabbir.Hassan', 'pass123', 'shabbir@edu.pk', 2), ('Ihtisham', 'pass123', 'ihtisham@edu.pk', 2), ('Sadaqat.Ali', 'pass123', 'sadaqat@edu.pk', 2);
INSERT INTO teachers (user_id, dept_id, full_name, designation, salary) VALUES
(2, 1, 'Sir Shabbir Hassan', 'Professor', 150000), (3, 2, 'Sir Ihtisham', 'Associate Professor', 120000), (4, 3, 'Sir Sadaqat Ali', 'Assistant Professor', 95000);

-- Students
INSERT INTO users (username, password, email, role_id) VALUES 
('m.Adeel', 'pass123', 'm.Adeel@edu.pk', 3), ('iqtedar.Hassan', 'pass123', 'iqi.hassan@edu.pk', 3), ('shakeel.khan', 'pass123', 'shakeel@edu.pk', 3);
INSERT INTO students (user_id, dept_id, reg_no, full_name, dob, gender) VALUES
(5, 1, 'FA22-BSE-001', 'M Adeel', '2003-05-12', 'Male'), (6, 1, 'FA22-BSE-002', 'Iqtedar Hassan', '2002-11-20', 'Male'), (7, 2, 'FA22-BCS-001', 'Shakeel Khan', '2004-01-15', 'Male');

-- Courses
INSERT INTO courses (dept_id, course_code, course_name, credit_hours) VALUES
(1, 'SE-101', 'Programming Fundamentals', 4), (1, 'SE-401', 'Database Systems', 4), (2, 'CS-301', 'Data Structures', 3);