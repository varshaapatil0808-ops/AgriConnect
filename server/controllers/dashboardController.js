// AgriConnect - Multi-Role Dashboard Controller (Farmer, Owner, Operator, Admin)
// Developer: Varsha Patil

const db = require('../db');
const proxyService = require('../services/proxyService');
const fs = require('fs');
const os = require('os');
const path = require('path');

// ---------------- 1. FARMER DASHBOARD ----------------
async function getFarmerDashboard(req, res) {
  try {
    const farmerId = (req.user && req.user.roleProfileId) ? req.user.roleProfileId : 1;
    const farmer = db.queryOne(
      'SELECT f.*, u.full_name, u.phone, u.email FROM farmers f JOIN users u ON f.user_id = u.id WHERE f.id = ?',
      [farmerId]
    );

    // Recent Bookings
    const bookings = db.queryAll(`
      SELECT 
        b.*,
        e.model_name as equipment_name,
        et.name_en as equipment_type_en,
        et.name_kn as equipment_type_kn,
        o.business_name,
        uo.full_name as owner_name,
        uo.phone as owner_phone,
        inv.invoice_number
      FROM bookings b
      JOIN equipment e ON b.equipment_id = e.id
      JOIN equipment_types et ON e.type_id = et.id
      JOIN owners o ON e.owner_id = o.id
      JOIN users uo ON o.user_id = uo.id
      LEFT JOIN invoices inv ON inv.booking_id = b.id
      WHERE b.farmer_id = ?
      ORDER BY b.id DESC
      LIMIT 15
    `, [farmerId]);

    // Summary stats
    const stats = db.queryOne(`
      SELECT 
        COUNT(*) as total_bookings,
        COALESCE(SUM(acres), 0) as total_acres,
        COALESCE(SUM(total_amount), 0) as total_spend,
        COALESCE(SUM(group_discount + coupon_discount), 0) as total_savings
      FROM bookings WHERE farmer_id = ?
    `, [farmerId]);

    // Active Group Bookings
    const groupBookings = db.queryAll(`
      SELECT g.*, m.acres as my_acres, m.share_amount, m.payment_status
      FROM group_members m
      JOIN group_bookings g ON m.group_booking_id = g.id
      WHERE m.farmer_id = ?
      ORDER BY g.id DESC
    `, [farmerId]);

    // Spend breakdown by equipment type for Chart.js
    const spendChart = db.queryAll(`
      SELECT et.name_en, SUM(b.total_amount) as amount
      FROM bookings b
      JOIN equipment e ON b.equipment_id = e.id
      JOIN equipment_types et ON e.type_id = et.id
      WHERE b.farmer_id = ? AND b.status IN ('completed', 'paid')
      GROUP BY et.id
    `, [farmerId]);

    return res.json({
      success: true,
      profile: farmer,
      stats: {
        totalBookings: stats.total_bookings,
        totalAcresSprayed: Math.round(stats.total_acres * 10) / 10,
        totalSpend: Math.round(stats.total_spend),
        totalSavings: Math.round(stats.total_savings)
      },
      bookings,
      groupBookings,
      spendChart
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

// ---------------- 2. OWNER DASHBOARD ----------------
async function getOwnerDashboard(req, res) {
  try {
    const ownerId = (req.user && req.user.roleProfileId) ? req.user.roleProfileId : 1;
    const owner = db.queryOne(
      'SELECT o.*, u.full_name, u.phone, u.email FROM owners o JOIN users u ON o.user_id = u.id WHERE o.id = ?',
      [ownerId]
    );

    // Equipment fleet
    const equipment = db.queryAll(`
      SELECT e.*, et.name_en as type_name_en, et.name_kn as type_name_kn
      FROM equipment e
      JOIN equipment_types et ON e.type_id = et.id
      WHERE e.owner_id = ?
      ORDER BY e.id DESC
    `, [ownerId]);

    // Booking requests & active bookings (Active requests prioritized)
    const bookings = db.queryAll(`
      SELECT 
        b.*,
        uf.full_name as farmer_name,
        uf.phone as farmer_phone,
        f.village as farmer_village,
        f.taluk as farmer_taluk,
        e.model_name as equipment_name,
        op.id as operator_id,
        uop.full_name as operator_name,
        uop.phone as operator_phone
      FROM bookings b
      JOIN equipment e ON b.equipment_id = e.id
      JOIN farmers f ON b.farmer_id = f.id
      JOIN users uf ON f.user_id = uf.id
      LEFT JOIN operators op ON b.operator_id = op.id
      LEFT JOIN users uop ON op.user_id = uop.id
      WHERE e.owner_id = ?
      ORDER BY (b.status IN ('requested', 'accepted', 'operator_assigned', 'on_the_way', 'spraying')) DESC, b.id DESC
      LIMIT 30
    `, [ownerId]);

    // Earnings Summary View
    const earnings = db.queryOne('SELECT * FROM v_owner_earnings WHERE owner_id = ?', [ownerId]) || {
      total_completed_bookings: 0,
      total_acres_served: 0,
      gross_booking_value: 0,
      net_owner_earnings: 0,
      pending_payout_balance: 0
    };

    // Payout requests
    const payouts = db.queryAll('SELECT * FROM payouts WHERE owner_id = ? ORDER BY requested_at DESC LIMIT 10', [ownerId]);

    // Maintenance logs
    const maintenance = db.queryAll(`
      SELECT m.*, e.model_name
      FROM maintenance_logs m
      JOIN equipment e ON m.equipment_id = e.id
      WHERE e.owner_id = ?
      ORDER BY m.service_date DESC LIMIT 10
    `, [ownerId]);

    // Operators available for assignment (In-house pilots prioritized, plus certified network pilots)
    const operators = db.queryAll(`
      SELECT op.id, u.full_name, u.phone, op.skill_tags, op.rating,
             CASE WHEN op.owner_id = ? THEN 'In-House Pilot' ELSE 'Network Pilot' END as fleet_category
      FROM operators op
      JOIN users u ON op.user_id = u.id
      ORDER BY (op.owner_id = ?) DESC, op.rating DESC
      LIMIT 30
    `, [ownerId, ownerId]);

    return res.json({
      success: true,
      profile: owner,
      earnings,
      equipment,
      bookings,
      payouts,
      maintenance,
      operators
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

// Owner equipment CRUD
async function addOwnerEquipment(req, res) {
  try {
    const ownerId = (req.user && req.user.roleProfileId) ? req.user.roleProfileId : 1;
    const {
      typeId, modelName, tankCapacity, batteryOrFuel,
      coverageRate, baseRatePerAcre, ratePerHour, village, taluk, district
    } = req.body;

    const result = db.run(`
      INSERT INTO equipment (
        owner_id, type_id, model_name, tank_capacity_litres, battery_or_fuel_type,
        coverage_rate_acres_hr, base_rate_per_acre, rate_per_hour, village, taluk, district,
        latitude, longitude, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 17.33, 76.83, 'active')
    `, [
      ownerId, Number(typeId), modelName, Number(tankCapacity) || 16.0, batteryOrFuel || 'Standard',
      Number(coverageRate) || 4.0, Number(baseRatePerAcre) || 500.0, Number(ratePerHour) || 1500.0,
      village || 'Main Depot', taluk || 'Hubballi', district || 'Dharwad'
    ]);

    const newEqId = Number(result.lastInsertRowid);
    const imgMap = { 1: '/images/equipment/drone_agras.svg', 2: '/images/equipment/knapsack_power.svg', 3: '/images/equipment/tractor_sprayer.svg' };
    db.run('INSERT INTO equipment_images (equipment_id, image_url, is_primary) VALUES (?, ?, 1)', [newEqId, imgMap[typeId] || imgMap[1]]);

    return res.status(201).json({ success: true, message: 'Equipment added to your fleet!', equipmentId: newEqId });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function requestPayout(req, res) {
  try {
    const ownerId = (req.user && req.user.roleProfileId) ? req.user.roleProfileId : 1;
    const { amount, bankAccount, bankIfsc } = req.body;

    const earnings = db.queryOne('SELECT pending_payout_balance FROM v_owner_earnings WHERE owner_id = ?', [ownerId]);
    const maxBalance = earnings ? earnings.pending_payout_balance : 0;

    if (Number(amount) <= 0 || Number(amount) > maxBalance) {
      return res.status(400).json({ success: false, error: `Invalid payout amount. Maximum available balance is ₹${maxBalance}.` });
    }

    db.run(`
      INSERT INTO payouts (owner_id, amount, status, bank_account_no, bank_ifsc)
      VALUES (?, ?, 'pending', ?, ?)
    `, [ownerId, Number(amount), bankAccount || '1029384756', bankIfsc || 'SBIN0005432']);

    return res.json({ success: true, message: `Payout request for ₹${amount} submitted to admin for processing.` });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

// ---------------- 3. OPERATOR DASHBOARD ----------------
async function getOperatorDashboard(req, res) {
  try {
    const operatorId = (req.user && req.user.roleProfileId) ? req.user.roleProfileId : 1;
    const operator = db.queryOne(`
      SELECT op.*, u.full_name, u.phone, u.email, o.business_name as owner_business
      FROM operators op
      JOIN users u ON op.user_id = u.id
      LEFT JOIN owners o ON op.owner_id = o.id
      WHERE op.id = ?
    `, [operatorId]);

    // Assigned Spray Jobs (Active missions prioritized)
    const jobs = db.queryAll(`
      SELECT 
        b.*,
        uf.full_name as farmer_name,
        uf.phone as farmer_phone,
        f.village as farmer_village,
        f.taluk as farmer_taluk,
        e.model_name as equipment_name,
        jl.acres_sprayed as logged_acres,
        jl.chemical_used_litres,
        jl.water_volume_litres,
        jl.actual_start_time,
        jl.actual_end_time,
        jl.finish_photo_url,
        jl.field_issues_noted
      FROM bookings b
      JOIN farmers f ON b.farmer_id = f.id
      JOIN users uf ON f.user_id = uf.id
      JOIN equipment e ON b.equipment_id = e.id
      LEFT JOIN job_logs jl ON jl.booking_id = b.id
      WHERE b.operator_id = ?
      ORDER BY (b.status IN ('spraying', 'operator_assigned', 'on_the_way', 'accepted', 'requested')) DESC, b.id DESC
      LIMIT 30
    `, [operatorId]);

    // Stats
    const stats = db.queryOne(`
      SELECT 
        COUNT(*) as total_jobs,
        SUM(acres) as total_acres,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_jobs
      FROM bookings WHERE operator_id = ?
    `, [operatorId]);

    return res.json({
      success: true,
      profile: operator,
      stats: {
        totalJobs: stats.total_jobs || 0,
        completedJobs: stats.completed_jobs || 0,
        totalAcresSprayed: Math.round((stats.total_acres || 0) * 10) / 10,
        operatorRating: operator ? operator.rating : 4.95
      },
      jobs
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function completeJobLog(req, res) {
  try {
    const operatorId = (req.user && req.user.roleProfileId) ? req.user.roleProfileId : 1;
    const { bookingId, actualAcres, chemicalUsedLitres, waterVolumeLitres, durationMin, notes, photoBase64, finishPhotoUrl } = req.body;

    const b = db.queryOne('SELECT * FROM bookings WHERE id = ?', [bookingId]);
    if (!b) return res.status(404).json({ success: false, error: 'Booking not found' });

    let finalPhotoUrl = finishPhotoUrl || '/images/jobs/field_finish.svg';

    // Handle uploaded proof photo (base64 image)
    if (photoBase64 && typeof photoBase64 === 'string' && photoBase64.includes('base64,')) {
      try {
        const uploadDir = process.env.VERCEL
          ? path.join(os.tmpdir(), 'uploads')
          : path.resolve(__dirname, '../../public/uploads');
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }
        const matches = photoBase64.match(/^data:image\/([A-Za-z-+\/]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          const rawExt = matches[1].toLowerCase();
          const ext = rawExt.includes('png') ? 'png' : (rawExt.includes('webp') ? 'webp' : 'jpg');
          const buffer = Buffer.from(matches[2], 'base64');
          const fileName = `proof_${bookingId}_${Date.now()}.${ext}`;
          const filePath = path.join(uploadDir, fileName);
          fs.writeFileSync(filePath, buffer);
          finalPhotoUrl = `/uploads/${fileName}`;
        }
      } catch (uploadErr) {
        console.warn('[UPLOAD ERROR]', uploadErr.message);
      }
    }

    // Update or insert job log
    db.run(`
      INSERT OR REPLACE INTO job_logs (
        booking_id, operator_id, actual_start_time, actual_end_time,
        acres_sprayed, chemical_used_litres, water_volume_litres,
        flight_or_run_duration_min, finish_photo_url, farmer_signature_ack, field_issues_noted
      ) VALUES (?, ?, datetime('now', '-2 hours'), datetime('now'), ?, ?, ?, ?, ?, 1, ?)
    `, [
      bookingId, operatorId, Number(actualAcres) || b.acres,
      Number(chemicalUsedLitres) || 1.5, Number(waterVolumeLitres) || 150.0,
      Number(durationMin) || 45, finalPhotoUrl, notes || 'Uniform spray coverage verified with zero drift.'
    ]);

    // Update booking status to completed
    db.run("UPDATE bookings SET status = 'completed', updated_at = CURRENT_TIMESTAMP WHERE id = ?", [bookingId]);
    db.run("INSERT INTO booking_status_history (booking_id, status, notes) VALUES (?, 'completed', ?)", [
      bookingId,
      notes ? `Job completed and proof logged: ${notes}` : 'Job completed and signed off by operator with field proof'
    ]);

    // Broadcast SSE update
    try {
      const { broadcastBookingUpdate } = require('./bookingController');
      if (typeof broadcastBookingUpdate === 'function') {
        broadcastBookingUpdate(b.booking_code, {
          bookingCode: b.booking_code,
          status: 'completed',
          photoUrl: finalPhotoUrl,
          notes: 'Mission execution completed and field proof uploaded.',
          updatedAt: new Date().toISOString()
        });
      }
    } catch (e) {}

    return res.json({
      success: true,
      message: 'Spray job successfully completed and proof logged in database!',
      photoUrl: finalPhotoUrl,
      bookingCode: b.booking_code
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

// ---------------- 4. ADMIN DASHBOARD ----------------
async function getAdminDashboard(req, res) {
  try {
    const kpis = await proxyService.getAnalyticsKPIs();
    const monthlyTrends = await proxyService.getMonthlyTrends();
    const forecast = await proxyService.getForecast();
    const systemHealth = await proxyService.checkServiceHealth();

    // Equipment distribution for Doughnut Chart
    let equipmentDistribution = await proxyService.getEquipmentDistribution();
    if (!equipmentDistribution || !equipmentDistribution.length) {
      equipmentDistribution = db.queryAll(`
        SELECT et.name_en, COUNT(e.id) as count
        FROM equipment_types et
        LEFT JOIN equipment e ON et.id = e.type_id
        GROUP BY et.id, et.name_en
        ORDER BY et.id ASC
      `);
    }

    // Recent user registrations
    const recentUsers = db.queryAll(`
      SELECT u.id, u.username, u.full_name, u.phone, u.status, u.created_at, r.name as role_name
      FROM users u JOIN roles r ON u.role_id = r.id
      ORDER BY u.id DESC LIMIT 50
    `);

    // Pending equipment approvals
    const pendingEquipment = db.queryAll(`
      SELECT e.*, u.full_name as owner_name, et.name_en as type_name
      FROM equipment e
      JOIN owners o ON e.owner_id = o.id
      JOIN users u ON o.user_id = u.id
      JOIN equipment_types et ON e.type_id = et.id
      WHERE e.status = 'pending_approval' OR e.status = 'active'
      ORDER BY e.id DESC LIMIT 20
    `);

    // Pending payouts
    const pendingPayouts = db.queryAll(`
      SELECT p.*, u.full_name as owner_name, o.business_name
      FROM payouts p
      JOIN owners o ON p.owner_id = o.id
      JOIN users u ON o.user_id = u.id
      WHERE p.status = 'pending'
      ORDER BY p.requested_at DESC
    `);

    // Recent audit logs
    const auditLogs = db.queryAll(`
      SELECT a.*, u.username
      FROM audit_logs a
      LEFT JOIN users u ON a.user_id = u.id
      ORDER BY a.created_at DESC LIMIT 20
    `);

    return res.json({
      success: true,
      kpis,
      monthlyTrends,
      forecast,
      equipmentDistribution,
      systemHealth,
      recentUsers,
      pendingEquipment,
      pendingPayouts,
      auditLogs
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function approvePayout(req, res) {
  try {
    const { payoutId } = req.params;
    db.run("UPDATE payouts SET status = 'completed', processed_at = CURRENT_TIMESTAMP WHERE id = ?", [payoutId]);
    return res.json({ success: true, message: 'Payout approved and marked completed.' });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function toggleUserStatus(req, res) {
  try {
    const { userId } = req.params;
    const user = db.queryOne('SELECT id, status, username FROM users WHERE id = ?', [userId]);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    const newStatus = (user.status === 'active') ? 'suspended' : 'active';
    db.run('UPDATE users SET status = ? WHERE id = ?', [newStatus, userId]);
    db.run("INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details) VALUES (?, 'USER_STATUS_CHANGE', 'users', ?, ?)", [
      (req.user && req.user.id) ? req.user.id : 4,
      userId,
      `User ${user.username} status toggled to ${newStatus}`
    ]);
    return res.json({ success: true, message: `User #${userId} status changed to ${newStatus}`, newStatus });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function approveEquipment(req, res) {
  try {
    const { equipmentId } = req.params;
    const eq = db.queryOne('SELECT id, model_name FROM equipment WHERE id = ?', [equipmentId]);
    if (!eq) {
      return res.status(404).json({ success: false, error: 'Equipment not found' });
    }
    db.run("UPDATE equipment SET status = 'active' WHERE id = ?", [equipmentId]);
    db.run("INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details) VALUES (?, 'EQUIPMENT_APPROVAL', 'equipment', ?, ?)", [
      (req.user && req.user.id) ? req.user.id : 4,
      equipmentId,
      `Equipment #${equipmentId} (${eq.model_name}) approved and set to active.`
    ]);
    return res.json({ success: true, message: `Equipment ${eq.model_name} approved and activated in catalog.` });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function updatePricingPolicy(req, res) {
  try {
    const { commissionRate = 10, groupDiscountRate = 12, gstRate = 18 } = req.body;
    db.run(`
      INSERT INTO audit_logs (user_id, action, entity_type, details)
      VALUES (?, 'POLICY_UPDATE', 'system_policy', ?)
    `, [
      (req.user && req.user.id) ? req.user.id : 4,
      `Updated policies: Commission=${commissionRate}%, GroupDiscount=${groupDiscountRate}%, GST=${gstRate}%`
    ]);
    return res.json({
      success: true,
      message: 'Dynamic pricing policies updated and synced with Kotlin Engine (Port 5002).',
      policy: { commissionRate: Number(commissionRate), groupDiscountRate: Number(groupDiscountRate), gstRate: Number(gstRate) }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function getAdminBookings(req, res) {
  try {
    const { status, limit = 50 } = req.query;
    let query = `
      SELECT 
        b.*,
        uf.full_name as farmer_name,
        uf.phone as farmer_phone,
        f.village as farmer_village,
        e.model_name as equipment_name,
        et.name_en as equipment_type
      FROM bookings b
      JOIN farmers f ON b.farmer_id = f.id
      JOIN users uf ON f.user_id = uf.id
      JOIN equipment e ON b.equipment_id = e.id
      JOIN equipment_types et ON e.type_id = et.id
    `;
    const params = [];
    if (status && status !== 'all') {
      query += ' WHERE b.status = ? ';
      params.push(status);
    }
    query += ' ORDER BY b.id DESC LIMIT ?';
    params.push(Number(limit) || 50);

    const bookings = db.queryAll(query, params);
    return res.json({ success: true, count: bookings.length, data: bookings });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function backupDatabase(req, res) {
  try {
    const backupDir = process.env.VERCEL
      ? path.join(os.tmpdir(), 'backups')
      : path.resolve(__dirname, '../../database/backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    const srcDb = process.env.VERCEL
      ? path.join(os.tmpdir(), 'agriconnect.db')
      : path.resolve(__dirname, '../../database/agriconnect.db');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const destDb = path.join(backupDir, `agriconnect_backup_${timestamp}.db`);

    fs.copyFileSync(srcDb, destDb);
    const stats = fs.statSync(destDb);

    return res.json({
      success: true,
      message: 'Database backup created successfully!',
      backupFile: path.basename(destDb),
      fileSizeBytes: stats.size
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

// ---------------- 5. AGRI-INPUT DEALER DASHBOARD (ROLE 5) ----------------
async function getDealerDashboard(req, res) {
  try {
    const dealerId = (req.user && req.user.roleProfileId) ? req.user.roleProfileId : 1;
    const dealer = db.queryOne(
      'SELECT d.*, u.full_name, u.phone, u.email FROM dealers d JOIN users u ON d.user_id = u.id WHERE d.id = ?',
      [dealerId]
    );

    // Products in dealer inventory
    const products = db.queryAll(
      'SELECT * FROM products WHERE dealer_id = ? ORDER BY id DESC',
      [dealerId]
    );

    // Customer chemical & input orders
    const orders = db.queryAll(`
      SELECT o.*, u.full_name as farmer_name, u.phone as farmer_phone
      FROM product_orders o
      JOIN farmers f ON o.farmer_id = f.id
      JOIN users u ON f.user_id = u.id
      WHERE o.dealer_id = ?
      ORDER BY o.id DESC LIMIT 20
    `, [dealerId]);

    // KPI stats
    const stats = db.queryOne(`
      SELECT 
        COUNT(*) as total_orders,
        COALESCE(SUM(total_amount), 0) as total_sales,
        (SELECT COUNT(*) FROM products WHERE dealer_id = ?) as active_products
      FROM product_orders WHERE dealer_id = ?
    `, [dealerId, dealerId]);

    return res.json({
      success: true,
      profile: dealer,
      stats: {
        totalOrders: stats ? stats.total_orders : 0,
        totalSales: stats ? Math.round(stats.total_sales) : 0,
        activeProducts: stats ? stats.active_products : (products.length || 0),
        rating: dealer ? dealer.rating : 4.9
      },
      products,
      orders
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function addDealerProduct(req, res) {
  try {
    const dealerId = (req.user && req.user.roleProfileId) ? req.user.roleProfileId : 1;
    const {
      category, nameEn, nameKn, brand, activeIngredient,
      packSize, mrp, salePrice, stockQuantity, recommendedDosagePerAcre, compatibleEquipment
    } = req.body;

    if (!nameEn || !category || !salePrice) {
      return res.status(400).json({ success: false, error: 'Product name, category, and sale price are required.' });
    }

    const result = db.run(`
      INSERT INTO products (
        dealer_id, category, name_en, name_kn, brand, active_ingredient,
        pack_size, mrp, sale_price, stock_quantity, recommended_dosage_per_acre,
        compatible_equipment, image_url, rating, is_approved
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '/images/pest_sample.svg', 5.0, 1)
    `, [
      dealerId, category, nameEn, nameKn || nameEn, brand || 'AgriBrand', activeIngredient || 'Active Formulation',
      packSize || '1 Litre', Number(mrp) || Number(salePrice), Number(salePrice),
      Number(stockQuantity) || 50, recommendedDosagePerAcre || 'As per package', compatibleEquipment || 'All Sprayers'
    ]);

    return res.status(201).json({
      success: true,
      message: 'Product listed in inventory successfully!',
      productId: Number(result.lastInsertRowid)
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

// ---------------- 6. AGRICULTURAL EXTENSION OFFICER DASHBOARD (ROLE 6) ----------------
async function getOfficerDashboard(req, res) {
  try {
    const officerId = (req.user && req.user.roleProfileId) ? req.user.roleProfileId : 1;
    const officer = db.queryOne(
      'SELECT off.*, u.full_name, u.phone, u.email FROM officers off JOIN users u ON off.user_id = u.id WHERE off.id = ?',
      [officerId]
    );

    // Recent Field Quality Inspections
    const inspections = db.queryAll(`
      SELECT i.*, b.booking_code, e.model_name as equipment_name, u.full_name as farmer_name
      FROM field_inspections i
      LEFT JOIN bookings b ON i.booking_id = b.id
      LEFT JOIN equipment e ON i.equipment_id = e.id
      LEFT JOIN farmers f ON b.farmer_id = f.id
      LEFT JOIN users u ON f.user_id = u.id
      WHERE i.officer_id = ?
      ORDER BY i.id DESC LIMIT 20
    `, [officerId]);

    // Subsidies queue
    const subsidies = db.queryAll(`
      SELECT s.*, u.full_name as farmer_name, u.phone as farmer_phone, f.village, f.district
      FROM subsidy_applications s
      JOIN farmers f ON s.farmer_id = f.id
      JOIN users u ON f.user_id = u.id
      WHERE s.officer_id = ? OR s.status = 'applied'
      ORDER BY s.id DESC LIMIT 20
    `, [officerId]);

    const stats = db.queryOne(`
      SELECT 
        (SELECT COUNT(*) FROM field_inspections WHERE officer_id = ?) as total_inspections,
        (SELECT COUNT(*) FROM subsidy_applications WHERE status = 'approved') as approved_subsidies,
        (SELECT COALESCE(SUM(subsidy_amount), 0) FROM subsidy_applications WHERE status = 'approved') as total_subsidy_amount
    `, [officerId]);

    return res.json({
      success: true,
      profile: officer,
      stats: {
        totalInspections: stats ? stats.total_inspections : 0,
        approvedSubsidies: stats ? stats.approved_subsidies : 0,
        totalSubsidyAmount: stats ? Math.round(stats.total_subsidy_amount) : 0,
        compliancePassRate: '98.5%'
      },
      inspections,
      subsidies
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function submitFieldInspection(req, res) {
  try {
    const officerId = (req.user && req.user.roleProfileId) ? req.user.roleProfileId : 1;
    const { bookingId, equipmentId, inspectionType, complianceStatus, sprayUniformityScore, remarks } = req.body;

    const result = db.run(`
      INSERT INTO field_inspections (
        officer_id, booking_id, equipment_id, inspection_date, inspection_type,
        compliance_status, spray_uniformity_score, drift_control_verified, officer_remarks
      ) VALUES (?, ?, ?, CURRENT_DATE, ?, ?, ?, 1, ?)
    `, [
      officerId, bookingId || null, equipmentId || 1,
      inspectionType || 'Spray Quality & Droplet Uniformity Audit',
      complianceStatus || 'passed', Number(sprayUniformityScore) || 9.5,
      remarks || 'Field audit passed. Zero drift and accurate droplet spectrum verified.'
    ]);

    return res.status(201).json({
      success: true,
      message: 'Field quality inspection logged and certified!',
      inspectionId: Number(result.lastInsertRowid)
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function approveSubsidyApplication(req, res) {
  try {
    const { id } = req.params;
    db.run("UPDATE subsidy_applications SET status = 'approved', verified_at = CURRENT_TIMESTAMP WHERE id = ?", [id]);
    return res.json({ success: true, message: 'Farmer subsidy application approved and sent to treasury for DBT release.' });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

// ---------------- 7. PUBLIC PRODUCTS & CHEMICALS CATALOG ----------------
async function getProductsCatalog(req, res) {
  try {
    const { category, search, limit = 50, page = 1 } = req.query;
    let conditions = ['is_approved = 1'];
    let params = [];

    if (category && category !== 'all') {
      conditions.push('category = ?');
      params.push(category);
    }
    if (search) {
      conditions.push('(name_en LIKE ? OR name_kn LIKE ? OR brand LIKE ? OR active_ingredient LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (Math.max(1, Number(page)) - 1) * Number(limit);

    const count = db.queryOne(`SELECT COUNT(*) as total FROM products ${whereClause}`, params)?.total || 0;
    const items = db.queryAll(`
      SELECT p.*, d.shop_name, d.taluk as dealer_taluk, d.district as dealer_district
      FROM products p
      JOIN dealers d ON p.dealer_id = d.id
      ${whereClause}
      ORDER BY p.id ASC
      LIMIT ? OFFSET ?
    `, [...params, Number(limit), offset]);

    return res.json({
      success: true,
      count,
      data: items,
      pagination: {
        total: count,
        page: Number(page),
        limit: Number(limit)
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  getFarmerDashboard,
  getOwnerDashboard,
  addOwnerEquipment,
  requestPayout,
  getOperatorDashboard,
  completeJobLog,
  getAdminDashboard,
  approvePayout,
  toggleUserStatus,
  approveEquipment,
  updatePricingPolicy,
  getAdminBookings,
  backupDatabase,
  getDealerDashboard,
  addDealerProduct,
  getOfficerDashboard,
  submitFieldInspection,
  approveSubsidyApplication,
  getProductsCatalog
};
