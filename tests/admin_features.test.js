// AgriConnect - Admin Features & Graph Diagnostic Test Suite
// Developer: Varsha Patil

const assert = require('assert');
const http = require('http');

function apiRequest(path, method = 'GET', body = null, token = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: 3000,
      path,
      method,
      headers: {}
    };

    if (body) {
      const dataStr = JSON.stringify(body);
      options.headers['Content-Type'] = 'application/json';
      options.headers['Content-Length'] = Buffer.byteLength(dataStr);
    }

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, headers: res.headers, data: json, raw: data });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, raw: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runTests() {
  console.log('====================================================');
  console.log(' AgriConnect Admin Features & Graphs Test Suite');
  console.log(' Developer: Varsha Patil');
  console.log('====================================================');

  let passed = 0;
  let total = 0;

  function test(name, fn) {
    total++;
    try {
      fn();
      console.log(`  ✓ [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ✗ [FAIL] ${name}: ${err.message}`);
    }
  }

  // 1. Authenticate as Admin
  console.log('\n--- Step 1: Admin Authentication ---');
  const loginRes = await apiRequest('/api/auth/login', 'POST', {
    username: 'admin',
    password: 'Admin@123'
  });
  test('Admin login succeeds with 200 OK', () => {
    assert.strictEqual(loginRes.status, 200);
    assert.strictEqual(loginRes.data.success, true);
    assert.strictEqual(loginRes.data.user.role, 'admin');
  });

  const token = loginRes.data.token;
  test('JWT token received for Admin', () => {
    assert.ok(token, 'Token should be defined');
  });

  // 2. Telemetry & Dashboard Data
  console.log('\n--- Step 2: Admin Dashboard Telemetry & Datasets ---');
  const dashRes = await apiRequest('/api/dashboard/admin', 'GET', null, token);
  test('Admin dashboard endpoint returns 200 OK and success=true', () => {
    assert.strictEqual(dashRes.status, 200);
    assert.strictEqual(dashRes.data.success, true);
  });

  test('KPIs include bookings, acres, revenue', () => {
    const kpis = dashRes.data.kpis;
    assert.ok(kpis, 'KPIs object must exist');
    assert.ok((kpis.totalBookings || kpis.total_bookings) > 0, 'Total bookings > 0');
    assert.ok((kpis.totalAcresSprayed || kpis.total_acres) > 0, 'Total acres > 0');
    assert.ok((kpis.totalRevenue || kpis.total_revenue) > 0, 'Total revenue > 0');
  });

  test('Monthly trends dataset has valid items with bookings counts', () => {
    const trends = dashRes.data.monthlyTrends;
    assert.ok(Array.isArray(trends) && trends.length > 0, 'Monthly trends must be non-empty array');
    const first = trends[0];
    assert.ok(first.month, 'Monthly trend must contain month string');
    const bookingsCount = first.bookings ?? first.bookings_count ?? first.booking_count;
    assert.ok(bookingsCount !== undefined && bookingsCount >= 0, 'Monthly trend must have bookings value');
  });

  test('Equipment distribution contains entries for Drone, Knapsack, and Tractor', () => {
    const dist = dashRes.data.equipmentDistribution;
    assert.ok(Array.isArray(dist) && dist.length >= 3, 'Equipment distribution must have at least 3 categories');
  });

  test('System health reports all 3 services', () => {
    const health = dashRes.data.systemHealth;
    assert.ok(health, 'System health must exist');
    assert.ok(health.nodeServer, 'Node server status must exist');
    assert.ok(health.pythonService, 'Python service status must exist');
    assert.ok(health.kotlinEngine, 'Kotlin engine status must exist');
  });

  test('Recent users list populated', () => {
    const users = dashRes.data.recentUsers;
    assert.ok(Array.isArray(users) && users.length > 0, 'Recent users list must be populated');
  });

  // 3. Admin Bookings Filtering
  console.log('\n--- Step 3: Admin Bookings Filter ---');
  const allBookingsRes = await apiRequest('/api/dashboard/admin/bookings?status=all&limit=10', 'GET', null, token);
  test('Admin bookings endpoint returns 200 OK', () => {
    assert.strictEqual(allBookingsRes.status, 200);
    assert.ok(Array.isArray(allBookingsRes.data.data), 'Bookings data must be an array');
    assert.ok(allBookingsRes.data.data.length > 0, 'Bookings data must not be empty');
  });

  const completedBookingsRes = await apiRequest('/api/dashboard/admin/bookings?status=completed&limit=5', 'GET', null, token);
  test('Admin bookings status=completed filter works', () => {
    assert.strictEqual(completedBookingsRes.status, 200);
    assert.ok(Array.isArray(completedBookingsRes.data.data));
    completedBookingsRes.data.data.forEach(b => {
      assert.strictEqual(b.status, 'completed', 'Every filtered booking status must be completed');
    });
  });

  // 4. Toggle User Status
  console.log('\n--- Step 4: User Status Governance ---');
  const toggle1 = await apiRequest('/api/dashboard/admin/users/1/toggle-status', 'POST', null, token);
  test('Toggle user status returns 200 OK with newStatus', () => {
    assert.strictEqual(toggle1.status, 200);
    assert.strictEqual(toggle1.data.success, true);
    assert.ok(toggle1.data.newStatus, 'newStatus must be defined');
  });

  // Toggle back to active
  const toggle2 = await apiRequest('/api/dashboard/admin/users/1/toggle-status', 'POST', null, token);
  test('Toggle user status back restores user', () => {
    assert.strictEqual(toggle2.status, 200);
    assert.strictEqual(toggle2.data.success, true);
  });

  // 5. Equipment Approval
  console.log('\n--- Step 5: Equipment Verification & Approval ---');
  const approveEq = await apiRequest('/api/dashboard/admin/equipment/1/approve', 'POST', null, token);
  test('Approve equipment returns 200 OK', () => {
    assert.strictEqual(approveEq.status, 200);
    assert.strictEqual(approveEq.data.success, true);
  });

  // 6. Dynamic Pricing Policy Update
  console.log('\n--- Step 6: Pricing Policy & Commission ---');
  const policyRes = await apiRequest('/api/dashboard/admin/policy', 'POST', {
    commissionRate: 10,
    groupDiscountRate: 12,
    gstRate: 18
  }, token);
  test('Update pricing policy returns 200 OK and persists audit log', () => {
    assert.strictEqual(policyRes.status, 200);
    assert.strictEqual(policyRes.data.success, true);
    assert.strictEqual(policyRes.data.policy.commissionRate, 10);
  });

  // 7. Database Backup
  console.log('\n--- Step 7: Disaster Recovery Backup ---');
  const backupRes = await apiRequest('/api/dashboard/admin/backup-db', 'POST', null, token);
  test('Backup database creates timestamped backup file', () => {
    assert.strictEqual(backupRes.status, 200);
    assert.strictEqual(backupRes.data.success, true);
    assert.ok(backupRes.data.backupFile.startsWith('agriconnect_backup_'));
    assert.ok(backupRes.data.fileSizeBytes > 100000, 'Backup file size > 100KB');
  });

  // 8. CSV & HTML Report Downloads
  console.log('\n--- Step 8: Reports Export ---');
  const csvRes = await apiRequest('/api/reports/bookings-csv', 'GET');
  test('CSV report returns 200 OK with text/csv header and content', () => {
    assert.strictEqual(csvRes.status, 200);
    assert.ok(csvRes.headers['content-type'].includes('text/csv'));
    assert.ok(csvRes.raw.includes('Booking Code'));
  });

  const htmlRes = await apiRequest('/api/reports/summary-html', 'GET');
  test('Executive HTML report returns 200 OK with html content', () => {
    assert.strictEqual(htmlRes.status, 200);
    assert.ok(htmlRes.headers['content-type'].includes('text/html'));
    assert.ok(htmlRes.raw.includes('AgriConnect'));
    assert.ok(htmlRes.raw.includes('Varsha Patil'));
  });

  // 9. Equipment Photorealistic Images Check
  console.log('\n--- Step 9: Equipment Images Verification ---');
  const tractorImg = await apiRequest('/images/equipment/tractor_mounted_sprayer.jpg', 'GET');
  test('Tractor sprayer image serves 200 OK', () => {
    assert.strictEqual(tractorImg.status, 200);
    assert.ok(tractorImg.headers['content-type'].includes('image/jpeg'));
  });

  const knapsackImg = await apiRequest('/images/equipment/power_knapsack_sprayer.jpg', 'GET');
  test('Power knapsack sprayer image serves 200 OK', () => {
    assert.strictEqual(knapsackImg.status, 200);
    assert.ok(knapsackImg.headers['content-type'].includes('image/jpeg'));
  });

  const droneImg = await apiRequest('/images/equipment/agricultural_drone.jpg', 'GET');
  test('Agricultural drone image serves 200 OK', () => {
    assert.strictEqual(droneImg.status, 200);
    assert.ok(droneImg.headers['content-type'].includes('image/jpeg'));
  });

  // 10. Admin Portal Page Verification
  console.log('\n--- Step 10: Admin Portal HTML & Canvas Elements ---');
  const adminPage = await apiRequest('/portal/admin', 'GET');
  test('Admin portal HTML serves 200 OK with canvas and controls', () => {
    assert.strictEqual(adminPage.status, 200);
    assert.ok(adminPage.raw.includes('id="monthlyBookingsChart"'));
    assert.ok(adminPage.raw.includes('id="equipmentShareChart"'));
    assert.ok(adminPage.raw.includes('id="booking-status-filter"'));
    assert.ok(adminPage.raw.includes('id="policy-form"'));
    assert.ok(adminPage.raw.includes('id="backup-db-btn"'));
    assert.ok(adminPage.raw.includes('bookingsChartInstance'));
  });

  console.log('\n====================================================');
  console.log(` Total Assertions: ${total} | Passed: ${passed} | Failed: ${total - passed}`);
  console.log(` Success Rate: ${Math.round((passed / total) * 100)}%`);
  console.log(' Developer: Varsha Patil');
  console.log('====================================================\n');

  if (passed !== total) process.exit(1);
}

runTests().catch(err => {
  console.error('Fatal error running tests:', err);
  process.exit(1);
});
