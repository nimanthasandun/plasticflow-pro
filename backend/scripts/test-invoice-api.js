// Test script to verify invoice endpoints
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

// You'll need to replace this with a valid JWT token from your login
const AUTH_TOKEN = 'YOUR_JWT_TOKEN_HERE';

const headers = {
    'Authorization': `Bearer ${AUTH_TOKEN}`,
    'Content-Type': 'application/json'
};

async function testInvoiceSystem() {
    console.log('🧪 Testing Sales & Invoice System\n');

    try {
        // 1. Test getting sales stats
        console.log('1️⃣ Testing GET /api/sales/stats');
        const statsResponse = await axios.get(`${BASE_URL}/sales/stats`, { headers });
        console.log('✅ Stats:', statsResponse.data);
        console.log('');

        // 2. Test creating a new invoice
        console.log('2️⃣ Testing POST /api/sales (Create Invoice)');
        const newInvoice = {
            sale_date: new Date().toISOString().split('T')[0],
            customer_id: 1, // Replace with valid customer ID
            items: [
                {
                    product_id: 1, // Replace with valid product ID
                    quantity: 5,
                    unit_price: 100
                }
            ],
            payment_method: 'credit',
            payment_status: 'pending',
            discount_amount: 10,
            tax_amount: 5,
            notes: 'Test invoice from API'
        };

        const createResponse = await axios.post(`${BASE_URL}/sales`, newInvoice, { headers });
        console.log('✅ Invoice Created:', createResponse.data.data);
        const invoiceId = createResponse.data.data.id;
        console.log(`📄 Invoice Number: ${createResponse.data.data.invoice_number}`);
        console.log('');

        // 3. Test getting single invoice
        console.log(`3️⃣ Testing GET /api/sales/${invoiceId}`);
        const invoiceResponse = await axios.get(`${BASE_URL}/sales/${invoiceId}`, { headers });
        console.log('✅ Invoice Details:', invoiceResponse.data.data);
        console.log('');

        // 4. Test recording a payment
        console.log(`4️⃣ Testing POST /api/sales/${invoiceId}/payments`);
        const payment = {
            payment_date: new Date().toISOString().split('T')[0],
            amount: 250,
            payment_method: 'bank_transfer',
            reference_number: 'TEST-REF-001',
            notes: 'Test payment'
        };

        const paymentResponse = await axios.post(`${BASE_URL}/sales/${invoiceId}/payments`, payment, { headers });
        console.log('✅ Payment Recorded:', paymentResponse.data);
        console.log('');

        // 5. Test getting payment history
        console.log(`5️⃣ Testing GET /api/sales/${invoiceId}/payments`);
        const paymentsResponse = await axios.get(`${BASE_URL}/sales/${invoiceId}/payments`, { headers });
        console.log('✅ Payment History:', paymentsResponse.data);
        console.log('');

        // 6. Test customer ledger
        console.log('6️⃣ Testing GET /api/sales/customer/1/ledger');
        const ledgerResponse = await axios.get(`${BASE_URL}/sales/customer/1/ledger`, { headers });
        console.log('✅ Customer Ledger Summary:', ledgerResponse.data.data.summary);
        console.log('');

        // 7. Test PDF generation (this will download the file)
        console.log(`7️⃣ Testing GET /api/sales/${invoiceId}/pdf`);
        console.log('📄 PDF endpoint available at:', `${BASE_URL}/sales/${invoiceId}/pdf`);
        console.log('   (Open in browser with valid auth token to download)');
        console.log('');

        console.log('✅ All tests completed successfully!');

    } catch (error) {
        console.error('❌ Test failed:', error.response?.data || error.message);
    }
}

// Instructions
console.log('📋 INSTRUCTIONS:');
console.log('1. Login to get your JWT token');
console.log('2. Replace AUTH_TOKEN with your actual token');
console.log('3. Replace customer_id and product_id with valid IDs from your database');
console.log('4. Run: node test-invoice-api.js\n');

// Uncomment to run tests
// testInvoiceSystem();
