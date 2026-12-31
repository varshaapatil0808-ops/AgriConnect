# AgriConnect – User Manual & Operational Handbook

**Developer:** Varsha Patil  
**Project:** AgriConnect – Smart Agricultural Spraying Equipment Booking and Rental Platform  

---

## 1. Introduction & Getting Started

AgriConnect connects farmers with verified spraying machinery owners and certified drone pilots. The platform works on any desktop, laptop, or mobile browser without requiring any installation on your personal computer.

### How to Launch
1. Double-click `start.bat` in the project root directory.
2. The launcher will automatically verify runtimes, check the database, build stylesheets, compile services, and open your browser at:
   `http://localhost:3000`
3. To stop all services cleanly, double-click `stop.bat`.

---

## 2. Public Portal & Machinery Discovery

### 2.1 Language Toggle (English / ಕನ್ನಡ)
- Locate the **Language Toggle** button in the top navbar (`ಕನ್ನಡ` / `English`).
- Clicking the button instantly re-renders all labels, navigation items, buttons, and system messages without page reloads using our offline bilingual dictionary.

### 2.2 Finding Machinery
1. On the **Home Page**, use the **Quick Search** bar to select your equipment type (Agricultural Drone, Power Knapsack Sprayer, or Tractor-Mounted Sprayer), enter your taluk/village, and desired spraying date.
2. Click **Find Equipment** to open the interactive search catalog.
3. On the **Location Search Page (`/search`)**, interact with the live Leaflet map to view machinery located within a 5 km to 50 km radius of your farm.

---

## 3. Farmer Operations Guide

### 3.1 Booking Spraying Machinery
1. Go to the **Booking Wizard (`/book`)** or click **Book Now** from any machinery card.
2. **Step 1 – Field Specifications:** Select crop type (e.g. Paddy, Cotton, Sugarcane), chemical application type (Insecticide, Fungicide, Foliar Fertilizer), and total land acreage.
3. **Step 2 – Dynamic Price Quote:** Click **Calculate Quote**. The system queries the Kotlin Engine (Port 5002) to calculate the exact price including seasonal adjustments, fuel surcharges, and GST.
4. **Step 3 – Group Contiguous Booking:** If pooling land with neighbors, enter your group code to unlock a 12% contiguous discount.
5. **Step 4 – Confirmation & Payment:** Choose your payment method (UPI, Kisan Credit Card, or Cash on Completion). A dynamic UPI QR code is generated for instant scanning.
6. Note down your unique **Booking Code** (e.g., `AGC-2026-N741`).

### 3.2 Real-Time Mission Tracking
1. Open the **Track Booking Page (`/track`)** and input your booking code.
2. Watch the live simulated flight radar telemetry stream via Server-Sent Events (SSE).
3. View the assigned certified operator's contact details, current sprayer speed, battery level, and percentage of acreage covered.
4. Upon job completion, provide a star rating and bilingual feedback comment.

---

## 4. Equipment Owner Operations Guide

### 4.1 Accessing the Owner Portal
1. Navigate to `http://localhost:3000/portal` and select the **Equipment Owner** card (or directly `/portal/owner`).
2. Log in with your credentials (Demo: `owner1` / `Owner@123`).

### 4.2 Fleet Management & Availability
1. Under **My Registered Machinery Fleet**, view all active drones, knapsack sprayers, and tractor sprayers.
2. Click **+ Add Machinery Unit** to register new equipment with model name, tank capacity, fuel type, base rate per acre, and operating radius.
3. Toggle machinery status between **Active** and **Under Maintenance** as needed.

### 4.3 Dispatching Jobs & Payouts
1. Review incoming farmer booking requests in your **Job Dispatch Queue**.
2. Click **Accept & Assign Operator** to dispatch a certified pilot to the field.
3. Monitor your **Net Earnings Ledger**. Once completed jobs are cleared, click **Request Payout** to withdraw funds directly to your verified bank account.

---

## 5. Certified Operator / Pilot Operations Guide

### 5.1 Accessing the Operator Cockpit
1. Navigate to `/portal/operator`.
2. Log in with your credentials (Demo: `operator1` / `Operator@123`).

### 5.2 Field Mission Execution & Logging
1. Review your **Assigned Spray Jobs** for the day with GPS coordinates, farmer phone numbers, and crop details.
2. Click **Navigate to Field** to open Google Maps routing directly to the farm survey number.
3. Once spraying begins, click **Start Mission Telemetry**.
4. When finished, fill out the **Job Completion Proof Log**:
   - Actual acres covered.
   - Litres of chemical and water volume utilized.
   - Flight or run duration in minutes.
   - Verify digital farmer sign-off checkbox.
5. Click **Submit Execution Proof**. The system automatically moves the booking status to `completed` and updates owner earnings.

---

## 6. Platform Administrator Operations Guide

### 6.1 Accessing the Root Admin Cockpit
1. Navigate to `/portal/admin`.
2. Log in with administrative credentials (Demo: `admin` / `Admin@123`).

### 6.2 Key Administrative Functions
1. **Microservices Health Telemetry:** Monitor real-time connectivity to Node.js (3000), Python (5001), Kotlin (5002), and SQLite.
2. **User Governance:** Inspect the directory of 670+ users across all 6 roles; activate or suspend accounts.
3. **Machinery Inspection Queue:** Review newly added equipment units and approve them for the public catalog.
4. **Arbitration & Disputes:** Arbitrate flagged booking tickets and refund farmers or compensate owners.
5. **Payout Settlement:** Inspect pending owner payout requests, verify bank IFSC codes, and click **Disburse** to approve fund transfers.
6. **Policy Configuration:** Adjust default platform commission take-rate (e.g. 10%) and group discount parameters.
7. **Disaster Recovery:** Click **Trigger DB Backup Now** to generate an immediate timestamped SQLite database snapshot in `/database/backups/`.

---

## 7. Agri-Input Dealer / Krishi Kendra Operations Guide

### 7.1 Accessing the Dealer Portal
1. Navigate to `http://localhost:3000/portal` and select the **Agri-Input Dealer** card (or directly `/portal/dealer`).
2. Log in with your credentials (Demo: `dealer1` / `Dealer@123`).

### 7.2 Inventory Management & Farmer Orders
1. Under **Current Agri-Inputs & Spray Inventory**, inspect your shop stock of certified insecticides, fungicides, bio-stimulants, and TeeJet nozzles.
2. Click **+ Add New Product** to list new formulations with active ingredient, brand, pack size, MRP, discounted sale price, and compatible equipment.
3. Under **Incoming Farmer Spray Orders**, view incoming orders for spray kits and nozzle replacements.
4. Click **Dispatch Order** to mark products as handed over or packaged for field delivery.

---

## 8. Agricultural Extension Officer & Quality Inspector Operations Guide

### 8.1 Accessing the Officer Audit Portal
1. Navigate to `/portal/officer`.
2. Log in with official credentials (Demo: `officer1` / `Officer@123`).

### 8.2 Field Spray Audits & Subsidy Approvals
1. **Field Spray Quality Audit:** Conduct droplet density checks ($N/\text{cm}^2$), verify spray drift compliance, and record water-sensitive paper tests.
2. Click **Issue Inspection Certificate** to submit an official audit record.
3. **Government Subsidy Verification:** Under **Farmer Mechanization Subsidy Queue**, review farmer applications for SMAM / Raitha Siri financial assistance (40% - 50% subsidy).
4. Inspect the associated booking code and machine verification, then click **Approve Subsidy** to sanction the DBT release.
