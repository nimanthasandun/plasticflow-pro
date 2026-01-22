const db = require('../config/db');
const fs = require('fs');
const path = require('path');

async function runMigration() {
    try {
        console.log('🔄 Updating packing_costs table schema...');

        const sqlPath = path.join(__dirname, 'update_packing_costs_schema.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        // Split by semicolon to execute multiple statements
        const statements = sql.split(';').filter(stmt => stmt.trim());

        for (const statement of statements) {
            if (statement.trim()) {
                await db.query(statement);
            }
        }

        console.log('✅ Packing costs schema update completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    }
}

runMigration();
