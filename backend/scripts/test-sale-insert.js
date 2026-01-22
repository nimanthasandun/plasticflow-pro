const mysql = require('mysql2/promise');
require('dotenv').config();

async function testCreateSale() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'plasticflow_pro'
        });

        console.log('📊 Testing sale creation...\n');

        // Test data
        const testData = {
            invoice_number: 'TEST-2026-0001',
            sale_date: '2026-01-22',
            customer_id: null,
            total_amount: 1000,
            discount_amount: 0,
            tax_amount: 0,
            grand_total: 1000,
            paid_amount: 1000,
            balance_due: 0,
            payment_method: 'cash',
            payment_status: 'paid',
            notes: 'Test sale',
            created_by: 1
        };

        console.log('Attempting to insert test sale...');

        const [result] = await connection.query(`
      INSERT INTO sales (invoice_number, sale_date, customer_id, total_amount, discount_amount, tax_amount, grand_total, paid_amount, balance_due, payment_method, payment_status, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
            testData.invoice_number,
            testData.sale_date,
            testData.customer_id,
            testData.total_amount,
            testData.discount_amount,
            testData.tax_amount,
            testData.grand_total,
            testData.paid_amount,
            testData.balance_due,
            testData.payment_method,
            testData.payment_status,
            testData.notes,
            testData.created_by
        ]);

        console.log('✅ Sale created successfully!');
        console.log(`   Sale ID: ${result.insertId}`);

        // Clean up test data
        await connection.query('DELETE FROM sales WHERE invoice_number = ?', [testData.invoice_number]);
        console.log('✅ Test data cleaned up');

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error('   SQL State:', error.sqlState);
        console.error('   Error Code:', error.code);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

testCreateSale();
