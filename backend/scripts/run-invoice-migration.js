const mysql = require('mysql2/promise');
const fs = require('fs').promises;
const path = require('path');
require('dotenv').config();

async function runMigration() {
    let connection;

    try {
        // Create connection
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'plasticflow_pro',
            multipleStatements: true
        });

        console.log('📊 Connected to database');

        // Read and execute sales table update migration
        console.log('📝 Updating sales table for invoice features...');
        const salesUpdateSQL = await fs.readFile(
            path.join(__dirname, '../migrations/update_sales_for_invoices.sql'),
            'utf8'
        );
        await connection.query(salesUpdateSQL);
        console.log('✅ Sales table updated successfully');

        // Read and execute customer payments table migration
        console.log('📝 Creating customer_payments table...');
        const paymentsTableSQL = await fs.readFile(
            path.join(__dirname, '../migrations/create_customer_payments_table.sql'),
            'utf8'
        );
        await connection.query(paymentsTableSQL);
        console.log('✅ Customer payments table created successfully');

        console.log('🎉 Invoice migration completed successfully!');

    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        console.error(error);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
            console.log('📊 Database connection closed');
        }
    }
}

runMigration();
