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
    console.log('📦 Received production job data:', JSON.stringify(req.body, null, 2));
    
    await connection.beginTransaction();

    const {
      job_date,
      machine_id,
      mold_id,
      operator_id,
      product_name,
      good_qty,
      damage_qty,
      materials_used,
      notes
    } = req.body;

    // Convert to proper types
    const machineIdInt = parseInt(machine_id);
    const moldIdInt = parseInt(mold_id);
    const operatorIdInt = operator_id ? parseInt(operator_id) : null;
    const goodQtyInt = parseInt(good_qty) || 0;
    const damageQtyInt = parseInt(damage_qty) || 0;

    // Validation
    if (!job_date || !machineIdInt || !moldIdInt || !product_name || !goodQtyInt) {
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
      [product_name, moldIdInt]
    );

    if (existingProduct.length > 0) {
      finished_product_id = existingProduct[0].id;

      // Update finished product stock
      await connection.query(
        `UPDATE finished_products 
         SET total_produced = total_produced + ?,
             available_stock = available_stock + ?
         WHERE id = ?`,
        [goodQtyInt, goodQtyInt, finished_product_id]
      );
    } else {
      // Check if product_code column exists
      const [columns] = await connection.query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
         WHERE TABLE_SCHEMA = DATABASE() 
         AND TABLE_NAME = 'finished_products' 
         AND COLUMN_NAME = 'product_code'`
      );

      const hasProductCode = columns.length > 0;
      let product_code = null;

      if (hasProductCode) {
        // Generate product code
        const [lastProduct] = await connection.query(
          'SELECT product_code FROM finished_products WHERE product_code IS NOT NULL ORDER BY id DESC LIMIT 1'
        );

        let nextProdNumber = 1;
        if (lastProduct.length > 0 && lastProduct[0].product_code) {
          const match = lastProduct[0].product_code.match(/PRD-(\d+)/);
          if (match) {
            nextProdNumber = parseInt(match[1]) + 1;
          }
        }

        product_code = `PRD-${String(nextProdNumber).padStart(4, '0')}`;
      }

      // Create new finished product
      let insertQuery, insertParams;
      if (hasProductCode) {
        insertQuery = `INSERT INTO finished_products (name, product_code, mold_id, total_produced, available_stock)
                       VALUES (?, ?, ?, ?, ?)`;
        insertParams = [product_name, product_code, moldIdInt, goodQtyInt, goodQtyInt];
      } else {
        insertQuery = `INSERT INTO finished_products (name, mold_id, total_produced, available_stock)
                       VALUES (?, ?, ?, ?)`;
        insertParams = [product_name, moldIdInt, goodQtyInt, goodQtyInt];
      }

      const [productResult] = await connection.query(insertQuery, insertParams);
      finished_product_id = productResult.insertId;
    }

    // Insert production job
    const [jobResult] = await connection.query(
      `INSERT INTO production_jobs 
       (job_number, job_date, machine_id, mold_id, operator_id, product_name, 
        finished_product_id, good_qty, damage_qty, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        job_number,
        job_date,
        machineIdInt,
        moldIdInt,
        operatorIdInt,
        product_name,
        finished_product_id,
        goodQtyInt,
        damageQtyInt,
        notes || null,
        req.user.id
      ]
    );

    const production_job_id = jobResult.insertId;

    // Process materials used
    if (materials_used && materials_used.length > 0) {
      for (const material of materials_used) {
        if (material.material_id && material.quantity > 0) {
          const materialIdInt = parseInt(material.material_id);
          const quantityFloat = parseFloat(material.quantity);

          // Insert production material
          await connection.query(
            `INSERT INTO production_materials (production_job_id, material_id, quantity)
             VALUES (?, ?, ?)`,
            [production_job_id, materialIdInt, quantityFloat]
          );

          // Reduce material stock (create OUT transaction)
          await connection.query(
            `INSERT INTO material_transactions 
             (material_id, transaction_type, quantity, reference_type, reference_id, transaction_date, created_by)
             VALUES (?, 'OUT', ?, 'PRODUCTION', ?, ?, ?)`,
            [materialIdInt, quantityFloat, production_job_id, job_date, req.user.id]
          );
        }
      }
    }

    // Update machine's today production
    await connection.query(
      'UPDATE machines SET today_production = today_production + ? WHERE id = ?',
      [goodQtyInt, machineIdInt]
    );

    // Update mold's total produced
    await connection.query(
      'UPDATE molds SET total_produced = total_produced + ? WHERE id = ?',
      [goodQtyInt, moldIdInt]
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
      message: 'Error creating production job',
      error: error.message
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

    // Add product_code if it doesn't exist
    const productsWithCode = products.map(product => {
      if (!product.product_code) {
        product.product_code = `PRD-${String(product.id).padStart(4, '0')}`;
      }
      return product;
    });

    res.status(200).json({
      success: true,
      count: productsWithCode.length,
      data: productsWithCode
    });

  } catch (error) {
    console.error('Get finished products error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching finished products'
    });
  }
};

// @desc    Create finished product
// @route   POST /api/production/finished-products
// @access  Private
exports.createFinishedProduct = async (req, res) => {
  try {
    const { name, mold_id } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Product name is required'
      });
    }

    // Check if product_code column exists
    const [columns] = await db.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'finished_products' 
       AND COLUMN_NAME = 'product_code'`
    );

    const hasProductCode = columns.length > 0;
    let product_code = null;

    if (hasProductCode) {
      // Generate product code
      const [lastProduct] = await db.query(
        'SELECT product_code FROM finished_products WHERE product_code IS NOT NULL ORDER BY id DESC LIMIT 1'
      );

      let nextNumber = 1;
      if (lastProduct.length > 0 && lastProduct[0].product_code) {
        const match = lastProduct[0].product_code.match(/PRD-(\d+)/);
        if (match) {
          nextNumber = parseInt(match[1]) + 1;
        }
      }

      product_code = `PRD-${String(nextNumber).padStart(4, '0')}`;
    }

    // Insert finished product
    let insertQuery, insertParams;
    if (hasProductCode) {
      insertQuery = `INSERT INTO finished_products (name, product_code, mold_id, total_produced, available_stock)
                     VALUES (?, ?, ?, 0, 0)`;
      insertParams = [name, product_code, mold_id || null];
    } else {
      insertQuery = `INSERT INTO finished_products (name, mold_id, total_produced, available_stock)
                     VALUES (?, ?, 0, 0)`;
      insertParams = [name, mold_id || null];
    }

    const [result] = await db.query(insertQuery, insertParams);

    const [newProduct] = await db.query(
      `SELECT fp.*, mo.name as mold_name, mo.code as mold_code
       FROM finished_products fp
       LEFT JOIN molds mo ON fp.mold_id = mo.id
       WHERE fp.id = ?`,
      [result.insertId]
    );

    // Add product_code to response if it doesn't exist in DB
    const responseData = newProduct[0];
    if (!hasProductCode && !responseData.product_code) {
      responseData.product_code = `PRD-${String(responseData.id).padStart(4, '0')}`;
    }

    res.status(201).json({
      success: true,
      message: 'Finished product created successfully',
      data: responseData
    });

  } catch (error) {
    console.error('Create finished product error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating finished product'
    });
  }
};

// @desc    Update production job
// @route   PUT /api/production/:id
// @access  Private
exports.updateProductionJob = async (req, res) => {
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
      notes
    } = req.body;

    // Check if job exists
    const [existingJob] = await connection.query(
      'SELECT * FROM production_jobs WHERE id = ?',
      [req.params.id]
    );

    if (existingJob.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Production job not found'
      });
    }

    const oldJob = existingJob[0];

    // Update production job
    await connection.query(
      `UPDATE production_jobs 
       SET job_date = ?, machine_id = ?, mold_id = ?, operator_id = ?,
           product_name = ?, good_qty = ?, damage_qty = ?, notes = ?
       WHERE id = ?`,
      [
        job_date || oldJob.job_date,
        machine_id || oldJob.machine_id,
        mold_id || oldJob.mold_id,
        operator_id || oldJob.operator_id,
        product_name || oldJob.product_name,
        good_qty !== undefined ? good_qty : oldJob.good_qty,
        damage_qty !== undefined ? damage_qty : oldJob.damage_qty,
        notes !== undefined ? notes : oldJob.notes,
        req.params.id
      ]
    );

    // Update finished product stock if good_qty changed
    if (good_qty !== undefined && good_qty !== oldJob.good_qty && oldJob.finished_product_id) {
      const qtyDiff = good_qty - oldJob.good_qty;
      await connection.query(
        `UPDATE finished_products 
         SET total_produced = total_produced + ?,
             available_stock = available_stock + ?
         WHERE id = ?`,
        [qtyDiff, qtyDiff, oldJob.finished_product_id]
      );
    }

    await connection.commit();

    // Get updated job
    const [updatedJob] = await connection.query(
      `SELECT pj.*, m.name as machine_name, mo.name as mold_name, o.name as operator_name
       FROM production_jobs pj
       LEFT JOIN machines m ON pj.machine_id = m.id
       LEFT JOIN molds mo ON pj.mold_id = mo.id
       LEFT JOIN operators o ON pj.operator_id = o.id
       WHERE pj.id = ?`,
      [req.params.id]
    );

    res.status(200).json({
      success: true,
      message: 'Production job updated successfully',
      data: updatedJob[0]
    });

  } catch (error) {
    await connection.rollback();
    console.error('Update production job error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating production job'
    });
  } finally {
    connection.release();
  }
};

// @desc    Delete production job
// @route   DELETE /api/production/:id
// @access  Private
exports.deleteProductionJob = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Get job details
    const [job] = await connection.query(
      'SELECT * FROM production_jobs WHERE id = ?',
      [req.params.id]
    );

    if (job.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Production job not found'
      });
    }

    const jobData = job[0];

    // Reverse finished product stock
    if (jobData.finished_product_id) {
      await connection.query(
        `UPDATE finished_products 
         SET total_produced = total_produced - ?,
             available_stock = available_stock - ?
         WHERE id = ?`,
        [jobData.good_qty, jobData.good_qty, jobData.finished_product_id]
      );
    }

    // Delete production materials
    await connection.query(
      'DELETE FROM production_materials WHERE production_job_id = ?',
      [req.params.id]
    );

    // Delete material transactions
    await connection.query(
      `DELETE FROM material_transactions 
       WHERE reference_type = 'PRODUCTION' AND reference_id = ?`,
      [req.params.id]
    );

    // Delete production job
    await connection.query(
      'DELETE FROM production_jobs WHERE id = ?',
      [req.params.id]
    );

    await connection.commit();

    res.status(200).json({
      success: true,
      message: 'Production job deleted successfully'
    });

  } catch (error) {
    await connection.rollback();
    console.error('Delete production job error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting production job'
    });
  } finally {
    connection.release();
  }
};

// @desc    Get damage report
// @route   GET /api/production/damage-report
// @access  Private
exports.getDamageReport = async (req, res) => {
  try {
    const { start_date, end_date, product_name } = req.query;

    let query = `
      SELECT 
        pj.id,
        pj.job_number,
        pj.job_date,
        pj.product_name,
        pj.good_qty,
        pj.damage_qty,
        pj.notes,
        m.name as machine_name,
        mo.name as mold_name,
        o.name as operator_name,
        ROUND((pj.damage_qty / (pj.good_qty + pj.damage_qty)) * 100, 2) as damage_percentage
      FROM production_jobs pj
      LEFT JOIN machines m ON pj.machine_id = m.id
      LEFT JOIN molds mo ON pj.mold_id = mo.id
      LEFT JOIN operators o ON pj.operator_id = o.id
      WHERE pj.damage_qty > 0
    `;

    const params = [];

    if (start_date) {
      query += ' AND pj.job_date >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND pj.job_date <= ?';
      params.push(end_date);
    }

    if (product_name) {
      query += ' AND pj.product_name LIKE ?';
      params.push(`%${product_name}%`);
    }

    query += ' ORDER BY pj.job_date DESC, pj.damage_qty DESC';

    const [damages] = await db.query(query, params);

    // Calculate summary
    const totalDamage = damages.reduce((sum, item) => sum + item.damage_qty, 0);
    const totalGood = damages.reduce((sum, item) => sum + item.good_qty, 0);
    const overallDamagePercentage = totalGood + totalDamage > 0 
      ? ((totalDamage / (totalGood + totalDamage)) * 100).toFixed(2) 
      : 0;

    res.status(200).json({
      success: true,
      count: damages.length,
      summary: {
        total_damage: totalDamage,
        total_good: totalGood,
        overall_damage_percentage: parseFloat(overallDamagePercentage)
      },
      data: damages
    });

  } catch (error) {
    console.error('Get damage report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching damage report'
    });
  }
};