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

    // Check if product_name is actually a product_id (numeric string)
    let actualProductName = product_name;
    let finished_product_id = null;

    if (product_name && !isNaN(product_name)) {
      // It's a product ID, look up the product
      const [existingProduct] = await connection.query(
        'SELECT id, name FROM finished_products WHERE id = ?',
        [parseInt(product_name)]
      );

      if (existingProduct.length > 0) {
        actualProductName = existingProduct[0].name;
        finished_product_id = existingProduct[0].id;
      } else {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Selected product not found'
        });
      }
    }

    // Validation
    if (!job_date || !machineIdInt || !moldIdInt || !actualProductName || !goodQtyInt) {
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

    // Check or create finished product (only if we don't already have one)
    if (!finished_product_id) {
      const [existingProduct] = await connection.query(
        'SELECT id FROM finished_products WHERE name = ? AND mold_id = ?',
        [actualProductName, moldIdInt]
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
          insertParams = [actualProductName, product_code, moldIdInt, goodQtyInt, goodQtyInt];
        } else {
          insertQuery = `INSERT INTO finished_products (name, mold_id, total_produced, available_stock)
                       VALUES (?, ?, ?, ?)`;
          insertParams = [actualProductName, moldIdInt, goodQtyInt, goodQtyInt];
        }

        const [productResult] = await connection.query(insertQuery, insertParams);
        finished_product_id = productResult.insertId;
      }
    } else {
      // We already have the product, just update stock
      await connection.query(
        `UPDATE finished_products 
         SET total_produced = total_produced + ?,
             available_stock = available_stock + ?
         WHERE id = ?`,
        [goodQtyInt, goodQtyInt, finished_product_id]
      );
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
        actualProductName,
        finished_product_id,
        goodQtyInt,
        damageQtyInt,
        notes || null,
        req.user?.id || null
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
            [materialIdInt, quantityFloat, production_job_id, job_date, req.user?.id || null]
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

// @desc    Get damage stock aggregated (total across all products)
// @route   GET /api/production/damage-stock
// @access  Private
exports.getDamageStock = async (req, res) => {
  try {
    // Get total damage across all products
    const [totalDamage] = await db.query(`
      SELECT 
        SUM(pj.damage_qty) as total_damage_qty
      FROM production_jobs pj
      WHERE pj.damage_qty > 0
    `);

    // Get total recycled
    const [totalRecycled] = await db.query(`
      SELECT 
        COALESCE(SUM(damage_qty_kg), 0) as recycled_qty,
        COALESCE(SUM(damage_qty_units), 0) as recycled_units
      FROM recycle_records
    `);

    const total = totalDamage[0]?.total_damage_qty || 0;
    const recycled_kg = totalRecycled[0]?.recycled_qty || 0;
    const recycled_units = totalRecycled[0]?.recycled_units || 0;
    const remaining = total - recycled_units;

    const damageStock = [{
      product_name: 'All Products',
      total_damage_qty: total,
      recycled_qty: recycled_kg,
      remaining_damage_qty: remaining
    }];

    res.status(200).json({
      success: true,
      count: damageStock.length,
      data: damageStock
    });

  } catch (error) {
    console.error('Get damage stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching damage stock'
    });
  }
};

// @desc    Get recycle records
// @route   GET /api/production/recycle-records
// @access  Private
exports.getRecycleRecords = async (req, res) => {
  try {
    const [records] = await db.query(`
      SELECT 
        rr.*,
        m.name as material_name,
        m.code as material_code
      FROM recycle_records rr
      LEFT JOIN materials m ON rr.material_id = m.id
      ORDER BY rr.date DESC, rr.created_at DESC
      LIMIT 50
    `);

    res.status(200).json({
      success: true,
      count: records.length,
      data: records
    });

  } catch (error) {
    console.error('Get recycle records error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching recycle records'
    });
  }
};

// @desc    Recycle damaged products to raw materials
// @route   POST /api/production/recycle-damage
// @access  Private
exports.recycleDamage = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const {
      date,
      damage_qty_units,
      recycled_material_qty_kg
    } = req.body;

    // Validation
    if (!date || !damage_qty_units || !recycled_material_qty_kg) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Required fields: date, damage_qty_units, recycled_material_qty_kg'
      });
    }

    const damageQtyUnits = parseInt(damage_qty_units);
    const recycledQtyKg = parseFloat(recycled_material_qty_kg);

    if (damageQtyUnits <= 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Damage quantity must be greater than 0'
      });
    }

    if (recycledQtyKg <= 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Recycled material quantity must be greater than 0'
      });
    }

    // Check total available damage stock
    const [totalDamage] = await connection.query(`
      SELECT SUM(pj.damage_qty) as total_damage
      FROM production_jobs pj
      WHERE pj.damage_qty > 0
    `);

    const [totalRecycled] = await connection.query(`
      SELECT COALESCE(SUM(damage_qty_units), 0) as recycled_units
      FROM recycle_records
    `);

    const availableDamage = (totalDamage[0]?.total_damage || 0) - (totalRecycled[0]?.recycled_units || 0);

    if (damageQtyUnits > availableDamage) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Insufficient damage stock. Available: ${availableDamage} units`
      });
    }

    // Find or create 'Recycle Material' in materials table
    // Use INSERT IGNORE to handle duplicates gracefully
    await connection.query(`
      INSERT IGNORE INTO materials (code, name, unit, reorder_level)
      VALUES ('RECYCLE', 'Recycle Material', 'kg', 0)
    `);

    // Now fetch the material ID (whether it was just created or already existed)
    const [recycleMaterial] = await connection.query(`
      SELECT id FROM materials WHERE code = 'RECYCLE' LIMIT 1
    `);

    if (!recycleMaterial || recycleMaterial.length === 0) {
      throw new Error('Failed to create or find RECYCLE material');
    }

    const materialId = recycleMaterial[0].id;

    // Insert recycle record
    const [recycleResult] = await connection.query(`
      INSERT INTO recycle_records 
      (date, product_name, damage_qty_kg, damage_qty_units, material_id, created_by)
      VALUES (?, 'Mixed Products', ?, ?, ?, ?)
    `, [date, recycledQtyKg, damageQtyUnits, materialId, req.user.id]);

    // Add to raw material stock (create IN transaction) - use recycled_material_qty_kg
    await connection.query(`
      INSERT INTO material_transactions 
      (material_id, transaction_type, quantity, reference_type, reference_id, transaction_date, created_by)
      VALUES (?, 'IN', ?, 'RECYCLE', ?, ?, ?)
    `, [materialId, recycledQtyKg, recycleResult.insertId, date, req.user.id]);

    await connection.commit();

    // Get the created record with material details
    const [newRecord] = await connection.query(`
      SELECT 
        rr.*,
        m.name as material_name,
        m.code as material_code
      FROM recycle_records rr
      LEFT JOIN materials m ON rr.material_id = m.id
      WHERE rr.id = ?
    `, [recycleResult.insertId]);

    res.status(201).json({
      success: true,
      message: 'Damage recycled successfully',
      data: newRecord[0]
    });

  } catch (error) {
    await connection.rollback();
    console.error('=== Recycle damage error ===');
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    console.error('Request body:', req.body);
    res.status(500).json({
      success: false,
      message: 'Error recycling damage',
      error: error.message
    });
  } finally {
    connection.release();
  }
};
// @desc    Assemble products (combine multiple products into one)
// @route   POST /api/production/assemble-products
// @access  Private
exports.assembleProducts = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { assembly_date, new_product_name, quantity_to_assemble, components, notes } = req.body;

    // Validation
    if (!assembly_date || !new_product_name || !quantity_to_assemble || !components || components.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Required fields: assembly_date, new_product_name, quantity_to_assemble, components'
      });
    }

    const quantityInt = parseInt(quantity_to_assemble);
    if (quantityInt <= 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Quantity to assemble must be greater than 0'
      });
    }

    // Check or create the assembled product
    let assembledProductId = null;
    const [existingProduct] = await connection.query(
      'SELECT id, available_stock FROM finished_products WHERE name = ?',
      [new_product_name]
    );

    if (existingProduct.length > 0) {
      assembledProductId = existingProduct[0].id;
    } else {
      // Create new product
      const [productResult] = await connection.query(
        `INSERT INTO finished_products (name, total_produced, available_stock)
         VALUES (?, ?, ?)`,
        [new_product_name, quantityInt, quantityInt]
      );
      assembledProductId = productResult.insertId;
    }

    // Validate and deduct component products
    for (const component of components) {
      const componentId = parseInt(component.product_id);
      const quantityUsed = parseInt(component.quantity_per_assembly) * quantityInt;

      // Check component stock
      const [componentProduct] = await connection.query(
        'SELECT id, name, available_stock FROM finished_products WHERE id = ?',
        [componentId]
      );

      if (componentProduct.length === 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Component product with ID ${componentId} not found`
        });
      }

      if (componentProduct[0].available_stock < quantityUsed) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${componentProduct[0].name}. Available: ${componentProduct[0].available_stock}, Required: ${quantityUsed}`
        });
      }

      // Deduct component stock
      await connection.query(
        `UPDATE finished_products 
         SET available_stock = available_stock - ?
         WHERE id = ?`,
        [quantityUsed, componentId]
      );
    }

    // Update assembled product stock if it already existed
    if (existingProduct.length > 0) {
      await connection.query(
        `UPDATE finished_products 
         SET available_stock = available_stock + ?,
             total_produced = total_produced + ?
         WHERE id = ?`,
        [quantityInt, quantityInt, assembledProductId]
      );
    }

    // Create assembly record
    const [assemblyResult] = await connection.query(
      `INSERT INTO product_assemblies (assembly_date, assembled_product_id, quantity_assembled, notes, created_by)
       VALUES (?, ?, ?, ?, ?)`,
      [assembly_date, assembledProductId, quantityInt, notes || null, req.user.id]
    );

    const assemblyId = assemblyResult.insertId;

    // Record component usage
    for (const component of components) {
      const componentId = parseInt(component.product_id);
      const quantityUsed = parseInt(component.quantity_per_assembly) * quantityInt;

      await connection.query(
        `INSERT INTO product_assembly_components (assembly_id, component_product_id, quantity_used)
         VALUES (?, ?, ?)`,
        [assemblyId, componentId, quantityUsed]
      );
    }

    await connection.commit();

    // Get the created assembly with details
    const [newAssembly] = await connection.query(
      `SELECT 
        pa.*,
        fp.name as assembled_product_name,
        fp.product_code as assembled_product_code,
        u.name as created_by_name
       FROM product_assemblies pa
       LEFT JOIN finished_products fp ON pa.assembled_product_id = fp.id
       LEFT JOIN users u ON pa.created_by = u.id
       WHERE pa.id = ?`,
      [assemblyId]
    );

    const [components_used] = await connection.query(
      `SELECT 
        pac.*,
        fp.name as component_name,
        fp.product_code as component_code
       FROM product_assembly_components pac
       JOIN finished_products fp ON pac.component_product_id = fp.id
       WHERE pac.assembly_id = ?`,
      [assemblyId]
    );

    newAssembly[0].components = components_used;

    res.status(201).json({
      success: true,
      message: 'Products assembled successfully',
      data: newAssembly[0]
    });

  } catch (error) {
    await connection.rollback();
    console.error('Assemble products error:', error);
    res.status(500).json({
      success: false,
      message: 'Error assembling products',
      error: error.message
    });
  } finally {
    connection.release();
  }
};
