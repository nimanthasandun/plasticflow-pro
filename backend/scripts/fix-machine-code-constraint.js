require('dotenv').config();
const mysql = require('mysql2/promise');

async function fixMachineCodeConstraint() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Checking machines table indexes...\n');

        // Show current indexes
        const [indexes] = await connection.query('SHOW INDEX FROM machines');
        console.log('Current indexes:');
        indexes.forEach(idx => {
            console.log(`  - ${idx.Key_name} on ${idx.Column_name} (${idx.Non_unique ? 'non-unique' : 'unique'})`);
        });

        // Drop the problematic index if it exists
        try {
            console.log('\nDropping old machine_code index...');
            await connection.query('ALTER TABLE machines DROP INDEX machine_code');
            console.log('✓ Dropped machine_code index');
        } catch (e) {
            if (e.code === 'ER_CANT_DROP_FIELD_OR_KEY') {
                console.log('  Index machine_code does not exist, skipping');
            } else {
                throw e;
            }
        }

        // Drop idx_code if it exists
        try {
            console.log('Dropping idx_code index...');
            await connection.query('ALTER TABLE machines DROP INDEX idx_code');
            console.log('✓ Dropped idx_code index');
        } catch (e) {
            if (e.code === 'ER_CANT_DROP_FIELD_OR_KEY') {
                console.log('  Index idx_code does not exist, skipping');
            } else {
                throw e;
            }
        }

        // Create proper unique index
        console.log('\nCreating unique index on code column...');
        await connection.query('CREATE UNIQUE INDEX code ON machines(code)');
        console.log('✓ Created unique index');

        // Show final indexes
        const [finalIndexes] = await connection.query('SHOW INDEX FROM machines');
        console.log('\nFinal indexes:');
        finalIndexes.forEach(idx => {
            console.log(`  - ${idx.Key_name} on ${idx.Column_name} (${idx.Non_unique ? 'non-unique' : 'unique'})`);
        });

        console.log('\n✅ Index fix completed!');

    } catch (error) {
        console.error('❌ Error:', error.message);
        if (error.message.includes('Duplicate key name')) {
            console.log('⚠️  Index already exists with correct name');
        } else {
            process.exit(1);
        }
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

fixMachineCodeConstraint();
