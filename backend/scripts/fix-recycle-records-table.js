require('dotenv').config();
const mysql = require('mysql2/promise');

async function fixRecycleRecordsTable() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Checking recycle_records table...\n');

        const [cols] = await connection.query('SHOW COLUMNS FROM recycle_records');
        const colNames = cols.map(c => c.Field);
        console.log('Existing columns:', colNames.join(', '));

        // Add missing columns
        if (!colNames.includes('damage_qty_units')) {
            console.log('\nAdding damage_qty_units column...');
            await connection.query('ALTER TABLE recycle_records ADD COLUMN damage_qty_units INT DEFAULT 0');
            console.log('✓ Added damage_qty_units');
        }

        if (!colNames.includes('damage_qty_kg')) {
            console.log('\nAdding damage_qty_kg column...');
            await connection.query('ALTER TABLE recycle_records ADD COLUMN damage_qty_kg DECIMAL(10, 2) NOT NULL');
            console.log('✓ Added damage_qty_kg');
        }

        console.log('\n✅ Recycle records table fixed successfully!');

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

fixRecycleRecordsTable();
