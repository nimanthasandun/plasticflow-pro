require('dotenv').config();
const mysql = require('mysql2/promise');

async function fixProductionJobsTable() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Fixing production_jobs table...\n');

        // Drop incorrect foreign key on material_id
        console.log('Dropping incorrect material_id FK...');
        try {
            await connection.query('ALTER TABLE production_jobs DROP FOREIGN KEY production_jobs_ibfk_4');
            console.log('✓ Dropped FK');
        } catch (e) {
            console.log('  FK not found or already dropped');
        }

        // Make operator_id nullable
        console.log('\nMaking operator_id nullable...');
        await connection.query('ALTER TABLE production_jobs MODIFY operator_id INT NULL');
        console.log('✓ Made operator_id nullable');

        console.log('\n✅ Fixes completed successfully!');

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

fixProductionJobsTable();
