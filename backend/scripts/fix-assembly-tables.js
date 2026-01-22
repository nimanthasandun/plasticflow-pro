require('dotenv').config();
const mysql = require('mysql2/promise');

async function fixAssemblyTables() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Checking product_assemblies table...\n');

        const [cols] = await connection.query('SHOW COLUMNS FROM product_assemblies');
        const colNames = cols.map(c => c.Field);
        console.log('Existing columns:', colNames.join(', '));

        // Add missing columns
        if (!colNames.includes('assembly_date')) {
            console.log('\nAdding assembly_date column...');
            await connection.query('ALTER TABLE product_assemblies ADD COLUMN assembly_date DATE NOT NULL');
            console.log('✓ Added assembly_date');
        }

        if (!colNames.includes('quantity')) {
            console.log('\nAdding quantity column...');
            await connection.query('ALTER TABLE product_assemblies ADD COLUMN quantity INT NOT NULL');
            console.log('✓ Added quantity');
        }

        if (!colNames.includes('notes')) {
            console.log('\nAdding notes column...');
            await connection.query('ALTER TABLE product_assemblies ADD COLUMN notes TEXT');
            console.log('✓ Added notes');
        }

        if (!colNames.includes('created_by')) {
            console.log('\nAdding created_by column...');
            await connection.query('ALTER TABLE product_assemblies ADD COLUMN created_by INT');
            await connection.query('ALTER TABLE product_assemblies ADD FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL');
            console.log('✓ Added created_by');
        }

        console.log('\n✅ Assembly tables fixed successfully!');

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

fixAssemblyTables();
