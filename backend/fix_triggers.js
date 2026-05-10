const db = require('./db');

async function fixTriggers() {
    try {
        console.log('--- Dropping old triggers ---');
        await db.query('DROP TRIGGER IF EXISTS trg_calculate_grading');
        await db.query('DROP TRIGGER IF EXISTS trg_calculate_grading_insert');
        await db.query('DROP TRIGGER IF EXISTS trg_calculate_grading_update');

        console.log('--- Creating trg_calculate_grading_insert ---');
        await db.query(`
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
            END
        `);

        console.log('--- Creating trg_calculate_grading_update ---');
        await db.query(`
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
            END
        `);

        console.log('✅ Database triggers updated with new grading criteria!');
    } catch (err) {
        console.error('❌ Error updating triggers:', err.message);
    } finally {
        process.exit();
    }
}

fixTriggers();
