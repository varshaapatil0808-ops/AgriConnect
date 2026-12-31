# AgriConnect – 25 Comprehensive Viva Examination Q&A

**Developer:** Varsha Patil  
**Project Title:** AgriConnect – Smart Agricultural Spraying Equipment Booking and Rental Platform  

---

### Q1. What is the core real-world agricultural problem that AgriConnect solves?
**Answer:**  
In Indian agriculture, timely crop protection is critical. Small and marginal farmers suffer significant yield losses because they lack timely access to mechanized spraying machinery (agricultural drones, motorized knapsack sprayers, tractor boom sprayers) during pest outbreaks. Machinery purchase is cost-prohibitive for smallholders. AgriConnect bridges this gap by acting as a digital peer-to-peer equipment rental and certified operator booking platform, allowing farmers to book machinery on-demand, compare prices, pool contiguous land for group discounts, and track spray missions in real time.

---

### Q2. Why did you choose a Polyglot Architecture (Node.js, Kotlin, Python, SQL) instead of a single framework?
**Answer:**  
Each programming environment has distinct architectural strengths:
- **Node.js (Port 3000):** Event-driven, non-blocking asynchronous I/O makes it ideal for serving static web assets, acting as the centralized API Gateway, managing user authentication/RBAC, and orchestrating Server-Sent Events (SSE) for live drone flight telemetry.
- **Kotlin (Port 5002):** Provides strong type-safety, null-safety, and concise functional syntax for executing complex mathematical pricing models, multi-variable surcharge matrix calculations, and Haversine geospatial proximity matching.
- **Python (Port 5001):** Standard library statistical capabilities (`statistics`, `math`, `sqlite3`, `csv`) allow deterministic execution of OLS linear regression demand forecasting and automated analytical report generation with zero external package bloat.
- **SQL (SQLite 3.45 in WAL Mode):** Provides a single-file, zero-maintenance, ACID-compliant relational data store accessed concurrently by all three microservices.

---

### Q3. How is the "Zero Installation on the User's PC" hard constraint achieved?
**Answer:**  
The entire platform is self-contained within the project folder:
1. **Node.js:** Bundled as an LTS 22 portable Windows x64 binary in `runtime/node/node.exe`.
2. **Python:** Bundled as an embeddable package in `runtime/python/python.exe`.
3. **Java & Kotlin:** Bundled as Temurin OpenJDK 21 in `runtime/jdk/` and kotlinc in `runtime/kotlinc/`.
4. **Tailwind CSS:** Compiled via the standalone `tailwindcss.exe` binary without requiring an npm build chain on the host machine.
5. **Database:** SQLite is serverless and operates from `database/agriconnect.db`.
The double-clickable `start.bat` manages runtime paths dynamically via local environment variables without modifying the host PC's registry or global `PATH`.

---

### Q4. What happens if the Kotlin (Port 5002) or Python (Port 5001) microservice crashes or is offline?
**Answer:**  
The Node.js Gateway implements a **Graceful Degradation / Circuit Breaker Fallback Architecture** in `server/services/proxyService.js`:
- If Kotlin (Port 5002) is unreachable when a farmer requests a quote, Node.js catches the connection error, executes an internal JavaScript fallback pricing calculation that mirrors the Kotlin mathematical formula, tags the response with `"source": "fallback_internal"`, and returns the quote seamlessly.
- If Python (Port 5001) is offline, Node.js directly executes raw SQL aggregate queries against SQLite to compute dashboard KPIs and revenue charts.
This ensures zero downtime for end users.

---

### Q5. Explain the mathematical formula used in the Kotlin Dynamic Pricing Engine.
**Answer:**  
The pricing engine computes the final cost via:

$$\text{Total} = \big[ (\text{Base Rate} \times \text{Acres} \times \text{Crop Multiplier} \times \text{Season Multiplier}) + \text{Distance Surcharge} \big] \times \text{Demand Multiplier} \times (1 - \text{Discount}) \times 1.18$$

Where:
- **Base Rate:** Equipment owner's base rate per acre.
- **Crop Multiplier:** Reflects canopy density (Sugarcane: 1.15, Cotton: 1.10, Paddy: 1.00, Ragi: 0.95).
- **Season Multiplier:** Peak Kharif season = 1.12, Rabi = 1.05, Summer = 0.90.
- **Distance Surcharge:** Calculated using the Haversine formula; distance $> 5\text{ km}$ incurs ₹25/km.
- **Demand Multiplier:** Morning prime slot factor (1.08).
- **Discount:** 12% for group bookings $\ge 15$ acres.
- **GST:** 18% statutory tax (9% CGST + 9% SGST).

---

### Q6. How does the Smart Equipment Recommendation algorithm rank search results?
**Answer:**  
In Kotlin (`PricingEngine.kt`), available equipment is scored using a normalized multi-criteria weighting algorithm:

$$\text{Score} = (0.35 \times \text{NormDist}) + (0.25 \times \text{NormPrice}) + (0.25 \times \text{NormRating}) + (0.15 \times \text{NormAvail})$$

- Distance is calculated using the spherical Haversine formula from the farmer's GPS coordinates to the machinery base.
- Shorter distance and lower price yield higher scores, while higher ratings and slot availability increase the final score. Equipment is then returned sorted in descending score order.

---

### Q7. How does Python implement demand forecasting without external libraries like scikit-learn or pandas?
**Answer:**  
Python (`analytics_server.py`) uses pure standard library mathematics to compute:
1. **Ordinary Least Squares (OLS) Linear Regression:**
   Computes slope $m$ and intercept $c$ from historical monthly booking data:
   $$m = \frac{N \sum(xy) - \sum x \sum y}{N \sum(x^2) - (\sum x)^2}, \quad c = \frac{\sum y - m \sum x}{N}$$
   Projecting $x$ into future months yields the expected demand.
2. **3-Month Simple Moving Average (SMA):**
   Smooths seasonal noise to establish baseline acreage expectations.

---

### Q8. Why is SQLite capable of handling multiple concurrent microservices in AgriConnect?
**Answer:**  
SQLite is configured in **Write-Ahead Logging (WAL) Mode** (`PRAGMA journal_mode = WAL;`).
In traditional rollback journal mode, writes lock the entire database against readers. In WAL mode:
- Readers do not block writers, and writers do not block readers.
- Kotlin (5002), Python (5001), and Node.js (3000) can read from the shared database simultaneously without concurrency conflicts.
- A busy timeout (`PRAGMA busy_timeout = 5000;`) allows writes to queue gracefully for up to 5 seconds during burst transactions.

---

### Q9. What are the strictly supported equipment types and why are only three allowed?
**Answer:**  
The project specifications mandate strictly three specialized spraying equipment types:
1. **Agricultural Drone (UAV):** For high-speed aerial pesticide/fertilizer spraying and crop canopy monitoring.
2. **Power Knapsack Sprayer:** Motorized backpack sprayers for small and medium vegetable/paddy plots.
3. **Tractor-Mounted Sprayer:** High-volume PTO-driven boom sprayers for large monoculture farms.
Restricting the platform to these three ensures tailored field parameters (acres/hour, tank capacity, chemical drift safety) rather than generic, unfocused machinery listings.

---

### Q10. How is Role-Based Access Control (RBAC) enforced across the 4 user roles?
**Answer:**  
AgriConnect enforces server-side RBAC in `server/middleware/auth.js`:
- Each authenticated user is issued a signed JSON Web Token (JWT) containing their `role` (`farmer`, `owner`, `operator`, `admin`).
- Route handlers are protected by `requireRole(role)` guards.
- Even if a farmer manually accesses `/api/dashboard/admin` or `/api/dashboard/owner`, the middleware intercepts the request, verifies the decoded JWT claims, and returns an HTTP 403 Forbidden response.

---

### Q11. Explain how Server-Sent Events (SSE) work in the live tracking module.
**Answer:**  
In `server/controllers/bookingController.js` (`streamBookingTelemetry`), an HTTP connection is established with header `Content-Type: text/event-stream` and `Cache-Control: no-cache`.
- The server sets up a periodic heartbeat (every 2.5 seconds) pushing real-time JSON packets: simulated flight GPS coordinates, current altitude, spray flow rate (L/min), speed, battery percentage, and completed acreage.
- Unlike WebSockets which require dual-channel protocol upgrades, SSE is lightweight, unidirectional (server-to-client), and operates over standard HTTP/1.1 or HTTP/2.

---

### Q12. How does the contiguous Group Booking feature work?
**Answer:**  
Smallholder farmers frequently own small land parcels (1–2 acres) which machinery owners are reluctant to visit due to setup overhead.
AgriConnect allows a lead farmer to initiate a **Group Booking** with a target acreage (e.g. 15 acres). Neighboring farmers join using a unique 6-character group code. Once confirmed acreage reaches the threshold:
- A 12% group discount is applied to all members.
- The Kotlin engine automatically splits the total cost proportionally based on each farmer's acreage share.

---

### Q13. How does the application support bilingual Kannada and English without external translation APIs?
**Answer:**  
AgriConnect vendors a reactive i18n JSON dictionary system (`public/i18n/en.json` and `public/i18n/kn.json`):
- All UI text elements carry data attributes (e.g., `data-i18n="hero_title"`).
- When the user toggles the language button, `public/js/i18n.js` swaps the DOM text dynamically and saves the preference to `localStorage`.
- High-quality Google Noto Sans Kannada regular and bold TrueType fonts are vendored locally in `public/fonts/` so Kannada script renders crisply offline.

---

### Q14. What security measures are implemented to protect user authentication?
**Answer:**  
1. **Password Hashing:** Passwords are hashed with `bcryptjs` using a cost factor of 10 rounds with per-user salt.
2. **Stateless Session:** Signed JWT tokens stored in `httpOnly`, `SameSite=Lax` cookies, preventing client-side script access and mitigating XSS token theft.
3. **Brute-Force Protection:** User accounts are locked after 5 consecutive failed login attempts.
4. **Helmet & Compression:** Node.js Express applies HTTP security headers via `helmet` and compresses payloads via Gzip.

---

### Q15. Explain the database schema normalization level in AgriConnect.
**Answer:**  
The database schema (`database/schema.sql`) is normalized to **Third Normal Form (3NF)**:
- **1NF:** All attributes contain atomic values; no repeating columns.
- **2NF:** All non-key attributes are fully functionally dependent on the primary key (composite key relationships in group bookings and availability slots are decoupled).
- **3NF:** No transitive functional dependencies exist (e.g., equipment types, roles, and invoice totals reference separate master tables).

---

### Q16. How does the Owner Payout and Platform Commission workflow operate?
**Answer:**  
- When a farmer books a service, a 10% platform commission is calculated and retained by AgriConnect.
- The remaining 90% is credited to the machinery owner's ledger in database view `v_owner_earnings`.
- Once the spray mission is marked `completed` by the operator, the owner can request a bank payout.
- The Admin reviews pending payout requests, verifies IFSC details, and authorizes the disbursement, updating the status in table `payouts`.

---

### Q17. How does the platform handle port conflicts on the host computer?
**Answer:**  
In `start.bat`, PowerShell inspects active TCP listeners on ports 3000, 5001, and 5002. Any stale instances from previous runs are cleanly terminated before launching fresh services. Furthermore, in `server/app.js`, Node.js catches `EADDRINUSE` errors and automatically increments the port to prevent application crashes.

---

### Q18. How does the Operator record field execution proof?
**Answer:**  
The certified operator logs in at `/portal/operator`. Upon arriving at the field and completing the job:
- The operator records actual acreage sprayed, litres of chemical applied, water dilution volume, and flight/run duration in minutes.
- The operator obtains digital acknowledgment from the farmer.
- Submitting the log invokes `/api/dashboard/operator/complete-job`, creating an immutable row in table `job_logs` and triggering status updates across bookings and invoices.

---

### Q19. What is the role of `seed_generator.py`?
**Answer:**  
`database/seed_generator.py` is a deterministic Python script that initializes `agriconnect.db` with a realistic production dataset:
- 471 users (1 Admin, 320 Farmers, 85 Owners, 65 Operators).
- 260 machinery units mapped to Karnataka taluks (Mandya, Hassan, Mysuru, Belagavi, etc.).
- 2,150 historical and active bookings across an 18-month timeline exhibiting realistic seasonal agricultural peaks (Kharif and Rabi).
- 850 bilingual Kannada/English reviews with authentic farmer comments.

---

### Q20. How is Tailwind CSS utilized without Node.js npm packages at runtime?
**Answer:**  
Tailwind CSS is built using the standalone `tailwindcss-windows-x64.exe` binary located in `runtime/tailwind/`. It reads `public/css/input.css` and scans `public/**/*.{html,js}` to compile a minified, production-grade 65 KB stylesheet in `public/css/app.css` containing only the utility classes actually used by the platform.

---

### Q21. What is the Crop Advisory & Weather Safety feature?
**Answer:**  
Located at `/advisory`:
- **Pest Library:** Catalogs 20+ common Karnataka crop pests (Paddy Stem Borer, Cotton Bollworm, Sugarcane Pyrilla) with high-definition illustrations, symptoms, and recommended spray dosages per acre.
- **Spray Calculator:** Computes the exact chemical volume and water dilution ratio required based on the farmer's acreage.
- **Weather Rule Validator:** Checks wind speed and precipitation forecasts; spraying is flagged unsafe if wind exceeds 15 km/h to prevent chemical drift.

---

### Q22. How are invoices generated and verified?
**Answer:**  
When a booking is confirmed, an invoice record is created in table `invoices` with a unique tax invoice number (e.g. `INV-2026-0042`). The invoice includes a complete breakdown of base charges, GST (CGST 9% + SGST 9%), discounts, and an encoded QR verification string containing the invoice payload for instant field verification.

---

### Q23. What audit trails exist in the system?
**Answer:**  
Table `audit_logs` records every critical administrative and transactional event:
- User ID and username.
- Action type (`LOGIN`, `BOOKING_CREATED`, `PAYOUT_APPROVED`, `EQUIPMENT_REGISTERED`, `DB_BACKUP`).
- Target entity type and entity ID.
- IP address and browser User-Agent string.
- Detailed JSON payload.

---

### Q24. How does the platform facilitate automated disaster recovery?
**Answer:**  
The Admin Cockpit (`/portal/admin`) features an **Instant SQLite DB Backup** button. Invoking `POST /api/dashboard/admin/backup-db` uses atomic filesystem copy operations to snapshot `database/agriconnect.db` into `database/backups/agriconnect_backup_<timestamp>.db` without interrupting active transactions.

---

### Q25. Summarize your personal contribution as the student developer.
**Answer:**  
As the sole developer (**Varsha Patil**), I:
1. Formulated the problem statement and defined the 3-equipment agricultural constraint.
2. Architected the polyglot microservice pipeline connecting Node.js, Kotlin, and Python to a unified SQLite database.
3. Authored the 3NF relational SQL schema and deterministic seed generator generating 2,150 realistic bookings.
4. Implemented the Kotlin functional dynamic pricing algorithm and Haversine scoring model.
5. Engineered the Python statistical analytics, OLS regression forecasting, and report generators.
6. Developed 9 public pages, 4 role portals, and the bilingual English/Kannada localization engine.
7. Built the portable runtime harness enabling 100% zero-install execution on Windows.
