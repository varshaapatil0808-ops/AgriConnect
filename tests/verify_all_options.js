// AgriConnect - Exhaustive "Every Option" Verification Test Runner
// Developed by: Varsha Patil

const http = require('http');

const BASE_URL = 'http://127.0.0.1:3000';
const PYTHON_URL = 'http://127.0.0.1:5001';
const KOTLIN_URL = 'http://127.0.0.1:5002';

let totalOptionsTested = 0;
let passedOptions = 0;
let failedOptions = 0;
const failures = [];

function checkOption(category, optionName, condition, detail = '') {
  totalOptionsTested++;
  if (condition) {
    passedOptions++;
    console.log(`  \x1b[32m✔ PASS\x1b[0m [${category}] ${optionName} ${detail ? `(${detail})` : ''}`);
  } else {
    failedOptions++;
    const msg = `[${category}] ${optionName}: ${detail || 'Failed assertion'}`;
    failures.push(msg);
    console.error(`  \x1b[31m✖ FAIL\x1b[0m ${msg}`);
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
    return { status: 0, error: err.message, data: null };
  }
}

async function runExhaustiveAudit() {
  console.log('\n================================================================================');
  console.log(' AgriConnect – Complete Exhaustive Feature & Option Verification Audit');
  console.log(' Developer: Varsha Patil');
  console.log('================================================================================\n');

  // ============================================================================
  // SECTION 1: PUBLIC WEB PAGES & MANDATORY STUDENT CREDIT
  // ============================================================================
  console.log('\x1b[36m[SECTION 1] All 17 Web Pages HTTP 200 & Mandatory Student Credit Check\x1b[0m');
  const webPages = [
    { path: '/', name: 'Home Page' },
    { path: '/equipment', name: 'Equipment Catalog' },
    { path: '/search', name: 'Location Search & Interactive Map' },
    { path: '/book', name: '4-Step Booking Wizard' },
    { path: '/track', name: 'Live Mission Tracking & Telemetry' },
    { path: '/pricing', name: 'Pricing & Slabs & ROI Calculator' },
    { path: '/products', name: 'Agri-Inputs & Chemicals Marketplace' },
    { path: '/owners', name: 'Equipment Owners Directory' },
    { path: '/advisory', name: 'Crop Advisory & Spray Calculator' },
    { path: '/support', name: 'Support & FAQs & AI Assistant' },
    { path: '/portal', name: 'Role Access Portal Hub' },
    { path: '/portal/farmer', name: 'Farmer Portal & Dashboard' },
    { path: '/portal/owner', name: 'Equipment Owner Portal & Dashboard' },
    { path: '/portal/operator', name: 'Drone Pilot / Operator Dashboard' },
    { path: '/portal/dealer', name: 'Agri-Input Dealer Portal' },
    { path: '/portal/officer', name: 'Extension Officer Portal' },
    { path: '/portal/admin', name: 'Root Administrator Dashboard' }
  ];

  for (const page of webPages) {
    const res = await request(`${BASE_URL}${page.path}`);
    const hasCredit = typeof res.data === 'string' && res.data.includes('Varsha Patil');
    checkOption('Web Pages', `${page.name} (${page.path})`, res.status === 200 && hasCredit, 'HTTP 200 + Varsha Patil');
  }

  // 404 Route Check
  const page404 = await request(`${BASE_URL}/non-existent-route-audit`);
  checkOption('Web Pages', 'Custom 404 Page (/non-existent)', page404.status === 404 && page404.data.includes('404'), 'HTTP 404 Response');

  // ============================================================================
  // SECTION 2: POLYGLOT MICROSERVICES HEALTH & GATEWAY
  // ============================================================================
  console.log('\n\x1b[36m[SECTION 2] Polyglot Microservices Health & Gateway Connectivity\x1b[0m');
  {
    const py = await request(`${PYTHON_URL}/api/health`);
    checkOption('Microservices', 'Python Analytics Service (Port 5001)', py.status === 200 && py.data?.status === 'healthy', 'Port 5001 healthy');

    const kt = await request(`${KOTLIN_URL}/api/health`);
    checkOption('Microservices', 'Kotlin Pricing Engine (Port 5002)', kt.status === 200 && kt.data?.status === 'healthy', 'Port 5002 healthy');

    const node = await request(`${BASE_URL}/api/health`);
    checkOption('Microservices', 'Node.js Express Gateway (Port 3000)', node.status === 200 && node.data?.status === 'healthy', 'Port 3000 healthy');

    const gw = await request(`${BASE_URL}/api/gateway/health`);
    checkOption('Microservices', 'Gateway Composite Health (/api/gateway/health)', gw.status === 200 && gw.data?.data?.healthy === true, 'All 3 services linked');
  }

  // ============================================================================
  // SECTION 3: AUTHENTICATION, SESSIONS & RBAC GUARDS (ALL 6 ROLES)
  // ============================================================================
  console.log('\n\x1b[36m[SECTION 3] Authentication, Tokens & Multi-Role RBAC Guards\x1b[0m');
  let tokens = {};

  const rolesToLogin = [
    { role: 'farmer', user: 'farmer1', pass: 'Farmer@123' },
    { role: 'owner', user: 'owner1', pass: 'Owner@123' },
    { role: 'operator', user: 'operator1', pass: 'Operator@123' },
    { role: 'dealer', user: 'dealer1', pass: 'Dealer@123' },
    { role: 'officer', user: 'officer1', pass: 'Officer@123' },
    { role: 'admin', user: 'admin', pass: 'Admin@123' }
  ];

  for (const cred of rolesToLogin) {
    const res = await request(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: cred.user, password: cred.pass })
    });
    const ok = res.status === 200 && res.data?.user?.role === cred.role && Boolean(res.data?.token);
    checkOption('Authentication', `Login Role: ${cred.role} (${cred.user})`, ok, `Token received, roleProfileId=${res.data?.user?.roleProfileId}`);
    if (ok) tokens[cred.role] = res.data.token;
  }

  // Auth Option: Session Validation (/api/auth/me)
  {
    const meRes = await request(`${BASE_URL}/api/auth/me`, {
      headers: { 'Authorization': `Bearer ${tokens['farmer']}` }
    });
    checkOption('Authentication', 'Active Session Check (/api/auth/me)', meRes.status === 200 && meRes.data?.user?.username === 'farmer1', 'Session validated');
  }

  // Auth Option: Demo Credentials Helper (/api/auth/demo-accounts)
  {
    const demoRes = await request(`${BASE_URL}/api/auth/demo-accounts`);
    checkOption('Authentication', 'Demo Accounts Helper (/api/auth/demo-accounts)', demoRes.status === 200 && demoRes.data?.accounts?.length >= 4, `${demoRes.data?.accounts?.length} accounts`);
  }

  // Auth Option: Invalid Password rejection
  {
    const badLogin = await request(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'farmer1', password: 'IncorrectPassword' })
    });
    checkOption('Authentication', 'Reject Invalid Credentials', badLogin.status === 401, 'HTTP 401 Unauthorized');
  }

  // Auth Option: Simulated Forgot Password
  {
    const forgotRes = await request(`${BASE_URL}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'farmer1', securityAnswer: 'Karnataka' })
    });
    checkOption('Authentication', 'Simulate Forgot Password OTP', forgotRes.status === 200 && Boolean(forgotRes.data?.simulatedOtp), `Simulated OTP: ${forgotRes.data?.simulatedOtp}`);
  }

  // Strict RBAC Tenant Isolation
  console.log('\n\x1b[36m[SECTION 3.1] Strict Multi-Role RBAC Cross-Tenant Guard Tests\x1b[0m');
  {
    // Farmer calling Admin Dashboard
    const r1 = await request(`${BASE_URL}/api/dashboard/admin`, { headers: { 'Authorization': `Bearer ${tokens['farmer']}` } });
    checkOption('RBAC Guard', 'Farmer -> Admin API Blocked', r1.status === 403, 'HTTP 403 Forbidden');

    // Farmer calling Owner Dashboard
    const r2 = await request(`${BASE_URL}/api/dashboard/owner`, { headers: { 'Authorization': `Bearer ${tokens['farmer']}` } });
    checkOption('RBAC Guard', 'Farmer -> Owner API Blocked', r2.status === 403, 'HTTP 403 Forbidden');

    // Owner calling Admin Dashboard
    const r3 = await request(`${BASE_URL}/api/dashboard/admin`, { headers: { 'Authorization': `Bearer ${tokens['owner']}` } });
    checkOption('RBAC Guard', 'Owner -> Admin API Blocked', r3.status === 403, 'HTTP 403 Forbidden');

    // Dealer calling Admin Dashboard
    const r4 = await request(`${BASE_URL}/api/dashboard/admin`, { headers: { 'Authorization': `Bearer ${tokens['dealer']}` } });
    checkOption('RBAC Guard', 'Dealer -> Admin API Blocked', r4.status === 403, 'HTTP 403 Forbidden');

    // Officer calling Admin Dashboard
    const r5 = await request(`${BASE_URL}/api/dashboard/admin`, { headers: { 'Authorization': `Bearer ${tokens['officer']}` } });
    checkOption('RBAC Guard', 'Officer -> Admin API Blocked', r5.status === 403, 'HTTP 403 Forbidden');

    // Unauthenticated request to protected endpoint
    const r6 = await request(`${BASE_URL}/api/dashboard/farmer`, {
      headers: { 'Authorization': 'Bearer invalid_or_expired_token' }
    });
    checkOption('RBAC Guard', 'Unauthenticated -> Protected API Blocked', r6.status === 401, 'HTTP 401 Unauthorized');
  }

  // ============================================================================
  // SECTION 4: EQUIPMENT CATALOG, SEARCH, FILTERING & COMPARISON
  // ============================================================================
  console.log('\n\x1b[36m[SECTION 4] Equipment Catalog, 3-Type Constraint & Compare Engine\x1b[0m');
  {
    // Equipment Types (Strict 3 Types)
    const typesRes = await request(`${BASE_URL}/api/equipment/types`);
    const types = typesRes.data?.data || [];
    const strict3 = types.length === 3 && types.every(t => ['Agricultural Drone', 'Power Knapsack Sprayer', 'Tractor-Mounted Sprayer'].includes(t.name_en));
    checkOption('Equipment', 'Strict 3 Supported Types API (/api/equipment/types)', typesRes.status === 200 && strict3, 'Exclusively Drone, Knapsack, Tractor');

    // Featured and Top Owners
    const featRes = await request(`${BASE_URL}/api/equipment/featured`);
    checkOption('Equipment', 'Featured Equipment & Top Owners (/api/equipment/featured)', featRes.status === 200 && featRes.data?.featured?.length > 0 && featRes.data?.topOwners?.length > 0, `${featRes.data?.featured?.length} featured, ${featRes.data?.topOwners?.length} top owners`);

    // Equipment Search with Taluk & Type Filters
    const searchRes = await request(`${BASE_URL}/api/equipment/search?typeId=1&district=Mandya&limit=10`);
    checkOption('Equipment', 'Filtered Equipment Search (/api/equipment/search)', searchRes.status === 200 && searchRes.data?.data?.length > 0, `Returned ${searchRes.data?.data?.length} matching units`);

    // Equipment Single Detail
    const detailRes = await request(`${BASE_URL}/api/equipment/1`);
    checkOption('Equipment', 'Equipment Detail View (/api/equipment/1)', detailRes.status === 200 && detailRes.data?.data?.id === 1, `Loaded model: ${detailRes.data?.data?.model_name}`);

    // Equipment Compare (Side-by-side Matrix)
    const compRes = await request(`${BASE_URL}/api/equipment/compare?ids=1,2,3`);
    checkOption('Equipment', 'Compare 3 Equipment Side-by-Side (/api/equipment/compare)', compRes.status === 200 && compRes.data?.data?.length === 3, 'Comparison matrix rendered');

    // Wishlist Toggle Option
    const wishToggle = await request(`${BASE_URL}/api/equipment/wishlist/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokens['farmer']}` },
      body: JSON.stringify({ equipmentId: 1 })
    });
    checkOption('Equipment', 'Wishlist Toggle Option (/api/equipment/wishlist/toggle)', wishToggle.status === 200 && wishToggle.data?.success === true, 'Saved to farmer wishlist');

    // Get Wishlist Option
    const wishGet = await request(`${BASE_URL}/api/equipment/wishlist`, {
      headers: { 'Authorization': `Bearer ${tokens['farmer']}` }
    });
    checkOption('Equipment', 'Fetch Wishlist (/api/equipment/wishlist)', wishGet.status === 200 && Array.isArray(wishGet.data?.data), 'Wishlist fetched');
  }

  // ============================================================================
  // SECTION 5: PRODUCTS & SPRAY CHEMICALS CATALOG
  // ============================================================================
  console.log('\n\x1b[36m[SECTION 5] Products & Certified Agri-Inputs Catalog Options\x1b[0m');
  {
    // Full Catalog with Pagination
    const prodRes = await request(`${BASE_URL}/api/products?page=1&limit=20`);
    checkOption('Products', 'Products Pagination (/api/products)', prodRes.status === 200 && prodRes.data?.pagination?.total >= 400, `Total ${prodRes.data?.pagination?.total} certified products`);

    // Category Filter: Fungicide
    const fungRes = await request(`${BASE_URL}/api/products?category=Fungicide&limit=10`);
    const allFung = fungRes.data?.data?.length > 0 && fungRes.data.data.every(p => p.category === 'Fungicide');
    checkOption('Products', 'Category Filter: Fungicide', fungRes.status === 200 && allFung, `Returned ${fungRes.data?.data?.length} fungicides`);

    // Category Filter: Sprayer Nozzles & Spares
    const nozzRes = await request(`${BASE_URL}/api/products?category=Sprayer Nozzle&limit=10`);
    const allNozz = nozzRes.data?.data?.length > 0 && nozzRes.data.data.every(p => p.category === 'Sprayer Nozzle');
    checkOption('Products', 'Category Filter: Nozzles & Hardware', nozzRes.status === 200 && allNozz, `Returned ${nozzRes.data?.data?.length} nozzles/spares`);

    // Text Search Filter: 'TeeJet' or 'Azoxystrobin'
    const searchProd = await request(`${BASE_URL}/api/products?search=TeeJet`);
    checkOption('Products', 'Text Search Option (search=TeeJet)', searchProd.status === 200 && searchProd.data?.data?.length > 0, `Found ${searchProd.data?.data?.length} matches`);
  }

  // ============================================================================
  // SECTION 6: KOTLIN PRICING ENGINE & GEOSPATIAL SCORING
  // ============================================================================
  console.log('\n\x1b[36m[SECTION 6] Kotlin Dynamic Pricing Engine & Haversine Scoring\x1b[0m');
  {
    // Single Booking Quote Calculation
    const singleQuote = await request(`${BASE_URL}/api/pricing/quote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        equipmentId: 1,
        acres: 6.0,
        cropType: 'Sugarcane',
        chemicalType: 'Foliar Nutrition',
        distanceKm: 12.0,
        isGroup: false
      })
    });
    const sqData = singleQuote.data?.data;
    const sqTotal = sqData?.totalAmount || sqData?.finalTotal || sqData?.final_total || 0;
    checkOption('Pricing Engine', 'Single Quote Dynamic Calculation', singleQuote.status === 200 && sqTotal > 0, `Total: ₹${sqTotal}, GST: ₹${sqData?.taxGst || sqData?.gstAmount}`);

    // Group Contiguous Pooling Quote (with discount)
    const groupQuote = await request(`${BASE_URL}/api/pricing/quote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        equipmentId: 1,
        acres: 20.0,
        cropType: 'Paddy',
        chemicalType: 'Insecticide',
        distanceKm: 5.0,
        isGroup: true,
        isGroupBooking: true
      })
    });
    const gqData = groupQuote.data?.data;
    const gqDiscount = gqData?.groupDiscount || gqData?.discountAmount || gqData?.discount_amount || 0;
    checkOption('Pricing Engine', 'Group Booking Discount Calculation', groupQuote.status === 200 && gqDiscount > 0, `Discount Applied: ₹${gqDiscount}`);

    // Smart Proximity Matching Recommendation Scoring (Haversine)
    const matchRes = await request(`${BASE_URL}/api/recommendations/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmerLat: 12.5200,
        farmerLon: 76.8900,
        typeId: 1,
        maxDistanceKm: 30
      })
    });
    checkOption('Pricing Engine', 'Haversine Geospatial Recommendation Scoring', matchRes.status === 200 && Array.isArray(matchRes.data?.data) && matchRes.data.data.length > 0, `Ranked ${matchRes.data?.data?.length} nearby units`);
  }

  // ============================================================================
  // SECTION 7: END-TO-END BOOKING, GROUP POOLING & TELEMETRY
  // ============================================================================
  console.log('\n\x1b[36m[SECTION 7] End-to-End Booking, Group Pooling & Tracking Workflows\x1b[0m');
  let createdBookingCode = '';
  {
    // Create Booking Option (retry if random date conflicts with existing seed)
    let bRes = null;
    let bCode = null;
    let serviceDate = new Date(Date.now() + 45 * 86400000).toISOString().split('T')[0];
    for (let offset = 45; offset < 85; offset += 5) {
      serviceDate = new Date(Date.now() + offset * 86400000).toISOString().split('T')[0];
      bRes = await request(`${BASE_URL}/api/bookings/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokens['farmer']}` },
        body: JSON.stringify({
          equipmentId: 3,
          serviceDate,
          timeSlot: 'morning',
          acres: 5.0,
          cropType: 'Cotton',
          chemicalType: 'Insecticide',
          chemicalName: 'Emamectin Benzoate 5% SG',
          fieldAddress: 'Plot #45, Near Canal, Mandya',
          latitude: 12.518,
          longitude: 76.892,
          paymentMethod: 'upi'
        })
      });
      bCode = bRes.data?.data?.bookingCode || bRes.data?.bookingCode;
      if (bRes.status === 201 && bCode) break;
    }
    checkOption('Bookings', 'Create Machinery Booking (/api/bookings/create)', bRes.status === 201 && Boolean(bCode), `Booking Code: ${bCode}`);
    createdBookingCode = bCode;

    // Track Booking Detail Option
    if (createdBookingCode) {
      const trackRes = await request(`${BASE_URL}/api/bookings/track/${createdBookingCode}`);
      checkOption('Bookings', `Track Booking Query (/api/bookings/track/${createdBookingCode})`, trackRes.status === 200 && trackRes.data?.data?.booking_code === createdBookingCode, 'Tracking metadata confirmed');
    }

    // Group Bookings: Create Group Option
    const groupCreate = await request(`${BASE_URL}/api/group-bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokens['farmer']}` },
      body: JSON.stringify({
        equipmentId: 1,
        title: 'Mandya Paddy Cluster Pooling',
        serviceDate,
        targetAcres: 25.0,
        village: 'Mandya Rural',
        taluk: 'Mandya',
        district: 'Mandya',
        myAcres: 5.0
      })
    });
    const gCode = groupCreate.data?.groupCode || groupCreate.data?.data?.groupCode;
    checkOption('Group Bookings', 'Create Contiguous Group Booking Pool', groupCreate.status === 201 && Boolean(gCode), `Group Code: ${gCode}`);

    // Group Bookings: List Groups Option
    const groupList = await request(`${BASE_URL}/api/group-bookings`);
    checkOption('Group Bookings', 'List Available Group Pools (/api/group-bookings)', groupList.status === 200 && Array.isArray(groupList.data?.data) && groupList.data.data.length > 0, `${groupList.data?.data?.length} active groups`);
  }

  // ============================================================================
  // SECTION 8: CROP ADVISORY & SUPPORT SERVICES
  // ============================================================================
  console.log('\n\x1b[36m[SECTION 8] Crop Advisory Library, Calculators & Support Bots\x1b[0m');
  {
    // Pest & Disease Knowledge Library
    const pestRes = await request(`${BASE_URL}/api/advisory/pests`);
    checkOption('Advisory', 'Pest & Disease Library (/api/advisory/pests)', pestRes.status === 200 && pestRes.data?.data?.length >= 10, `${pestRes.data?.data?.length} verified crop pests`);

    // Crop Spraying Calendar
    const calRes = await request(`${BASE_URL}/api/advisory/calendar`);
    checkOption('Advisory', 'Seasonal Crop Spray Calendar (/api/advisory/calendar)', calRes.status === 200 && calRes.data?.data?.length > 0, 'Seasonal calendar retrieved');

    // Spray Dosage Calculator
    const calcRes = await request(`${BASE_URL}/api/advisory/calculate-spray`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acres: 8.0, equipmentType: 'drone', pestId: 1 })
    });
    const waterVol = calcRes.data?.data?.totalWaterVolumeLitres || calcRes.data?.data?.totalWaterLitres;
    checkOption('Advisory', 'Spray Volume & Dosage Calculator (/api/advisory/calculate-spray)', calcRes.status === 200 && waterVol > 0, `Water: ${waterVol}L, Hours: ${calcRes.data?.data?.estimatedExecutionHours}h`);

    // Weather Spray Rule Checker
    const weatherRes = await request(`${BASE_URL}/api/advisory/weather-check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ windSpeedKmh: 12.0, rainProbabilityPercent: 15, temperatureC: 28 })
    });
    const canSpray = weatherRes.data?.canSpray || weatherRes.data?.isSafeToSpray;
    checkOption('Advisory', 'Weather Wind-Speed Safety Validator', weatherRes.status === 200 && canSpray === true, 'Safe spraying status verified');

    // FAQ Knowledge Base
    const faqRes = await request(`${BASE_URL}/api/support/faqs`);
    checkOption('Support', 'Bilingual FAQ Knowledge Base (/api/support/faqs)', faqRes.status === 200 && faqRes.data?.data?.length >= 5, `${faqRes.data?.data?.length} FAQs loaded`);

    // Contact Submission Option
    const contactRes = await request(`${BASE_URL}/api/support/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Varsha Patil', phone: '9845012345', message: 'Inquiry regarding drone battery charging points' })
    });
    checkOption('Support', 'Submit Contact Inquiry (/api/support/contact)', contactRes.status === 200 && contactRes.data?.success === true, 'Contact recorded');

    // Support Ticket Creation Option
    const ticketRes = await request(`${BASE_URL}/api/support/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName: 'Ramesh', phone: '9845012345', subject: 'Payment query', message: 'GST invoice verification' })
    });
    const tCode = ticketRes.data?.ticketCode || ticketRes.data?.ticketId;
    checkOption('Support', 'Generate Support Ticket (/api/support/tickets)', ticketRes.status === 201 && Boolean(tCode), `Ticket: ${tCode}`);

    // Newsletter Subscription Option
    const newsRes = await request(`${BASE_URL}/api/support/newsletter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contact: `farmer_test_${Date.now()}@agriconnect.in` })
    });
    checkOption('Support', 'Newsletter Subscription (/api/support/newsletter)', newsRes.status === 200 && newsRes.data?.success === true, 'Subscribed');

    // AI Chatbot Assistance Option
    const botRes = await request(`${BASE_URL}/api/support/chatbot`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'What is the price for drone spraying in paddy?' })
    });
    checkOption('Support', 'AI Agri Chatbot Reply (/api/support/chatbot)', botRes.status === 200 && Boolean(botRes.data?.reply), 'Conversational reply generated');
  }

  // ============================================================================
  // SECTION 9: ALL 6 ROLE DASHBOARDS & WORKFLOW ACTIONS
  // ============================================================================
  console.log('\n\x1b[36m[SECTION 9] All Six Role Dashboards & Interactive Workflow Actions\x1b[0m');
  {
    // 1. Farmer Dashboard
    const fDash = await request(`${BASE_URL}/api/dashboard/farmer`, {
      headers: { 'Authorization': `Bearer ${tokens['farmer']}` }
    });
    checkOption('Dashboards', 'Farmer Dashboard Overview (/api/dashboard/farmer)', fDash.status === 200 && fDash.data?.success === true, `${fDash.data?.bookings?.length} bookings`);

    // 2. Owner Dashboard & Add Equipment Action
    const oDash = await request(`${BASE_URL}/api/dashboard/owner`, {
      headers: { 'Authorization': `Bearer ${tokens['owner']}` }
    });
    checkOption('Dashboards', 'Owner Dashboard Overview (/api/dashboard/owner)', oDash.status === 200 && oDash.data?.success === true, `Fleet units: ${oDash.data?.equipment?.length}`);

    // Action: Owner Add Equipment Option
    const addEqRes = await request(`${BASE_URL}/api/dashboard/owner/equipment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokens['owner']}` },
      body: JSON.stringify({
        typeId: 1,
        modelName: `DJI Agras T${Math.floor(Math.random() * 50) + 10} Pro`,
        tankCapacityLitres: 30,
        coverageRateAcresHr: 5.5,
        baseRatePerAcre: 520.0,
        operatingRadiusKm: 25,
        village: 'Kengeri',
        taluk: 'Bangalore South',
        district: 'Bangalore Rural'
      })
    });
    checkOption('Dashboards', 'Owner Action: Add Equipment Fleet Unit', addEqRes.status === 201 && Boolean(addEqRes.data?.equipmentId), `New Equipment ID: ${addEqRes.data?.equipmentId}`);

    // Action: Owner Request Payout Option
    const payoutReq = await request(`${BASE_URL}/api/dashboard/owner/payout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokens['owner']}` },
      body: JSON.stringify({ amount: 5000, bankAccount: 'SBIN0001234', ifscCode: 'SBIN0001234' })
    });
    checkOption('Dashboards', 'Owner Action: Request Bank Payout', payoutReq.status === 200 && payoutReq.data?.success === true, 'Payout request queued');

    // 3. Operator Dashboard & Job Log Completion Action
    const opDash = await request(`${BASE_URL}/api/dashboard/operator`, {
      headers: { 'Authorization': `Bearer ${tokens['operator']}` }
    });
    checkOption('Dashboards', 'Operator Dashboard Overview (/api/dashboard/operator)', opDash.status === 200 && opDash.data?.success === true, `Jobs: ${opDash.data?.jobs?.length || opDash.data?.stats?.totalJobs}`);

    // Action: Operator Complete Job Log
    const compJobRes = await request(`${BASE_URL}/api/dashboard/operator/complete-job`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokens['operator']}` },
      body: JSON.stringify({
        bookingId: 1,
        actualAcres: 5.0,
        chemicalUsedLitres: 1.5,
        waterVolumeLitres: 80,
        durationMin: 45,
        notes: 'Spray completed with uniform droplet coverage.'
      })
    });
    checkOption('Dashboards', 'Operator Action: Submit Field Job Completion Log', compJobRes.status === 200 && compJobRes.data?.success === true, 'Job execution proof filed');

    // 4. Agri-Input Dealer Dashboard & Add Product Action
    const dDash = await request(`${BASE_URL}/api/dashboard/dealer`, {
      headers: { 'Authorization': `Bearer ${tokens['dealer']}` }
    });
    checkOption('Dashboards', 'Dealer Dashboard Overview (/api/dashboard/dealer)', dDash.status === 200 && dDash.data?.success === true, `Inventory items: ${dDash.data?.products?.length}`);

    // Action: Dealer Add Product Option
    const addProdRes = await request(`${BASE_URL}/api/dashboard/dealer/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokens['dealer']}` },
      body: JSON.stringify({
        category: 'Insecticide',
        nameEn: 'Coragen Extra 20% SC',
        nameKn: 'ಕೋರಾಜೆನ್ ಎಕ್ಸ್‌ಟ್ರಾ',
        brand: 'FMC India',
        activeIngredient: 'Chlorantraniliprole 18.5% SC',
        packSize: '150 ml',
        mrp: 1850,
        salePrice: 1650,
        stockQuantity: 40,
        recommendedDosagePerAcre: '60 ml in 100L water',
        compatibleEquipment: 'Agricultural Drone, Power Knapsack'
      })
    });
    checkOption('Dashboards', 'Dealer Action: Add New Product to Inventory', addProdRes.status === 201 && Boolean(addProdRes.data?.productId), `New Product ID: ${addProdRes.data?.productId}`);

    // 5. Extension Officer Dashboard & Inspection Submission & Subsidy Approval
    const offDash = await request(`${BASE_URL}/api/dashboard/officer`, {
      headers: { 'Authorization': `Bearer ${tokens['officer']}` }
    });
    checkOption('Dashboards', 'Officer Dashboard Overview (/api/dashboard/officer)', offDash.status === 200 && offDash.data?.success === true, `Inspections: ${offDash.data?.inspections?.length}, Subsidies: ${offDash.data?.subsidies?.length || 0}`);

    // Action: Officer Submit Field Inspection Certificate
    const inspRes = await request(`${BASE_URL}/api/dashboard/officer/inspections`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokens['officer']}` },
      body: JSON.stringify({
        bookingId: 2,
        dropletDensityCm2: 48.5,
        driftCompliance: 'Compliant (< 2.5m drift)',
        canopyPenetrationScore: 9.2,
        certificationStatus: 'passed',
        remarks: 'DGCA certified pilot, excellent droplet distribution on water-sensitive paper.'
      })
    });
    checkOption('Dashboards', 'Officer Action: Issue Field Spray Quality Certificate', inspRes.status === 201 && Boolean(inspRes.data?.inspectionId), `Certificate #${inspRes.data?.inspectionId}`);

    // Action: Officer Approve Farmer Subsidy Application
    const subApproveRes = await request(`${BASE_URL}/api/dashboard/officer/subsidies/1/approve`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${tokens['officer']}` }
    });
    checkOption('Dashboards', 'Officer Action: Approve Farmer Mechanization Subsidy', subApproveRes.status === 200 && subApproveRes.data?.success === true, 'Sanctioned for DBT release');

    // 6. Platform Admin Dashboard & Payout Approval & Database Backup
    const admDash = await request(`${BASE_URL}/api/dashboard/admin`, {
      headers: { 'Authorization': `Bearer ${tokens['admin']}` }
    });
    checkOption('Dashboards', 'Admin Dashboard Overview (/api/dashboard/admin)', admDash.status === 200 && admDash.data?.success === true, `Recent Users: ${admDash.data?.recentUsers?.length}`);

    // Action: Admin Database Backup Snapshot
    const backupRes = await request(`${BASE_URL}/api/dashboard/admin/backup-db`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${tokens['admin']}` }
    });
    checkOption('Dashboards', 'Admin Action: Trigger Live SQLite DB Snapshot', backupRes.status === 200 && Boolean(backupRes.data?.backupFile), `File: ${backupRes.data?.backupFile}`);
  }

  // ============================================================================
  // SECTION 10: PYTHON ANALYTICS, LINEAR REGRESSION & EXPORT SERVICES
  // ============================================================================
  console.log('\n\x1b[36m[SECTION 10] Python Statistical Analytics, Forecasting & CSV Exports\x1b[0m');
  {
    // Analytics KPIs
    const kpiRes = await request(`${PYTHON_URL}/api/analytics/kpis`);
    checkOption('Python Analytics', 'Platform Analytical KPIs (/api/analytics/kpis)', kpiRes.status === 200 && kpiRes.data?.data?.totalBookings >= 3500, `Total bookings: ${kpiRes.data?.data?.totalBookings}`);

    // Monthly Trends
    const trendsRes = await request(`${PYTHON_URL}/api/analytics/monthly-trends`);
    checkOption('Python Analytics', 'Seasonal Monthly Trends (/api/analytics/monthly-trends)', trendsRes.status === 200 && Array.isArray(trendsRes.data?.data) && trendsRes.data.data.length >= 12, `${trendsRes.data?.data?.length} monthly data points`);

    // Demand Forecast (Linear Regression)
    const forecastRes = await request(`${PYTHON_URL}/api/analytics/forecast`);
    const hasForecast = forecastRes.data?.data?.linearRegressionSlope !== undefined || forecastRes.data?.data?.forecast !== undefined;
    checkOption('Python Analytics', 'OLS Linear Regression Demand Forecast', forecastRes.status === 200 && hasForecast, 'Slope & predictions computed');

    // Equipment Distribution
    const distRes = await request(`${PYTHON_URL}/api/analytics/equipment-distribution`);
    checkOption('Python Analytics', 'Equipment Distribution Breakdown', distRes.status === 200 && Array.isArray(distRes.data?.data) && distRes.data.data.length === 3, 'All 3 machinery types grouped');

    // Export Bookings CSV
    const csvRes = await request(`${PYTHON_URL}/api/reports/bookings.csv`);
    const csvValid = csvRes.status === 200 && typeof csvRes.data === 'string' && csvRes.data.includes('AGC-');
    checkOption('Python Analytics', 'Export Bookings CSV (/api/reports/bookings.csv)', csvValid, 'CSV file stream returned');

    // Export Executive HTML Summary
    const htmlRes = await request(`${PYTHON_URL}/api/reports/summary.html`);
    const htmlValid = htmlRes.status === 200 && typeof htmlRes.data === 'string' && htmlRes.data.includes('AgriConnect');
    checkOption('Python Analytics', 'Export Executive Printable HTML Summary', htmlValid, 'HTML report stream returned');
  }

  // ============================================================================
  // FINAL COMPREHENSIVE SUMMARY
  // ============================================================================
  console.log('\n================================================================================');
  console.log(` Exhaustive Options Verification Summary:`);
  console.log(`   Total Feature & Option Assertions Tested:  ${totalOptionsTested}`);
  console.log(`   \x1b[32mPassed Options:\x1b[0m                            ${passedOptions}`);
  console.log(`   \x1b[31mFailed Options:\x1b[0m                            ${failedOptions}`);
  console.log('================================================================================');

  if (failedOptions === 0) {
    console.log('\x1b[32m✔ 100% OF ALL TESTED OPTIONS, BUTTONS, APIS AND WORKFLOWS ARE WORKING PERFECTLY!\x1b[0m\n');
    process.exit(0);
  } else {
    console.error(`\x1b[31m✖ ${failedOptions} option(s) failed during audit:\x1b[0m`);
    failures.forEach(f => console.error(`   - ${f}`));
    process.exit(1);
  }
}

runExhaustiveAudit().catch(err => {
  console.error('Fatal audit error:', err);
  process.exit(1);
});
