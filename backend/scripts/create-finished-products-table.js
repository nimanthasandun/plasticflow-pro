require('dotenv').config();
const mysql = require('mysql2/promise');

async function createFinishedProductsTable() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Creating finished_products table...\n');

        await connection.query(`
      CREATE TABLE IF NOT EXISTS finished_products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_code VARCHAR(50) UNIQUE,
        name VARCHAR(255) NOT NULL,
        mold_id INT,
        total_produced INT DEFAULT 0,
        sold_qty INT DEFAULT 0,
        available_stock INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (mold_id) REFERENCES molds(id) ON DELETE SET NULL,
        INDEX idx_product_code (product_code),
        INDEX idx_available_stock (available_stock)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

        console.log('✓ Finished products table created');

        // Check if table has any data
        const [products] = await connection.query('SELECT COUNT(*) as count FROM finished_products');
        console.log(`\nTotal finished products in database: ${products[0].count}`);

        console.log('\n✅ Migration completed successfully!');

    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        if (error.message.includes('already exists')) {
            console.log('⚠️  Table already exists');
        } else {
            process.exit(1);
        }
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

createFinishedProductsTable();
