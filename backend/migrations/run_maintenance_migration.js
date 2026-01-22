const db = require('../config/db');
const fs = require('fs');
const path = require('path');

async function runMigration() {
    try {
        console.log('🔄 Running maintenance table migration...');

        const sqlPath = path.join(__dirname, 'create_maintenance_table.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        await db.query(sql);

        console.log('✅ Maintenance table migration completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    }
}

runMigration();
