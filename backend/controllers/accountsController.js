const db = require('../config/db');

// @desc    Get supplier accounts ledger (summary)
// @route   GET /api/accounts/suppliers
// @access  Private
exports.getSupplierAccounts = async (req, res) => {
    try {
        const [suppliers] = await db.query(`
      SELECT 
        bp.id,
        bp.name,
        bp.phone,
        bp.email,
        COALESCE(SUM(CASE WHEN mt.transaction_type = 'IN' AND mt.payment_method = 'credit' THEN mt.purchase_price * mt.quantity ELSE 0 END), 0) as total_purchases,
        COALESCE(SUM(p.amount), 0) as total_payments,
        COALESCE(SUM(CASE WHEN mt.transaction_type = 'IN' AND mt.payment_method = 'credit' THEN mt.purchase_price * mt.quantity ELSE 0 END), 0) - COALESCE(SUM(p.amount), 0) as balance
      FROM business_partners bp
      LEFT JOIN material_transactions mt ON bp.id = mt.supplier_id AND mt.transaction_type = 'IN' AND mt.payment_method = 'credit'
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

// @desc    Get customer accounts ledger (summary)
// @route   GET /api/accounts/customers
// @access  Private
exports.getCustomerAccounts = async (req, res) => {
    try {
        const [customers] = await db.query(`
      SELECT 
        bp.id,
        bp.name,
        bp.phone,
        bp.email,
        COALESCE(SUM(CASE WHEN s.payment_method = 'credit' THEN s.grand_total ELSE 0 END), 0) as total_sales,
        COALESCE(SUM(p.amount), 0) as total_receipts,
        COALESCE(SUM(CASE WHEN s.payment_method = 'credit' THEN s.grand_total ELSE 0 END), 0) - COALESCE(SUM(p.amount), 0) as balance
      FROM business_partners bp
      LEFT JOIN sales s ON bp.id = s.customer_id AND s.payment_method = 'credit'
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

// @desc    Get individual transactions for a supplier (inventory purchases + credit payments)
// @route   GET /api/accounts/suppliers/:supplierId/transactions
// @access  Private
exports.getSupplierTransactions = async (req, res) => {
    try {
        const { supplierId } = req.params;

        // Verify supplier exists
        const [partner] = await db.query(
            'SELECT id, name, phone, email FROM business_partners WHERE id = ? AND is_supplier = TRUE',
            [supplierId]
        );

        if (partner.length === 0) {
            return res.status(404).json({ success: false, message: 'Supplier not found' });
        }

        // Get individual credit inventory purchases only
        const [purchases] = await db.query(`
      SELECT
        mt.id,
        mt.transaction_date as date,
        'Inventory Purchase' as type,
        CONCAT(m.name, ' (', mt.quantity, ' ', m.unit, ' @ Rs.', mt.purchase_price, ')') as description,
        mt.purchase_price * mt.quantity as amount,
        'debit' as direction,
        mt.created_at
      FROM material_transactions mt
      JOIN materials m ON mt.material_id = m.id
      WHERE mt.supplier_id = ? AND mt.transaction_type = 'IN' AND mt.payment_method = 'credit'
    `, [supplierId]);

        // Get credit payments made to this supplier
        const [payments] = await db.query(`
      SELECT
        p.id,
        p.payment_date as date,
        'Credit Payment' as type,
        CONCAT('Payment via ', p.payment_method, CASE WHEN p.notes IS NOT NULL AND p.notes != '' THEN CONCAT(' - ', p.notes) ELSE '' END) as description,
        p.amount,
        'credit' as direction,
        p.created_at
      FROM payments p
      WHERE p.partner_id = ? AND p.payment_type = 'payment'
    `, [supplierId]);

        // Merge and sort by date
        let transactions = [...purchases, ...payments];
        transactions.sort((a, b) => new Date(a.date) - new Date(b.date) || new Date(a.created_at) - new Date(b.created_at));

        // Calculate running balance (debits increase balance owed, credits decrease)
        let runningBalance = 0;
        transactions = transactions.map(t => {
            if (t.direction === 'debit') {
                runningBalance += parseFloat(t.amount);
            } else {
                runningBalance -= parseFloat(t.amount);
            }
            return { ...t, running_balance: runningBalance };
        });

        res.status(200).json({
            success: true,
            data: {
                partner: partner[0],
                transactions,
                currentBalance: runningBalance
            }
        });

    } catch (error) {
        console.error('Get supplier transactions error:', error);
        res.status(500).json({ success: false, message: 'Error fetching supplier transactions' });
    }
};

// @desc    Get individual transactions for a customer (sales invoices + credit receipts)
// @route   GET /api/accounts/customers/:customerId/transactions
// @access  Private
exports.getCustomerTransactions = async (req, res) => {
    try {
        const { customerId } = req.params;

        // Verify customer exists
        const [partner] = await db.query(
            'SELECT id, name, phone, email FROM business_partners WHERE id = ? AND is_customer = TRUE',
            [customerId]
        );

        if (partner.length === 0) {
            return res.status(404).json({ success: false, message: 'Customer not found' });
        }

        // Get individual credit sales invoices only
        const [invoices] = await db.query(`
      SELECT
        s.id,
        s.sale_date as date,
        'Sales Invoice' as type,
        CONCAT(
          COALESCE(CONCAT('Invoice #', s.invoice_number), CONCAT('Sale #', LPAD(s.id, 4, '0'))),
          ' — Grand Total: Rs.', FORMAT(COALESCE(s.grand_total, s.total_amount), 2),
          ', Paid: Rs.', FORMAT(COALESCE(s.paid_amount, 0), 2)
        ) as description,
        COALESCE(s.grand_total, s.total_amount) as amount,
        'debit' as direction,
        s.created_at
      FROM sales s
      WHERE s.customer_id = ? AND s.payment_method = 'credit'
      ORDER BY s.sale_date ASC
    `, [customerId]);

        // Get credit receipts from this customer
        const [receipts] = await db.query(`
      SELECT
        p.id,
        p.payment_date as date,
        'Credit Receipt' as type,
        CONCAT('Receipt via ', p.payment_method, CASE WHEN p.notes IS NOT NULL AND p.notes != '' THEN CONCAT(' - ', p.notes) ELSE '' END) as description,
        p.amount,
        'credit' as direction,
        p.created_at
      FROM payments p
      WHERE p.partner_id = ? AND p.payment_type = 'receipt'
    `, [customerId]);

        // Merge and sort by date
        let transactions = [...invoices, ...receipts];
        transactions.sort((a, b) => new Date(a.date) - new Date(b.date) || new Date(a.created_at) - new Date(b.created_at));

        // Calculate running balance (debits increase receivable, credits decrease)
        let runningBalance = 0;
        transactions = transactions.map(t => {
            if (t.direction === 'debit') {
                runningBalance += parseFloat(t.amount);
            } else {
                runningBalance -= parseFloat(t.amount);
            }
            return { ...t, running_balance: runningBalance };
        });

        res.status(200).json({
            success: true,
            data: {
                partner: partner[0],
                transactions,
                currentBalance: runningBalance
            }
        });

    } catch (error) {
        console.error('Get customer transactions error:', error);
        res.status(500).json({ success: false, message: 'Error fetching customer transactions' });
    }
};

// @desc    Get account statement for a partner (legacy)
// @route   GET /api/accounts/:partnerId/statement
// @access  Private
exports.getAccountStatement = async (req, res) => {
    try {
        const { partnerId } = req.params;
        const { type } = req.query;

        const [partner] = await db.query(
            'SELECT id, name, is_supplier, is_customer FROM business_partners WHERE id = ?',
            [partnerId]
        );

        if (partner.length === 0) {
            return res.status(404).json({ success: false, message: 'Partner not found' });
        }

        let transactions = [];

        if (type === 'supplier' && partner[0].is_supplier) {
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

        transactions.sort((a, b) => new Date(a.date) - new Date(b.date));

        let balance = 0;
        transactions = transactions.map(t => {
            balance += (parseFloat(t.debit) - parseFloat(t.credit));
            return { ...t, balance };
        });

        res.status(200).json({
            success: true,
            data: { partner: partner[0], transactions, currentBalance: balance }
        });

    } catch (error) {
        console.error('Get account statement error:', error);
        res.status(500).json({ success: false, message: 'Error fetching account statement' });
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
        res.status(500).json({ success: false, message: 'Error recording payment' });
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
        res.status(500).json({ success: false, message: 'Error recording receipt' });
    }
};

// @desc    Get ALL individual supplier credit transactions (purchases + payments) across all suppliers
// @route   GET /api/accounts/suppliers/transactions/all
// @access  Private
exports.getAllSupplierTransactions = async (req, res) => {
    try {
        // All credit material purchases
        const [purchases] = await db.query(`
      SELECT
        CONCAT('purchase-', mt.id) as uid,
        mt.id,
        bp.id as partner_id,
        bp.name as partner_name,
        bp.phone as partner_phone,
        mt.transaction_date as date,
        'Inventory Purchase' as type,
        'debit' as direction,
        CONCAT(m.name, ' (', mt.quantity, ' ', m.unit, ' @ Rs.', FORMAT(mt.purchase_price, 2), ')') as description,
        mt.purchase_price * mt.quantity as amount,
        mt.created_at
      FROM material_transactions mt
      JOIN materials m ON mt.material_id = m.id
      JOIN business_partners bp ON mt.supplier_id = bp.id
      WHERE mt.transaction_type = 'IN' AND mt.payment_method = 'credit'
    `);

        // All credit payments made to suppliers
        const [payments] = await db.query(`
      SELECT
        CONCAT('payment-', p.id) as uid,
        p.id,
        bp.id as partner_id,
        bp.name as partner_name,
        bp.phone as partner_phone,
        p.payment_date as date,
        'Credit Payment' as type,
        'credit' as direction,
        CONCAT('Payment via ', p.payment_method, CASE WHEN p.notes IS NOT NULL AND p.notes != '' THEN CONCAT(' — ', p.notes) ELSE '' END) as description,
        p.amount,
        p.created_at
      FROM payments p
      JOIN business_partners bp ON p.partner_id = bp.id
      WHERE p.payment_type = 'payment'
    `);

        const all = [...purchases, ...payments];
        all.sort((a, b) => new Date(b.date) - new Date(a.date) || new Date(b.created_at) - new Date(a.created_at));

        res.status(200).json({ success: true, count: all.length, data: all });
    } catch (error) {
        console.error('Get all supplier transactions error:', error);
        res.status(500).json({ success: false, message: 'Error fetching supplier transactions' });
    }
};

// @desc    Get ALL individual customer credit transactions (invoices + receipts) across all customers
// @route   GET /api/accounts/customers/transactions/all
// @access  Private
exports.getAllCustomerTransactions = async (req, res) => {
    try {
        // All credit sales invoices
        const [invoices] = await db.query(`
      SELECT
        CONCAT('invoice-', s.id) as uid,
        s.id,
        bp.id as partner_id,
        bp.name as partner_name,
        bp.phone as partner_phone,
        s.sale_date as date,
        'Sales Invoice' as type,
        'debit' as direction,
        CONCAT(
          COALESCE(CONCAT('Invoice #', s.invoice_number), CONCAT('Sale #', LPAD(s.id, 4, '0'))),
          ' — Total: Rs.', FORMAT(COALESCE(s.grand_total, s.total_amount), 2),
          ', Paid: Rs.', FORMAT(COALESCE(s.paid_amount, 0), 2)
        ) as description,
        COALESCE(s.grand_total, s.total_amount) as amount,
        s.created_at
      FROM sales s
      JOIN business_partners bp ON s.customer_id = bp.id
      WHERE s.payment_method = 'credit'
    `);

        // All credit receipts from customers
        const [receipts] = await db.query(`
      SELECT
        CONCAT('receipt-', p.id) as uid,
        p.id,
        bp.id as partner_id,
        bp.name as partner_name,
        bp.phone as partner_phone,
        p.payment_date as date,
        'Credit Receipt' as type,
        'credit' as direction,
        CONCAT('Receipt via ', p.payment_method, CASE WHEN p.notes IS NOT NULL AND p.notes != '' THEN CONCAT(' — ', p.notes) ELSE '' END) as description,
        p.amount,
        p.created_at
      FROM payments p
      JOIN business_partners bp ON p.partner_id = bp.id
      WHERE p.payment_type = 'receipt'
    `);

        const all = [...invoices, ...receipts];
        all.sort((a, b) => new Date(b.date) - new Date(a.date) || new Date(b.created_at) - new Date(a.created_at));

        res.status(200).json({ success: true, count: all.length, data: all });
    } catch (error) {
        console.error('Get all customer transactions error:', error);
        res.status(500).json({ success: false, message: 'Error fetching customer transactions' });
    }
};
