const db = require('./db');

async function updateDepartments() {
    try {
        await db.query('SET FOREIGN_KEY_CHECKS = 0');
        await db.query('TRUNCATE TABLE departments');
        await db.query('SET FOREIGN_KEY_CHECKS = 1');

        await db.query(`
            INSERT INTO departments (dept_id, dept_name, dept_code, head_of_dept) VALUES
            (1, 'Faculty of Computing', 'FC',  'DR Musharaf'),
            (2, 'Bio Medical',          'BME', 'Sir Ehsan Ullah'),
            (3, 'FEAS',                 'RE',  'Sir Islam'),
            (4, 'Media Sciences',       'DSS', 'Sir Sajid Qureshi'),
            (5, 'Electrical dept',      'OOP', 'Sir Zabeeh'),
            (6, 'Islamic dept',         'DS',  'Sir Ahmed Hamidi')
        `);

        const [rows] = await db.query('SELECT * FROM departments ORDER BY dept_id');
        console.log('\n✅ Departments updated successfully:\n');
        rows.forEach(r => console.log(`  [${r.dept_id}] ${r.dept_name} (${r.dept_code}) — ${r.head_of_dept}`));
    } catch (err) {
        console.error('❌ Error:', err.message);
    } finally {
        process.exit();
    }
}

updateDepartments();
