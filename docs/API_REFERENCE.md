# AgriConnect – REST API & SSE Endpoints Specification

**Developer:** Varsha Patil  
**Base URL:** `http://localhost:3000/api`  
**Authentication:** Bearer JWT in `Authorization` header OR `agriconnect_token` in `httpOnly` cookie.

---

## 1. Authentication & Identity Endpoints

### 1.1 User Login
- **Endpoint:** `POST /api/auth/login`
- **Access:** Public
- **Request Body:**
```json
{
  "username": "farmer1",
  "password": "Farmer@123"
}
```
- **Response (200 OK):**
```json
{
  "success": true,
  "message": "Authentication successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 2,
    "username": "farmer1",
    "fullName": "Basavaraj Patil",
    "role": "farmer",
    "roleProfileId": 1,
    "preferredLanguage": "en"
  }
}
```

### 1.2 User Registration
- **Endpoint:** `POST /api/auth/register`
- **Access:** Public
- **Request Body:**
```json
{
  "username": "farmer_new",
  "password": "Password@123",
  "fullName": "Ramesh Gowda",
  "phone": "9845012345",
  "role": "farmer",
  "village": "Hirisave",
  "taluk": "Channarayapatna",
  "district": "Hassan",
  "totalAcres": 4.5,
  "primaryCrops": "Paddy, Maize"
}
```

### 1.3 Active Session Check
- **Endpoint:** `GET /api/auth/me`
- **Access:** Authenticated
- **Response:** Returns decoded user profile or 401 if unauthenticated.

### 1.4 Logout
- **Endpoint:** `POST /api/auth/logout`
- **Access:** Authenticated
- **Effect:** Clears `httpOnly` cookie and returns success confirmation.

---

## 2. Equipment Discovery & Catalog Endpoints

### 2.1 Search Equipment
- **Endpoint:** `GET /api/equipment/search`
- **Query Parameters:**
  - `typeId` (optional, integer: 1=Drone, 2=Knapsack, 3=Tractor)
  - `taluk` (optional, string)
  - `district` (optional, string)
  - `sortBy` (optional: `'price_asc'`, `'rating_desc'`, `'distance_asc'`)
  - `maxPrice` (optional, number)
- **Response (200 OK):**
```json
{
  "success": true,
  "count": 25,
  "data": [
    {
      "id": 12,
      "model_name": "DJI Agras T40 Hexacopter",
      "type_id": 1,
      "type_name_en": "Agricultural Drone",
      "type_name_kn": "ಕೃಷಿ ಡ್ರೋನ್",
      "base_rate_per_acre": 450.00,
      "tank_capacity_litres": 40.0,
      "coverage_rate_acres_hr": 5.0,
      "rating": 4.9,
      "taluk": "Mandya",
      "district": "Mandya",
      "owner_name": "Suresh Kumar",
      "owner_phone": "9448123456"
    }
  ]
}
```

### 2.2 Get Machinery Details
- **Endpoint:** `GET /api/equipment/:id`
- **Response:** Full specifications, operating radius, tank capacity, reviews, and upcoming availability slots.

---

## 3. Dynamic Pricing & Booking Endpoints

### 3.1 Calculate Dynamic Price Quote (Proxied to Kotlin Port 5002)
- **Endpoint:** `POST /api/bookings/calculate-quote`
- **Access:** Public / Authenticated
- **Request Body:**
```json
{
  "equipmentId": 1,
  "acres": 5.0,
  "cropType": "Paddy",
  "chemicalType": "Insecticide",
  "distanceKm": 8.5,
  "isGroup": false
}
```
- **Response (200 OK):**
```json
{
  "success": true,
  "source": "kotlin_microservice",
  "quote": {
    "baseRatePerAcre": 450.00,
    "grossAcreageCost": 2250.00,
    "cropMultiplier": 1.00,
    "seasonMultiplier": 1.12,
    "distanceSurcharge": 87.50,
    "demandMultiplier": 1.00,
    "groupDiscountAmount": 0.00,
    "subtotal": 2607.50,
    "gstAmount": 469.35,
    "finalTotal": 3076.85,
    "estimatedDurationHours": 1.0
  }
}
```

### 3.2 Create Booking
- **Endpoint:** `POST /api/bookings/create`
- **Access:** Authenticated (Farmer)
- **Request Body:**
```json
{
  "equipmentId": 1,
  "serviceDate": "2026-11-28",
  "timeSlot": "morning",
  "acres": 5.0,
  "cropType": "Paddy",
  "chemicalType": "Insecticide",
  "chemicalName": "Chlorpyrifos 20% EC",
  "fieldAddress": "Survey #42, Belagola Village, Srirangapatna",
  "latitude": 12.4201,
  "longitude": 76.6850,
  "paymentMethod": "upi"
}
```
- **Response (201 Created):**
```json
{
  "success": true,
  "message": "Booking confirmed successfully!",
  "bookingCode": "AGC-2026-N741",
  "bookingId": 2151,
  "totalAmount": 3076.85
}
```

### 3.3 Server-Sent Events (SSE) Live Telemetry Stream
- **Endpoint:** `GET /api/bookings/stream/:bookingCode`
- **Format:** `text/event-stream`
- **Payload Event:**
```json
{
  "bookingCode": "AGC-2026-N741",
  "status": "spraying",
  "simulatedLat": 12.4205,
  "simulatedLng": 76.6854,
  "sprayProgressPercent": 65,
  "acresCompleted": 3.25,
  "pilotName": "Praveen Nayak",
  "batteryOrFuelLevel": 78,
  "timestamp": "2026-11-23T12:45:00Z"
}
```

---

## 4. Multi-Role Dashboard Endpoints

### 4.1 Farmer Dashboard (`GET /api/dashboard/farmer`)
- **Access:** Role `farmer`
- **Returns:** Active bookings, historical invoices, group pooling status, and total acreage sprayed.

### 4.2 Owner Dashboard (`GET /api/dashboard/owner`)
- **Access:** Role `owner`
- **Returns:** Registered fleet units, pending dispatches, revenue summary, net payout ledger.

### 4.3 Operator Dashboard (`GET /api/dashboard/operator`)
- **Access:** Role `operator`
- **Returns:** Assigned daily missions, field coordinates, customer contacts, job completion forms.

### 4.4 Admin Dashboard (`GET /api/dashboard/admin`)
- **Access:** Role `admin`
- **Returns:** Polyglot microservices health status, platform KPIs, user directory, machinery approvals queue, audit trail.

### 4.5 Dealer Dashboard (`GET /api/dashboard/dealer` & `POST /api/dashboard/dealer/products`)
- **Access:** Role `dealer`
- **Returns:** Krishi Kendra shop inventory, sales KPIs, add product modal, incoming farmer spray kit order fulfillments.

### 4.6 Extension Officer Dashboard (`GET /api/dashboard/officer` & `POST /api/dashboard/officer/inspections`)
- **Access:** Role `officer`
- **Returns:** Field spray quality inspection certificates, DGCA drone compliance checks, and SMAM farmer subsidy verification queue.

### 4.7 Products & Inputs Catalog (`GET /api/products`)
- **Access:** Public
- **Query Parameters:** `category`, `search`, `limit`, `page`
- **Returns:** Paginated certified agrochemicals, ULV drone formulations, TeeJet nozzles, and pricing.

---

## 5. Analytics & Report Endpoints (Python Port 5001)

### 5.1 Export Bookings CSV
- **Endpoint:** `GET /api/reports/bookings-csv`
- **Access:** Public / Admin
- **Content-Type:** `text/csv`
- **Returns:** Full CSV dump of platform bookings.

### 5.2 Printable Executive Summary
- **Endpoint:** `GET /api/reports/summary-html`
- **Access:** Public / Admin
- **Content-Type:** `text/html`
- **Returns:** Formatted executive HTML printable report.
