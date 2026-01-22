require('dotenv').config();
const mysql = require('mysql2/promise');

async function createRecycleMaterial() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Creating Recycle Material...\n');

        // Check if it already exists
        const [existing] = await connection.query(
            'SELECT id FROM materials WHERE code = ?',
            ['RECYCLE']
        );

        if (existing.length > 0) {
            console.log('✓ Recycle Material already exists (ID:', existing[0].id, ')');
            await connection.end();
            return;
        }

        // Create the Recycle Material (without current_stock as it's calculated from transactions)
        const [result] = await connection.query(
            'INSERT INTO materials (code, name, type, unit, reorder_level) VALUES (?, ?, ?, ?, ?)',
            ['RECYCLE', 'Recycle Material', 'raw', 'kg', 0]
        );

        console.log('✓ Created Recycle Material successfully!');
        console.log('  ID:', result.insertId);
        console.log('  Code: RECYCLE');
        console.log('  Name: Recycle Material');
        console.log('  Type: raw');
        console.log('  Unit: kg');
        console.log('\n✅ Recycle Material is now available in Stock Overview!');
        console.log('   (Stock will show 0 kg until damage is recycled)');

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

createRecycleMaterial();
