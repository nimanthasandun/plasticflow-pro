require('dotenv').config();
const mysql = require('mysql2/promise');

async function runMigration() {
    let connection;

    try {
        // Create connection
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Connected to database');

        // Add username column
        console.log('Adding username column...');
        await connection.query(`
      ALTER TABLE users 
      ADD COLUMN username VARCHAR(255) UNIQUE NOT NULL AFTER id
    `);
        console.log('✓ Username column added');

        // Add index
        console.log('Creating index...');
        await connection.query(`
      CREATE INDEX idx_username ON users(username)
    `);
        console.log('✓ Index created');

        // Update admin user
        console.log('Updating admin user...');
        await connection.query(`
      UPDATE users 
      SET username = 'admin' 
      WHERE email = 'admin@plasticflow.com'
    `);
        console.log('✓ Admin user updated with username "admin"');

        console.log('\n✅ Migration completed successfully!');

    } catch (error) {
        console.error('❌ Migration failed:', error.message);

        // If column already exists, that's okay
        if (error.message.includes('Duplicate column name')) {
            console.log('⚠️  Username column already exists, skipping...');
        } else {
            process.exit(1);
        }
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

runMigration();
