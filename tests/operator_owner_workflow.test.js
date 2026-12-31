// AgriConnect - Accept, Assign Operator, Execute & Upload Proof Test Suite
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
  console.log('================================================================');
  console.log(' AgriConnect: Owner Accept/Assign & Operator Execute/Proof Tests');
  console.log(' Developer: Varsha Patil');
  console.log('================================================================\n');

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

  // 1. Authenticate Owner
  console.log('--- Step 1: Owner Authentication & Dashboard ---');
  const ownerLogin = await apiRequest('/api/auth/login', 'POST', { username: 'owner1', password: 'Owner@123' });
  test('Owner login succeeds with 200 OK', () => {
    assert.strictEqual(ownerLogin.status, 200);
    assert.strictEqual(ownerLogin.data.success, true);
  });
  const ownerToken = ownerLogin.data.token;

  // 2. Fetch Owner Dashboard & Verify Operators List
  const ownerDash = await apiRequest('/api/dashboard/owner', 'GET', null, ownerToken);
  test('Owner dashboard returns available operators list', () => {
    assert.strictEqual(ownerDash.status, 200);
    assert.ok(Array.isArray(ownerDash.data.operators) && ownerDash.data.operators.length > 0, 'Operators array must be non-empty');
    assert.ok(ownerDash.data.operators.some(op => op.id === 1), 'Operator 1 (Praveen Nayak) must be listed');
  });

  // 3. Create a Fresh Booking to Test
  console.log('\n--- Step 2: Create a Test Booking ---');
  const farmerLogin = await apiRequest('/api/auth/login', 'POST', { username: 'farmer1', password: 'Farmer@123' });
  const farmerToken = farmerLogin.data.token;

  const uniqueDate = `2027-03-${String(Math.floor(10 + Math.random() * 15))}`;
  const newBookingRes = await apiRequest('/api/bookings/create', 'POST', {
    equipmentId: 1, // Drone owned by Owner 1
    serviceDate: uniqueDate,
    timeSlot: 'morning',
    acres: 8.5,
    cropType: 'Cotton',
    chemicalType: 'Insecticide',
    chemicalName: 'Coragen Chlorantraniliprole 18.5% SC',
    fieldAddress: 'Plot 44, North Canal Road',
    fieldLatitude: 17.34,
    fieldLongitude: 76.84,
    distanceKm: 6.2
  }, farmerToken);

  test('New test booking created successfully', () => {
    assert.strictEqual(newBookingRes.status, 201);
    assert.strictEqual(newBookingRes.data.success, true);
    assert.ok(newBookingRes.data.data.bookingId > 0);
  });
  const bookingId = newBookingRes.data.data.bookingId;
  const bookingCode = newBookingRes.data.data.bookingCode;
  console.log(`    Created Booking #${bookingId} (${bookingCode})`);

  // 4. Owner Accepts Booking
  console.log('\n--- Step 3: Owner Accepts Booking ---');
  const acceptRes = await apiRequest(`/api/bookings/${bookingId}/accept`, 'POST', {
    notes: 'Equipment prepared and battery packs charged.'
  }, ownerToken);

  test('Owner can accept incoming booking (status -> accepted)', () => {
    assert.strictEqual(acceptRes.status, 200);
    assert.strictEqual(acceptRes.data.success, true);
    assert.strictEqual(acceptRes.data.status, 'accepted');
  });

  // 5. Owner Assigns Operator
  console.log('\n--- Step 4: Owner Assigns Operator ---');
  const assignRes = await apiRequest(`/api/bookings/${bookingId}/assign-operator`, 'POST', {
    operatorId: 1, // Praveen Nayak
    notes: 'Assigned to DGCA Certified Pilot Praveen Nayak'
  }, ownerToken);

  test('Owner can assign operator to booking (status -> operator_assigned)', () => {
    assert.strictEqual(assignRes.status, 200);
    assert.strictEqual(assignRes.data.success, true);
    assert.strictEqual(assignRes.data.status, 'operator_assigned');
    assert.strictEqual(assignRes.data.operator.id, 1);
  });

  // Verify booking detail reflects operator assignment
  const bDetailAfterAssign = await apiRequest(`/api/bookings/${bookingId}`, 'GET');
  test('Booking details reflect assigned operator and operator_assigned status', () => {
    assert.strictEqual(bDetailAfterAssign.status, 200);
    assert.strictEqual(bDetailAfterAssign.data.data.operator_id, 1);
    assert.strictEqual(bDetailAfterAssign.data.data.status, 'operator_assigned');
  });

  // 6. Operator Authentication & Dashboard
  console.log('\n--- Step 5: Operator Log In & Cockpit ---');
  const opLogin = await apiRequest('/api/auth/login', 'POST', { username: 'operator1', password: 'Operator@123' });
  test('Operator login succeeds with 200 OK', () => {
    assert.strictEqual(opLogin.status, 200);
    assert.strictEqual(opLogin.data.success, true);
  });
  const opToken = opLogin.data.token;

  const opDash = await apiRequest('/api/dashboard/operator', 'GET', null, opToken);
  test('Operator dashboard contains newly assigned mission', () => {
    assert.strictEqual(opDash.status, 200);
    const assignedJob = opDash.data.jobs.find(j => j.id === bookingId);
    assert.ok(assignedJob, `Booking #${bookingId} must be present in operator's jobs roster`);
  });

  // 7. Operator Executes Mission (Starts Spraying)
  console.log('\n--- Step 6: Operator Executes Mission (Start Spraying) ---');
  const executeRes = await apiRequest(`/api/bookings/${bookingId}/status`, 'POST', {
    status: 'spraying',
    notes: 'Drone airborne. Flight path calibrated and spraying underway.'
  }, opToken);

  test('Operator execute mission sets status to spraying', () => {
    assert.strictEqual(executeRes.status, 200);
    assert.strictEqual(executeRes.data.success, true);
    assert.strictEqual(executeRes.data.status, 'spraying');
  });

  // 8. Operator Completes Job & Uploads Field Proof
  console.log('\n--- Step 7: Operator Uploads Field Proof & Completes Mission ---');
  // Sample base64 image (small 1x1 transparent png for test)
  const samplePhotoBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  const completeRes = await apiRequest('/api/dashboard/operator/complete-job', 'POST', {
    bookingId,
    actualAcres: 8.5,
    chemicalUsedLitres: 2.1,
    waterVolumeLitres: 120.0,
    durationMin: 38,
    notes: 'Uniform droplet coverage across 8.5 acres with zero drift. Crop canopy penetrated effectively.',
    photoBase64: samplePhotoBase64
  }, opToken);

  test('Operator complete job uploads proof and logs mission', () => {
    assert.strictEqual(completeRes.status, 200);
    assert.strictEqual(completeRes.data.success, true);
    assert.ok(completeRes.data.photoUrl, 'Proof photo URL must be generated');
    assert.ok(completeRes.data.photoUrl.startsWith('/uploads/proof_'), 'Photo saved to /uploads/proof_...');
  });

  // 9. Verify Booking State After Completion
  console.log('\n--- Step 8: Verify Final Database State & Audit History ---');
  const finalBooking = await apiRequest(`/api/bookings/${bookingId}`, 'GET');
  test('Booking status is now completed with logged job details and proof photo', () => {
    assert.strictEqual(finalBooking.status, 200);
    const data = finalBooking.data.data;
    assert.strictEqual(data.status, 'completed');
    assert.ok(data.jobLog, 'jobLog must exist in booking detail');
    assert.strictEqual(data.jobLog.operator_id, 1);
    assert.ok(data.jobLog.finish_photo_url.startsWith('/uploads/proof_'), 'finish_photo_url must be recorded');
    assert.ok(data.statusHistory.length >= 4, 'Status history must have requested, accepted, operator_assigned, spraying, completed');
  });

  // 10. Verify Live Tracking Stream Endpoint
  console.log('\n--- Step 9: Live Tracking Stream Health ---');
  const trackCheck = await apiRequest(`/api/bookings/track/${bookingCode}`, 'GET');
  test('Tracking detail query responds with full telemetry', () => {
    assert.strictEqual(trackCheck.status, 200);
    assert.strictEqual(trackCheck.data.data.booking_code, bookingCode);
    assert.strictEqual(trackCheck.data.data.status, 'completed');
  });

  console.log('\n================================================================');
  console.log(` Total Assertions: ${total} | Passed: ${passed} | Failed: ${total - passed}`);
  console.log(` Success Rate: ${Math.round((passed / total) * 100)}%`);
  console.log(' Developer: Varsha Patil');
  console.log('================================================================\n');

  if (passed !== total) process.exit(1);
}

runTests().catch(err => {
  console.error('Fatal error running tests:', err);
  process.exit(1);
});
