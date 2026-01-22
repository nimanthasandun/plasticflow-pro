require('dotenv').config();
const mysql = require('mysql2/promise');

async function addReferenceColumns() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Checking material_transactions table...\n');

        const [cols] = await connection.query('SHOW COLUMNS FROM material_transactions');
        const colNames = cols.map(c => c.Field);

        if (!colNames.includes('reference_type')) {
            console.log('Adding reference_type column...');
            await connection.query('ALTER TABLE material_transactions ADD COLUMN reference_type VARCHAR(50)');
            console.log('✓ Added reference_type');
        } else {
            console.log('✓ reference_type already exists');
        }

        if (!colNames.includes('reference_id')) {
            console.log('Adding reference_id column...');
            await connection.query('ALTER TABLE material_transactions ADD COLUMN reference_id INT');
            console.log('✓ Added reference_id');
        } else {
            console.log('✓ reference_id already exists');
        }

        console.log('\n✅ Migration completed successfully!');

    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

addReferenceColumns();
