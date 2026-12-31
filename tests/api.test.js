// AgriConnect - Polyglot Automated Verification Test Suite
// Developed by: Varsha Patil

const http = require('http');
const path = require('path');
const fs = require('fs');

const BASE_URL = 'http://127.0.0.1:3000';
const PYTHON_URL = 'http://127.0.0.1:5001';
const KOTLIN_URL = 'http://127.0.0.1:5002';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  \x1b[32m✔ PASS:\x1b[0m ${message}`);
  } else {
    failedTests++;
    console.error(`  \x1b[31m✖ FAIL:\x1b[0m ${message}`);
  }
}

async function request(url, options = {}) {
  try {
    const res = await fetch(url, options);
    let data = null;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      data = await res.text();
    }
    return { status: res.status, data, headers: res.headers };
  } catch (err) {
    return { status: 0, error: err.message };
  }
}

async function runSuite() {
  console.log('\n================================================================');
  console.log(' AgriConnect - Comprehensive Automated Verification Test Suite');
  console.log(' Developer: Varsha Patil');
  console.log('================================================================\n');

  // TEST SUITE 1: Polyglot Microservices Health Check
  console.log('\x1b[36m[SUITE 1] Microservices Health Checks\x1b[0m');
  {
    const py = await request(`${PYTHON_URL}/api/health`);
    assert(py.status === 200 && py.data && py.data.status === 'healthy', 'Python Analytics Service (Port 5001) is healthy');

    const kt = await request(`${KOTLIN_URL}/api/health`);
    assert(kt.status === 200 && kt.data && kt.data.status === 'healthy', 'Kotlin Pricing Engine (Port 5002) is healthy');

    const node = await request(`${BASE_URL}/api/health`);
    assert(node.status === 200 && node.data && node.data.status === 'healthy', 'Node.js Express Gateway (Port 3000) is healthy');

    const gateway = await request(`${BASE_URL}/api/gateway/health`);
    assert(gateway.status === 200 && gateway.data.data.healthy === true, 'Gateway Polyglot Integration Health Check passes');
  }

  // TEST SUITE 2: Static Page Routes & Student Credit Verification
  console.log('\n\x1b[36m[SUITE 2] Web Pages HTTP 200 & Mandatory Student Credit Check\x1b[0m');
  const pages = [
    { route: '/', name: 'Home Page' },
    { route: '/equipment', name: 'Equipment Catalog' },
    { route: '/search', name: 'Location Search' },
    { route: '/book', name: 'Booking Wizard' },
    { route: '/track', name: 'Live Tracking' },
    { route: '/pricing', name: 'Pricing & ROI' },
    { route: '/products', name: 'Products & Inputs Marketplace' },
    { route: '/owners', name: 'Owners Marketplace' },
    { route: '/advisory', name: 'Crop Advisory' },
    { route: '/support', name: 'Support & FAQs' },
    { route: '/portal', name: 'Portal Hub' },
    { route: '/portal/farmer', name: 'Farmer Portal' },
    { route: '/portal/owner', name: 'Owner Portal' },
    { route: '/portal/operator', name: 'Operator Portal' },
    { route: '/portal/dealer', name: 'Dealer Portal' },
    { route: '/portal/officer', name: 'Officer Portal' },
    { route: '/portal/admin', name: 'Admin Portal' }
  ];

  for (const page of pages) {
    const res = await request(`${BASE_URL}${page.route}`);
    const hasCredit = typeof res.data === 'string' && res.data.includes('Varsha Patil');
    assert(res.status === 200 && hasCredit, `${page.name} (${page.route}) loads HTTP 200 with student credit (Varsha Patil)`);
  }

  // 404 Route Test
  {
    const res = await request(`${BASE_URL}/invalid-random-page-route`);
    assert(res.status === 404 && res.data.includes('404'), 'Custom 404 error page returns HTTP 404');
  }

  // TEST SUITE 3: 6-Role Authentication & Session Tokens
  console.log('\n\x1b[36m[SUITE 3] Six-Role Authentication & Strict RBAC\x1b[0m');
  let farmerToken = '';
  let ownerToken = '';
  let operatorToken = '';
  let dealerToken = '';
  let officerToken = '';
  let adminToken = '';

  {
    // Farmer Login
    const fRes = await request(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'farmer1', password: 'Farmer@123' })
    });
    assert(fRes.status === 200 && fRes.data.user.role === 'farmer', 'Farmer authentication (farmer1) succeeds');
    farmerToken = fRes.data.token;

    // Owner Login
    const oRes = await request(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'owner1', password: 'Owner@123' })
    });
    assert(oRes.status === 200 && oRes.data.user.role === 'owner', 'Owner authentication (owner1) succeeds');
    ownerToken = oRes.data.token;

    // Operator Login
    const opRes = await request(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'operator1', password: 'Operator@123' })
    });
    assert(opRes.status === 200 && opRes.data.user.role === 'operator', 'Operator authentication (operator1) succeeds');
    operatorToken = opRes.data.token;

    // Dealer Login (Role 5)
    const dRes = await request(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'dealer1', password: 'Dealer@123' })
    });
    assert(dRes.status === 200 && dRes.data.user.role === 'dealer', 'Agri-Input Dealer authentication (dealer1) succeeds');
    dealerToken = dRes.data.token;

    // Officer Login (Role 6)
    const offRes = await request(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'officer1', password: 'Officer@123' })
    });
    assert(offRes.status === 200 && offRes.data.user.role === 'officer', 'Extension Officer authentication (officer1) succeeds');
    officerToken = offRes.data.token;

    // Admin Login
    const aRes = await request(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'Admin@123' })
    });
    assert(aRes.status === 200 && aRes.data.user.role === 'admin', 'Admin authentication (admin) succeeds');
    adminToken = aRes.data.token;

    // Invalid Password Test
    const badRes = await request(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'WrongPassword!' })
    });
    assert(badRes.status === 401, 'Invalid password correctly yields HTTP 401 Unauthorized');

    // Strict RBAC Tenant Isolation: Farmer trying to access Admin API
    const forbiddenRes = await request(`${BASE_URL}/api/dashboard/admin`, {
      headers: { 'Authorization': `Bearer ${farmerToken}` }
    });
    assert(forbiddenRes.status === 403, 'RBAC Guard: Farmer token blocked from Admin API (HTTP 403 Forbidden)');

    // Strict RBAC Tenant Isolation: Dealer trying to access Admin API
    const dealerForbidden = await request(`${BASE_URL}/api/dashboard/admin`, {
      headers: { 'Authorization': `Bearer ${dealerToken}` }
    });
    assert(dealerForbidden.status === 403, 'RBAC Guard: Dealer token blocked from Admin API (HTTP 403 Forbidden)');

    // Dealer accessing Dealer Dashboard succeeds
    const dealerDashRes = await request(`${BASE_URL}/api/dashboard/dealer`, {
      headers: { 'Authorization': `Bearer ${dealerToken}` }
    });
    assert(dealerDashRes.status === 200 && dealerDashRes.data.success === true, 'Dealer token accessing Dealer Dashboard succeeds (HTTP 200)');

    // Officer accessing Officer Dashboard succeeds
    const officerDashRes = await request(`${BASE_URL}/api/dashboard/officer`, {
      headers: { 'Authorization': `Bearer ${officerToken}` }
    });
    assert(officerDashRes.status === 200 && officerDashRes.data.success === true, 'Officer token accessing Officer Dashboard succeeds (HTTP 200)');

    // Admin accessing Admin Dashboard succeeds
    const adminDashRes = await request(`${BASE_URL}/api/dashboard/admin`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert(adminDashRes.status === 200 && adminDashRes.data.success === true, 'Admin token accessing Admin API succeeds (HTTP 200)');
  }

  // TEST SUITE 4: Equipment Catalog Discovery
  console.log('\n\x1b[36m[SUITE 4] Equipment Catalog & Strict 3-Type Constraint\x1b[0m');
  {
    const searchRes = await request(`${BASE_URL}/api/equipment/search?limit=100`);
    const eqList = (searchRes.data && Array.isArray(searchRes.data.data)) ? searchRes.data.data : [];
    assert(searchRes.status === 200 && eqList.length > 0, `Search API returned ${eqList.length} equipment items`);

    // Verify STRICT 3 Types only
    const allowedTypes = new Set(['Agricultural Drone', 'Power Knapsack Sprayer', 'Tractor-Mounted Sprayer']);
    const allAllowed = eqList.length > 0 && eqList.every(e => allowedTypes.has(e.type_name_en));
    assert(allAllowed, 'Strict Equipment Constraint: 100% of equipment matches strictly the 3 supported types');
  }

  // TEST SUITE 4.1: Agri-Inputs & Certified Chemicals Catalog
  console.log('\n\x1b[36m[SUITE 4.1] Products & Inputs Catalog Discovery\x1b[0m');
  {
    const prodRes = await request(`${BASE_URL}/api/products?limit=10`);
    const totalProducts = prodRes.data?.pagination?.total || 0;
    assert(prodRes.status === 200 && totalProducts >= 400, `Products API returned catalog with ${totalProducts} certified agro-chemicals & spares`);

    const catRes = await request(`${BASE_URL}/api/products?category=Insecticide&limit=5`);
    const items = catRes.data?.data || [];
    const allInsecticides = items.length > 0 && items.every(i => i.category === 'Insecticide');
    assert(catRes.status === 200 && allInsecticides, 'Category filtering correctly filters CIBRC-approved Insecticides');
  }

  // TEST SUITE 5: Kotlin Dynamic Pricing Engine
  console.log('\n\x1b[36m[SUITE 5] Kotlin Pricing Engine Calculations\x1b[0m');
  {
    const quoteReq = {
      equipmentId: 1,
      acres: 5.0,
      cropType: 'Paddy',
      chemicalType: 'Insecticide',
      distanceKm: 8.5,
      isGroup: false
    };

    const quoteRes = await request(`${BASE_URL}/api/bookings/calculate-quote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(quoteReq)
    });

    assert(quoteRes.status === 200 && quoteRes.data.success === true, 'Dynamic price quote API executed successfully');
    const quote = quoteRes.data.quote;
    const finalAmount = quote?.totalAmount || quote?.finalTotal || quote?.final_total || 0;
    const gstVal = quote?.taxGst || quote?.gstAmount || quote?.gst_amount || 0;
    assert(quote && finalAmount > 0 && gstVal > 0, `Quote computed final total of ₹${finalAmount} with ₹${gstVal} GST`);
  }

  // TEST SUITE 6: Booking Creation & Tracking Flow
  console.log('\n\x1b[36m[SUITE 6] End-to-End Booking Creation & Tracking Flow\x1b[0m');
  let testBookingCode = '';
  {
    const futureDays = 20 + Math.floor(Math.random() * 30);
    const futureDate = new Date(Date.now() + futureDays * 86400000).toISOString().split('T')[0];
    const bookingPayload = {
      equipmentId: 2,
      serviceDate: futureDate,
      timeSlot: 'afternoon',
      acres: 4.0,
      cropType: 'Paddy',
      chemicalType: 'Insecticide',
      chemicalName: 'Chlorpyrifos 20% EC',
      fieldAddress: 'Survey #108, Mandya Taluk',
      latitude: 12.5200,
      longitude: 76.8900,
      paymentMethod: 'upi'
    };

    const createRes = await request(`${BASE_URL}/api/bookings/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${farmerToken}`
      },
      body: JSON.stringify(bookingPayload)
    });

    const bookingCode = createRes.data?.data?.bookingCode || createRes.data?.bookingCode;
    assert(createRes.status === 201 && Boolean(bookingCode), `New booking created successfully with code: ${bookingCode}`);
    testBookingCode = bookingCode;

    // Track Booking
    if (testBookingCode) {
      const trackRes = await request(`${BASE_URL}/api/bookings/track/${testBookingCode}`);
      assert(trackRes.status === 200 && trackRes.data?.data?.booking_code === testBookingCode, 'Tracking query retrieved newly created booking details');
    } else {
      assert(false, `Tracking skipped because booking creation returned status ${createRes.status}: ${JSON.stringify(createRes.data)}`);
    }
  }

  // TEST SUITE 7: Python Analytics & Reporting Services
  console.log('\n\x1b[36m[SUITE 7] Python Analytics & Reports\x1b[0m');
  {
    const kpiRes = await request(`${PYTHON_URL}/api/analytics/kpis`);
    const totalB = kpiRes.data?.data?.totalBookings || kpiRes.data?.total_bookings || 0;
    assert(kpiRes.status === 200 && totalB >= 3500, `Python Analytics KPI returned ${totalB} total bookings`);

    const forecastRes = await request(`${PYTHON_URL}/api/analytics/forecast`);
    const hasForecast = Boolean(forecastRes.data?.data?.forecast || forecastRes.data?.data?.linearRegressionSlope !== undefined);
    assert(forecastRes.status === 200 && hasForecast, 'Python Linear Regression demand forecast generated successfully');

    const csvRes = await request(`${PYTHON_URL}/api/reports/bookings.csv`);
    const isCsvValid = csvRes.status === 200 && typeof csvRes.data === 'string' && (csvRes.data.includes('Booking') || csvRes.data.includes('AGC-'));
    assert(isCsvValid, 'Python Bookings CSV report generated successfully');
  }

  // TEST SUITE 8: Database Disaster Recovery Backup
  console.log('\n\x1b[36m[SUITE 8] Admin Database Backup\x1b[0m');
  {
    const backupRes = await request(`${BASE_URL}/api/dashboard/admin/backup-db`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert(backupRes.status === 200 && backupRes.data.success === true, `Admin SQLite database snapshot created: ${backupRes.data.backupFile}`);
  }

  // FINAL SUMMARY
  console.log('\n================================================================');
  console.log(` Test Execution Summary:`);
  console.log(`   Total Tests:  ${totalTests}`);
  console.log(`   \x1b[32mPassed:\x1b[0m       ${passedTests}`);
  console.log(`   \x1b[31mFailed:\x1b[0m       ${failedTests}`);
  console.log('================================================================');

  if (failedTests === 0) {
    console.log('\x1b[32m✔ ALL AGRI-CONNECT VERIFICATION TESTS PASSED PERFECTLY!\x1b[0m\n');
    process.exit(0);
  } else {
    console.error(`\x1b[31m✖ ${failedTests} test(s) failed.\x1b[0m\n`);
    process.exit(1);
  }
}

runSuite().catch(err => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
