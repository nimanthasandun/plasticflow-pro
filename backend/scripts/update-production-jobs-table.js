require('dotenv').config();
const mysql = require('mysql2/promise');

async function updateProductionJobsTable() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Updating production_jobs table...\n');

        // Check current columns
        const [columns] = await connection.query(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'production_jobs'
    `);

        const existingColumns = columns.map(c => c.COLUMN_NAME);
        console.log('Existing columns:', existingColumns.join(', '));

        // Add job_number if missing
        if (!existingColumns.includes('job_number')) {
            console.log('\nAdding job_number column...');
            await connection.query(`
        ALTER TABLE production_jobs 
        ADD COLUMN job_number VARCHAR(50) UNIQUE AFTER id
      `);
            console.log('✓ Added job_number column');
        }

        // Add operator_id if missing
        if (!existingColumns.includes('operator_id')) {
            console.log('\nAdding operator_id column...');
            await connection.query(`
        ALTER TABLE production_jobs 
        ADD COLUMN operator_id INT AFTER mold_id
      `);
            await connection.query(`
        ALTER TABLE production_jobs 
        ADD FOREIGN KEY (operator_id) REFERENCES operators(id) ON DELETE SET NULL
      `);
            console.log('✓ Added operator_id column');
        }

        // Add product_name if missing
        if (!existingColumns.includes('product_name')) {
            console.log('\nAdding product_name column...');
            await connection.query(`
        ALTER TABLE production_jobs 
        ADD COLUMN product_name VARCHAR(255) AFTER operator_id
      `);
            console.log('✓ Added product_name column');
        }

        // Add finished_product_id if missing
        if (!existingColumns.includes('finished_product_id')) {
            console.log('\nAdding finished_product_id column...');
            await connection.query(`
        ALTER TABLE production_jobs 
        ADD COLUMN finished_product_id INT AFTER product_name
      `);
            await connection.query(`
        ALTER TABLE production_jobs 
        ADD FOREIGN KEY (finished_product_id) REFERENCES finished_products(id) ON DELETE SET NULL
      `);
            console.log('✓ Added finished_product_id column');
        }

        console.log('\n✅ Migration completed successfully!');

    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('⚠️  Column already exists');
        } else {
            process.exit(1);
        }
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

updateProductionJobsTable();
