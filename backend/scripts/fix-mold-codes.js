require('dotenv').config();
const mysql = require('mysql2/promise');

async function fixMoldCodes() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Checking for molds with empty or NULL codes...\n');

        // Find molds with empty or NULL codes
        const [moldsWithEmptyCode] = await connection.query(
            "SELECT id, name, code FROM molds WHERE code IS NULL OR code = ''"
        );

        if (moldsWithEmptyCode.length > 0) {
            console.log(`Found ${moldsWithEmptyCode.length} molds with empty codes:`);
            moldsWithEmptyCode.forEach(m => console.log(`  - ID ${m.id}: ${m.name} (code: '${m.code}')`));

            console.log('\nDeleting molds with empty codes...');
            await connection.query("DELETE FROM molds WHERE code IS NULL OR code = ''");
            console.log('✓ Deleted molds with empty codes');
        } else {
            console.log('No molds with empty codes found');
        }

        // List all remaining molds
        const [allMolds] = await connection.query('SELECT id, name, code FROM molds ORDER BY id');
        console.log(`\nTotal molds in database: ${allMolds.length}`);
        if (allMolds.length > 0) {
            allMolds.forEach(m => console.log(`  - ${m.code}: ${m.name}`));
        }

        console.log('\n✅ Cleanup completed!');

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

fixMoldCodes();
