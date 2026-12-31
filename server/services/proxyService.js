// AgriConnect - Microservices Proxy & Graceful Fallback Engine
// Developer: Varsha Patil

const http = require('http');
const db = require('../db');

const PYTHON_URL = process.env.PYTHON_SERVICE_URL || 'http://127.0.0.1:5001';
const KOTLIN_URL = process.env.KOTLIN_SERVICE_URL || 'http://127.0.0.1:5002';
const USE_EXTERNAL_SERVICES = !process.env.VERCEL || Boolean(process.env.PYTHON_SERVICE_URL || process.env.KOTLIN_SERVICE_URL);

function httpRequest(url, method = 'GET', data = null, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const options = {
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + u.search,
      method: method,
      timeout: timeoutMs,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (data && method === 'POST') {
      const body = typeof data === 'string' ? data : JSON.stringify(data);
      options.headers['Content-Length'] = Buffer.byteLength(body);
    }

    const req = http.request(options, (res) => {
      let raw = '';
      res.on('data', chunk => { raw += chunk; });
      res.on('end', () => {
        try {
          const json = JSON.parse(raw);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, raw: raw });
        }
      });
    });

    req.on('error', err => reject(err));
    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`Timeout connecting to ${url}`));
    });

    if (data && method === 'POST') {
      req.write(typeof data === 'string' ? data : JSON.stringify(data));
    }
    req.end();
  });
}

// ---------------- Kotlin Pricing Engine Proxy & Fallback ----------------

async function calculatePrice(pricingData) {
  const payload = {
    ...pricingData,
    isGroupBooking: pricingData.isGroupBooking !== undefined ? pricingData.isGroupBooking : Boolean(pricingData.isGroup)
  };
  if (USE_EXTERNAL_SERVICES && (!process.env.VERCEL || process.env.KOTLIN_SERVICE_URL)) {
    try {
      const res = await httpRequest(`${KOTLIN_URL}/api/pricing/calculate`, 'POST', payload, 2000);
      if (res.data && res.data.success) {
        return { ...res.data.data, sourceEngine: 'Kotlin Pricing Engine (Port 5002)' };
      }
    } catch (err) {
      console.warn(`[FALLBACK] Kotlin service unavailable (${err.message}). Using Node.js internal pricing calculation.`);
    }
  }

  // Graceful fallback calculation if Kotlin service is down
  const { equipmentId, acres = 5, cropType = 'Paddy', distanceKm = 8, isGroupBooking = false, couponDiscount = 0 } = payload;
  const eq = db.queryOne(
    `SELECT e.base_rate_per_acre, e.type_id, o.commission_rate 
     FROM equipment e JOIN owners o ON e.owner_id = o.id WHERE e.id = ?`,
    [equipmentId]
  ) || { base_rate_per_acre: 500, type_id: 1, commission_rate: 10 };

  const cropMult = (cropType.includes('Cotton') || cropType.includes('Sugarcane')) ? 1.10 : 1.0;
  const currentMonth = new Date().getMonth() + 1;
  const seasonMult = (currentMonth >= 7 && currentMonth <= 10) ? 1.15 : (currentMonth >= 11 || currentMonth <= 2 ? 1.10 : 1.0);
  const distanceSurcharge = distanceKm > 3 ? Math.round((distanceKm - 3) * 8 * 100) / 100 : 0;
  const acreageCost = Math.round(eq.base_rate_per_acre * acres * cropMult * 100) / 100;
  const grossSubtotal = Math.round((acreageCost * seasonMult + distanceSurcharge) * 100) / 100;
  const groupDiscount = isGroupBooking ? Math.round(grossSubtotal * 0.12 * 100) / 100 : 0;
  const netSubtotal = Math.max(100, Math.round((grossSubtotal - groupDiscount - couponDiscount) * 100) / 100);
  const taxGst = Math.round(netSubtotal * 0.18 * 100) / 100;
  const totalAmount = Math.round((netSubtotal + taxGst) * 100) / 100;
  const platformCommission = Math.round(netSubtotal * (eq.commission_rate / 100) * 100) / 100;
  const ownerPayout = Math.round((netSubtotal - platformCommission) * 100) / 100;

  return {
    equipmentId,
    acres,
    cropType,
    baseRate: eq.base_rate_per_acre,
    cropMultiplier: cropMult,
    seasonMultiplier: seasonMult,
    acreageCost,
    distanceKm,
    distanceSurcharge,
    demandMultiplier: 1.0,
    isGroupBooking,
    groupDiscount,
    couponDiscount,
    subtotal: netSubtotal,
    gstRate: 18.0,
    taxGst,
    totalAmount,
    platformCommissionRate: eq.commission_rate,
    platformCommission,
    ownerPayout,
    sourceEngine: 'Node.js Fallback Engine'
  };
}

async function checkSlotAvailability(equipmentId, date, timeSlot) {
  if (USE_EXTERNAL_SERVICES && (!process.env.VERCEL || process.env.KOTLIN_SERVICE_URL)) {
    try {
      const res = await httpRequest(`${KOTLIN_URL}/api/slots/check`, 'POST', { equipmentId, date, timeSlot }, 2000);
      if (res.data && res.data.success) {
        return res.data.data;
      }
    } catch (err) {
      console.warn(`[FALLBACK] Kotlin slot engine unavailable (${err.message}). Using Node direct DB query.`);
    }
  }

  // Node fallback slot check
  const activeBookings = db.queryAll(
    `SELECT id FROM bookings WHERE equipment_id = ? AND service_date = ? AND time_slot = ? AND status NOT IN ('cancelled', 'completed')`,
    [equipmentId, date, timeSlot]
  );
  const isBooked = activeBookings.length > 0;
  return {
    equipmentId,
    date,
    timeSlot,
    isAvailable: !isBooked,
    conflictReason: isBooked ? 'Slot already reserved by another farmer' : null
  };
}

async function getSmartRecommendations(farmerLat, farmerLon, typeId, maxDistKm = 50) {
  if (USE_EXTERNAL_SERVICES && (!process.env.VERCEL || process.env.KOTLIN_SERVICE_URL)) {
    try {
      const res = await httpRequest(
        `${KOTLIN_URL}/api/recommendations/score`,
        'POST',
        { farmerLat, farmerLon, typeId, maxDistanceKm: maxDistKm },
        2500
      );
      if (res.data && res.data.success) {
        return res.data.data;
      }
    } catch (err) {
      console.warn(`[FALLBACK] Kotlin recommendations engine unavailable (${err.message}).`);
    }
  }

  // Node fallback recommendation
  const sql = typeId 
    ? `SELECT id as equipmentId, model_name as modelName, type_id as typeId, base_rate_per_acre as ratePerAcre, rating, total_reviews as reviewsCount, village, taluk, district FROM equipment WHERE status = 'active' AND type_id = ? ORDER BY rating DESC LIMIT 10`
    : `SELECT id as equipmentId, model_name as modelName, type_id as typeId, base_rate_per_acre as ratePerAcre, rating, total_reviews as reviewsCount, village, taluk, district FROM equipment WHERE status = 'active' ORDER BY rating DESC LIMIT 10`;
  const rows = typeId ? db.queryAll(sql, [typeId]) : db.queryAll(sql);
  return rows.map(r => ({
    ...r,
    distanceKm: 8.5,
    recommendationScore: 85.0,
    badges: ['RECOMMENDED']
  }));
}

// ---------------- Python Analytics Proxy & Fallback ----------------

async function getAnalyticsKPIs() {
  if (USE_EXTERNAL_SERVICES && (!process.env.VERCEL || process.env.PYTHON_SERVICE_URL)) {
    try {
      const res = await httpRequest(`${PYTHON_URL}/api/analytics/kpis`, 'GET', null, 2500);
      if (res.data && res.data.success) {
        return res.data.data;
      }
    } catch (err) {
      console.warn(`[FALLBACK] Python analytics service unavailable (${err.message}). Using Node DB aggregates.`);
    }
  }

  // Node fallback KPIs
  const farmers = db.queryOne('SELECT COUNT(*) as cnt FROM farmers')?.cnt || 0;
  const owners = db.queryOne('SELECT COUNT(*) as cnt FROM owners')?.cnt || 0;
  const operators = db.queryOne('SELECT COUNT(*) as cnt FROM operators')?.cnt || 0;
  const activeEq = db.queryOne("SELECT COUNT(*) as cnt FROM equipment WHERE status = 'active'")?.cnt || 0;
  const bStats = db.queryOne("SELECT COUNT(*) as total, SUM(acres) as totalAcres, SUM(total_amount) as rev FROM bookings WHERE status IN ('completed', 'paid')") || {};

  return {
    totalFarmers: farmers,
    totalOwners: owners,
    totalOperators: operators,
    activeEquipment: activeEq,
    totalBookings: db.queryOne('SELECT COUNT(*) as cnt FROM bookings')?.cnt || 0,
    completedBookings: bStats.total || 0,
    totalAcresSprayed: Math.round((bStats.totalAcres || 0) * 10) / 10,
    totalRevenue: Math.round((bStats.rev || 0) * 100) / 100,
    estimatedFarmerSavings: Math.round((bStats.totalAcres || 0) * 720),
    avgRating: 4.86,
    karnatakaDistrictsCovered: 12
  };
}

async function getMonthlyTrends() {
  if (USE_EXTERNAL_SERVICES && (!process.env.VERCEL || process.env.PYTHON_SERVICE_URL)) {
    try {
      const res = await httpRequest(`${PYTHON_URL}/api/analytics/monthly-trends`, 'GET', null, 2500);
      if (res.data && res.data.success) {
        return res.data.data;
      }
    } catch (err) {
      console.warn(`[FALLBACK] Python trends unavailable (${err.message}).`);
    }
  }

  return db.queryAll(`
    SELECT strftime('%Y-%m', service_date) as month, COUNT(*) as bookings, ROUND(SUM(acres), 1) as acres, ROUND(SUM(total_amount), 2) as revenue
    FROM bookings GROUP BY month ORDER BY month ASC
  `);
}

async function getForecast() {
  if (USE_EXTERNAL_SERVICES && (!process.env.VERCEL || process.env.PYTHON_SERVICE_URL)) {
    try {
      const res = await httpRequest(`${PYTHON_URL}/api/analytics/forecast`, 'GET', null, 3000);
      if (res.data && res.data.success) {
        return res.data.data;
      }
    } catch (err) {
      console.warn(`[FALLBACK] Python forecast unavailable (${err.message}).`);
    }
  }
  return { forecast: [] };
}

async function getEquipmentDistribution() {
  if (USE_EXTERNAL_SERVICES && (!process.env.VERCEL || process.env.PYTHON_SERVICE_URL)) {
    try {
      const res = await httpRequest(`${PYTHON_URL}/api/analytics/equipment-distribution`, 'GET', null, 2500);
      if (res.data && res.data.success) {
        return res.data.data;
      }
    } catch (err) {
      console.warn(`[FALLBACK] Python equipment distribution unavailable (${err.message}).`);
    }
  }
  return [];
}

async function checkServiceHealth() {
  const health = {
    healthy: true,
    nodeServer: { status: 'ok', port: 3000 },
    database: { status: 'ok', file: 'agriconnect.db' },
    pythonService: { status: 'offline', port: 5001 },
    kotlinEngine: { status: 'offline', port: 5002 }
  };

  if (process.env.VERCEL && !process.env.PYTHON_SERVICE_URL) {
    health.pythonService.status = 'fallback (node)';
  } else {
    try {
      const py = await httpRequest(`${PYTHON_URL}/health`, 'GET', null, 1500);
      if (py.data && (py.data.status === 'ok' || py.data.status === 'healthy')) {
        health.pythonService.status = 'ok';
      }
    } catch (e) {
      health.pythonService.error = e.message;
    }
  }

  if (process.env.VERCEL && !process.env.KOTLIN_SERVICE_URL) {
    health.kotlinEngine.status = 'fallback (node)';
  } else {
    try {
      const kt = await httpRequest(`${KOTLIN_URL}/health`, 'GET', null, 1500);
      if (kt.data && (kt.data.status === 'ok' || kt.data.status === 'healthy')) {
        health.kotlinEngine.status = 'ok';
      }
    } catch (e) {
      health.kotlinEngine.error = e.message;
    }
  }

  return health;
}

module.exports = {
  calculatePrice,
  checkSlotAvailability,
  getSmartRecommendations,
  getAnalyticsKPIs,
  getMonthlyTrends,
  getForecast,
  getEquipmentDistribution,
  checkServiceHealth
};
