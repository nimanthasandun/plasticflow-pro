const db = require('../config/db');
const fs = require('fs');
const path = require('path');

async function runMigration() {
    try {
        console.log('🔄 Running sales tables migration...');

        const sqlPath = path.join(__dirname, 'create_sales_table.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        // Split by semicolon to execute multiple statements
        const statements = sql.split(';').filter(stmt => stmt.trim());

        for (const statement of statements) {
            if (statement.trim()) {
                await db.query(statement);
            }
        }

        console.log('✅ Sales tables migration completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    }
}

runMigration();
