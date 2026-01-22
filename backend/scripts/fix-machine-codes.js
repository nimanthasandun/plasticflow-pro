require('dotenv').config();
const mysql = require('mysql2/promise');

async function fixMachineCodes() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Checking for machines with empty or NULL codes...\n');

        // Find machines with empty or NULL codes
        const [machinesWithEmptyCode] = await connection.query(
            "SELECT id, name, code FROM machines WHERE code IS NULL OR code = ''"
        );

        if (machinesWithEmptyCode.length > 0) {
            console.log(`Found ${machinesWithEmptyCode.length} machines with empty codes:`);
            machinesWithEmptyCode.forEach(m => console.log(`  - ID ${m.id}: ${m.name} (code: '${m.code}')`));

            console.log('\nDeleting machines with empty codes...');
            await connection.query("DELETE FROM machines WHERE code IS NULL OR code = ''");
            console.log('✓ Deleted machines with empty codes');
        } else {
            console.log('No machines with empty codes found');
        }

        // List all remaining machines
        const [allMachines] = await connection.query('SELECT id, name, code FROM machines ORDER BY id');
        console.log(`\nTotal machines in database: ${allMachines.length}`);
        if (allMachines.length > 0) {
            allMachines.forEach(m => console.log(`  - ${m.code}: ${m.name}`));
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

fixMachineCodes();
