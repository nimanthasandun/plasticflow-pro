const mysql = require('mysql2/promise');
require('dotenv').config();

async function setupRecycleRecordsTable() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'plasticflow'
    });

    try {
        console.log('Checking recycle_records table...');

        // Check if table exists
        const [tables] = await connection.query(`
      SHOW TABLES LIKE 'recycle_records'
    `);

        if (tables.length === 0) {
            console.log('Table does not exist. Creating recycle_records table...');

            await connection.query(`
        CREATE TABLE recycle_records (
          id INT AUTO_INCREMENT PRIMARY KEY,
          date DATE NOT NULL,
          product_name VARCHAR(255) NOT NULL,
          damage_qty_kg DECIMAL(10, 2) NOT NULL,
          damage_qty_units INT NOT NULL DEFAULT 0,
          material_id INT NOT NULL,
          created_by INT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_product_name (product_name),
          INDEX idx_date (date),
          INDEX idx_material_id (material_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

            console.log('✅ recycle_records table created successfully!');
        } else {
            console.log('✅ recycle_records table already exists');

            // Show table structure
            const [columns] = await connection.query(`
        DESCRIBE recycle_records
      `);
            console.log('Table structure:');
            console.table(columns);
        }

    } catch (error) {
        console.error('❌ Error setting up recycle_records table:', error.message);
        throw error;
    } finally {
        await connection.end();
    }
}

setupRecycleRecordsTable()
    .then(() => {
        console.log('\n✅ Setup complete!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n❌ Setup failed:', error);
        process.exit(1);
    });
