// AgriConnect - Bookings, Group Bookings & Tracking Controller
// Developer: Varsha Patil

const db = require('../db');
const proxyService = require('../services/proxyService');

// Map to store active SSE clients for live tracking
const sseClients = new Map(); // bookingCode -> Set of response objects

function broadcastBookingUpdate(bookingCode, data) {
  const clients = sseClients.get(bookingCode);
  if (clients && clients.size > 0) {
    const payload = `data: ${JSON.stringify(data)}\n\n`;
    for (const res of clients) {
      try {
        res.write(payload);
      } catch (e) {
        clients.delete(res);
      }
    }
  }
}

async function createBooking(req, res) {
  try {
    const {
      equipmentId, serviceDate, timeSlot, acres, cropType,
      chemicalType, chemicalName, fieldAddress, fieldLatitude, fieldLongitude,
      distanceKm = 8, isGroupBooking = false, groupCode, couponCode,
      paymentMethod = 'upi'
    } = req.body;

    if (!equipmentId || !serviceDate || !timeSlot || !acres || !cropType || !chemicalType) {
      return res.status(400).json({ success: false, error: 'Please provide all required booking fields.' });
    }

    // 1. Get farmer ID from session or demo fallback
    let farmerId = 1;
    if (req.user && req.user.roleName === 'farmer' && req.user.roleProfileId) {
      farmerId = req.user.roleProfileId;
    } else {
      const f = db.queryOne('SELECT id FROM farmers LIMIT 1');
      if (f) farmerId = f.id;
    }

    // 2. Conflict detection via Kotlin Pricing Engine
    const slotCheck = await proxyService.checkSlotAvailability(Number(equipmentId), serviceDate, timeSlot);
    if (!slotCheck.isAvailable) {
      return res.status(409).json({
        success: false,
        error: `Slot Conflict: ${slotCheck.conflictReason || 'This time slot is already reserved for the selected equipment. Please select another slot.'}`
      });
    }

    // 3. Coupon check
    let couponDiscount = 0.0;
    if (couponCode) {
      const coupon = db.queryOne(
        `SELECT * FROM coupons WHERE code = ? AND is_active = 1 AND (valid_until IS NULL OR valid_until >= CURRENT_DATE)`,
        [couponCode.trim().toUpperCase()]
      );
      if (coupon) {
        couponDiscount = coupon.discount_type === 'percentage'
          ? Math.min(coupon.max_discount_amount, (Number(acres) * 500 * (coupon.discount_value / 100)))
          : coupon.discount_value;
      }
    }

    // 4. Calculate dynamic pricing via Kotlin Pricing Engine
    const pricing = await proxyService.calculatePrice({
      equipmentId: Number(equipmentId),
      acres: Number(acres),
      cropType,
      distanceKm: Number(distanceKm),
      isGroupBooking: Boolean(isGroupBooking || groupCode),
      couponDiscount
    });

    // 5. Handle Group Booking ID if provided
    let groupBookingId = null;
    if (groupCode) {
      const grp = db.queryOne('SELECT id, status FROM group_bookings WHERE group_code = ?', [groupCode.trim()]);
      if (grp) {
        groupBookingId = grp.id;
      }
    }

    // 6. Generate Unique Booking Code
    const dateStr = new Date(serviceDate).toISOString().slice(2, 7).replace('-', '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const bookingCode = `AGC-${dateStr}-${randomSuffix}`;

    // 7. Insert Booking into SQLite database
    const insertRes = db.run(`
      INSERT INTO bookings (
        booking_code, farmer_id, equipment_id, group_booking_id,
        service_date, time_slot, acres, crop_type, chemical_type, chemical_name,
        field_address, field_latitude, field_longitude, distance_km,
        base_rate, acreage_cost, distance_surcharge, demand_multiplier, group_discount,
        coupon_discount, tax_gst, total_amount, platform_commission, owner_payout,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested')
    `, [
      bookingCode, farmerId, Number(equipmentId), groupBookingId,
      serviceDate, timeSlot, Number(acres), cropType, chemicalType, chemicalName || 'Standard Formulation',
      fieldAddress || 'Main Field Road', Number(fieldLatitude) || 17.33, Number(fieldLongitude) || 76.83, Number(distanceKm),
      pricing.baseRate, pricing.acreageCost, pricing.distanceSurcharge, pricing.demandMultiplier,
      pricing.groupDiscount, pricing.couponDiscount, pricing.taxGst, pricing.totalAmount,
      pricing.platformCommission, pricing.ownerPayout
    ]);

    const bookingId = Number(insertRes.lastInsertRowid);

    // 8. Record initial status history
    db.run(
      "INSERT INTO booking_status_history (booking_id, status, notes) VALUES (?, 'requested', 'Booking initiated by farmer')",
      [bookingId]
    );

    // 9. Record payment
    const payRef = `PAY-UPI-${Date.now().toString().slice(-8)}`;
    db.run(`
      INSERT INTO payments (booking_id, transaction_ref, payment_method, amount, status)
      VALUES (?, ?, ?, ?, 'completed')
    `, [bookingId, payRef, paymentMethod, pricing.totalAmount]);

    // 10. Generate Invoice
    const invoiceNumber = `INV-2026-${bookingId.toString().padStart(5, '0')}`;
    const farmerInfo = db.queryOne(`SELECT u.full_name, u.phone, f.village FROM farmers f JOIN users u ON f.user_id = u.id WHERE f.id = ?`, [farmerId]);
    const eqInfo = db.queryOne(`SELECT e.model_name, u.full_name as owner_name FROM equipment e JOIN owners o ON e.owner_id = o.id JOIN users u ON o.user_id = u.id WHERE e.id = ?`, [equipmentId]);

    const qrData = `AGRICONNECT:${bookingCode}:TOTAL:${pricing.totalAmount}:DATE:${serviceDate}`;
    db.run(`
      INSERT INTO invoices (
        invoice_number, booking_id, farmer_name, farmer_phone, farmer_village,
        owner_name, equipment_name, subtotal, discount_amount, gst_rate,
        gst_amount, grand_total, qr_code_data
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 18.0, ?, ?, ?)
    `, [
      invoiceNumber, bookingId,
      farmerInfo ? farmerInfo.full_name : 'Basavaraj Patil',
      farmerInfo ? farmerInfo.phone : '9800000002',
      farmerInfo ? farmerInfo.village : 'Kembhavi',
      eqInfo ? eqInfo.owner_name : 'Mallikarjun Biradar',
      eqInfo ? eqInfo.model_name : 'Agricultural Drone',
      pricing.subtotal,
      pricing.groupDiscount + pricing.couponDiscount,
      pricing.taxGst,
      pricing.totalAmount,
      qrData
    ]);

    // 11. Create In-App Notification
    db.run(`
      INSERT INTO notifications (user_id, title_en, title_kn, message_en, message_kn, type, link_url)
      VALUES (?, 'Booking Confirmed!', 'ಬುಕಿಂಗ್ ದೃಢೀಕರಿಸಲಾಗಿದೆ!', ?, ?, 'booking_status', ?)
    `, [
      req.user ? req.user.userId : 2,
      `Your booking ${bookingCode} for ${acres} acres on ${serviceDate} is received. Tracking is now active.`,
      `ನಿಮ್ಮ ಬುಕಿಂಗ್ ${bookingCode} (${acres} ಎಕರೆ) ಯಶಸ್ವಿಯಾಗಿದೆ. ಟ್ರ್ಯಾಕಿಂಗ್ ಆರಂಭವಾಗಿದೆ.`,
      `/track?code=${bookingCode}`
    ]);

    return res.status(201).json({
      success: true,
      message: 'Booking created and confirmed successfully!',
      data: {
        bookingId,
        bookingCode,
        invoiceNumber,
        serviceDate,
        timeSlot,
        pricing,
        qrData
      }
    });
  } catch (err) {
    console.error('[CREATE BOOKING ERROR]', err);
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function getBookingDetail(req, res) {
  try {
    const { codeOrId } = req.params;
    const isCode = isNaN(codeOrId);

    const booking = db.queryOne(`
      SELECT 
        b.*,
        f.id as farmer_id,
        uf.full_name as farmer_name,
        uf.phone as farmer_phone,
        f.village as farmer_village,
        f.taluk as farmer_taluk,
        f.district as farmer_district,
        e.model_name as equipment_name,
        et.name_en as equipment_type_en,
        et.name_kn as equipment_type_kn,
        o.id as owner_id,
        uo.full_name as owner_name,
        uo.phone as owner_phone,
        op.id as operator_id,
        uop.full_name as operator_name,
        uop.phone as operator_phone,
        inv.invoice_number,
        inv.qr_code_data
      FROM bookings b
      JOIN farmers f ON b.farmer_id = f.id
      JOIN users uf ON f.user_id = uf.id
      JOIN equipment e ON b.equipment_id = e.id
      JOIN equipment_types et ON e.type_id = et.id
      JOIN owners o ON e.owner_id = o.id
      JOIN users uo ON o.user_id = uo.id
      LEFT JOIN operators op ON b.operator_id = op.id
      LEFT JOIN users uop ON op.user_id = uop.id
      LEFT JOIN invoices inv ON inv.booking_id = b.id
      WHERE ${isCode ? 'b.booking_code = ?' : 'b.id = ?'}
    `, [codeOrId]);

    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking not found.' });
    }

    const history = db.queryAll(
      'SELECT status, notes, created_at FROM booking_status_history WHERE booking_id = ? ORDER BY created_at ASC',
      [booking.id]
    );

    const jobLog = db.queryOne(
      'SELECT * FROM job_logs WHERE booking_id = ?',
      [booking.id]
    );

    const review = db.queryOne(
      'SELECT * FROM reviews WHERE booking_id = ?',
      [booking.id]
    );

    return res.json({
      success: true,
      data: {
        ...booking,
        statusHistory: history,
        jobLog,
        review
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function updateBookingStatus(req, res) {
  try {
    const { id } = req.params;
    let { status, operatorId, notes } = req.body;

    const booking = db.queryOne('SELECT * FROM bookings WHERE id = ?', [id]);
    if (!booking) return res.status(404).json({ success: false, error: 'Booking not found' });

    // If operatorId is given and no status specified, default to operator_assigned
    if (operatorId && !status) {
      status = 'operator_assigned';
    }

    const updates = [];
    const updateParams = [];

    if (status) {
      updates.push('status = ?');
      updateParams.push(status);
    }
    if (operatorId !== undefined && operatorId !== null) {
      updates.push('operator_id = ?');
      updateParams.push(Number(operatorId));
    }
    updates.push('updated_at = CURRENT_TIMESTAMP');
    updateParams.push(id);

    db.run(`UPDATE bookings SET ${updates.join(', ')} WHERE id = ?`, updateParams);

    // Record history
    const finalStatus = status || booking.status;
    db.run(
      'INSERT INTO booking_status_history (booking_id, status, notes) VALUES (?, ?, ?)',
      [id, finalStatus, notes || `Status updated to ${finalStatus}${operatorId ? ` (Pilot ID: ${operatorId})` : ''}`]
    );

    // Operator notification if assigned
    if (operatorId) {
      const op = db.queryOne('SELECT op.id, op.user_id, u.full_name, u.phone FROM operators op JOIN users u ON op.user_id = u.id WHERE op.id = ?', [operatorId]);
      if (op && op.user_id) {
        db.run(`
          INSERT INTO notifications (user_id, title_en, title_kn, message_en, message_kn, type, link_url)
          VALUES (?, 'New Spray Mission Assigned!', 'ಹೊಸ ಸಿಂಪಡಣೆ ಕಾರ್ಯ ನಿಯೋಜಿಸಲಾಗಿದೆ!', ?, ?, 'booking_status', ?)
        `, [
          op.user_id,
          `You have been assigned to mission ${booking.booking_code} (${booking.acres} Ac on ${booking.service_date}).`,
          `ನಿಮಗೆ ಮಿಷನ್ ${booking.booking_code} ಅನ್ನು ನಿಯೋಜಿಸಲಾಗಿದೆ.`,
          `/portal/operator`
        ]);
      }
    }

    // Broadcast SSE update
    broadcastBookingUpdate(booking.booking_code, {
      bookingCode: booking.booking_code,
      status: finalStatus,
      operatorId: operatorId || booking.operator_id,
      notes: notes || `Status changed to ${finalStatus}`,
      updatedAt: new Date().toISOString()
    });

    return res.json({
      success: true,
      message: `Booking ${booking.booking_code} status updated to ${finalStatus}`,
      status: finalStatus,
      operatorId: operatorId || booking.operator_id
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function assignOperator(req, res) {
  try {
    const { id } = req.params;
    const { operatorId, status = 'operator_assigned', notes } = req.body;
    if (!operatorId) {
      return res.status(400).json({ success: false, error: 'Operator ID is required' });
    }
    const op = db.queryOne('SELECT op.id, op.user_id, u.full_name, u.phone FROM operators op JOIN users u ON op.user_id = u.id WHERE op.id = ?', [operatorId]);
    if (!op) {
      return res.status(404).json({ success: false, error: 'Operator not found' });
    }
    const booking = db.queryOne('SELECT * FROM bookings WHERE id = ?', [id]);
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking not found' });
    }

    db.run('UPDATE bookings SET operator_id = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [operatorId, status, id]);
    db.run('INSERT INTO booking_status_history (booking_id, status, notes) VALUES (?, ?, ?)', [
      id,
      status,
      notes || `Assigned to Pilot ${op.full_name} (${op.phone})`
    ]);

    if (op.user_id) {
      db.run(`
        INSERT INTO notifications (user_id, title_en, title_kn, message_en, message_kn, type, link_url)
        VALUES (?, 'New Spray Mission Assigned!', 'ಹೊಸ ಸಿಂಪಡಣೆ ಕಾರ್ಯ ನಿಯೋಜಿಸಲಾಗಿದೆ!', ?, ?, 'booking_status', ?)
      `, [
        op.user_id,
        `You have been assigned to mission ${booking.booking_code} (${booking.acres} Ac on ${booking.service_date}).`,
        `ನಿಮಗೆ ಮಿಷನ್ ${booking.booking_code} ಅನ್ನು ನಿಯೋಜಿಸಲಾಗಿದೆ.`,
        `/portal/operator`
      ]);
    }

    broadcastBookingUpdate(booking.booking_code, {
      bookingCode: booking.booking_code,
      status,
      operatorName: op.full_name,
      operatorPhone: op.phone,
      notes: `Assigned to Pilot ${op.full_name}`,
      updatedAt: new Date().toISOString()
    });

    return res.json({
      success: true,
      message: `Pilot ${op.full_name} assigned to booking ${booking.booking_code}!`,
      status,
      operator: op
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function acceptBooking(req, res) {
  try {
    const { id } = req.params;
    const { operatorId, notes } = req.body;
    const booking = db.queryOne('SELECT * FROM bookings WHERE id = ?', [id]);
    if (!booking) return res.status(404).json({ success: false, error: 'Booking not found' });

    const newStatus = operatorId ? 'operator_assigned' : 'accepted';
    let updateSql = 'UPDATE bookings SET status = ?, updated_at = CURRENT_TIMESTAMP';
    const params = [newStatus];
    if (operatorId) {
      updateSql += ', operator_id = ?';
      params.push(operatorId);
    }
    updateSql += ' WHERE id = ?';
    params.push(id);
    db.run(updateSql, params);

    db.run('INSERT INTO booking_status_history (booking_id, status, notes) VALUES (?, ?, ?)', [
      id,
      newStatus,
      notes || (operatorId ? 'Booking accepted and pilot assigned by equipment owner' : 'Booking accepted by equipment owner')
    ]);

    broadcastBookingUpdate(booking.booking_code, {
      bookingCode: booking.booking_code,
      status: newStatus,
      notes: notes || 'Booking accepted by equipment owner',
      updatedAt: new Date().toISOString()
    });

    return res.json({ success: true, message: `Booking ${booking.booking_code} accepted successfully!`, status: newStatus });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

// Server-Sent Events (SSE) Live Tracking Stream
function liveTrackStream(req, res) {
  const { bookingCode } = req.params;

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });

  if (!sseClients.has(bookingCode)) {
    sseClients.set(bookingCode, new Set());
  }
  sseClients.get(bookingCode).add(res);

  // Send initial ping
  const booking = db.queryOne('SELECT status, booking_code, service_date, acres FROM bookings WHERE booking_code = ?', [bookingCode]);
  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', booking })}\n\n`);

  req.on('close', () => {
    const clients = sseClients.get(bookingCode);
    if (clients) {
      clients.delete(res);
      if (clients.size === 0) sseClients.delete(bookingCode);
    }
  });
}

// Group Bookings Management
async function getGroupBookings(req, res) {
  try {
    const groups = db.queryAll(`
      SELECT 
        g.*,
        u.full_name as initiator_name,
        u.phone as initiator_phone,
        COUNT(m.id) as total_farmers_joined
      FROM group_bookings g
      JOIN farmers f ON g.initiator_farmer_id = f.id
      JOIN users u ON f.user_id = u.id
      LEFT JOIN group_members m ON m.group_booking_id = g.id
      WHERE g.status = 'open'
      GROUP BY g.id
      ORDER BY g.created_at DESC
    `);

    return res.json({ success: true, data: groups });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function createGroupBooking(req, res) {
  try {
    const { targetAcres, village, taluk, district, crops } = req.body;
    let farmerId = 1;
    if (req.user && req.user.roleProfileId) farmerId = req.user.roleProfileId;

    const groupCode = `GRP-KAR-${Math.floor(1000 + Math.random() * 9000)}`;
    const disc = Number(targetAcres) >= 40 ? 15.0 : 12.0;

    const resDb = db.run(`
      INSERT INTO group_bookings (group_code, initiator_farmer_id, village, taluk, district, target_acres, confirmed_acres, discount_percentage, status, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, 5.0, ?, 'open', datetime('now', '+7 days'))
    `, [groupCode, farmerId, village || 'Sample Village', taluk || 'Hubballi', district || 'Dharwad', Number(targetAcres) || 30.0, disc]);

    const groupId = Number(resDb.lastInsertRowid);

    // Add initiator as first member
    db.run(`
      INSERT INTO group_members (group_booking_id, farmer_id, acres, crops, share_amount, payment_status)
      VALUES (?, ?, 5.0, ?, 2200.0, 'paid')
    `, [groupId, farmerId, crops || 'Paddy']);

    return res.status(201).json({
      success: true,
      message: 'Group Booking initiative started successfully!',
      groupCode,
      discountPercentage: disc,
      data: {
        groupId,
        groupCode,
        discountPercentage: disc
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function joinGroupBooking(req, res) {
  try {
    const { groupCode, acres, crops } = req.body;
    let farmerId = 1;
    if (req.user && req.user.roleProfileId) farmerId = req.user.roleProfileId;

    const group = db.queryOne('SELECT * FROM group_bookings WHERE group_code = ? AND status = "open"', [groupCode.trim()]);
    if (!group) return res.status(404).json({ success: false, error: 'Active group with this code not found.' });

    const shareAmount = Math.round(Number(acres) * 480 * (1 - group.discount_percentage / 100));

    db.run(`
      INSERT OR REPLACE INTO group_members (group_booking_id, farmer_id, acres, crops, share_amount, payment_status)
      VALUES (?, ?, ?, ?, ?, 'paid')
    `, [group.id, farmerId, Number(acres), crops || 'Maize', shareAmount]);

    // Update confirmed acres
    db.run('UPDATE group_bookings SET confirmed_acres = confirmed_acres + ? WHERE id = ?', [Number(acres), group.id]);

    return res.json({
      success: true,
      message: `You have successfully joined group ${groupCode}! You saved ${group.discount_percentage}% on your booking.`
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

// Cancel Booking
async function cancelBooking(req, res) {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const b = db.queryOne('SELECT * FROM bookings WHERE id = ?', [id]);
    if (!b) return res.status(404).json({ success: false, error: 'Booking not found' });

    if (b.status === 'completed' || b.status === 'spraying') {
      return res.status(400).json({ success: false, error: 'Cannot cancel a booking that is currently in-progress or completed.' });
    }

    db.run("UPDATE bookings SET status = 'cancelled', cancellation_reason = ? WHERE id = ?", [reason || 'Farmer request', id]);
    db.run("INSERT INTO booking_status_history (booking_id, status, notes) VALUES (?, 'cancelled', ?)", [id, reason || 'Cancelled']);

    return res.json({ success: true, message: 'Booking has been cancelled. 100% refund initiated to original payment method.' });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

// Submit Review & Feedback
async function submitReview(req, res) {
  try {
    const { bookingId, rating, commentEn, commentKn, photoUrl } = req.body;
    const b = db.queryOne('SELECT * FROM bookings WHERE id = ?', [bookingId]);
    if (!b) return res.status(404).json({ success: false, error: 'Booking not found' });

    const eq = db.queryOne('SELECT owner_id FROM equipment WHERE id = ?', [b.equipment_id]);

    db.run(`
      INSERT INTO reviews (booking_id, farmer_id, equipment_id, owner_id, rating, comment_en, comment_kn, photo_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [bookingId, b.farmer_id, b.equipment_id, eq.owner_id, Number(rating), commentEn || '', commentKn || '', photoUrl || null]);

    // Recalculate equipment rating
    const avg = db.queryOne('SELECT AVG(rating) as r, COUNT(*) as c FROM reviews WHERE equipment_id = ?', [b.equipment_id]);
    if (avg) {
      db.run('UPDATE equipment SET rating = ?, total_reviews = ? WHERE id = ?', [Math.round(avg.r * 10) / 10, avg.c, b.equipment_id]);
    }

    return res.json({ success: true, message: 'Thank you for your rating and feedback!' });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  createBooking,
  getBookingDetail,
  updateBookingStatus,
  assignOperator,
  acceptBooking,
  broadcastBookingUpdate,
  liveTrackStream,
  getGroupBookings,
  createGroupBooking,
  joinGroupBooking,
  cancelBooking,
  submitReview
};
