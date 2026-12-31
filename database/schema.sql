-- AgriConnect - Database Schema (SQLite 3 with MySQL-compatible types)
-- Project: AgriConnect - Smart Agricultural Spraying Equipment Booking and Rental Platform
-- Developer: Varsha Patil

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- =====================================================
-- 1. AUTHENTICATION & CORE ROLES
-- =====================================================

CREATE TABLE IF NOT EXISTS roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(30) NOT NULL UNIQUE, -- 'farmer', 'owner', 'operator', 'admin'
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role_id INTEGER NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) UNIQUE,
    phone VARCHAR(20) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK(status IN ('active', 'pending_approval', 'suspended', 'locked')),
    failed_attempts INTEGER DEFAULT 0,
    lock_until TIMESTAMP NULL,
    preferred_language VARCHAR(5) DEFAULT 'en' CHECK(preferred_language IN ('en', 'kn')),
    security_question VARCHAR(255),
    security_answer_hash VARCHAR(255),
    avatar_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS farmers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    village VARCHAR(100) NOT NULL,
    taluk VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    pincode VARCHAR(10),
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    land_acres DECIMAL(6, 2) NOT NULL DEFAULT 1.0,
    primary_crops VARCHAR(255), -- e.g. "Paddy, Ragi, Sugarcane"
    irrigation_type VARCHAR(50), -- e.g. "Borewell, Rainfed, Canal"
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS owners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    business_name VARCHAR(150),
    village VARCHAR(100) NOT NULL,
    taluk VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    pincode VARCHAR(10),
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    aadhaar_masked VARCHAR(20),
    pan_number VARCHAR(20),
    kyc_status VARCHAR(20) DEFAULT 'pending' CHECK(kyc_status IN ('pending', 'verified', 'rejected')),
    subscription_plan VARCHAR(20) DEFAULT 'free' CHECK(subscription_plan IN ('free', 'pro', 'enterprise')),
    commission_rate DECIMAL(4, 2) DEFAULT 10.0, -- Default 10% platform commission
    total_rating DECIMAL(3, 2) DEFAULT 5.0,
    review_count INTEGER DEFAULT 0,
    bank_account_no VARCHAR(50),
    bank_ifsc VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS operators (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    owner_id INTEGER NULL, -- Operator can be associated with an owner or independent
    license_number VARCHAR(100),
    drone_pilot_cert_no VARCHAR(100),
    experience_years INTEGER DEFAULT 1,
    skill_tags VARCHAR(255), -- "Drone Spraying, Knapsack, Tractor Mount"
    village VARCHAR(100) NOT NULL,
    taluk VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    is_available INTEGER DEFAULT 1 CHECK(is_available IN (0, 1)),
    rating DECIMAL(3, 2) DEFAULT 5.0,
    total_jobs INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (owner_id) REFERENCES owners(id) ON DELETE SET NULL
);

-- =====================================================
-- 2. EQUIPMENT CATALOG (ONLY 3 SUPPORTED TYPES)
-- =====================================================

CREATE TABLE IF NOT EXISTS equipment_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code VARCHAR(50) NOT NULL UNIQUE, -- 'agricultural_drone', 'power_knapsack', 'tractor_mounted'
    name_en VARCHAR(100) NOT NULL,
    name_kn VARCHAR(150) NOT NULL,
    description_en TEXT NOT NULL,
    description_kn TEXT NOT NULL,
    suitable_crops VARCHAR(255),
    best_for VARCHAR(255),
    icon_svg TEXT,
    base_price_acre DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS equipment (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL,
    type_id INTEGER NOT NULL,
    model_name VARCHAR(150) NOT NULL,
    serial_no VARCHAR(100),
    tank_capacity_litres DECIMAL(6, 2) NOT NULL, -- e.g. 10.0L for drone, 16.0L for knapsack, 400.0L for tractor
    battery_or_fuel_type VARCHAR(50) NOT NULL, -- "Dual 16000mAh LiPo", "2-Stroke Petrol", "Tractor PTO"
    coverage_rate_acres_hr DECIMAL(4, 2) NOT NULL, -- e.g. 4.5 acres/hr
    base_rate_per_acre DECIMAL(10, 2) NOT NULL,
    rate_per_hour DECIMAL(10, 2) NOT NULL,
    min_acres INTEGER DEFAULT 1,
    max_acres INTEGER DEFAULT 50,
    max_operating_radius_km INTEGER DEFAULT 30,
    status VARCHAR(20) DEFAULT 'active' CHECK(status IN ('active', 'under_maintenance', 'inactive', 'pending_approval')),
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    village VARCHAR(100) NOT NULL,
    taluk VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    rating DECIMAL(3, 2) DEFAULT 5.0,
    total_reviews INTEGER DEFAULT 0,
    total_hours_run DECIMAL(8, 2) DEFAULT 0.0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES owners(id) ON DELETE CASCADE,
    FOREIGN KEY (type_id) REFERENCES equipment_types(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS equipment_images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    equipment_id INTEGER NOT NULL,
    image_url VARCHAR(255) NOT NULL,
    is_primary INTEGER DEFAULT 0 CHECK(is_primary IN (0, 1)),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS availability_slots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    equipment_id INTEGER NOT NULL,
    slot_date DATE NOT NULL,
    slot_time VARCHAR(20) NOT NULL, -- 'morning' (6am-10am), 'afternoon' (10am-2pm), 'evening' (2pm-6pm)
    is_booked INTEGER DEFAULT 0 CHECK(is_booked IN (0, 1)),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(equipment_id, slot_date, slot_time),
    FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE
);

-- =====================================================
-- 3. BOOKINGS & GROUP BOOKING
-- =====================================================

CREATE TABLE IF NOT EXISTS group_bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_code VARCHAR(20) NOT NULL UNIQUE,
    initiator_farmer_id INTEGER NOT NULL,
    village VARCHAR(100) NOT NULL,
    taluk VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    target_acres DECIMAL(8, 2) NOT NULL,
    confirmed_acres DECIMAL(8, 2) DEFAULT 0.0,
    discount_percentage DECIMAL(4, 2) DEFAULT 10.0,
    status VARCHAR(20) DEFAULT 'open' CHECK(status IN ('open', 'confirmed', 'closed', 'cancelled')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    FOREIGN KEY (initiator_farmer_id) REFERENCES farmers(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS group_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_booking_id INTEGER NOT NULL,
    farmer_id INTEGER NOT NULL,
    acres DECIMAL(6, 2) NOT NULL,
    crops VARCHAR(100),
    share_amount DECIMAL(10, 2) NOT NULL,
    payment_status VARCHAR(20) DEFAULT 'pending' CHECK(payment_status IN ('pending', 'paid', 'refunded')),
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(group_booking_id, farmer_id),
    FOREIGN KEY (group_booking_id) REFERENCES group_bookings(id) ON DELETE CASCADE,
    FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_code VARCHAR(30) NOT NULL UNIQUE,
    farmer_id INTEGER NOT NULL,
    equipment_id INTEGER NOT NULL,
    operator_id INTEGER NULL,
    group_booking_id INTEGER NULL,
    service_date DATE NOT NULL,
    time_slot VARCHAR(20) NOT NULL, -- 'morning', 'afternoon', 'evening'
    acres DECIMAL(6, 2) NOT NULL,
    crop_type VARCHAR(100) NOT NULL,
    chemical_type VARCHAR(100) NOT NULL, -- "Insecticide", "Fungicide", "Foliar Fertilizer", "Organic Bio-spraying"
    chemical_name VARCHAR(150),
    field_address TEXT NOT NULL,
    field_latitude DECIMAL(10, 7),
    field_longitude DECIMAL(10, 7),
    distance_km DECIMAL(6, 2) DEFAULT 0.0,
    base_rate DECIMAL(10, 2) NOT NULL,
    acreage_cost DECIMAL(10, 2) NOT NULL,
    distance_surcharge DECIMAL(10, 2) DEFAULT 0.0,
    demand_multiplier DECIMAL(4, 2) DEFAULT 1.0,
    group_discount DECIMAL(10, 2) DEFAULT 0.0,
    coupon_discount DECIMAL(10, 2) DEFAULT 0.0,
    tax_gst DECIMAL(10, 2) NOT NULL, -- 18% GST
    total_amount DECIMAL(10, 2) NOT NULL,
    platform_commission DECIMAL(10, 2) NOT NULL,
    owner_payout DECIMAL(10, 2) NOT NULL,
    status VARCHAR(30) DEFAULT 'requested' CHECK(status IN (
        'requested', 'accepted', 'operator_assigned', 'on_the_way', 
        'spraying', 'completed', 'paid', 'cancelled', 'disputed'
    )),
    cancellation_reason TEXT,
    cancelled_by VARCHAR(50),
    spray_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE RESTRICT,
    FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE RESTRICT,
    FOREIGN KEY (operator_id) REFERENCES operators(id) ON DELETE SET NULL,
    FOREIGN KEY (group_booking_id) REFERENCES group_bookings(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS booking_status_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL,
    status VARCHAR(30) NOT NULL,
    notes TEXT,
    updated_by_user_id INTEGER NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    FOREIGN KEY (updated_by_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS job_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL UNIQUE,
    operator_id INTEGER NOT NULL,
    actual_start_time TIMESTAMP,
    actual_end_time TIMESTAMP,
    acres_sprayed DECIMAL(6, 2) NOT NULL,
    chemical_used_litres DECIMAL(6, 2),
    water_volume_litres DECIMAL(6, 2),
    flight_or_run_duration_min INTEGER,
    start_photo_url VARCHAR(255),
    finish_photo_url VARCHAR(255),
    farmer_signature_ack INTEGER DEFAULT 0 CHECK(farmer_signature_ack IN (0, 1)),
    field_issues_noted TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    FOREIGN KEY (operator_id) REFERENCES operators(id) ON DELETE RESTRICT
);

-- =====================================================
-- 4. PAYMENTS & INVOICES
-- =====================================================

CREATE TABLE IF NOT EXISTS coupons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    discount_type VARCHAR(20) DEFAULT 'percentage' CHECK(discount_type IN ('percentage', 'fixed')),
    discount_value DECIMAL(10, 2) NOT NULL,
    min_order_amount DECIMAL(10, 2) DEFAULT 0.0,
    max_discount_amount DECIMAL(10, 2) DEFAULT 1000.0,
    valid_from DATE,
    valid_until DATE,
    usage_limit INTEGER DEFAULT 1000,
    times_used INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1 CHECK(is_active IN (0, 1)),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL,
    transaction_ref VARCHAR(100) NOT NULL UNIQUE,
    payment_method VARCHAR(30) NOT NULL CHECK(payment_method IN ('upi', 'cash', 'wallet', 'bank_transfer', 'kisan_credit')),
    amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'completed' CHECK(status IN ('pending', 'completed', 'failed', 'refunded')),
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    booking_id INTEGER NOT NULL UNIQUE,
    farmer_name VARCHAR(100) NOT NULL,
    farmer_phone VARCHAR(20) NOT NULL,
    farmer_village VARCHAR(100) NOT NULL,
    owner_name VARCHAR(100) NOT NULL,
    equipment_name VARCHAR(100) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    discount_amount DECIMAL(10, 2) DEFAULT 0.0,
    gst_rate DECIMAL(4, 2) DEFAULT 18.0,
    gst_amount DECIMAL(10, 2) NOT NULL,
    grand_total DECIMAL(10, 2) NOT NULL,
    qr_code_data TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payouts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK(status IN ('pending', 'processing', 'completed', 'rejected')),
    bank_account_no VARCHAR(50),
    bank_ifsc VARCHAR(20),
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP NULL,
    notes TEXT,
    FOREIGN KEY (owner_id) REFERENCES owners(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS owner_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL,
    plan_name VARCHAR(50) NOT NULL CHECK(plan_name IN ('free', 'pro', 'enterprise')),
    monthly_fee DECIMAL(10, 2) NOT NULL,
    equipment_limit INTEGER NOT NULL,
    commission_discount DECIMAL(4, 2) DEFAULT 0.0,
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    is_active INTEGER DEFAULT 1 CHECK(is_active IN (0, 1)),
    FOREIGN KEY (owner_id) REFERENCES owners(id) ON DELETE CASCADE
);

-- =====================================================
-- 5. REVIEWS, WISHLIST, SEARCH & NOTIFICATIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL UNIQUE,
    farmer_id INTEGER NOT NULL,
    equipment_id INTEGER NOT NULL,
    owner_id INTEGER NOT NULL,
    rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
    comment_en TEXT,
    comment_kn TEXT,
    owner_reply TEXT,
    owner_replied_at TIMESTAMP,
    photo_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE CASCADE,
    FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE,
    FOREIGN KEY (owner_id) REFERENCES owners(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS wishlists (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    farmer_id INTEGER NOT NULL,
    equipment_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(farmer_id, equipment_id),
    FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE CASCADE,
    FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS saved_searches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    farmer_id INTEGER NOT NULL,
    taluk VARCHAR(100),
    district VARCHAR(100),
    equipment_type VARCHAR(50),
    max_price DECIMAL(10, 2),
    alert_enabled INTEGER DEFAULT 1 CHECK(alert_enabled IN (0, 1)),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title_en VARCHAR(200) NOT NULL,
    title_kn VARCHAR(255) NOT NULL,
    message_en TEXT NOT NULL,
    message_kn TEXT NOT NULL,
    type VARCHAR(30) DEFAULT 'booking_status', -- 'booking_status', 'payment', 'maintenance', 'system', 'advisory'
    link_url VARCHAR(255),
    is_read INTEGER DEFAULT 0 CHECK(is_read IN (0, 1)),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- =====================================================
-- 6. SUPPORT TICKETS, FAQS, LEADS & MAINTENANCE
-- =====================================================

CREATE TABLE IF NOT EXISTS support_tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_code VARCHAR(30) NOT NULL UNIQUE,
    user_id INTEGER NOT NULL,
    booking_id INTEGER NULL,
    subject VARCHAR(200) NOT NULL,
    category VARCHAR(50) NOT NULL CHECK(category IN ('booking', 'payment', 'equipment_breakdown', 'quality_issue', 'other')),
    priority VARCHAR(20) DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high', 'urgent')),
    status VARCHAR(20) DEFAULT 'open' CHECK(status IN ('open', 'in_progress', 'resolved', 'closed')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS ticket_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS maintenance_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    equipment_id INTEGER NOT NULL,
    service_type VARCHAR(100) NOT NULL, -- "Nozzle cleaning & calibration", "Motor & Propeller check", "Pressure pump seal replacement"
    cost DECIMAL(10, 2) DEFAULT 0.0,
    service_date DATE NOT NULL,
    next_due_date DATE,
    technician_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS advisory_pests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    crop_name_en VARCHAR(100) NOT NULL,
    crop_name_kn VARCHAR(100) NOT NULL,
    pest_name_en VARCHAR(150) NOT NULL,
    pest_name_kn VARCHAR(150) NOT NULL,
    symptoms_en TEXT NOT NULL,
    symptoms_kn TEXT NOT NULL,
    recommended_chemical_en VARCHAR(255) NOT NULL,
    recommended_chemical_kn VARCHAR(255) NOT NULL,
    dosage_per_acre VARCHAR(100) NOT NULL,
    water_litres_per_acre VARCHAR(50) NOT NULL,
    recommended_equipment_type VARCHAR(50) NOT NULL,
    safety_interval_days INTEGER DEFAULT 14,
    image_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS advisory_calendar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    crop_name VARCHAR(100) NOT NULL,
    season VARCHAR(50) NOT NULL CHECK(season IN ('Kharif', 'Rabi', 'Summer', 'Year-round')),
    crop_stage VARCHAR(100) NOT NULL, -- 'Sowing', 'Vegetative', 'Flowering', 'Pod Formation', 'Maturity'
    recommended_spray VARCHAR(255) NOT NULL,
    spray_timing_description TEXT NOT NULL,
    precautions TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS faq (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category VARCHAR(50) NOT NULL,
    question_en TEXT NOT NULL,
    question_kn TEXT NOT NULL,
    answer_en TEXT NOT NULL,
    answer_kn TEXT NOT NULL,
    display_order INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(20) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'new' CHECK(status IN ('new', 'replied', 'closed')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS newsletter_leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email_or_phone VARCHAR(100) NOT NULL UNIQUE,
    source VARCHAR(50) DEFAULT 'homepage_footer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id INTEGER,
    ip_address VARCHAR(50),
    details TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key_name VARCHAR(100) NOT NULL UNIQUE,
    value TEXT NOT NULL,
    description VARCHAR(255),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- 7. PERFORMANCE INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_farmers_taluk_dist ON farmers(district, taluk);
CREATE INDEX IF NOT EXISTS idx_owners_taluk_dist ON owners(district, taluk);
CREATE INDEX IF NOT EXISTS idx_equipment_type ON equipment(type_id);
CREATE INDEX IF NOT EXISTS idx_equipment_owner ON equipment(owner_id);
CREATE INDEX IF NOT EXISTS idx_equipment_status ON equipment(status);
CREATE INDEX IF NOT EXISTS idx_equipment_location ON equipment(district, taluk);
CREATE INDEX IF NOT EXISTS idx_availability_date ON availability_slots(slot_date);
CREATE INDEX IF NOT EXISTS idx_bookings_farmer ON bookings(farmer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_equipment ON bookings(equipment_id);
CREATE INDEX IF NOT EXISTS idx_bookings_operator ON bookings(operator_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(service_date);
CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);

-- =====================================================
-- 8. BUSINESS VIEWS
-- =====================================================

-- View 1: Owner Earnings Summary
CREATE VIEW IF NOT EXISTS v_owner_earnings AS
SELECT 
    o.id AS owner_id,
    u.full_name AS owner_name,
    u.phone AS owner_phone,
    o.business_name,
    COUNT(b.id) AS total_completed_bookings,
    COALESCE(SUM(b.acres), 0) AS total_acres_served,
    COALESCE(SUM(b.total_amount), 0) AS gross_booking_value,
    COALESCE(SUM(b.platform_commission), 0) AS total_commission_paid,
    COALESCE(SUM(b.owner_payout), 0) AS net_owner_earnings,
    COALESCE(
        (SELECT SUM(p.amount) FROM payouts p WHERE p.owner_id = o.id AND p.status = 'completed'), 
        0
    ) AS total_paid_out,
    (
        COALESCE(SUM(b.owner_payout), 0) - 
        COALESCE((SELECT SUM(p.amount) FROM payouts p WHERE p.owner_id = o.id AND p.status = 'completed'), 0)
    ) AS pending_payout_balance
FROM owners o
JOIN users u ON o.user_id = u.id
LEFT JOIN equipment e ON e.owner_id = o.id
LEFT JOIN bookings b ON b.equipment_id = e.id AND b.status IN ('completed', 'paid')
GROUP BY o.id, u.full_name, u.phone, o.business_name;

-- View 2: Booking Summary View
CREATE VIEW IF NOT EXISTS v_booking_summary AS
SELECT 
    b.id AS booking_id,
    b.booking_code,
    b.service_date,
    b.time_slot,
    b.status,
    b.acres,
    b.crop_type,
    b.chemical_type,
    b.total_amount,
    b.platform_commission,
    b.owner_payout,
    f.id AS farmer_id,
    uf.full_name AS farmer_name,
    uf.phone AS farmer_phone,
    f.taluk AS farmer_taluk,
    f.district AS farmer_district,
    e.id AS equipment_id,
    e.model_name AS equipment_name,
    et.name_en AS equipment_type_en,
    et.name_kn AS equipment_type_kn,
    o.id AS owner_id,
    uo.full_name AS owner_name,
    uo.phone AS owner_phone,
    op.id AS operator_id,
    uop.full_name AS operator_name,
    uop.phone AS operator_phone,
    b.created_at
FROM bookings b
JOIN farmers f ON b.farmer_id = f.id
JOIN users uf ON f.user_id = uf.id
JOIN equipment e ON b.equipment_id = e.id
JOIN equipment_types et ON e.type_id = et.id
JOIN owners o ON e.owner_id = o.id
JOIN users uo ON o.user_id = uo.id
LEFT JOIN operators op ON b.operator_id = op.id
LEFT JOIN users uop ON op.user_id = uop.id;

-- View 3: Equipment Search View
CREATE VIEW IF NOT EXISTS v_equipment_search AS
SELECT 
    e.id AS equipment_id,
    e.model_name,
    et.id AS type_id,
    et.code AS type_code,
    et.name_en AS type_name_en,
    et.name_kn AS type_name_kn,
    e.tank_capacity_litres,
    e.battery_or_fuel_type,
    e.coverage_rate_acres_hr,
    e.base_rate_per_acre,
    e.rate_per_hour,
    e.min_acres,
    e.max_acres,
    e.max_operating_radius_km,
    e.status,
    e.village,
    e.taluk,
    e.district,
    e.latitude,
    e.longitude,
    e.rating,
    e.total_reviews,
    o.id AS owner_id,
    u.full_name AS owner_name,
    u.phone AS owner_phone,
    o.total_rating AS owner_rating,
    o.kyc_status AS owner_kyc,
    (SELECT image_url FROM equipment_images WHERE equipment_id = e.id AND is_primary = 1 LIMIT 1) AS primary_image_url
FROM equipment e
JOIN equipment_types et ON e.type_id = et.id
JOIN owners o ON e.owner_id = o.id
JOIN users u ON o.user_id = u.id;


-- =====================================================
-- 8. EXTENSIONS: AGRI-INPUT DEALERS & PRODUCTS
-- =====================================================

CREATE TABLE IF NOT EXISTS dealers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    shop_name VARCHAR(150) NOT NULL,
    license_number VARCHAR(100) NOT NULL,
    gstin VARCHAR(20),
    village VARCHAR(100) NOT NULL,
    taluk VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    pincode VARCHAR(10),
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    rating DECIMAL(3, 2) DEFAULT 4.9,
    total_orders INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    dealer_id INTEGER NOT NULL,
    category VARCHAR(50) NOT NULL, -- 'Insecticide', 'Fungicide', 'Foliar Fertilizer', 'Bio-Pesticide', 'Drone Accessory', 'Sprayer Nozzle', 'Safety Kit'
    name_en VARCHAR(150) NOT NULL,
    name_kn VARCHAR(150) NOT NULL,
    brand VARCHAR(100) NOT NULL,
    active_ingredient VARCHAR(150),
    pack_size VARCHAR(50) NOT NULL,
    mrp DECIMAL(10, 2) NOT NULL,
    sale_price DECIMAL(10, 2) NOT NULL,
    stock_quantity INTEGER DEFAULT 100,
    recommended_dosage_per_acre VARCHAR(100),
    compatible_equipment VARCHAR(100),
    image_url VARCHAR(255),
    rating DECIMAL(3, 2) DEFAULT 4.8,
    is_approved INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (dealer_id) REFERENCES dealers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS product_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code VARCHAR(50) NOT NULL UNIQUE,
    farmer_id INTEGER NOT NULL,
    dealer_id INTEGER NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    payment_status VARCHAR(20) DEFAULT 'completed',
    delivery_status VARCHAR(20) DEFAULT 'delivered' CHECK(delivery_status IN ('pending', 'processing', 'dispatched', 'delivered')),
    delivery_village VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE RESTRICT,
    FOREIGN KEY (dealer_id) REFERENCES dealers(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS product_order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES product_orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
);

-- =====================================================
-- 9. EXTENSIONS: AGRICULTURAL EXTENSION OFFICERS & INSPECTIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS officers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    designation VARCHAR(100) NOT NULL,
    department VARCHAR(150) NOT NULL,
    employee_code VARCHAR(50) NOT NULL UNIQUE,
    assigned_district VARCHAR(100) NOT NULL,
    assigned_taluks TEXT NOT NULL,
    total_inspections INTEGER DEFAULT 0,
    subsidies_approved INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS field_inspections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    officer_id INTEGER NOT NULL,
    booking_id INTEGER NULL,
    equipment_id INTEGER NULL,
    inspection_date DATE NOT NULL,
    inspection_type VARCHAR(50) NOT NULL,
    compliance_status VARCHAR(20) DEFAULT 'passed' CHECK(compliance_status IN ('passed', 'warning', 'failed', 'pending')),
    spray_uniformity_score DECIMAL(4, 2) DEFAULT 9.5,
    drift_control_verified INTEGER DEFAULT 1,
    officer_remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (officer_id) REFERENCES officers(id) ON DELETE RESTRICT,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL,
    FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS subsidy_applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    farmer_id INTEGER NOT NULL,
    officer_id INTEGER NULL,
    scheme_name VARCHAR(150) NOT NULL,
    application_no VARCHAR(50) NOT NULL UNIQUE,
    equipment_type VARCHAR(50) NOT NULL,
    subsidy_percentage DECIMAL(5, 2) DEFAULT 50.0,
    subsidy_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'approved' CHECK(status IN ('applied', 'under_scrutiny', 'verified', 'approved', 'disbursed', 'rejected')),
    verified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE RESTRICT,
    FOREIGN KEY (officer_id) REFERENCES officers(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_dealer ON products(dealer_id);
CREATE INDEX IF NOT EXISTS idx_orders_farmer ON product_orders(farmer_id);
CREATE INDEX IF NOT EXISTS idx_inspections_officer ON field_inspections(officer_id);
CREATE INDEX IF NOT EXISTS idx_subsidies_farmer ON subsidy_applications(farmer_id);
