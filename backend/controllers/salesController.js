const db = require('../config/db');
const PDFDocument = require('pdfkit');

// Helper function to generate invoice number
async function generateInvoiceNumber(connection) {
    const year = new Date().getFullYear();
    const prefix = `INV-${year}-`;

    // Get the last invoice number for this year
    const [lastInvoice] = await connection.query(
        'SELECT invoice_number FROM sales WHERE invoice_number LIKE ? ORDER BY id DESC LIMIT 1',
        [`${prefix}%`]
    );

    let nextNumber = 1;
    if (lastInvoice.length > 0 && lastInvoice[0].invoice_number) {
        const lastNumber = parseInt(lastInvoice[0].invoice_number.split('-')[2]);
        nextNumber = lastNumber + 1;
    }

    return `${prefix}${String(nextNumber).padStart(4, '0')}`;
}

// @desc    Get all sales
// @route   GET /api/sales
// @access  Private
exports.getSales = async (req, res) => {
    try {
        const { start_date, end_date, payment_method, customer_id, payment_status } = req.query;

        let query = `
      SELECT 
        s.*,
        bp.name as customer_name,
        u.name as created_by_name
      FROM sales s
      LEFT JOIN business_partners bp ON s.customer_id = bp.id
      LEFT JOIN users u ON s.created_by = u.id
      WHERE 1=1
    `;

        const params = [];

        if (start_date) {
            query += ' AND s.sale_date >= ?';
            params.push(start_date);
        }

        if (end_date) {
            query += ' AND s.sale_date <= ?';
            params.push(end_date);
        }

        if (payment_method) {
            query += ' AND s.payment_method = ?';
            params.push(payment_method);
        }

        if (payment_status) {
            query += ' AND s.payment_status = ?';
            params.push(payment_status);
        }

        if (customer_id) {
            query += ' AND s.customer_id = ?';
            params.push(customer_id);
        }

        query += ' ORDER BY s.sale_date DESC, s.created_at DESC LIMIT 100';

        const [sales] = await db.query(query, params);

        // Get items for each sale
        for (const sale of sales) {
            const [items] = await db.query(`
        SELECT 
          si.*,
          fp.name as product_name,
          fp.product_code
        FROM sale_items si
        JOIN finished_products fp ON si.product_id = fp.id
        WHERE si.sale_id = ?
      `, [sale.id]);

            sale.items = items;
        }

        res.status(200).json({
            success: true,
            count: sales.length,
            data: sales
        });

    } catch (error) {
        console.error('Get sales error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching sales'
        });
    }
};

// @desc    Get single sale/invoice by ID
// @route   GET /api/sales/:id
// @access  Private
exports.getSaleById = async (req, res) => {
    try {
        const [sales] = await db.query(`
      SELECT 
        s.*,
        bp.name as customer_name,
        bp.phone as customer_phone,
        bp.email as customer_email,
        bp.address as customer_address,
        u.name as created_by_name
      FROM sales s
      LEFT JOIN business_partners bp ON s.customer_id = bp.id
      LEFT JOIN users u ON s.created_by = u.id
      WHERE s.id = ?
    `, [req.params.id]);

        if (sales.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Sale/Invoice not found'
            });
        }

        const sale = sales[0];

        // Get sale items
        const [items] = await db.query(`
      SELECT 
        si.*,
        fp.name as product_name,
        fp.product_code
      FROM sale_items si
      JOIN finished_products fp ON si.product_id = fp.id
      WHERE si.sale_id = ?
    `, [sale.id]);

        sale.items = items;

        // Get payment history
        const [payments] = await db.query(`
      SELECT 
        cp.*,
        u.name as created_by_name
      FROM customer_payments cp
      LEFT JOIN users u ON cp.created_by = u.id
      WHERE cp.sale_id = ?
      ORDER BY cp.payment_date DESC
    `, [sale.id]);

        sale.payments = payments;

        res.status(200).json({
            success: true,
            data: sale
        });

    } catch (error) {
        console.error('Get sale by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching sale details'
        });
    }
};

// @desc    Get sales statistics
// @route   GET /api/sales/stats
// @access  Private
exports.getSalesStats = async (req, res) => {
    try {
        // Total sales
        const [totalSales] = await db.query(
            'SELECT COUNT(*) as count, SUM(grand_total) as total FROM sales'
        );

        // Cash sales
        const [cashSales] = await db.query(
            'SELECT COUNT(*) as count, SUM(grand_total) as total FROM sales WHERE payment_method = "cash"'
        );

        // Credit sales
        const [creditSales] = await db.query(
            'SELECT COUNT(*) as count, SUM(grand_total) as total FROM sales WHERE payment_method = "credit"'
        );

        // Pending payments
        const [pendingPayments] = await db.query(
            'SELECT COUNT(*) as count, SUM(balance_due) as total FROM sales WHERE payment_status = "pending"'
        );

        // Paid invoices
        const [paidInvoices] = await db.query(
            'SELECT COUNT(*) as count, SUM(grand_total) as total FROM sales WHERE payment_status = "paid"'
        );

        res.status(200).json({
            success: true,
            data: {
                totalSales: totalSales[0].count,
                totalAmount: totalSales[0].total || 0,
                cashSales: cashSales[0].count,
                cashAmount: cashSales[0].total || 0,
                creditSales: creditSales[0].count,
                creditAmount: creditSales[0].total || 0,
                pendingPayments: pendingPayments[0].count,
                pendingAmount: pendingPayments[0].total || 0,
                paidInvoices: paidInvoices[0].count,
                paidAmount: paidInvoices[0].total || 0
            }
        });

    } catch (error) {
        console.error('Get sales stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching sales statistics'
        });
    }
};

// @desc    Create new sale
// @route   POST /api/sales
// @access  Private
exports.createSale = async (req, res) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const { sale_date, customer_id, items, payment_method, payment_status, notes, discount_amount, tax_amount, manual_invoice_number } = req.body;

        // Validation
        if (!sale_date || !items || items.length === 0 || !payment_method) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: 'Required fields: sale_date, items, payment_method'
            });
        }

        // Calculate total
        let totalAmount = 0;
        for (const item of items) {
            if (item.product_id && item.quantity > 0 && item.unit_price >= 0) {
                totalAmount += item.quantity * item.unit_price;
            }
        }

        // Calculate grand total with discount and tax
        const discountAmt = parseFloat(discount_amount) || 0;
        const taxAmt = parseFloat(tax_amount) || 0;
        const grandTotal = totalAmount - discountAmt + taxAmt;

        // Determine payment status
        let finalPaymentStatus = payment_status || 'paid';
        if (payment_method === 'cash') {
            finalPaymentStatus = 'paid'; // Cash is always paid
        }

        // Calculate paid amount and balance
        const paidAmount = finalPaymentStatus === 'paid' ? grandTotal : 0;
        const balanceDue = grandTotal - paidAmount;

        // Handle invoice number - use manual if provided, otherwise auto-generate
        let invoiceNumber;
        let manualInvoiceNum = null;

        if (manual_invoice_number && manual_invoice_number.trim()) {
            // Check if manual invoice number already exists
            const [existing] = await connection.query(
                'SELECT id FROM sales WHERE manual_invoice_number = ? OR invoice_number = ?',
                [manual_invoice_number.trim(), manual_invoice_number.trim()]
            );

            if (existing.length > 0) {
                await connection.rollback();
                return res.status(400).json({
                    success: false,
                    message: `Invoice number '${manual_invoice_number.trim()}' already exists`
                });
            }

            manualInvoiceNum = manual_invoice_number.trim();
            invoiceNumber = await generateInvoiceNumber(connection); // Still generate for record keeping
        } else {
            invoiceNumber = await generateInvoiceNumber(connection);
        }

        // Insert sale record
        const [saleResult] = await connection.query(`
      INSERT INTO sales (invoice_number, manual_invoice_number, sale_date, customer_id, total_amount, discount_amount, tax_amount, grand_total, paid_amount, balance_due, payment_method, payment_status, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [invoiceNumber, manualInvoiceNum, sale_date, customer_id || null, totalAmount, discountAmt, taxAmt, grandTotal, paidAmount, balanceDue, payment_method, finalPaymentStatus, notes || null, req.user?.id || null]);

        const saleId = saleResult.insertId;

        // Insert sale items and update product stock
        for (const item of items) {
            if (item.product_id && item.quantity > 0) {
                const productId = parseInt(item.product_id);
                const quantity = parseInt(item.quantity);
                const unitPrice = parseFloat(item.unit_price);
                const itemTotal = quantity * unitPrice;

                // Check product stock
                const [product] = await connection.query(
                    'SELECT id, name, available_stock FROM finished_products WHERE id = ?',
                    [productId]
                );

                if (product.length === 0) {
                    await connection.rollback();
                    return res.status(400).json({
                        success: false,
                        message: `Product with ID ${productId} not found`
                    });
                }

                if (product[0].available_stock < quantity) {
                    await connection.rollback();
                    return res.status(400).json({
                        success: false,
                        message: `Insufficient stock for ${product[0].name}. Available: ${product[0].available_stock}`
                    });
                }

                // Insert sale item
                await connection.query(`
          INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, total)
          VALUES (?, ?, ?, ?, ?)
        `, [saleId, productId, quantity, unitPrice, itemTotal]);

                // Deduct from product stock
                await connection.query(`
          UPDATE finished_products 
          SET available_stock = available_stock - ?
          WHERE id = ?
        `, [quantity, productId]);
            }
        }

        // If cash payment, record the payment
        if (finalPaymentStatus === 'paid' && customer_id) {
            await connection.query(`
        INSERT INTO customer_payments (sale_id, customer_id, payment_date, amount, payment_method, created_by)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [saleId, customer_id, sale_date, grandTotal, payment_method, req.user?.id || null]);
        }

        await connection.commit();

        // Get the created sale with details
        const [newSale] = await connection.query(`
      SELECT 
        s.*,
        bp.name as customer_name,
        u.name as created_by_name
      FROM sales s
      LEFT JOIN business_partners bp ON s.customer_id = bp.id
      LEFT JOIN users u ON s.created_by = u.id
      WHERE s.id = ?
    `, [saleId]);

        const [saleItems] = await connection.query(`
      SELECT 
        si.*,
        fp.name as product_name,
        fp.product_code
      FROM sale_items si
      JOIN finished_products fp ON si.product_id = fp.id
      WHERE si.sale_id = ?
    `, [saleId]);

        newSale[0].items = saleItems;

        res.status(201).json({
            success: true,
            message: 'Sale recorded successfully',
            data: newSale[0]
        });

    } catch (error) {
        await connection.rollback();
        console.error('Create sale error:', error);
        res.status(500).json({
            success: false,
            message: 'Error recording sale',
            error: error.message
        });
    } finally {
        connection.release();
    }
};

// @desc    Update sale/invoice
// @route   PUT /api/sales/:id
// @access  Private
exports.updateSale = async (req, res) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const { sale_date, customer_id, notes, discount_amount, tax_amount, payment_status } = req.body;

        // Check if sale exists
        const [existing] = await connection.query('SELECT * FROM sales WHERE id = ?', [req.params.id]);

        if (existing.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                success: false,
                message: 'Sale not found'
            });
        }

        const sale = existing[0];

        // Recalculate if discount or tax changed
        const discountAmt = discount_amount !== undefined ? parseFloat(discount_amount) : sale.discount_amount;
        const taxAmt = tax_amount !== undefined ? parseFloat(tax_amount) : sale.tax_amount;
        const grandTotal = sale.total_amount - discountAmt + taxAmt;
        const balanceDue = grandTotal - sale.paid_amount;

        // Update payment status if changed
        const newPaymentStatus = payment_status || sale.payment_status;

        await connection.query(`
      UPDATE sales 
      SET sale_date = ?, customer_id = ?, discount_amount = ?, tax_amount = ?, 
          grand_total = ?, balance_due = ?, payment_status = ?, notes = ?
      WHERE id = ?
    `, [
            sale_date || sale.sale_date,
            customer_id !== undefined ? customer_id : sale.customer_id,
            discountAmt,
            taxAmt,
            grandTotal,
            balanceDue,
            newPaymentStatus,
            notes !== undefined ? notes : sale.notes,
            req.params.id
        ]);

        await connection.commit();

        // Get updated sale
        const [updatedSale] = await connection.query(`
      SELECT 
        s.*,
        bp.name as customer_name,
        u.name as created_by_name
      FROM sales s
      LEFT JOIN business_partners bp ON s.customer_id = bp.id
      LEFT JOIN users u ON s.created_by = u.id
      WHERE s.id = ?
    `, [req.params.id]);

        res.status(200).json({
            success: true,
            message: 'Sale updated successfully',
            data: updatedSale[0]
        });

    } catch (error) {
        await connection.rollback();
        console.error('Update sale error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating sale'
        });
    } finally {
        connection.release();
    }
};

// @desc    Record customer payment
// @route   POST /api/sales/:id/payments
// @access  Private
exports.recordCustomerPayment = async (req, res) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const { payment_date, amount, payment_method, reference_number, notes } = req.body;

        if (!amount || amount <= 0) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: 'Valid payment amount is required'
            });
        }

        // Get sale details
        const [sales] = await connection.query('SELECT * FROM sales WHERE id = ?', [req.params.id]);

        if (sales.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                success: false,
                message: 'Sale not found'
            });
        }

        const sale = sales[0];

        // Check if payment amount exceeds balance
        if (parseFloat(amount) > parseFloat(sale.balance_due)) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: `Payment amount exceeds balance due. Balance: ${sale.balance_due}`
            });
        }

        // Insert payment record
        await connection.query(`
      INSERT INTO customer_payments (sale_id, customer_id, payment_date, amount, payment_method, reference_number, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
            req.params.id,
            sale.customer_id,
            payment_date || new Date().toISOString().split('T')[0],
            amount,
            payment_method || 'cash',
            reference_number || null,
            notes || null,
            req.user.id
        ]);

        // Update sale paid amount and balance
        const newPaidAmount = parseFloat(sale.paid_amount) + parseFloat(amount);
        const newBalanceDue = parseFloat(sale.grand_total) - newPaidAmount;
        const newPaymentStatus = newBalanceDue <= 0 ? 'paid' : 'pending';

        await connection.query(`
      UPDATE sales 
      SET paid_amount = ?, balance_due = ?, payment_status = ?
      WHERE id = ?
    `, [newPaidAmount, newBalanceDue, newPaymentStatus, req.params.id]);

        await connection.commit();

        res.status(201).json({
            success: true,
            message: 'Payment recorded successfully',
            data: {
                paid_amount: newPaidAmount,
                balance_due: newBalanceDue,
                payment_status: newPaymentStatus
            }
        });

    } catch (error) {
        await connection.rollback();
        console.error('Record payment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error recording payment'
        });
    } finally {
        connection.release();
    }
};

// @desc    Get payment history for a sale
// @route   GET /api/sales/:id/payments
// @access  Private
exports.getSalePayments = async (req, res) => {
    try {
        const [payments] = await db.query(`
      SELECT 
        cp.*,
        u.name as created_by_name
      FROM customer_payments cp
      LEFT JOIN users u ON cp.created_by = u.id
      WHERE cp.sale_id = ?
      ORDER BY cp.payment_date DESC
    `, [req.params.id]);

        res.status(200).json({
            success: true,
            count: payments.length,
            data: payments
        });

    } catch (error) {
        console.error('Get sale payments error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching payment history'
        });
    }
};

// @desc    Get customer ledger
// @route   GET /api/sales/customer/:customerId/ledger
// @access  Private
exports.getCustomerLedger = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        // Get customer details
        const [customer] = await db.query(
            'SELECT * FROM business_partners WHERE id = ? AND is_customer = TRUE',
            [req.params.customerId]
        );

        if (customer.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }

        // Get all sales for customer
        let salesQuery = `
      SELECT 
        s.*,
        u.name as created_by_name
      FROM sales s
      LEFT JOIN users u ON s.created_by = u.id
      WHERE s.customer_id = ?
    `;

        const params = [req.params.customerId];

        if (start_date) {
            salesQuery += ' AND s.sale_date >= ?';
            params.push(start_date);
        }

        if (end_date) {
            salesQuery += ' AND s.sale_date <= ?';
            params.push(end_date);
        }

        salesQuery += ' ORDER BY s.sale_date DESC';

        const [sales] = await db.query(salesQuery, params);

        // Get all payments for customer
        let paymentsQuery = `
      SELECT 
        cp.*,
        s.invoice_number,
        u.name as created_by_name
      FROM customer_payments cp
      LEFT JOIN sales s ON cp.sale_id = s.id
      LEFT JOIN users u ON cp.created_by = u.id
      WHERE cp.customer_id = ?
    `;

        const paymentParams = [req.params.customerId];

        if (start_date) {
            paymentsQuery += ' AND cp.payment_date >= ?';
            paymentParams.push(start_date);
        }

        if (end_date) {
            paymentsQuery += ' AND cp.payment_date <= ?';
            paymentParams.push(end_date);
        }

        paymentsQuery += ' ORDER BY cp.payment_date DESC';

        const [payments] = await db.query(paymentsQuery, paymentParams);

        // Calculate totals
        const totalSales = sales.reduce((sum, sale) => sum + parseFloat(sale.grand_total), 0);
        const totalPaid = sales.reduce((sum, sale) => sum + parseFloat(sale.paid_amount), 0);
        const totalOutstanding = sales.reduce((sum, sale) => sum + parseFloat(sale.balance_due), 0);

        res.status(200).json({
            success: true,
            data: {
                customer: customer[0],
                sales: sales,
                payments: payments,
                summary: {
                    total_sales: totalSales,
                    total_paid: totalPaid,
                    total_outstanding: totalOutstanding,
                    sales_count: sales.length,
                    payments_count: payments.length
                }
            }
        });

    } catch (error) {
        console.error('Get customer ledger error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching customer ledger'
        });
    }
};

// @desc    Get customer payments
// @route   GET /api/sales/customer/:customerId/payments
// @access  Private
exports.getCustomerPayments = async (req, res) => {
    try {
        const [payments] = await db.query(`
      SELECT 
        cp.*,
        s.invoice_number,
        u.name as created_by_name
      FROM customer_payments cp
      LEFT JOIN sales s ON cp.sale_id = s.id
      LEFT JOIN users u ON cp.created_by = u.id
      WHERE cp.customer_id = ?
      ORDER BY cp.payment_date DESC
    `, [req.params.customerId]);

        res.status(200).json({
            success: true,
            count: payments.length,
            data: payments
        });

    } catch (error) {
        console.error('Get customer payments error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching customer payments'
        });
    }
};

// @desc    Generate invoice PDF
// @route   GET /api/sales/:id/pdf
// @access  Private
exports.generateInvoicePDF = async (req, res) => {
    try {
        // Get sale details
        const [sales] = await db.query(`
      SELECT 
        s.*,
        bp.name as customer_name,
        bp.phone as customer_phone,
        bp.email as customer_email,
        bp.address as customer_address
      FROM sales s
      LEFT JOIN business_partners bp ON s.customer_id = bp.id
      WHERE s.id = ?
    `, [req.params.id]);

        if (sales.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Invoice not found'
            });
        }

        const sale = sales[0];

        // Get sale items
        const [items] = await db.query(`
      SELECT 
        si.*,
        fp.name as product_name,
        fp.product_code
      FROM sale_items si
      JOIN finished_products fp ON si.product_id = fp.id
      WHERE si.sale_id = ?
    `, [sale.id]);

        // Create PDF
        const doc = new PDFDocument({ margin: 50 });

        // Set response headers
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=invoice-${sale.invoice_number}.pdf`);

        // Pipe PDF to response
        doc.pipe(res);

        // Add company header
        doc.fontSize(20).text('PlasticFlow Pro', { align: 'center' });
        doc.fontSize(10).text('Plastic Manufacturing & Management', { align: 'center' });
        doc.moveDown();

        // Add invoice title
        doc.fontSize(16).text('INVOICE', { align: 'center' });
        doc.moveDown();

        // Invoice details
        doc.fontSize(10);
        doc.text(`Invoice Number: ${sale.invoice_number}`, 50, 150);
        doc.text(`Date: ${new Date(sale.sale_date).toLocaleDateString()}`, 50, 165);
        doc.text(`Payment Method: ${sale.payment_method.toUpperCase()}`, 50, 180);
        doc.text(`Payment Status: ${sale.payment_status.toUpperCase()}`, 50, 195);

        // Customer details
        if (sale.customer_name) {
            doc.text('Bill To:', 350, 150);
            doc.text(sale.customer_name, 350, 165);
            if (sale.customer_phone) doc.text(sale.customer_phone, 350, 180);
            if (sale.customer_email) doc.text(sale.customer_email, 350, 195);
            if (sale.customer_address) doc.text(sale.customer_address, 350, 210, { width: 200 });
        }

        // Table header
        const tableTop = 250;
        doc.fontSize(10).font('Helvetica-Bold');
        doc.text('Item', 50, tableTop);
        doc.text('Code', 200, tableTop);
        doc.text('Qty', 300, tableTop);
        doc.text('Price', 370, tableTop);
        doc.text('Total', 470, tableTop);

        // Draw line under header
        doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

        // Table rows
        doc.font('Helvetica');
        let yPosition = tableTop + 25;

        items.forEach((item) => {
            doc.text(item.product_name, 50, yPosition, { width: 140 });
            doc.text(item.product_code, 200, yPosition);
            doc.text(item.quantity.toString(), 300, yPosition);
            doc.text(`Rs. ${parseFloat(item.unit_price).toFixed(2)}`, 370, yPosition);
            doc.text(`Rs. ${parseFloat(item.total).toFixed(2)}`, 470, yPosition);
            yPosition += 20;
        });

        // Draw line before totals
        yPosition += 10;
        doc.moveTo(50, yPosition).lineTo(550, yPosition).stroke();
        yPosition += 20;

        // Totals
        doc.text('Subtotal:', 370, yPosition);
        doc.text(`Rs. ${parseFloat(sale.total_amount).toFixed(2)}`, 470, yPosition);
        yPosition += 20;

        if (sale.discount_amount > 0) {
            doc.text('Discount:', 370, yPosition);
            doc.text(`- Rs. ${parseFloat(sale.discount_amount).toFixed(2)}`, 470, yPosition);
            yPosition += 20;
        }

        if (sale.tax_amount > 0) {
            doc.text('Tax:', 370, yPosition);
            doc.text(`Rs. ${parseFloat(sale.tax_amount).toFixed(2)}`, 470, yPosition);
            yPosition += 20;
        }

        doc.font('Helvetica-Bold');
        doc.fontSize(12);
        doc.text('Grand Total:', 370, yPosition);
        doc.text(`Rs. ${parseFloat(sale.grand_total).toFixed(2)}`, 470, yPosition);
        yPosition += 25;

        doc.fontSize(10);
        doc.text('Paid Amount:', 370, yPosition);
        doc.text(`Rs. ${parseFloat(sale.paid_amount).toFixed(2)}`, 470, yPosition);
        yPosition += 20;

        if (sale.balance_due > 0) {
            doc.fillColor('red');
            doc.text('Balance Due:', 370, yPosition);
            doc.text(`Rs. ${parseFloat(sale.balance_due).toFixed(2)}`, 470, yPosition);
            doc.fillColor('black');
        }

        // Notes
        if (sale.notes) {
            yPosition += 40;
            doc.font('Helvetica');
            doc.fontSize(10);
            doc.text('Notes:', 50, yPosition);
            doc.text(sale.notes, 50, yPosition + 15, { width: 500 });
        }

        // Footer
        doc.fontSize(8).text('Thank you for your business!', 50, 700, { align: 'center' });

        // Finalize PDF
        doc.end();

    } catch (error) {
        console.error('Generate PDF error:', error);
        res.status(500).json({
            success: false,
            message: 'Error generating invoice PDF'
        });
    }
};
