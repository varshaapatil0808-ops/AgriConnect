# AgriConnect – Polyglot System Architecture & Engineering Design

**Developer:** Varsha Patil  
**Project Title:** AgriConnect – Smart Agricultural Spraying Equipment Booking and Rental Platform  

---

## 1. Architectural Philosophy & Language Specialization

AgriConnect is designed as a polyglot microservice platform. Rather than forcing a single language to handle fundamentally different computing domains, the system assigns distinct architectural responsibilities to three execution environments sharing a common high-concurrency database:

```
+--------------------------------------------------------------------------------------------------+
|                                    Client Browser Layer                                          |
|                HTML5 / Tailwind CSS / Vanilla ES Modules / Leaflet / Chart.js                   |
+-------------------------------------------------+------------------------------------------------+
                                                  |
                                                  | HTTP / JSON REST / SSE Live Feeds
                                                  v
+--------------------------------------------------------------------------------------------------+
|  Tier 1: Node.js LTS 22 Express Gateway (Port 3000)                                              |
|  - Serves static assets, SPA components, and templates                                           |
|  - Authentication (JWT in httpOnly cookies, Bcrypt password verification)                        |
|  - Strict 6-Role Server-Side RBAC (Farmer, Owner, Operator, Dealer, Officer, Admin)              |
|  - Server-Sent Events (SSE) live telemetry pipeline                                              |
|  - API Gateway: Proxies requests to Kotlin & Python with graceful local fallback                |
|  - Native node:sqlite connector (zero native compilation required)                               |
+---------------------+-----------------------------------+----------------------------------------+
                      |                                   |
       HTTP REST      |                    HTTP REST      |
       (Port 5001)    v                    (Port 5002)    v
+---------------------------------------+   +---------------------------------------+
|  Tier 2: Python 3.11 Analytics        |   |  Tier 3: Kotlin 2.0 Pricing Engine    |
|  - Embeddable Python 3.11 (Portable)  |   |  - OpenJDK 21 + Kotlin CLI            |
|  - Pure Standard Library (Zero Pip)   |   |  - Built-in com.sun.net.httpserver    |
|  - OLS Linear Regression Forecasting  |   |  - Dynamic Cost Formula Engine        |
|  - 3-Month Moving Average Demand      |   |  - Haversine Geospatial Matcher       |
|  - CSV & Printable HTML Reports       |   |  - Group Pooling Cost Splitter        |
|  - Autonomous Data Quality Verifier   |   |  - Slot Conflict & Concurrency Guard  |
+---------------------+-----------------+   +-------------------+-------------------+
                      |                                         |
                      +--------------------+--------------------+
                                           |
                                           v Direct SQL Access
+--------------------------------------------------------------------------------------------------+
|  Tier 4: Shared SQLite Database Engine (/database/agriconnect.db)                                |
|  - Write-Ahead Logging (WAL) Mode for non-blocking concurrent reads and fast writes              |
|  - PRAGMA foreign_keys = ON & Normalized 3NF Schema                                             |
|  - High-performance indexes & denormalized analytical views                                     |
+--------------------------------------------------------------------------------------------------+
```

### Why These Languages?
1. **Node.js (v22.12.0 LTS):** Ideal for non-blocking I/O, serving concurrent HTTP requests, handling real-time Server-Sent Events (SSE) for drone mission tracking, and acting as an ultra-fast API gateway. Node 22's native `node:sqlite` provides zero-install, zero-compilation SQLite integration.
2. **Kotlin (v2.0.21 on OpenJDK 21):** Kotlin provides expressive, type-safe functional programming ideal for complex pricing algorithms, multi-variable surcharge matrix calculation, and Haversine distance computations without runtime null-pointer exceptions. Using JDK's built-in `com.sun.net.httpserver` enables an ultra-lightweight microservice with zero heavyweight framework bloat.
3. **Python (v3.11.9 Embeddable):** Universally acknowledged for statistical analytics. Implemented using standard library modules (`sqlite3`, `http.server`, `json`, `csv`, `math`, `statistics`) to ensure zero pip dependency and 100% offline portability.

---

## 2. Dynamic Pricing & Recommendation Engine (Kotlin 5002)

### 2.1 The Dynamic Pricing Formula
The final quote presented to farmers is calculated deterministically via the following algorithm:

$$\text{Final Total} = \big[ (\text{Base Rate} \times \text{Acres} \times \text{Crop Factor} \times \text{Season Factor}) + \text{Distance Surcharge} \big] \times \text{Demand Multiplier} \times (1 - \text{Discount}) \times (1 + \text{GST})$$

Where:
- **Base Rate:** Minimum operational cost per acre defined by machinery owner.
- **Crop Factor:** Multiplier based on crop canopy density (e.g., Sugarcane = 1.15, Cotton = 1.10, Paddy = 1.00, Ragi = 0.95).
- **Season Factor:** Kharif (Monsoon peak) = 1.12, Rabi = 1.05, Summer = 0.90.
- **Distance Surcharge:** $\max(0, \text{Distance} - 5) \times ₹25/\text{km}$.
- **Demand Multiplier:** Peak slot surge (e.g. morning slots during sowing window = 1.08).
- **Group Discount:** 12% automatic deduction for pooled acreage $\ge 15$ acres.
- **GST Rate:** Statutory 18% Agricultural Machinery Rental Tax (CGST 9% + SGST 9%).

### 2.2 Smart Equipment Recommendation (Haversine Scoring)
Kotlin ranks available machinery based on a normalized composite score:

$$\text{Score} = (w_1 \times \text{Distance Score}) + (w_2 \times \text{Price Score}) + (w_3 \times \text{Rating Score}) + (w_4 \times \text{Availability Score})$$

Where weights are calibrated to $w_1 = 0.35$, $w_2 = 0.25$, $w_3 = 0.25$, $w_4 = 0.15$.

---

## 3. Data Flow Diagrams (DFD)

### DFD Level 0: Context Diagram

```mermaid
flowchart TD
    Farmer[Farmer Client] -->|Booking Request & Location| AgriConnect[AgriConnect Platform]
    Owner[Machinery Owner] -->|Fleet Rates & Availability| AgriConnect
    Operator[Certified Operator] -->|Field Execution Logs| AgriConnect
    Dealer[Agri-Input Dealer] -->|CIBRC Stock & Pricing| AgriConnect
    Officer[Extension Officer] -->|Inspections & Subsidy Audits| AgriConnect
    Admin[Platform Admin] -->|Approvals & Governance| AgriConnect

    AgriConnect -->|Instant Quotes & Live Tracking| Farmer
    AgriConnect -->|Job Dispatches & Payouts| Owner
    AgriConnect -->|Daily Spray Routes| Operator
    AgriConnect -->|Product Orders Dispatch| Dealer
    AgriConnect -->|Audit Queue & Compliance Alerts| Officer
    AgriConnect -->|System Telemetry & Audit Logs| Admin
```

### DFD Level 1: Subsystem Interaction

```mermaid
flowchart LR
    Client[Web Client Browser] -->|REST Calls| Gateway[Node.js Express Gateway 3000]
    Gateway -->|Auth / Session Verification| AuthModule[JWT & RBAC Middleware]
    Gateway -->|Price & Match Calculation| KotlinService[Kotlin Engine 5002]
    Gateway -->|Statistical Trends & Forecast| PythonService[Python Analytics 5001]
    
    Gateway -->|CRUD Operations| DB[(SQLite 3.45 Database)]
    KotlinService -->|Check Slot Collisions| DB
    PythonService -->|Aggregate Revenue & Acres| DB
```

---

## 4. Fault Tolerance & Graceful Fallback Architecture

To guarantee 100% operational availability during university project evaluations, the Node.js API Gateway (`server/services/proxyService.js`) implements a circuit-breaker fallback pattern:

1. **Pricing Fallback:** If the Kotlin service is unreachable or restarting, Node.js automatically detects the socket failure, falls back to an internal JavaScript mathematical calculation replicating the Kotlin pricing matrix, marks the response metadata as `source: "fallback_internal"`, and returns the quote to the farmer seamlessly.
2. **Analytics Fallback:** If the Python service is unavailable, Node.js directly executes fallback SQL aggregation queries against SQLite to compute KPIs and monthly trends.
3. **Database Concurrency:** SQLite is configured in **Write-Ahead Logging (WAL)** mode with a busy timeout of 5,000ms. This allows infinite concurrent readers (Node.js, Kotlin, Python) while serialization of writes occurs cleanly without locking exceptions.

---

## 5. Security & RBAC Enforcement

- **Stateless Tokens:** JWT tokens are issued with a 7-day expiry and stored in `httpOnly`, `SameSite=Lax` cookies, shielding against Cross-Site Scripting (XSS).
- **Tenant Isolation:** Every request to `/portal/farmer`, `/portal/owner`, `/portal/operator`, `/portal/dealer`, `/portal/officer`, or `/portal/admin` passes through `requireRole(role)` middleware that extracts the decoded JWT claims and validates permissions server-side.
- **Account Lockout:** 5 consecutive failed login attempts automatically lock the user account, preventing brute-force password guessing.
- **Audit Logging:** Every critical administrative action (dispute resolution, payout approval, database backup) creates an immutable record in `audit_logs` storing the IP address and user identity.
