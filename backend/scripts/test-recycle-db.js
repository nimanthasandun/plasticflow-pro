const mysql = require('mysql2/promise');
require('dotenv').config();

async function testRecycleDamage() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'plasticflow'
    });

    try {
        console.log('Testing recycle_records table...\n');

        // Check table structure
        const [columns] = await connection.query('DESCRIBE recycle_records');
        console.log('Table structure:');
        console.table(columns.map(col => ({ Field: col.Field, Type: col.Type, Null: col.Null })));

        // Check if there are any records
        const [records] = await connection.query('SELECT * FROM recycle_records LIMIT 5');
        console.log(`\nTotal records: ${records.length}`);
        if (records.length > 0) {
            console.log('Sample records:');
            console.table(records);
        }

        // Check materials table for RECYCLE material
        const [materials] = await connection.query(`
      SELECT * FROM materials WHERE code = 'RECYCLE'
    `);
        console.log('\nRecycle material:');
        console.table(materials);

        console.log('\n✅ Database check complete!');

    } catch (error) {
        console.error('❌ Error:', error.message);
        throw error;
    } finally {
        await connection.end();
    }
}

testRecycleDamage()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
