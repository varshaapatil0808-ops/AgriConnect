// AgriConnect - Central REST API Router
// Developer: Varsha Patil

const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const equipmentController = require('../controllers/equipmentController');
const bookingController = require('../controllers/bookingController');
const dashboardController = require('../controllers/dashboardController');
const advisoryController = require('../controllers/advisoryController');
const supportController = require('../controllers/supportController');
const proxyService = require('../services/proxyService');
const { requireAuth, requireRole } = require('../middleware/auth');

// 1. Authentication
router.post('/auth/login', authController.login);
router.post('/auth/register', authController.register);
router.post('/auth/logout', authController.logout);
router.get('/auth/me', authController.me);
router.get('/auth/demo-accounts', authController.getDemoAccounts);
router.post('/auth/forgot-password', authController.forgotPasswordSimulate);
router.post('/auth/reset-password', authController.resetPassword);

// 2. Equipment Catalog
router.get('/equipment', equipmentController.getEquipmentList);
router.get('/equipment/search', equipmentController.getEquipmentList);
router.get('/equipment/types', equipmentController.getEquipmentTypes);
router.get('/equipment/featured', equipmentController.getFeaturedAndTopOwners);
router.get('/equipment/compare', equipmentController.compareEquipment);
router.get('/equipment/wishlist', requireAuth, equipmentController.getWishlist);
router.post('/equipment/wishlist/toggle', requireAuth, equipmentController.toggleWishlist);
router.get('/equipment/:id', equipmentController.getEquipmentDetail);

// 3. Pricing Engine Gateway (Kotlin / Node fallback)
router.post('/pricing/quote', async (req, res) => {
  try {
    const result = await proxyService.calculatePrice(req.body);
    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/recommendations/score', async (req, res) => {
  try {
    const { farmerLat, farmerLon, typeId, maxDistanceKm } = req.body;
    const result = await proxyService.getSmartRecommendations(farmerLat, farmerLon, typeId, maxDistanceKm);
    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 4. Bookings & Group Bookings
router.post('/bookings', bookingController.createBooking);
router.post('/bookings/create', bookingController.createBooking);
router.post('/bookings/:id/status', bookingController.updateBookingStatus);
router.post('/bookings/:id/accept', bookingController.acceptBooking);
router.post('/bookings/:id/assign-operator', bookingController.assignOperator);
router.post('/bookings/:id/cancel', bookingController.cancelBooking);
router.post('/bookings/:id/review', bookingController.submitReview);
router.post('/bookings/calculate-quote', async (req, res) => {
  try {
    const result = await proxyService.calculatePrice(req.body);
    return res.json({ success: true, quote: result, source: result.source || 'kotlin' });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
router.get('/bookings/track/:bookingCode/events', bookingController.liveTrackStream);
router.get('/bookings/track/:codeOrId', bookingController.getBookingDetail);
router.get('/bookings/:codeOrId', bookingController.getBookingDetail);

router.get('/group-bookings', bookingController.getGroupBookings);
router.post('/group-bookings', bookingController.createGroupBooking);
router.post('/group-bookings/join', bookingController.joinGroupBooking);

// 5. Analytics (Python / Node fallback)
router.get('/analytics/kpis', async (req, res) => {
  const kpis = await proxyService.getAnalyticsKPIs();
  return res.json({ success: true, data: kpis });
});

router.get('/analytics/monthly-trends', async (req, res) => {
  const trends = await proxyService.getMonthlyTrends();
  return res.json({ success: true, data: trends });
});

router.get('/analytics/forecast', async (req, res) => {
  const forecast = await proxyService.getForecast();
  return res.json({ success: true, data: forecast });
});

router.get('/analytics/equipment-distribution', async (req, res) => {
  const dist = await proxyService.getEquipmentDistribution();
  return res.json({ success: true, data: dist });
});

router.get('/reports/bookings-csv', async (req, res) => {
  if (process.env.VERCEL && !process.env.PYTHON_SERVICE_URL) {
    return fallbackCsv();
  }
  try {
    const http = require('http');
    const pyReq = http.get('http://127.0.0.1:5001/api/reports/bookings-csv', (pyRes) => {
      if (pyRes.statusCode === 200) {
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename=agriconnect_bookings_report.csv');
        return pyRes.pipe(res);
      }
      fallbackCsv();
    });
    pyReq.on('error', () => fallbackCsv());
    pyReq.setTimeout(1500, () => {
      pyReq.destroy();
      fallbackCsv();
    });
  } catch (e) {
    fallbackCsv();
  }

  function fallbackCsv() {
    if (res.headersSent) return;
    const db = require('../db');
    const rows = db.queryAll(`
      SELECT 
        booking_code, service_date, time_slot, status, acres,
        crop_type, chemical_type, total_amount, platform_commission, owner_payout
      FROM bookings
      ORDER BY id DESC LIMIT 500
    `);
    let csv = "Booking Code,Date,Slot,Status,Acres,Crop,Chemical,Total Amount (INR),Commission (INR),Owner Payout (INR)\n";
    for (const r of rows) {
      csv += `"${r.booking_code}","${r.service_date}","${r.time_slot}","${r.status}",${r.acres},"${r.crop_type}","${r.chemical_type || ''}",${r.total_amount},${r.platform_commission},${r.owner_payout}\n`;
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=agriconnect_bookings_report.csv');
    return res.send(csv);
  }
});

router.get('/reports/summary-html', async (req, res) => {
  if (process.env.VERCEL && !process.env.PYTHON_SERVICE_URL) {
    return fallbackHtml();
  }
  try {
    const http = require('http');
    const pyReq = http.get('http://127.0.0.1:5001/api/reports/summary-html', (pyRes) => {
      if (pyRes.statusCode === 200) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return pyRes.pipe(res);
      }
      fallbackHtml();
    });
    pyReq.on('error', () => fallbackHtml());
    pyReq.setTimeout(1500, () => {
      pyReq.destroy();
      fallbackHtml();
    });
  } catch (e) {
    fallbackHtml();
  }

  function fallbackHtml() {
    if (res.headersSent) return;
    const db = require('../db');
    const stats = db.queryOne("SELECT COUNT(*) as cnt, COALESCE(SUM(acres), 0) as ac, COALESCE(SUM(total_amount), 0) as rev FROM bookings WHERE status IN ('completed', 'paid')") || {};
    const farmers = db.queryOne("SELECT COUNT(*) as c FROM farmers")?.c || 0;
    const owners = db.queryOne("SELECT COUNT(*) as c FROM owners")?.c || 0;
    const eq = db.queryOne("SELECT COUNT(*) as c FROM equipment")?.c || 0;
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>AgriConnect Executive Summary Report</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; padding: 40px; color: #1f2937; }
    h1 { color: #166534; border-bottom: 2px solid #166534; padding-bottom: 8px; }
    .header-meta { font-size: 14px; color: #6b7280; margin-bottom: 24px; }
    .metric-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 30px; }
    .metric-box { border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; background: #f9fafb; }
    .metric-value { font-size: 26px; font-weight: bold; color: #166534; }
    .metric-label { font-size: 13px; color: #4b5563; text-transform: uppercase; }
    .footer { margin-top: 40px; font-size: 12px; color: #9ca3af; text-align: center; border-top: 1px solid #e5e7eb; padding-top: 16px; }
  </style>
</head>
<body>
  <h1>AgriConnect &ndash; Operational Performance Report</h1>
  <div class="header-meta">Generated: ${new Date().toISOString()} | Varsha Patil</div>
  <div class="metric-grid">
    <div class="metric-box"><div class="metric-value">${(stats.cnt || 0).toLocaleString()}</div><div class="metric-label">Completed Bookings</div></div>
    <div class="metric-box"><div class="metric-value">${(Math.round((stats.ac || 0) * 10) / 10).toLocaleString()}</div><div class="metric-label">Acres Sprayed</div></div>
    <div class="metric-box"><div class="metric-value">₹${Math.round(stats.rev || 0).toLocaleString()}</div><div class="metric-label">Gross Value Handled</div></div>
    <div class="metric-box"><div class="metric-value">${farmers.toLocaleString()}</div><div class="metric-label">Registered Farmers</div></div>
    <div class="metric-box"><div class="metric-value">${owners.toLocaleString()}</div><div class="metric-label">Equipment Owners</div></div>
    <div class="metric-box"><div class="metric-value">${eq.toLocaleString()}</div><div class="metric-label">Active Machinery Units</div></div>
  </div>
  <h3>Business Highlights</h3>
  <ul>
    <li>Exclusively deployed 3 modern equipment types (Agricultural Drones, Knapsack Power Sprayers, Tractor-Mounted Sprayers).</li>
    <li>12 Karnataka agricultural districts covered with real-time location and Haversine distance pricing.</li>
    <li>Group booking cost reduction averaging 12% across community farmers.</li>
  </ul>
  <div class="footer">
    AgriConnect &ndash; Digital Solution for Smart Farming | Developed by Varsha Patil
  </div>
</body>
</html>`;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  }
});

// 6. Role Dashboards (Protected with RBAC)
router.get('/dashboard/farmer', requireRole('farmer'), dashboardController.getFarmerDashboard);

router.get('/dashboard/owner', requireRole('owner'), dashboardController.getOwnerDashboard);
router.post('/dashboard/owner/equipment', requireRole('owner'), dashboardController.addOwnerEquipment);
router.post('/dashboard/owner/payout', requireRole('owner'), dashboardController.requestPayout);

router.get('/dashboard/operator', requireRole('operator'), dashboardController.getOperatorDashboard);
router.post('/dashboard/operator/complete-job', requireRole('operator'), dashboardController.completeJobLog);

router.get('/dashboard/dealer', requireRole('dealer'), dashboardController.getDealerDashboard);
router.post('/dashboard/dealer/products', requireRole('dealer'), dashboardController.addDealerProduct);

router.get('/dashboard/officer', requireRole('officer'), dashboardController.getOfficerDashboard);
router.post('/dashboard/officer/inspections', requireRole('officer'), dashboardController.submitFieldInspection);
router.post('/dashboard/officer/subsidies/:id/approve', requireRole('officer'), dashboardController.approveSubsidyApplication);

router.get('/dashboard/admin', requireRole('admin'), dashboardController.getAdminDashboard);
router.get('/dashboard/admin/bookings', requireRole('admin'), dashboardController.getAdminBookings);
router.post('/dashboard/admin/users/:userId/toggle-status', requireRole('admin'), dashboardController.toggleUserStatus);
router.post('/dashboard/admin/equipment/:equipmentId/approve', requireRole('admin'), dashboardController.approveEquipment);
router.post('/dashboard/admin/policy', requireRole('admin'), dashboardController.updatePricingPolicy);
router.post('/dashboard/admin/payouts/:payoutId/approve', requireRole('admin'), dashboardController.approvePayout);
router.post('/dashboard/admin/backup-db', requireRole('admin'), dashboardController.backupDatabase);

// 6.1 Products Catalog (Agri-Chemicals, Bio-fertilizers, Nozzles, Safety Kits)
router.get('/products', dashboardController.getProductsCatalog);

// 7. Crop Advisory & Spray Calculator
router.get('/advisory/pests', advisoryController.getPestLibrary);
router.get('/advisory/calendar', advisoryController.getCropCalendar);
router.post('/advisory/calculate-spray', advisoryController.calculateSpray);
router.post('/advisory/weather-check', advisoryController.checkWeatherRules);

// 8. Support & Chatbot
router.get('/support/faqs', supportController.getFaqs);
router.post('/support/contact', supportController.submitContact);
router.post('/support/newsletter', supportController.subscribeNewsletter);
router.post('/support/tickets', supportController.createSupportTicket);
router.post('/support/chatbot', supportController.chatbotReply);

// 9. Gateway Health Check
router.get('/gateway/health', async (req, res) => {
  const health = await proxyService.checkServiceHealth();
  return res.json({ success: true, data: health });
});

module.exports = router;
