const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkMaterialsTable() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'plasticflow'
    });

    try {
        console.log('Checking materials table...\n');

        // Check table structure
        const [columns] = await connection.query('DESCRIBE materials');
        console.log('Materials table structure:');
        console.table(columns.map(col => ({ Field: col.Field, Type: col.Type, Key: col.Key })));

        // Try to insert RECYCLE material
        console.log('\nAttempting to insert RECYCLE material...');
        await connection.query(`
      INSERT IGNORE INTO materials (code, name, type, unit, reorder_level)
      VALUES ('RECYCLE', 'Recycle Material', 'raw', 'kg', 0)
    `);
        console.log('✅ INSERT IGNORE executed');

        // Check if it exists
        const [materials] = await connection.query(`
      SELECT * FROM materials WHERE code = 'RECYCLE'
    `);
        console.log('\nMaterials with code RECYCLE:');
        console.table(materials);

        // Check with type filter
        const [materialsWithType] = await connection.query(`
      SELECT * FROM materials WHERE code = 'RECYCLE' AND type = 'raw'
    `);
        console.log('\nMaterials with code RECYCLE and type raw:');
        console.table(materialsWithType);

        console.log('\n✅ Check complete!');

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error('Stack:', error.stack);
    } finally {
        await connection.end();
    }
}

checkMaterialsTable()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
