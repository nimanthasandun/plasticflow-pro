const db = require('../config/db');

// @desc    Get all production jobs
// @route   GET /api/production
// @access  Private
exports.getAllProductionJobs = async (req, res) => {
  try {
    const { date, machine_id, mold_id } = req.query;
    
    let query = `
      SELECT 
        pj.*,
        m.name as machine_name,
        m.code as machine_code,
        mo.name as mold_name,
        o.name as operator_name
      FROM production_jobs pj
      LEFT JOIN machines m ON pj.machine_id = m.id
      LEFT JOIN molds mo ON pj.mold_id = mo.id
      LEFT JOIN operators o ON pj.operator_id = o.id
      WHERE 1=1
    `;
    
    const params = [];

    if (date) {
      query += ' AND pj.job_date = ?';
      params.push(date);
    }

    if (machine_id) {
      query += ' AND pj.machine_id = ?';
      params.push(machine_id);
    }

    if (mold_id) {
      query += ' AND pj.mold_id = ?';
      params.push(mold_id);
    }

    query += ' ORDER BY pj.job_date DESC, pj.created_at DESC';

    const [jobs] = await db.query(query, params);

    res.status(200).json({
      success: true,
      count: jobs.length,
      data: jobs
    });

  } catch (error) {
    console.error('Get production jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching production jobs'
    });
  }
};

// @desc    Get single production job with materials
// @route   GET /api/production/:id
// @access  Private
exports.getProductionJob = async (req, res) => {
  try {
    const [jobs] = await db.query(
      `SELECT 
        pj.*,
        m.name as machine_name,
        mo.name as mold_name,
        o.name as operator_name
       FROM production_jobs pj
       LEFT JOIN machines m ON pj.machine_id = m.id
       LEFT JOIN molds mo ON pj.mold_id = mo.id
       LEFT JOIN operators o ON pj.operator_id = o.id
       WHERE pj.id = ?`,
      [req.params.id]
    );

    if (jobs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Production job not found'
      });
    }

    // Get materials used
    const [materials] = await db.query(
      `SELECT pm.*, mat.code, mat.name, mat.unit
       FROM production_materials pm
       JOIN materials mat ON pm.material_id = mat.id
       WHERE pm.production_job_id = ?`,
      [req.params.id]
    );

    res.status(200).json({
      success: true,
      data: {
        ...jobs[0],
        materials
      }
    });

  } catch (error) {
    console.error('Get production job error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching production job'
    });
  }
};

// @desc    Create production job
// @route   POST /api/production
// @access  Private
exports.createProductionJob = async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    await connection.beginTransaction();

    const {
      job_date,
      machine_id,
      mold_id,
      operator_id,
      product_name,
      good_qty,
      damage_qty,
      wastage_qty,
      materials_used,
      notes
    } = req.body;

    // Validation
    if (!job_date || !machine_id || !mold_id || !product_name || !good_qty) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Required fields: job_date, machine_id, mold_id, product_name, good_qty'
      });
    }

    // Generate job number
    const [lastJob] = await connection.query(
      'SELECT job_number FROM production_jobs ORDER BY id DESC LIMIT 1'
    );

    let nextNumber = 1;
    if (lastJob.length > 0) {
      const match = lastJob[0].job_number.match(/JOB-\d{4}-(\d+)/);
      if (match) {
        nextNumber = parseInt(match[1]) + 1;
      }
    }

    const year = new Date().getFullYear();
    const job_number = `JOB-${year}-${String(nextNumber).padStart(4, '0')}`;

    // Check or create finished product
    let finished_product_id = null;
    const [existingProduct] = await connection.query(
      'SELECT id FROM finished_products WHERE name = ? AND mold_id = ?',
      [product_name, mold_id]
    );

    if (existingProduct.length > 0) {
      finished_product_id = existingProduct[0].id;
      
      // Update finished product stock
      await connection.query(
        `UPDATE finished_products 
         SET total_produced = total_produced + ?,
             available_stock = available_stock + ?
         WHERE id = ?`,
        [good_qty, good_qty, finished_product_id]
      );
    } else {
      // Create new finished product
      const [productResult] = await connection.query(
        `INSERT INTO finished_products (name, mold_id, total_produced, available_stock)
         VALUES (?, ?, ?, ?)`,
        [product_name, mold_id, good_qty, good_qty]
      );
      finished_product_id = productResult.insertId;
    }

    // Insert production job
    const [jobResult] = await connection.query(
      `INSERT INTO production_jobs 
       (job_number, job_date, machine_id, mold_id, operator_id, product_name, 
        finished_product_id, good_qty, damage_qty, wastage_qty, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        job_number,
        job_date,
        machine_id,
        mold_id,
        operator_id || null,
        product_name,
        finished_product_id,
        good_qty || 0,
        damage_qty || 0,
        wastage_qty || 0,
        notes || null,
        req.user.id
      ]
    );

    const production_job_id = jobResult.insertId;

    // Process materials used
    if (materials_used && materials_used.length > 0) {
      for (const material of materials_used) {
        if (material.material_id && material.quantity > 0) {
          // Insert production material
          await connection.query(
            `INSERT INTO production_materials (production_job_id, material_id, quantity)
             VALUES (?, ?, ?)`,
            [production_job_id, material.material_id, material.quantity]
          );

          // Reduce material stock (create OUT transaction)
          await connection.query(
            `INSERT INTO material_transactions 
             (material_id, transaction_type, quantity, reference_type, reference_id, transaction_date, created_by)
             VALUES (?, 'OUT', ?, 'PRODUCTION', ?, ?, ?)`,
            [material.material_id, material.quantity, production_job_id, job_date, req.user.id]
          );
        }
      }
    }

    // Update machine's today production
    await connection.query(
      'UPDATE machines SET today_production = today_production + ? WHERE id = ?',
      [good_qty, machine_id]
    );

    // Update mold's total produced
    await connection.query(
      'UPDATE molds SET total_produced = total_produced + ? WHERE id = ?',
      [good_qty, mold_id]
    );

    await connection.commit();

    // Get created job
    const [newJob] = await connection.query(
      `SELECT pj.*, m.name as machine_name, mo.name as mold_name, o.name as operator_name
       FROM production_jobs pj
       LEFT JOIN machines m ON pj.machine_id = m.id
       LEFT JOIN molds mo ON pj.mold_id = mo.id
       LEFT JOIN operators o ON pj.operator_id = o.id
       WHERE pj.id = ?`,
      [production_job_id]
    );

    res.status(201).json({
      success: true,
      message: 'Production job created successfully',
      data: newJob[0]
    });

  } catch (error) {
    await connection.rollback();
    console.error('Create production job error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating production job'
    });
  } finally {
    connection.release();
  }
};

// @desc    Get production statistics
// @route   GET /api/production/stats
// @access  Private
exports.getProductionStats = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    // Today's production
    const [todayProduction] = await db.query(
      'SELECT SUM(good_qty) as total FROM production_jobs WHERE job_date = ?',
      [today]
    );

    // Today's jobs count
    const [todayJobs] = await db.query(
      'SELECT COUNT(*) as count FROM production_jobs WHERE job_date = ?',
      [today]
    );

    // Total finished products stock
    const [totalStock] = await db.query(
      'SELECT SUM(available_stock) as total FROM finished_products'
    );

    res.status(200).json({
      success: true,
      data: {
        today_production: todayProduction[0].total || 0,
        today_jobs: todayJobs[0].count || 0,
        total_stock: totalStock[0].total || 0
      }
    });

  } catch (error) {
    console.error('Get production stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching production statistics'
    });
  }
};

// @desc    Get finished products (Production Output)
// @route   GET /api/production/finished-products
// @access  Private
exports.getFinishedProducts = async (req, res) => {
  try {
    const { search } = req.query;

    let query = `
      SELECT fp.*, mo.name as mold_name, mo.code as mold_code
      FROM finished_products fp
      LEFT JOIN molds mo ON fp.mold_id = mo.id
      WHERE 1=1
    `;
    
    const params = [];

    if (search) {
      query += ' AND (fp.name LIKE ? OR mo.name LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    query += ' ORDER BY fp.created_at DESC';

    const [products] = await db.query(query, params);

    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });

  } catch (error) {
    console.error('Get finished products error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching finished products'
    });
  }
};