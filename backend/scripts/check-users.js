const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkUsers() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'plasticflow_pro'
        });

        console.log('📊 Checking users table...\n');

        const [users] = await connection.query('SELECT id, name, email, role FROM users');

        if (users.length === 0) {
            console.log('❌ No users found in database!');
            console.log('   You need to create an admin user first.');
            console.log('   Run: node seedAdmin.js');
        } else {
            console.log(`✅ Found ${users.length} user(s):`);
            users.forEach(user => {
                console.log(`   - ID: ${user.id}, Name: ${user.name}, Email: ${user.email}, Role: ${user.role}`);
            });
        }

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

checkUsers();
