const mysql = require('mysql2/promise');
const fs = require('fs').promises;
const path = require('path');
require('dotenv').config();

async function runMigration() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT,
        multipleStatements: true
    });

    try {
        console.log('Running production_outputs_table migration...');

        const migrationPath = path.join(__dirname, '../migrations/production_outputs_table.sql');
        const sql = await fs.readFile(migrationPath, 'utf8');

        await connection.query(sql);

        console.log('✓ Migration completed successfully!');
        console.log('✓ production_outputs table created');

    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    } finally {
        await connection.end();
    }
}

runMigration();
