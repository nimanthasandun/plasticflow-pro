require('dotenv').config();
const mysql = require('mysql2/promise');

async function createProductionMaterialsTable() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Creating production_materials table...\n');

        await connection.query(`
      CREATE TABLE IF NOT EXISTS production_materials (
        id INT AUTO_INCREMENT PRIMARY KEY,
        production_job_id INT NOT NULL,
        material_id INT NOT NULL,
        quantity DECIMAL(10, 2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (production_job_id) REFERENCES production_jobs(id) ON DELETE CASCADE,
        FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE RESTRICT,
        INDEX idx_production_job_id (production_job_id),
        INDEX idx_material_id (material_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

        console.log('✓ Production materials table created');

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

createProductionMaterialsTable();
