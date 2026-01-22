const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkSalesTable() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'plasticflow_pro'
        });

        console.log('📊 Connected to database\n');

        // Check sales table structure
        console.log('🔍 Checking sales table structure...');
        const [columns] = await connection.query('DESCRIBE sales');

        console.log('\nSales table columns:');
        columns.forEach(col => {
            console.log(`  - ${col.Field} (${col.Type}) ${col.Null === 'NO' ? 'NOT NULL' : 'NULL'}`);
        });

        // Check if invoice_number column exists
        const hasInvoiceNumber = columns.some(col => col.Field === 'invoice_number');
        const hasGrandTotal = columns.some(col => col.Field === 'grand_total');
        const hasPaidAmount = columns.some(col => col.Field === 'paid_amount');
        const hasBalanceDue = columns.some(col => col.Field === 'balance_due');

        console.log('\n✅ Migration status:');
        console.log(`  invoice_number: ${hasInvoiceNumber ? '✅ EXISTS' : '❌ MISSING'}`);
        console.log(`  grand_total: ${hasGrandTotal ? '✅ EXISTS' : '❌ MISSING'}`);
        console.log(`  paid_amount: ${hasPaidAmount ? '✅ EXISTS' : '❌ MISSING'}`);
        console.log(`  balance_due: ${hasBalanceDue ? '✅ EXISTS' : '❌ MISSING'}`);

        if (!hasInvoiceNumber || !hasGrandTotal || !hasPaidAmount || !hasBalanceDue) {
            console.log('\n⚠️  Migration not applied! Run: node scripts/run-invoice-migration.js');
        } else {
            console.log('\n✅ All invoice columns exist!');
        }

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

checkSalesTable();
