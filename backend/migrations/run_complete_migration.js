const db = require('../config/db');
const fs = require('fs');
const path = require('path');

async function runCompleteMigration() {
    try {
        console.log('🔄 Running complete database schema migration...');
        console.log('This will create all 17 tables for PlasticFlow Pro\n');

        const sqlPath = path.join(__dirname, 'complete_database_schema.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        // Split by semicolons and execute each statement
        const statements = sql.split(';').filter(stmt => stmt.trim().length > 0);

        console.log(`Found ${statements.length} SQL statements to execute\n`);

        for (let i = 0; i < statements.length; i++) {
            const statement = statements[i].trim();
            if (statement) {
                // Extract table name from CREATE TABLE statement
                const match = statement.match(/CREATE TABLE IF NOT EXISTS (\w+)/i);
                if (match) {
                    const tableName = match[1];
                    console.log(`✓ Creating table: ${tableName}`);
                }
                await db.query(statement);
            }
        }

        console.log('\n✅ Complete database schema migration completed successfully!');
        console.log('\nTables created:');
        console.log('  1. users');
        console.log('  2. business_partners');
        console.log('  3. materials');
        console.log('  4. material_transactions');
        console.log('  5. machines');
        console.log('  6. molds');
        console.log('  7. production_jobs');
        console.log('  8. finished_products');
        console.log('  9. recycle_records');
        console.log(' 10. product_assemblies');
        console.log(' 11. product_assembly_components');
        console.log(' 12. packing_batches');
        console.log(' 13. packing_costs');
        console.log(' 14. sales');
        console.log(' 15. sale_items');
        console.log(' 16. payments');
        console.log(' 17. maintenance_records');

        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        console.error(error);
        process.exit(1);
    }
}

runCompleteMigration();
