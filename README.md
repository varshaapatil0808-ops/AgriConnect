# AgriConnect – Smart Agricultural Spraying Equipment Booking and Rental Platform

[![Student Credit](https://img.shields.io/badge/Developed%20by-Varsha%20Patil-emerald.svg)](#)
[![Zero Installation](https://img.shields.io/badge/Installation-Zero%20Install%20(Portable)-blue.svg)](#)
[![Architecture](https://img.shields.io/badge/Architecture-Polyglot%20Microservices-purple.svg)](#)

> **Taglines:**  
> 🌱 *"Connect • Book • Grow"*  
> 🚜 *"Digital Solution for Smart Farming"*  
> 🌾 *"AgriConnect – Let's Grow Together...!"*

---

### 🎓 Project Metadata
- **Project Title:** AgriConnect – Smart Agricultural Spraying Equipment Booking and Rental Platform
- **Developer:** **Varsha Patil**
- **Operating Environment:** Windows 10 / 11 (Zero Admin, Portable Execution)

---

## 🌾 Problem Statement & Objectives

### The Problem
Small, marginal, and medium-scale farmers across Karnataka and India struggle to access modern mechanized agricultural spraying equipment (such as agricultural drones, motorized knapsack sprayers, and tractor-mounted boom sprayers) at critical crop disease stages. High machinery capital costs, fragmented equipment ownership, lack of pricing transparency, and middleman exploitation frequently lead to delayed pesticide application, crop loss, and inflated operational expenses.

### Core Objectives
1. **Easy & Rapid Booking:** Allow farmers to book certified spraying machinery within minutes via mobile or desktop.
2. **Hyper-Local Connection:** Connect farmers with verified local machinery owners and certified drone pilots within a 30 km radius.
3. **Transparent Dynamic Pricing:** Automated quote calculations factoring in acreage, crop height, season, fuel, and transport surcharges.
4. **Group Contiguous Pooling:** Enable neighboring smallholder farmers to pool contiguous land parcels to qualify for bulk spraying discounts of up to 15%.
5. **Bilingual Accessibility:** Native real-time support in both **Kannada (ಕನ್ನಡ)** and **English** with offline-capable typography.

---

## 🚜 Exclusively Supported Machinery (Strictly 3 Types)

AgriConnect is specifically engineered and optimized for agricultural spraying workflows, focusing strictly on:
1. **Agricultural Drone (UAV):** High-precision aerial crop spraying, foliar fertilizer application, ultra-low-volume insecticide dispensation, and canopy monitoring. (10L–30L payload, 3–6 acres/hour).
2. **Power Knapsack Sprayer:** Motorized 2-stroke/4-stroke backpack sprayers tailored for horticultural plots, paddy nurseries, vegetable gardens, and small/medium fields. (16L–25L capacity).
3. **Tractor-Mounted Sprayer:** High-capacity PTO-driven hydraulic boom and orchard sprayers for expansive monoculture cash crops, sugarcane, cotton, and broad-acre farms. (400L–600L tank).

---

## 🏛️ Polyglot Architecture & Microservices

AgriConnect employs a high-performance polyglot microservice architecture where each language handles the domain it is best suited for:

```
                                    +---------------------------------------------------+
                                    |                 Web Client Browser                |
                                    |        (HTML5, Tailwind CSS, Leaflet, Chart.js)   |
                                    +-------------------------+-------------------------+
                                                              | HTTP / REST / SSE
                                                              v
+-----------------------------------------------------------------------------------------------------------------------+
|  Node.js LTS 22 Express Gateway (Port 3000)                                                                            |
|  - Static Web Server & REST API Gateway                                                                               |
|  - JWT Authentication (httpOnly Cookies) & Strict 4-Role RBAC Middleware                                              |
|  - Server-Sent Events (SSE) Live Spray Job Telemetry (/api/bookings/stream/:code)                                      |
|  - Native 'node:sqlite' Database Connector (C++ Addon Free)                                                            |
+-------------------+-----------------------------------+---------------------------------------+-----------------------+
                    |                                   |                                       |
                    v (HTTP Proxy)                      v (HTTP Proxy)                          v (Direct SQL Connection)
+---------------------------------------+   +---------------------------------------+   +---------------------------------------+
|  Python Analytics Service (Port 5001) |   |  Kotlin Pricing Engine (Port 5002)    |   |  Shared SQLite Database Engine        |
|  - Standalone Embeddable Python 3.11  |   |  - OpenJDK 21 + Kotlin 2.0 CLI        |   |  - Path: /database/agriconnect.db      |
|  - Zero Pip Dependencies (Pure Stdlib)|   |  - Built-in com.sun.net.httpserver    |   |  - WAL (Write-Ahead Logging) Mode     |
|  - Linear Regression Forecasting      |   |  - Dynamic Cost Matrix & Surcharges   |   |  - 30+ Normalized Tables & 3 Views    |
|  - 3-Month Moving Average Demand      |   |  - Haversine Distance Scorer          |   |  - Foreign Key Constraints ON         |
|  - CSV & Printable HTML Reports       |   |  - Contiguous Group Pooling Engine    |   |  - Multi-Service Concurrency Safe     |
+---------------------------------------+   +---------------------------------------+   +---------------------------------------+
```

### Port Allocations
- **Port 3000:** Node.js Web Application & API Gateway
- **Port 5001:** Python Analytics & Forecasting Engine
- **Port 5002:** Kotlin Dynamic Pricing & Recommendation Engine

---

## 🛡️ Six-Role Independent Portals & Demo Accounts

AgriConnect features a dedicated Multi-Role Portal at `/portal` with isolated workspaces and strict server-side role-based access control (RBAC):

| Role | Portal URL | Seeded Demo Username | Seeded Demo Password | Key Responsibilities |
|---|---|---|---|---|
| **Root Administrator** | `/portal/admin` | `admin` | `Admin@123` | System telemetry, user governance, equipment approvals, dispute arbitration, payout clearance, DB backups. |
| **Farmer** | `/portal/farmer` | `farmer1` | `Farmer@123` | Equipment discovery, group booking pooling, instant quotes, live telemetry tracking, invoices & reviews. |
| **Equipment Owner** | `/portal/owner` | `owner1` | `Owner@123` | Machinery fleet CRUD, calendar slot availability, job dispatch, earnings ledger, bank payout requests. |
| **Certified Operator** | `/portal/operator` | `operator1` | `Operator@123` | Field missions navigation, job execution logging, chemical dosage tracking, farmer signature sign-off. |
| **Agri-Input Dealer** | `/portal/dealer` | `dealer1` | `Dealer@123` | Krishi Kendra inventory management, CIBRC spray chemicals & nozzles supply, incoming farmer orders dispatch. |
| **Extension Officer & Inspector** | `/portal/officer` | `officer1` | `Officer@123` | Spray droplet density audits, DGCA drone compliance checks, field quality certificates, SMAM subsidy verification. |

---

## 🚀 How to Run (Zero PC Installation)

No global installations, no Node.js installer, no Python installer, no JDK installation, no PATH changes, and no administrator rights are required. Everything is pre-configured and runs from portable runtimes.

### 1. Launch the Application
Double-click `start.bat` in the project root folder (or run it from PowerShell/CMD):
```cmd
start.bat
```
`start.bat` automatically:
1. Validates portable runtimes (`Node.js`, `Python`, `OpenJDK JRE 21`, `Kotlinc`, `Tailwind standalone CLI`, `sqlite-jdbc.jar`).
2. Checks and seeds `database/agriconnect.db` if not already present.
3. Builds Tailwind CSS if needed.
4. Compiles the Kotlin Pricing Engine into `PricingEngine.jar` if needed.
5. Launches all 3 services concurrently, redirecting logs to `/logs/`.
6. Waits for `/health` checks on ports 3000, 5001, and 5002 to pass.
7. Automatically launches your default web browser at `http://localhost:3000`.

### 2. Run the Automated Verification Suite
To verify the entire system, execute:
```cmd
start.bat test
```
Or directly:
```cmd
tests\run_all.bat
```

### 3. Graceful Shutdown
To cleanly terminate all running microservices and release ports 3000, 5001, and 5002:
```cmd
stop.bat
```

---

## 📁 Repository & Directory Layout

```
AgriConnect\
├── database/
│   ├── agriconnect.db        # Single-file SQLite database (WAL mode, Foreign Keys ON)
│   ├── schema.sql            # Normalized 3NF SQL schema (MySQL compatible types)
│   ├── seed.sql              # Exported SQL seed dump (5.88 MB, 3,600 bookings, 676 users, 540 machinery, 428 products)
│   ├── seed_generator.py     # Deterministic seed generator script
│   └── backups/              # Timestamped SQLite snapshots
├── docs/
│   ├── ARCHITECTURE.md       # High-level architecture, DFDs, fallback mechanics
│   ├── ER_DIAGRAM.md         # Complete entity relationship diagrams & data dictionary
│   ├── API_REFERENCE.md      # Comprehensive REST API & SSE specification
│   ├── USER_MANUAL.md        # Step-by-step role operational guides
│   └── VIVA_QA.md            # 25 Viva & architecture Q&As
├── logs/                     # Polyglot service logs (node_3000.log, python_5001.log, etc.)
├── public/
│   ├── css/                  # Compiled app.css & input.css
│   ├── fonts/                # Offline Noto Sans Kannada regular & bold TTFs
│   ├── i18n/                 # en.json and kn.json bilingual dictionaries
│   ├── images/               # Inline vector SVGs (drones, sprayers, tractors, logos)
│   ├── js/                   # Client ES modules (i18n.js, toast.js, carousel.js, common.js)
│   ├── pages/                # 10 Public Web Pages + 6 Role Portal Pages + 404
│   │   ├── portal/           # portal_index.html, farmer.html, owner.html, operator.html, dealer.html, officer.html, admin.html
│   │   └── index.html        # 14-section comprehensive Home Page
│   └── vendor/               # Offline libraries (Chart.js 4.4.7, Leaflet 1.9.4, QRCode.js)
├── runtime/                  # Portable runtimes (Zero PC install)
│   ├── jdk/                  # Temurin OpenJDK JRE 21
│   ├── kotlinc/              # Kotlin 2.0 Command-Line Compiler
│   ├── node/                 # Node.js LTS 22.12.0 x64 Portable
│   ├── python/               # Python 3.11.9 Embeddable x64
│   ├── tailwind/             # Tailwind standalone CLI binary
│   └── sqlite-jdbc.jar       # SQLite JDBC bridge driver for Kotlin
├── server/                   # Node.js Express Gateway
│   ├── app.js                # Express app entry & HTTP listener
│   ├── db.js                 # Native 'node:sqlite' DatabaseSync bridge
│   ├── controllers/          # Business logic controllers
│   ├── middleware/           # JWT auth & RBAC guards
│   ├── routes/               # API routes definition
│   └── services/             # Proxy service with internal fallback logic
├── services/
│   ├── kotlin/               # Kotlin Pricing Engine (PricingEngine.kt & compiled JAR)
│   └── python/               # Python Analytics Service (analytics_server.py)
├── tests/                    # Automated testing suite
│   ├── api.test.js           # Polyglot end-to-end integration tests
│   └── run_all.bat           # Test runner script
├── .env.example              # Example environment configuration
├── package.json              # Node.js package descriptor
├── tailwind.config.js        # Tailwind CSS build configuration
├── start.bat                 # Primary portable platform launcher
└── stop.bat                  # Clean platform shutdown script
```

---

## 📊 Summary of Public Pages & Role Portals

1. **Home Page (`/`):** 14 distinct interactive sections (Hero Carousel, Quick Search, Live Stats, Objectives, 3 Supported Machinery, How It Works, Featured Machinery, ROI Calculator, Tech Stack Architecture Diagram, Testimonials, FAQ Accordion, Government Scheme Tie-ins).
2. **Equipment Catalog (`/equipment`):** 10 working features (Category filtering, sorting, live availability badges, specification modals, instant quote launcher).
3. **Location Search & Map (`/search`):** 10 working features (Interactive Leaflet map, GPS radius slider, Taluk filter, price comparison cards, direct booking link).
4. **Booking Wizard (`/book`):** 10 working features (Multi-step wizard, crop picker, Kotlin dynamic pricing quote, contiguous group pooling, coupon application, UPI QR code generation).
5. **Live Tracking (`/track`):** 10 working features (Real-time SSE event stream, flight radar simulated coordinates, operator contact card, digital sign-off).
6. **Pricing & ROI (`/pricing`):** 10 working features (Interactive cost comparison charts, manual vs drone cost savings calculator, seasonal surge indices).
7. **Equipment Owners (`/owners`):** 10 working features (Directory of verified fleet owners, owner badges, ratings, machinery inventory, direct hire).
8. **Crop & Spray Advisory (`/advisory`):** 10 working features (20+ Karnataka pest/disease library, water-to-chemical dosage calculator, weather wind-speed safety validator).
9. **Support & Knowledge Base (`/support`):** 10 working features (Bilingual FAQ accordion, support ticket creation, interactive agri-assistant chatbot, documentation viewer).
10. **Products & Spray Inputs Catalog (`/products`):** 10 working features (428 CIBRC-approved formulations, ULV drone chemicals, TeeJet nozzles, category filters, local Krishi Kendra dealer pickup modal).
11. **Role Portal Hub (`/portal`):** 6 distinct role dashboards:
    - **Farmer Dashboard (`/portal/farmer`):** Manage machinery bookings, live tracking, invoices, and group pooling.
    - **Owner Dashboard (`/portal/owner`):** Manage machinery fleet, calendar slots, rates, and bank payouts.
    - **Operator Dashboard (`/portal/operator`):** Inspect assigned spray jobs, log GPS coordinates, start/finish photo proofs, and dosages.
    - **Agri-Input Dealer Dashboard (`/portal/dealer`):** Krishi Kendra shop inventory, add products, stock adjustments, incoming farmer orders dispatch.
    - **Extension Officer Dashboard (`/portal/officer`):** Audit field spray droplet density, verify DGCA drone compliance, approve SMAM subsidies.
    - **Administrator Dashboard (`/portal/admin`):** Platform analytics, approve machinery, audit trails, and database backups.

---

## 🔒 Security & Data Integrity

- **Password Hashing:** Passwords hashed using standard `bcrypt` with salt rounds.
- **Authentication:** Stateless JSON Web Tokens (JWT) stored in HTTP-Only, SameSite cookies with bearer token support.
- **Role-Based Access Control (RBAC):** Strict middleware validation on every private API route ensuring absolute tenant isolation.
- **Database Integrity:** Foreign Key constraints enforced on all relations; Write-Ahead Logging (WAL) enabled for non-blocking concurrent reads during Kotlin and Python analytical queries.
- **Zero-Trust Fallback:** Should the Kotlin or Python microservice become temporarily unavailable, the Node.js API Gateway automatically falls back to an internal mathematical engine to ensure 100% platform uptime.

---
Developed with pride by **Varsha Patil**  
AgriConnect &bull; 2026
