require('dotenv').config();
const mysql = require('mysql2/promise');

async function addMachineCodeColumn() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Adding code column to machines table...');

        await connection.query(`
      ALTER TABLE machines 
      ADD COLUMN code VARCHAR(50) UNIQUE NOT NULL AFTER id
    `);
        console.log('✓ Code column added');

        await connection.query(`
      CREATE INDEX idx_code ON machines(code)
    `);
        console.log('✓ Index created');

        console.log('\n✅ Migration completed successfully!');

    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        if (error.message.includes('Duplicate column name')) {
            console.log('⚠️  Code column already exists');
        } else {
            process.exit(1);
        }
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

addMachineCodeColumn();
