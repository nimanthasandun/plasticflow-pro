const db = require('../config/db');

async function runCleanup() {
  try {
    console.log('🔄 Starting database cleanup migration...');

    // 1. Drop supplier_payments table if it exists
    console.log(' dropping table supplier_payments if it exists...');
    await db.query('DROP TABLE IF EXISTS supplier_payments');
    console.log('✓ Dropped supplier_payments table');

    // 2. Drop machine_code index and column from machines
    console.log(' dropping machine_code from machines...');
    try {
      await db.query('ALTER TABLE machines DROP INDEX idx_machine_code');
      console.log('✓ Dropped idx_machine_code index');
    } catch (err) {
      console.log('  idx_machine_code index not found or already dropped');
    }
    try {
      await db.query('ALTER TABLE machines DROP COLUMN machine_code');
      console.log('✓ Dropped machine_code column');
    } catch (err) {
      console.log('  machine_code column not found or already dropped');
    }

    // 3. Drop mold_code index and column from molds
    console.log(' dropping mold_code from molds...');
    try {
      await db.query('ALTER TABLE molds DROP INDEX idx_mold_code');
      console.log('✓ Dropped idx_mold_code index');
    } catch (err) {
      console.log('  idx_mold_code index not found or already dropped');
    }
    try {
      await db.query('ALTER TABLE molds DROP COLUMN mold_code');
      console.log('✓ Dropped mold_code column');
    } catch (err) {
      console.log('  mold_code column not found or already dropped');
    }

    // 4. Drop status indexes and columns from business_partners
    console.log(' dropping supplier_status and customer_status from business_partners...');
    try {
      await db.query('ALTER TABLE business_partners DROP INDEX idx_supplier_status');
      console.log('✓ Dropped idx_supplier_status index');
    } catch (err) {
      console.log('  idx_supplier_status index not found or already dropped');
    }
    try {
      await db.query('ALTER TABLE business_partners DROP INDEX idx_customer_status');
      console.log('✓ Dropped idx_customer_status index');
    } catch (err) {
      console.log('  idx_customer_status index not found or already dropped');
    }
    try {
      await db.query('ALTER TABLE business_partners DROP COLUMN supplier_status');
      console.log('✓ Dropped supplier_status column');
    } catch (err) {
      console.log('  supplier_status column not found or already dropped');
    }
    try {
      await db.query('ALTER TABLE business_partners DROP COLUMN customer_status');
      console.log('✓ Dropped customer_status column');
    } catch (err) {
      console.log('  customer_status column not found or already dropped');
    }

    console.log('\n✅ Database cleanup completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database cleanup failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

runCleanup();
