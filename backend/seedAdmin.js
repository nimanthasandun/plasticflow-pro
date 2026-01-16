const bcrypt = require('bcryptjs');
const db = require('./config/db');

async function seedAdminUser() {
  try {
    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('admin123', salt);

    // Check if admin already exists
    const [existingUsers] = await db.query(
      'SELECT * FROM users WHERE username = ?',
      ['admin']
    );

    if (existingUsers.length > 0) {
      console.log('⚠️  Admin user already exists. Updating password...');
      
      // Update existing admin
      await db.query(
        'UPDATE users SET password_hash = ?, active = true WHERE username = ?',
        [hashedPassword, 'admin']
      );
      
      console.log('✅ Admin password updated successfully');
    } else {
      console.log('Creating new admin user...');
      
      // Insert new admin
      await db.query(
        'INSERT INTO users (name, email, username, password_hash, role) VALUES (?, ?, ?, ?, ?)',
        ['Admin User', 'admin@plasticflow.com', 'admin', hashedPassword, 'admin']
      );
      
      console.log('✅ Admin user created successfully');
    }

    // Verify the user
    const [users] = await db.query(
      'SELECT id, name, username, email, role, active FROM users WHERE username = ?',
      ['admin']
    );

    console.log('\n📋 Admin User Details:');
    console.log(users[0]);
    console.log('\n🔑 Login Credentials:');
    console.log('Username: admin');
    console.log('Password: admin123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding admin user:', error);
    process.exit(1);
  }
}

seedAdminUser();