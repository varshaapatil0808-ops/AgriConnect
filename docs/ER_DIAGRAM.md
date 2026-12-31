# AgriConnect – Database Entity Relationship & Schema Documentation

**Developed by:** Varsha Patil  
**Database Engine:** SQLite 3.45+ (WAL Mode, Foreign Keys Enforced) / MySQL 8.0 Compatible  
**Database File:** `/database/agriconnect.db`  

---

## 1. High-Level Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ FARMERS : "extends"
    USERS ||--o{ OWNERS : "extends"
    USERS ||--o{ OPERATORS : "extends"
    USERS ||--o{ DEALERS : "extends"
    USERS ||--o{ OFFICERS : "extends"
    ROLES ||--o{ USERS : "has"
    
    OWNERS ||--o{ EQUIPMENT : "owns"
    EQUIPMENT_TYPES ||--o{ EQUIPMENT : "classifies"
    EQUIPMENT ||--o{ AVAILABILITY_SLOTS : "schedules"
    EQUIPMENT ||--o{ EQUIPMENT_IMAGES : "has"
    
    DEALERS ||--o{ PRODUCTS : "stocks"
    FARMERS ||--o{ PRODUCT_ORDERS : "orders"
    PRODUCT_ORDERS ||--o{ PRODUCT_ORDER_ITEMS : "contains"
    PRODUCTS ||--o{ PRODUCT_ORDER_ITEMS : "item_in"
    
    FARMERS ||--o{ BOOKINGS : "places"
    EQUIPMENT ||--o{ BOOKINGS : "assigned_to"
    OPERATORS ||--o{ BOOKINGS : "executes"
    GROUP_BOOKINGS ||--o{ BOOKINGS : "pools"
    FARMERS ||--o{ GROUP_MEMBERS : "participates_in"
    GROUP_BOOKINGS ||--o{ GROUP_MEMBERS : "contains"
    
    BOOKINGS ||--|| JOB_LOGS : "records"
    BOOKINGS ||--o{ PAYMENTS : "generates"
    BOOKINGS ||--|| INVOICES : "issues"
    BOOKINGS ||--o{ BOOKING_STATUS_HISTORY : "tracks"
    BOOKINGS ||--o| REVIEWS : "receives"
    BOOKINGS ||--o{ FIELD_INSPECTIONS : "audited_by"
    OFFICERS ||--o{ FIELD_INSPECTIONS : "conducts"
    FARMERS ||--o{ SUBSIDY_APPLICATIONS : "applies_for"
    OFFICERS ||--o{ SUBSIDY_APPLICATIONS : "verifies"
    
    OWNERS ||--o{ PAYOUTS : "receives"
    OWNERS ||--o{ OWNER_SUBSCRIPTIONS : "subscribes"
    USERS ||--o{ AUDIT_LOGS : "generates"
    USERS ||--o{ NOTIFICATIONS : "receives"
```

---

## 2. Comprehensive Data Dictionary & Table Schemas

### 2.1 Core Identity & RBAC Tables

#### `roles`
Stores access control privileges across the four distinct user roles.
- `id` (INTEGER, PK, Auto-increment)
- `name` (VARCHAR(50), UNIQUE, NOT NULL): `'admin'`, `'farmer'`, `'owner'`, `'operator'`
- `description` (TEXT)
- `created_at` (TIMESTAMP)

#### `users`
Base identity table for all platform actors.
- `id` (INTEGER, PK, Auto-increment)
- `role_id` (INTEGER, FK -> `roles.id`)
- `username` (VARCHAR(50), UNIQUE, NOT NULL)
- `password_hash` (VARCHAR(255), NOT NULL) - Bcrypt 10-round hash
- `full_name` (VARCHAR(100), NOT NULL)
- `phone` (VARCHAR(20), UNIQUE, NOT NULL)
- `email` (VARCHAR(100), UNIQUE)
- `preferred_language` (VARCHAR(10), DEFAULT 'en') - `'en'` or `'kn'`
- `status` (VARCHAR(20), DEFAULT 'active') - `'active'`, `'suspended'`, `'pending_verification'`
- `failed_login_attempts` (INTEGER, DEFAULT 0) - Lockout after 5 attempts
- `last_login_at` (TIMESTAMP)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

#### `farmers`
Extended profile for farmers booking spraying machinery.
- `id` (INTEGER, PK, Auto-increment)
- `user_id` (INTEGER, UNIQUE, FK -> `users.id`)
- `village` (VARCHAR(100), NOT NULL)
- `taluk` (VARCHAR(100), NOT NULL)
- `district` (VARCHAR(100), NOT NULL)
- `pin_code` (VARCHAR(10))
- `latitude` (DECIMAL(10, 7))
- `longitude` (DECIMAL(10, 7))
- `total_land_acres` (DECIMAL(6, 2), DEFAULT 2.0)
- `primary_crops` (TEXT) - Comma-separated (Paddy, Ragi, Maize, Sugarcane, Cotton)
- `created_at` (TIMESTAMP)

#### `owners`
Extended profile for agricultural machinery fleet owners.
- `id` (INTEGER, PK, Auto-increment)
- `user_id` (INTEGER, UNIQUE, FK -> `users.id`)
- `business_name` (VARCHAR(150), NOT NULL)
- `gstin` (VARCHAR(20))
- `pan_number` (VARCHAR(20))
- `bank_account_no` (VARCHAR(50))
- `bank_ifsc` (VARCHAR(20))
- `bank_name` (VARCHAR(100))
- `village` (VARCHAR(100), NOT NULL)
- `taluk` (VARCHAR(100), NOT NULL)
- `district` (VARCHAR(100), NOT NULL)
- `latitude` (DECIMAL(10, 7))
- `longitude` (DECIMAL(10, 7))
- `kyc_status` (VARCHAR(20), DEFAULT 'verified')
- `commission_rate` (DECIMAL(4, 2), DEFAULT 10.0)
- `rating` (DECIMAL(3, 2), DEFAULT 4.8)
- `total_jobs_completed` (INTEGER, DEFAULT 0)

#### `operators`
Certified drone pilots and sprayer operators executing field missions.
- `id` (INTEGER, PK, Auto-increment)
- `user_id` (INTEGER, UNIQUE, FK -> `users.id`)
- `owner_id` (INTEGER, NULL, FK -> `owners.id`)
- `dgca_pilot_license_no` (VARCHAR(100))
- `license_expiry_date` (DATE)
- `experience_years` (INTEGER, DEFAULT 2)
- `rating` (DECIMAL(3, 2), DEFAULT 5.0)
- `total_acres_sprayed` (DECIMAL(8, 2), DEFAULT 0.0)
- `status` (VARCHAR(20), DEFAULT 'available')

---

### 2.2 Machinery & Fleet Specifications

#### `equipment_types` (Strictly 3 Records)
1. **Agricultural Drone:** Aerial crop spraying, fertilizer spraying, crop monitoring.
2. **Power Knapsack Sprayer:** Pesticide spraying, insect control, small & medium fields.
3. **Tractor-Mounted Sprayer:** Large field spraying, mechanized spraying, suitable for broad-acre farms.

#### `equipment`
Machinery units registered and deployed by fleet owners.
- `id` (INTEGER, PK, Auto-increment)
- `owner_id` (INTEGER, FK -> `owners.id`)
- `type_id` (INTEGER, FK -> `equipment_types.id`)
- `model_name` (VARCHAR(150), NOT NULL)
- `serial_no` (VARCHAR(100))
- `tank_capacity_litres` (DECIMAL(6, 2), NOT NULL)
- `battery_or_fuel_type` (VARCHAR(50), NOT NULL)
- `coverage_rate_acres_hr` (DECIMAL(4, 2), NOT NULL)
- `base_rate_per_acre` (DECIMAL(10, 2), NOT NULL)
- `rate_per_hour` (DECIMAL(10, 2), NOT NULL)
- `min_acres` (INTEGER, DEFAULT 1)
- `max_acres` (INTEGER, DEFAULT 50)
- `max_operating_radius_km` (INTEGER, DEFAULT 30)
- `status` (VARCHAR(20), DEFAULT 'active')
- `latitude` (DECIMAL(10, 7))
- `longitude` (DECIMAL(10, 7))
- `village` (VARCHAR(100), NOT NULL)
- `taluk` (VARCHAR(100), NOT NULL)
- `district` (VARCHAR(100), NOT NULL)
- `rating` (DECIMAL(3, 2), DEFAULT 5.0)
- `total_reviews` (INTEGER, DEFAULT 0)
- `total_hours_run` (DECIMAL(8, 2), DEFAULT 0.0)

#### `availability_slots`
Manages calendar availability by equipment and time slot.
- `id` (INTEGER, PK, Auto-increment)
- `equipment_id` (INTEGER, FK -> `equipment.id`)
- `slot_date` (DATE, NOT NULL)
- `slot_time` (VARCHAR(20), NOT NULL) - `'morning'`, `'afternoon'`, `'evening'`
- `is_booked` (INTEGER, DEFAULT 0)
- *Constraint:* `UNIQUE(equipment_id, slot_date, slot_time)`

---

### 2.3 Bookings, Pooling & Execution

#### `bookings`
Central transaction table storing complete spray mission lifecycle.
- `id` (INTEGER, PK, Auto-increment)
- `booking_code` (VARCHAR(30), UNIQUE, NOT NULL) - e.g., `AGC-2026-X892`
- `farmer_id` (INTEGER, FK -> `farmers.id`)
- `equipment_id` (INTEGER, FK -> `equipment.id`)
- `operator_id` (INTEGER, NULL, FK -> `operators.id`)
- `group_booking_id` (INTEGER, NULL, FK -> `group_bookings.id`)
- `service_date` (DATE, NOT NULL)
- `time_slot` (VARCHAR(20), NOT NULL)
- `acres` (DECIMAL(6, 2), NOT NULL)
- `crop_type` (VARCHAR(100), NOT NULL)
- `chemical_type` (VARCHAR(100), NOT NULL)
- `field_address` (TEXT, NOT NULL)
- `distance_km` (DECIMAL(6, 2), DEFAULT 0.0)
- `base_rate` (DECIMAL(10, 2), NOT NULL)
- `acreage_cost` (DECIMAL(10, 2), NOT NULL)
- `distance_surcharge` (DECIMAL(10, 2), DEFAULT 0.0)
- `demand_multiplier` (DECIMAL(4, 2), DEFAULT 1.0)
- `group_discount` (DECIMAL(10, 2), DEFAULT 0.0)
- `coupon_discount` (DECIMAL(10, 2), DEFAULT 0.0)
- `tax_gst` (DECIMAL(10, 2), NOT NULL) - 18% GST
- `total_amount` (DECIMAL(10, 2), NOT NULL)
- `platform_commission` (DECIMAL(10, 2), NOT NULL)
- `owner_payout` (DECIMAL(10, 2), NOT NULL)
- `status` (VARCHAR(30), DEFAULT 'requested') - `'requested'`, `'accepted'`, `'operator_assigned'`, `'on_the_way'`, `'spraying'`, `'completed'`, `'paid'`, `'cancelled'`, `'disputed'`

#### `group_bookings` & `group_members`
Contiguous land pooling allowing neighboring farmers to combine acreage.
- `group_code` (VARCHAR(20), UNIQUE)
- `target_acres` & `confirmed_acres`
- `discount_percentage` (DEFAULT 10–15%)
- Cost splitting per member calculated automatically by Kotlin Engine.

#### `job_logs`
Field mission proof uploaded by certified operators.
- `booking_id` (INTEGER, UNIQUE, FK -> `bookings.id`)
- `operator_id` (INTEGER, FK -> `operators.id`)
- `actual_start_time` & `actual_end_time`
- `acres_sprayed` & `chemical_used_litres` & `water_volume_litres`
- `flight_or_run_duration_min`
- `farmer_signature_ack` (INTEGER, 0 or 1)

---

### 2.4 Financial & Advisory Tables

- `payments`: Transaction ledger recording payment mode (`upi`, `cash`, `kisan_credit`), status, and reference.
- `invoices`: Formal tax invoices with unique numbers, GST breakdown, and embedded QR verification data.
- `payouts`: Settlement requests from machinery owners to admin for direct bank disbursement.
- `pests_diseases`: Agricultural knowledge library detailing 20+ Karnataka crop pests, recommended chemical dosage per acre, and safety protocols.
- `audit_logs`: Immutable security log tracking user IDs, actions, IP addresses, and JSON payloads.

---

### 2.5 Agri-Input Dealerships, Quality Inspections & Subsidies

#### `dealers` (Role 5)
Krishi Kendra agri-input merchants licensed by Karnataka Agriculture Dept.
- `id` (INTEGER, PK, Auto-increment)
- `user_id` (INTEGER, UNIQUE, FK -> `users.id`)
- `shop_name`, `license_no`, `gstin`, `village`, `taluk`, `district`, `rating`

#### `products`
Certified crop protection chemicals, ULV formulations, and sprayer hardware.
- `id` (INTEGER, PK), `dealer_id` (FK -> `dealers.id`)
- `category` ('Insecticide', 'Fungicide', 'Herbicide', 'Foliar Nutrition', 'Sprayer Nozzles & Spares', etc.)
- `name_en`, `name_kn`, `brand`, `active_ingredient`, `pack_size`, `mrp`, `sale_price`, `stock_quantity`, `compatible_equipment`

#### `product_orders` & `product_order_items`
Direct farmer purchases of chemical spray kits and TeeJet nozzle replacements.
- `order_code`, `farmer_id`, `dealer_id`, `total_amount`, `status`, `delivery_method`

#### `officers` (Role 6)
Karnataka Agriculture Dept / KVK Extension Officers and Drone Quality Auditors.
- `id` (INTEGER, PK), `user_id` (FK -> `users.id`)
- `officer_badge_no`, `jurisdiction_district`, `designation`, `assigned_taluks`

#### `field_inspections`
Quality audit certifications verifying droplet density, canopy penetration, and DGCA drone compliance.
- `inspection_code`, `booking_id` (FK -> `bookings.id`), `officer_id` (FK -> `officers.id`)
- `droplet_density_cm2`, `drift_compliance`, `canopy_penetration_score`, `certification_status`

#### `subsidy_applications`
Government mechanization subsidies (Sub-Mission on Agricultural Mechanization - SMAM / Raitha Siri).
- `application_no`, `farmer_id`, `scheme_name`, `subsidy_percentage` (40% - 50%), `sanctioned_amount`, `status`

---

## 3. Database Views & Indexes

### Views
1. `v_owner_earnings`: Real-time rollup of gross revenue, platform commission deducted, net earnings, paid payouts, and available settlement balance per fleet owner.
2. `v_booking_summary`: Denormalized join of bookings, farmers, machinery, owners, and operators for fast telemetry querying.
3. `v_equipment_search`: Denormalized view with owner names, ratings, and equipment types for high-speed sub-millisecond search.

### Indexes
- `idx_equipment_search`: `(type_id, status, taluk, district, base_rate_per_acre)`
- `idx_bookings_farmer`: `(farmer_id, status)`
- `idx_bookings_equipment`: `(equipment_id, service_date)`
- `idx_bookings_operator`: `(operator_id, status)`
- `idx_availability_lookup`: `(equipment_id, slot_date, is_booked)`
- `idx_audit_logs_timestamp`: `(created_at DESC)`
