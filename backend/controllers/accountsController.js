const db = require('../config/db');

// @desc    Get supplier accounts ledger
// @route   GET /api/accounts/suppliers
// @access  Private
exports.getSupplierAccounts = async (req, res) => {
    try {
        // Get all suppliers with their purchase totals and payment totals
        const [suppliers] = await db.query(`
      SELECT 
        bp.id,
        bp.name,
        bp.phone,
        bp.email,
        COALESCE(SUM(CASE WHEN mt.transaction_type = 'IN' THEN mt.purchase_price * mt.quantity ELSE 0 END), 0) as total_purchases,
        COALESCE(SUM(p.amount), 0) as total_payments,
        COALESCE(SUM(CASE WHEN mt.transaction_type = 'IN' THEN mt.purchase_price * mt.quantity ELSE 0 END), 0) - COALESCE(SUM(p.amount), 0) as balance
      FROM business_partners bp
      LEFT JOIN material_transactions mt ON bp.id = mt.supplier_id AND mt.transaction_type = 'IN'
      LEFT JOIN materials m ON mt.material_id = m.id
      LEFT JOIN payments p ON bp.id = p.partner_id AND p.payment_type = 'payment'
      WHERE bp.is_supplier = TRUE
      GROUP BY bp.id, bp.name, bp.phone, bp.email
      HAVING total_purchases > 0 OR total_payments > 0
      ORDER BY bp.name ASC
    `);

        res.status(200).json({
            success: true,
            count: suppliers.length,
            data: suppliers
        });

    } catch (error) {
        console.error('Get supplier accounts error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching supplier accounts'
        });
    }
};

// @desc    Get customer accounts ledger
// @route   GET /api/accounts/customers
// @access  Private
exports.getCustomerAccounts = async (req, res) => {
    try {
        // Get all customers with their sales totals and receipt totals
        const [customers] = await db.query(`
      SELECT 
        bp.id,
        bp.name,
        bp.phone,
        bp.email,
        COALESCE(SUM(s.total_amount), 0) as total_sales,
        COALESCE(SUM(p.amount), 0) as total_receipts,
        COALESCE(SUM(s.total_amount), 0) - COALESCE(SUM(p.amount), 0) as balance
      FROM business_partners bp
      LEFT JOIN sales s ON bp.id = s.customer_id
      LEFT JOIN payments p ON bp.id = p.partner_id AND p.payment_type = 'receipt'
      WHERE bp.is_customer = TRUE
      GROUP BY bp.id, bp.name, bp.phone, bp.email
      HAVING total_sales > 0 OR total_receipts > 0
      ORDER BY bp.name ASC
    `);

        res.status(200).json({
            success: true,
            count: customers.length,
            data: customers
        });

    } catch (error) {
        console.error('Get customer accounts error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching customer accounts'
        });
    }
};

// @desc    Get account statement for a partner
// @route   GET /api/accounts/:partnerId/statement
// @access  Private
exports.getAccountStatement = async (req, res) => {
    try {
        const { partnerId } = req.params;
        const { type } = req.query; // 'supplier' or 'customer'

        const [partner] = await db.query(
            'SELECT id, name, is_supplier, is_customer FROM business_partners WHERE id = ?',
            [partnerId]
        );

        if (partner.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Partner not found'
            });
        }

        let transactions = [];

        if (type === 'supplier' && partner[0].is_supplier) {
            // Get supplier transactions (purchases and payments)
            const [purchases] = await db.query(`
        SELECT 
          mt.transaction_date as date,
          'Purchase' as type,
          CONCAT(m.name, ' - ', mt.quantity, ' ', m.unit) as description,
          mt.purchase_price * mt.quantity as debit,
          0 as credit,
          mt.created_at
        FROM material_transactions mt
        JOIN materials m ON mt.material_id = m.id
        WHERE mt.supplier_id = ? AND mt.transaction_type = 'IN'
      `, [partnerId]);

            const [payments] = await db.query(`
        SELECT 
          payment_date as date,
          'Payment' as type,
          CONCAT('Payment - ', payment_method, COALESCE(CONCAT(' - ', notes), '')) as description,
          0 as debit,
          amount as credit,
          created_at
        FROM payments
        WHERE partner_id = ? AND payment_type = 'payment'
      `, [partnerId]);

            transactions = [...purchases, ...payments];
        } else if (type === 'customer' && partner[0].is_customer) {
            // Get customer transactions (sales and receipts)
            const [salesTrans] = await db.query(`
        SELECT 
          s.sale_date as date,
          'Sale' as type,
          CONCAT('Sale #', s.id, ' - ', s.payment_method) as description,
          s.total_amount as debit,
          0 as credit,
          s.created_at
        FROM sales s
        WHERE s.customer_id = ?
      `, [partnerId]);

            const [receipts] = await db.query(`
        SELECT 
          payment_date as date,
          'Receipt' as type,
          CONCAT('Receipt - ', payment_method, COALESCE(CONCAT(' - ', notes), '')) as description,
          0 as debit,
          amount as credit,
          created_at
        FROM payments
        WHERE partner_id = ? AND payment_type = 'receipt'
      `, [partnerId]);

            transactions = [...salesTrans, ...receipts];
        }

        // Sort by date
        transactions.sort((a, b) => new Date(a.date) - new Date(b.date));

        // Calculate running balance
        let balance = 0;
        transactions = transactions.map(t => {
            balance += (parseFloat(t.debit) - parseFloat(t.credit));
            return { ...t, balance };
        });

        res.status(200).json({
            success: true,
            data: {
                partner: partner[0],
                transactions,
                currentBalance: balance
            }
        });

    } catch (error) {
        console.error('Get account statement error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching account statement'
        });
    }
};

// @desc    Record payment to supplier
// @route   POST /api/accounts/payment
// @access  Private
exports.recordPayment = async (req, res) => {
    try {
        const { payment_date, partner_id, amount, payment_method, notes } = req.body;

        if (!payment_date || !partner_id || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Required fields: payment_date, partner_id, amount'
            });
        }

        const [result] = await db.query(`
      INSERT INTO payments (payment_date, partner_id, amount, payment_type, payment_method, notes, created_by)
      VALUES (?, ?, ?, 'payment', ?, ?, ?)
    `, [payment_date, partner_id, amount, payment_method || 'cash', notes || null, req.user?.id || null]);

        const [payment] = await db.query(`
      SELECT p.*, bp.name as partner_name
      FROM payments p
      JOIN business_partners bp ON p.partner_id = bp.id
      WHERE p.id = ?
    `, [result.insertId]);

        res.status(201).json({
            success: true,
            message: 'Payment recorded successfully',
            data: payment[0]
        });

    } catch (error) {
        console.error('Record payment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error recording payment'
        });
    }
};

// @desc    Record receipt from customer
// @route   POST /api/accounts/receipt
// @access  Private
exports.recordReceipt = async (req, res) => {
    try {
        const { payment_date, partner_id, amount, payment_method, notes } = req.body;

        if (!payment_date || !partner_id || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Required fields: payment_date, partner_id, amount'
            });
        }

        const [result] = await db.query(`
      INSERT INTO payments (payment_date, partner_id, amount, payment_type, payment_method, notes, created_by)
      VALUES (?, ?, ?, 'receipt', ?, ?, ?)
    `, [payment_date, partner_id, amount, payment_method || 'cash', notes || null, req.user?.id || null]);

        const [receipt] = await db.query(`
      SELECT p.*, bp.name as partner_name
      FROM payments p
      JOIN business_partners bp ON p.partner_id = bp.id
      WHERE p.id = ?
    `, [result.insertId]);

        res.status(201).json({
            success: true,
            message: 'Receipt recorded successfully',
            data: receipt[0]
        });

    } catch (error) {
        console.error('Record receipt error:', error);
        res.status(500).json({
            success: false,
            message: 'Error recording receipt'
        });
    }
};
