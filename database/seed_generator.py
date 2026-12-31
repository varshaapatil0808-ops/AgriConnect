# AgriConnect - Realistic Seed Data Generator
# Developer: Varsha Patil
import sqlite3
import hashlib
import random
import datetime
import os
import sys

# Deterministic random seed
random.seed(42)

DB_PATH = os.path.join(os.path.dirname(__file__), "agriconnect.db")
SCHEMA_PATH = os.path.join(os.path.dirname(__file__), "schema.sql")

def hash_pw(password: str) -> str:
    # Use sha256 + salt format compatible with standard password verification
    salt = "agri_salt_2026_"
    return hashlib.sha256((salt + password).encode('utf-8')).hexdigest()

DISTRICTS = [
    {"name": "Kalaburagi", "lat": 17.3297, "lon": 76.8343, "taluks": ["Afzalpur", "Aland", "Chincholi", "Chittapur", "Jevargi", "Sedam"]},
    {"name": "Raichur", "lat": 16.2076, "lon": 77.3463, "taluks": ["Devadurga", "Lingsugur", "Manvi", "Maski", "Sindhanur", "Sirwar"]},
    {"name": "Belagavi", "lat": 15.8497, "lon": 74.4977, "taluks": ["Athani", "Bailhongal", "Chikkodi", "Gokak", "Hukkeri", "Ramdurg", "Saundatti"]},
    {"name": "Mandya", "lat": 12.5223, "lon": 76.8974, "taluks": ["Maddur", "Malavalli", "Pandavapura", "Srirangapatna", "Nagamangala", "Krishnarajpet"]},
    {"name": "Mysuru", "lat": 12.2958, "lon": 76.6394, "taluks": ["Hunsur", "Nanjangud", "Piriyapatna", "T. Narasipura", "K.R. Nagar"]},
    {"name": "Shivamogga", "lat": 13.9299, "lon": 75.5681, "taluks": ["Bhadravathi", "Sagar", "Shikaripura", "Sorab", "Thirthahalli"]},
    {"name": "Hassan", "lat": 13.0033, "lon": 76.1004, "taluks": ["Arsikere", "Channarayapatna", "Holenarasipur", "Sakleshpur", "Belur"]},
    {"name": "Dharwad", "lat": 15.4589, "lon": 75.0078, "taluks": ["Hubballi", "Kalghatgi", "Kundgol", "Navalgund", "Alnavar"]},
    {"name": "Vijayapura", "lat": 16.8302, "lon": 75.7100, "taluks": ["Basavana Bagewadi", "Indi", "Muddebihal", "Sindagi", "Talikoti"]},
    {"name": "Tumakuru", "lat": 13.3409, "lon": 77.1010, "taluks": ["Chikkanayakanahalli", "Gubbi", "Koratagere", "Kunigal", "Madhugiri", "Tiptur"]},
    {"name": "Ballari", "lat": 15.1394, "lon": 76.9214, "taluks": ["Siruguppa", "Kampli", "Kurugodu", "Sandur"]},
    {"name": "Davanagere", "lat": 14.4644, "lon": 75.9218, "taluks": ["Harihar", "Honnali", "Channagiri", "Jagalur"]}
]

FIRST_NAMES = [
    "Basavaraj", "Sharanappa", "Ramesh", "Suresh", "Manjunath", "Ningappa", "Mallikarjun", "Shivashankar",
    "Somanna", "Venkatesh", "Siddarama", "Praveen", "Anand", "Mahadev", "Chetan", "Jagadish", "Ravi",
    "Girish", "Chandrashekhar", "Nagaraj", "Lingappa", "Parameshwar", "Doddappa", "Dyavanna", "Kempegowda",
    "Thimmegowda", "Krishnegowda", "Devendrappa", "Eerappa", "Fakeerappa", "Shanthaveera", "Prabhu",
    "Ashok", "Kallappa", "Sidramappa", "Channabasappa", "Hanumantha", "Govindappa", "Somashekhar", "Veeranna"
]

LAST_NAMES = [
    "Patil", "Gowda", "Kulkarni", "Biradar", "Nayak", "Pujari", "Hiremath", "Shettar", "Angadi", "Badiger",
    "Kuruba", "Hanchinamani", "Meti", "Desai", "Nadagouda", "Kammar", "Talawar", "Chalawadi", "Bellad",
    "Kambar", "Jadar", "Mathad", "Inamdar", "Kori", "Bandi", "Bhoj", "Horatti", "Hatti", "Hosamani"
]

CROPS = ["Paddy (ಭತ್ತ)", "Ragi (ರಾಗಿ)", "Maize (ಮೆಕ್ಕೆಜೋಳ)", "Sugarcane (ಕಬ್ಬು)", "Cotton (ಹತ್ತಿ)", "Arecanut (ಅಡಿಕೆ)", "Tomato (ಟೊಮೇಟೊ)", "Bengal Gram (ಕಡಲೆ)", "Red Gram (ತೊಗರಿ)", "Chilli (ಮೆಣಸಿನಕಾಯಿ)"]
CHEMICAL_TYPES = ["Insecticide (ಕೀಟನಾಶಕ)", "Fungicide (ಶಿಲೀಂಧ್ರನಾಶಕ)", "Foliar Fertilizer (ಎಲೆ ಗೊಬ್ಬರ)", "Organic Bio-spraying (ಸಾವಯವ ಸಿಂಪಡಣೆ)", "Weedicide (ಕಳೆನಾಶಕ)"]

def generate_data():
    print(f"Connecting to {DB_PATH}...")
    if os.path.exists(DB_PATH):
        try:
            os.remove(DB_PATH)
        except Exception:
            pass

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
        schema_sql = f.read()
    cur.executescript(schema_sql)
    print("Schema applied successfully.")

    # 1. Insert Roles
    cur.execute("INSERT INTO roles (id, name, description) VALUES (1, 'farmer', 'Farmer renting spraying equipment')")
    cur.execute("INSERT INTO roles (id, name, description) VALUES (2, 'owner', 'Equipment owner renting out sprayers and drones')")
    cur.execute("INSERT INTO roles (id, name, description) VALUES (3, 'operator', 'Trained pilot/operator executing spray jobs')")
    cur.execute("INSERT INTO roles (id, name, description) VALUES (4, 'admin', 'Platform administrator')")

    # 2. Insert Equipment Types (The ONLY 3 Types)
    cur.execute("""
    INSERT INTO equipment_types (id, code, name_en, name_kn, description_en, description_kn, suitable_crops, best_for, base_price_acre) VALUES 
    (1, 'agricultural_drone', 'Agricultural Drone', 'ಕೃಷಿ ಡ್ರೋನ್', 
     'High-precision aerial spraying system with RTK GPS, obstacle avoidance, uniform micron droplet spray, and crop health monitoring.',
     'ಆರ್‌ಟಿಕೆ ಜಿಪಿಎಸ್, ಅಡೆತಡೆ ನಿವಾರಣೆ ಮತ್ತು ಸಮರೂಪದ ಹನಿ ಸಿಂಪರಣೆಯೊಂದಿಗೆ ಅತ್ಯಾಧುನಿಕ ವೈಮಾನಿಕ ಸಿಂಪರಣಾ ಸಾಧನ.',
     'Paddy, Sugarcane, Cotton, Maize, Arecanut', 'Aerial crop spraying, fertilizer spraying, crop monitoring, tall crops & wet fields', 550.00),
    (2, 'power_knapsack', 'Power Knapsack Sprayer', 'ಪವರ್ ನ್ಯಾಪ್‌ಸ್ಯಾಕ್ ಸ್ಪ್ರೇಯರ್',
     'High-efficiency motorized backpack sprayer with 2-stroke/4-stroke engine or battery pump. Ideal for targeted spot spraying.',
     '2-ಸ್ಟ್ರೋಕ್/4-ಸ್ಟ್ರೋಕ್ ಇಂಜಿನ್ ಅಥವಾ ಬ್ಯಾಟರಿ ಪಂಪ್ ಹೊಂದಿರುವ ಹಗುರ ಬೆನ್ನುಹೊರೆ ಸ್ಪ್ರೇಯರ್. ಗುರಿ ಆಧಾರಿತ ಸಿಂಪರಣೆಗೆ ಸೂಕ್ತ.',
     'Vegetables, Tomato, Chilli, Pulses, Horticulture', 'Pesticide spraying, insect control, small & medium fields, orchards', 220.00),
    (3, 'tractor_mounted', 'Tractor-Mounted Sprayer', 'ಟ್ರ್ಯಾಕ್ಟರ್ ಮೌಂಟೆಡ್ ಸ್ಪ್ರೇಯರ್',
     'Heavy-duty PTO-driven boom sprayer with wide span nozzles (10m - 14m boom) and high-capacity tank for rapid broad-acre spraying.',
     'ದೊಡ್ಡ ವಿಸ್ತೀರ್ಣದ ಭೂಮಿಗೆ ಕ್ಷಿಪ್ರ ಸಿಂಪರಣೆಗಾಗಿ 10 ರಿಂದ 14 ಮೀಟರ್ ಬೂಮ್ ನಳಿಕೆಗಳುಳ್ಳ ಹೆವಿ ಡ್ಯೂಟಿ ಟ್ರ್ಯಾಕ್ಟರ್ ಸ್ಪ್ರೇಯರ್.',
     'Maize, Bengal Gram, Cotton, Groundnut, Soybean', 'Large field spraying, mechanized spraying, broad-acre uniform coverage', 380.00)
    """)

    # 3. Create Seed Demo Accounts
    # Admin: admin / Admin@123
    cur.execute("""
    INSERT INTO users (id, role_id, username, email, phone, password_hash, full_name, status, preferred_language, security_question, security_answer_hash)
    VALUES (1, 4, 'admin', 'admin@agriconnect.in', '9800000001', ?, 'Varsha Patil', 'active', 'en', 'What is your project name?', ?)
    """, (hash_pw("Admin@123"), hash_pw("agriconnect")))

    # Farmer1: farmer1 / Farmer@123
    cur.execute("""
    INSERT INTO users (id, role_id, username, email, phone, password_hash, full_name, status, preferred_language, security_question, security_answer_hash)
    VALUES (2, 1, 'farmer1', 'farmer1@agriconnect.in', '9800000002', ?, 'Basavaraj Patil', 'active', 'kn', 'What is your primary crop?', ?)
    """, (hash_pw("Farmer@123"), hash_pw("paddy")))
    cur.execute("""
    INSERT INTO farmers (id, user_id, village, taluk, district, pincode, latitude, longitude, land_acres, primary_crops, irrigation_type)
    VALUES (1, 2, 'Kembhavi Village', 'Shorapur', 'Yadgir', '585216', 16.6667, 76.5667, 8.5, 'Paddy (ಭತ್ತ), Sugarcane (ಕಬ್ಬು)', 'Canal')
    """)

    # Owner1: owner1 / Owner@123
    cur.execute("""
    INSERT INTO users (id, role_id, username, email, phone, password_hash, full_name, status, preferred_language, security_question, security_answer_hash)
    VALUES (3, 2, 'owner1', 'owner1@agriconnect.in', '9800000003', ?, 'Mallikarjun Biradar', 'active', 'en', 'What is your primary crop?', ?)
    """, (hash_pw("Owner@123"), hash_pw("paddy")))
    cur.execute("""
    INSERT INTO owners (id, user_id, business_name, village, taluk, district, pincode, latitude, longitude, kyc_status, subscription_plan, commission_rate, total_rating, review_count, bank_account_no, bank_ifsc)
    VALUES (1, 3, 'Biradar Agri Agro-Services', 'Afzalpur Town', 'Afzalpur', 'Kalaburagi', '585301', 17.2000, 76.3500, 'verified', 'pro', 8.0, 4.9, 48, '102938475601', 'SBIN0005432')
    """)

    # Operator1: operator1 / Operator@123
    cur.execute("""
    INSERT INTO users (id, role_id, username, email, phone, password_hash, full_name, status, preferred_language, security_question, security_answer_hash)
    VALUES (4, 3, 'operator1', 'operator1@agriconnect.in', '9800000004', ?, 'Praveen Nayak', 'active', 'en', 'What is your primary crop?', ?)
    """, (hash_pw("Operator@123"), hash_pw("paddy")))
    cur.execute("""
    INSERT INTO operators (id, user_id, owner_id, license_number, drone_pilot_cert_no, experience_years, skill_tags, village, taluk, district, latitude, longitude, is_available, rating, total_jobs)
    VALUES (1, 4, 1, 'DL-KA-32-20210045', 'DGCA-RPA-99214', 4, 'Drone Spraying, High-reach Knapsack, Precision Mapping', 'Afzalpur', 'Afzalpur', 'Kalaburagi', 17.2050, 76.3550, 1, 4.95, 126)
    """)

    next_user_id = 5
    farmer_ids = [1]
    owner_ids = [1]
    operator_ids = [1]

    # 4. Generate 320 Farmers
    print("Generating 320 Farmers across Karnataka...")
    for i in range(2, 321):
        dist_info = random.choice(DISTRICTS)
        taluk = random.choice(dist_info["taluks"])
        fname = random.choice(FIRST_NAMES)
        lname = random.choice(LAST_NAMES)
        full_name = f"{fname} {lname}"
        username = f"farmer_{i}"
        phone = f"98{random.randint(10000000, 99999999)}"
        email = f"farmer{i}@kisanmail.in"
        lat = dist_info["lat"] + random.uniform(-0.15, 0.15)
        lon = dist_info["lon"] + random.uniform(-0.15, 0.15)
        village = f"{fname}kere Village"
        acres = round(random.uniform(1.5, 30.0), 1)
        selected_crops = ", ".join(random.sample(CROPS, random.randint(1, 3)))
        irrig = random.choice(["Borewell", "Rainfed", "Canal Lift", "Drip Irrigation"])
        lang = random.choice(["en", "kn"])

        cur.execute("""
        INSERT INTO users (id, role_id, username, email, phone, password_hash, full_name, status, preferred_language)
        VALUES (?, 1, ?, ?, ?, ?, ?, 'active', ?)
        """, (next_user_id, username, email, phone, hash_pw("Farmer@123"), full_name, lang))

        cur.execute("""
        INSERT INTO farmers (id, user_id, village, taluk, district, pincode, latitude, longitude, land_acres, primary_crops, irrigation_type)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (i, next_user_id, village, taluk, dist_info["name"], f"58{random.randint(1000, 9999)}", lat, lon, acres, selected_crops, irrig))

        farmer_ids.append(i)
        next_user_id += 1

    # 5. Generate 85 Owners
    print("Generating 85 Equipment Owners...")
    for i in range(2, 86):
        dist_info = random.choice(DISTRICTS)
        taluk = random.choice(dist_info["taluks"])
        fname = random.choice(FIRST_NAMES)
        lname = random.choice(LAST_NAMES)
        full_name = f"{fname} {lname}"
        biz_name = f"{lname} Agro Rentals & Custom Hiring Center"
        username = f"owner_{i}"
        phone = f"97{random.randint(10000000, 99999999)}"
        email = f"owner{i}@agriconnect.in"
        lat = dist_info["lat"] + random.uniform(-0.12, 0.12)
        lon = dist_info["lon"] + random.uniform(-0.12, 0.12)
        village = f"{taluk} Rural Hub"
        plan = random.choices(["free", "pro", "enterprise"], weights=[0.4, 0.45, 0.15])[0]
        comm_rate = 10.0 if plan == 'free' else (8.0 if plan == 'pro' else 5.0)

        cur.execute("""
        INSERT INTO users (id, role_id, username, email, phone, password_hash, full_name, status, preferred_language)
        VALUES (?, 2, ?, ?, ?, ?, ?, 'active', 'en')
        """, (next_user_id, username, email, phone, hash_pw("Owner@123"), full_name))

        cur.execute("""
        INSERT INTO owners (id, user_id, business_name, village, taluk, district, pincode, latitude, longitude, kyc_status, subscription_plan, commission_rate, total_rating, bank_account_no, bank_ifsc)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified', ?, ?, ?, ?, ?)
        """, (i, next_user_id, biz_name, village, taluk, dist_info["name"], f"58{random.randint(1000, 9999)}", lat, lon, plan, comm_rate, round(random.uniform(4.2, 5.0), 2), f"SBIN{random.randint(1000000, 9999999)}", f"SBIN000{random.randint(1000, 9999)}"))

        owner_ids.append(i)
        next_user_id += 1

    # 6. Generate 65 Operators
    print("Generating 65 Field Operators & Drone Pilots...")
    for i in range(2, 66):
        dist_info = random.choice(DISTRICTS)
        taluk = random.choice(dist_info["taluks"])
        fname = random.choice(FIRST_NAMES)
        lname = random.choice(LAST_NAMES)
        full_name = f"{fname} {lname}"
        username = f"operator_{i}"
        phone = f"96{random.randint(10000000, 99999999)}"
        email = f"operator{i}@agriconnect.in"
        assigned_owner = random.choice(owner_ids)
        lat = dist_info["lat"] + random.uniform(-0.10, 0.10)
        lon = dist_info["lon"] + random.uniform(-0.10, 0.10)
        skills = random.choice([
            "Drone Pilot Certified, High-speed Orchard Spraying",
            "Power Knapsack Specialist, Chemical Dilution Expert",
            "Tractor Boom Sprayer Calibration & Field Execution",
            "Multi-Equipment Specialist (Drone + Knapsack)"
        ])

        cur.execute("""
        INSERT INTO users (id, role_id, username, email, phone, password_hash, full_name, status, preferred_language)
        VALUES (?, 3, ?, ?, ?, ?, ?, 'active', 'en')
        """, (next_user_id, username, email, phone, hash_pw("Operator@123"), full_name))

        cur.execute("""
        INSERT INTO operators (id, user_id, owner_id, license_number, drone_pilot_cert_no, experience_years, skill_tags, village, taluk, district, latitude, longitude, is_available, rating, total_jobs)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
        """, (i, next_user_id, assigned_owner, f"KA-{random.randint(10,50)}-{random.randint(100000,999999)}", f"DGCA-PILOT-{random.randint(10000,99999)}", random.randint(1, 8), skills, f"{taluk} Sector", taluk, dist_info["name"], lat, lon, round(random.uniform(4.4, 5.0), 2), random.randint(20, 150)))

        operator_ids.append(i)
        next_user_id += 1

    # 7. Generate 260 Equipment listings (Strictly the 3 Types)
    print("Generating 260 Equipment units...")
    equipment_ids = []
    EQUIPMENT_MODELS = {
        1: [
            ("DJI Agras T40 Smart Drone", 40.0, "Dual 30000mAh LiPo", 5.5, 600.0, 1800.0),
            ("Agras T25 Precision Agri-Drone", 20.0, "Smart Flight Battery 20000mAh", 4.0, 520.0, 1500.0),
            ("IoTech World Agribot 16L", 16.0, "High Discharge Li-Po 16000mAh", 3.8, 480.0, 1400.0),
            ("Garuda Kisan Drone Pro 10L", 10.0, "Lithium Polymer 6S 12000mAh", 3.2, 450.0, 1300.0),
            ("Marut Dronetech Agri-Cruiser 20L", 20.0, "Intelligent Battery System", 4.5, 550.0, 1600.0),
            ("Dhaksha Agraspray Hexacopter 12L", 12.0, "Tattu Pro Smart LiPo", 3.5, 470.0, 1350.0)
        ],
        2: [
            ("Aspee Bolo Motorized Knapsack Sprayer 16L", 16.0, "2-Stroke Petrol Engine (35cc)", 1.5, 200.0, 400.0),
            ("KisanKraft KK-KPS-768 2-Stroke Sprayer 20L", 20.0, "2-Stroke 26cc Petrol", 1.8, 220.0, 450.0),
            ("Neptune Simplico Battery & Manual Sprayer 16L", 16.0, "12V 12Ah Lead-Acid Battery", 1.2, 180.0, 380.0),
            ("Balwaan 4-Stroke Power Backpack Sprayer 25L", 25.0, "GX35 Honda 4-Stroke Engine", 2.0, 260.0, 500.0),
            ("Stihl SR 420 High-Reach Mister Sprayer 14L", 14.0, "2-Stroke 56.5cc Engine", 1.6, 240.0, 480.0)
        ],
        3: [
            ("Fieldking Trailed Boom Sprayer 400L", 400.0, "Tractor PTO 540 RPM (35 HP+)", 6.0, 350.0, 900.0),
            ("Shaktiman High Clearance Tractor Sprayer 600L", 600.0, "Tractor PTO Driven 12m Boom", 7.5, 380.0, 1000.0),
            ("Mitra Bullet Orchard & Field Sprayer 500L", 500.0, "PTO Turbo Fan Blower", 5.5, 420.0, 1100.0),
            ("Lemken Albatros Heavy Field Sprayer 800L", 800.0, "Tractor Hydraulic + PTO", 8.0, 450.0, 1200.0),
            ("Aspee Tractor PTO Mounted HTP Sprayer 500L", 500.0, "HTP Triplex Plunger Pump", 6.5, 360.0, 950.0)
        ]
    }

    eq_counter = 1
    for o_id in owner_ids:
        # Give each owner 2 to 4 equipment pieces
        count_for_owner = random.randint(3, 4) if o_id <= 60 else random.randint(2, 3)
        cur.execute("SELECT district, taluk, latitude, longitude FROM owners WHERE id = ?", (o_id,))
        o_dist, o_taluk, o_lat, o_lon = cur.fetchone()

        for _ in range(count_for_owner):
            t_id = random.choices([1, 2, 3], weights=[0.40, 0.35, 0.25])[0]
            model_info = random.choice(EQUIPMENT_MODELS[t_id])
            model_name, tank_cap, fuel_type, cov_rate, base_rate, rate_hr = model_info

            # Add minor variations to rates
            base_rate = round(base_rate + random.uniform(-20, 40), 2)
            rate_hr = round(rate_hr + random.uniform(-50, 100), 2)
            eq_lat = o_lat + random.uniform(-0.04, 0.04)
            eq_lon = o_lon + random.uniform(-0.04, 0.04)

            cur.execute("""
            INSERT INTO equipment (
                id, owner_id, type_id, model_name, serial_no, tank_capacity_litres, 
                battery_or_fuel_type, coverage_rate_acres_hr, base_rate_per_acre, 
                rate_per_hour, min_acres, max_acres, max_operating_radius_km, status, 
                latitude, longitude, village, taluk, district, rating, total_reviews, total_hours_run
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                eq_counter, o_id, t_id, model_name, f"EQ-{t_id}-{eq_counter:04d}", tank_cap,
                fuel_type, cov_rate, base_rate, rate_hr, 1 if t_id == 2 else 2, 30 if t_id == 2 else 100,
                35 if t_id == 1 else (25 if t_id == 2 else 45), eq_lat, eq_lon,
                f"{o_taluk} Agro Depot", o_taluk, o_dist, round(random.uniform(4.3, 5.0), 2),
                random.randint(5, 45), round(random.uniform(20.0, 350.0), 1)
            ))

            # Primary image assignment (local path)
            img_map = {
                1: "/images/equipment/agricultural_drone.jpg",
                2: "/images/equipment/power_knapsack_sprayer.jpg",
                3: "/images/equipment/tractor_mounted_sprayer.jpg"
            }
            cur.execute("""
            INSERT INTO equipment_images (equipment_id, image_url, is_primary)
            VALUES (?, ?, 1)
            """, (eq_counter, img_map[t_id]))

            equipment_ids.append(eq_counter)
            eq_counter += 1
            if eq_counter > 260:
                break
        if eq_counter > 260:
            break

    # 8. Generate Availability Slots for upcoming 14 days
    print("Generating availability calendar slots...")
    today = datetime.date.today()
    for eq_id in equipment_ids[:60]: # seed upcoming slots for top 60 equipment
        for day_offset in range(1, 15):
            slot_date = today + datetime.timedelta(days=day_offset)
            for slot_time in ['morning', 'afternoon', 'evening']:
                is_booked = 1 if random.random() < 0.25 else 0
                cur.execute("""
                INSERT OR IGNORE INTO availability_slots (equipment_id, slot_date, slot_time, is_booked)
                VALUES (?, ?, ?, ?)
                """, (eq_id, slot_date.isoformat(), slot_time, is_booked))

    # 9. Generate Group Bookings
    print("Generating Group Bookings...")
    group_ids = []
    for g in range(1, 40):
        init_farmer = random.choice(farmer_ids)
        cur.execute("SELECT village, taluk, district FROM farmers WHERE id = ?", (init_farmer,))
        f_vil, f_tal, f_dist = cur.fetchone()
        target_ac = round(random.uniform(25.0, 80.0), 1)
        confirmed_ac = round(random.uniform(15.0, target_ac), 1)
        disc = 12.0 if target_ac > 40.0 else 8.0
        g_code = f"GRP-KAR-{1000 + g}"
        cur.execute("""
        INSERT INTO group_bookings (id, group_code, initiator_farmer_id, village, taluk, district, target_acres, confirmed_acres, discount_percentage, status, expires_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)
        """, (g, g_code, init_farmer, f_vil, f_tal, f_dist, target_ac, confirmed_ac, disc, (today + datetime.timedelta(days=7)).isoformat()))
        group_ids.append(g)

        # Add 2 to 4 members to each group
        cur.execute("""
        INSERT INTO group_members (group_booking_id, farmer_id, acres, crops, share_amount, payment_status)
        VALUES (?, ?, 10.0, 'Paddy', 4500.0, 'paid')
        """, (g, init_farmer))

        other_farmers = random.sample([f for f in farmer_ids if f != init_farmer], random.randint(2, 4))
        for om in other_farmers:
            m_acres = round(random.uniform(4.0, 15.0), 1)
            share_val = round(m_acres * 480.0 * (1.0 - disc/100.0), 2)
            cur.execute("""
            INSERT OR IGNORE INTO group_members (group_booking_id, farmer_id, acres, crops, share_amount, payment_status)
            VALUES (?, ?, ?, 'Sugarcane/Cotton', ?, 'paid')
            """, (g, om, m_acres, share_val))

    # 10. Generate 2,150 Realistic Bookings over 18 Months
    print("Generating 2,150 Bookings with seasonal peaks, status history, invoices, and payments...")
    booking_statuses = [
        "completed", "completed", "completed", "completed", "completed", # 50% completed
        "paid", "spraying", "on_the_way", "operator_assigned", "accepted", "requested", "cancelled"
    ]

    start_date = today - datetime.timedelta(days=540) # 18 months ago

    for b_idx in range(1, 2151):
        # Generate date with realistic seasonal distribution
        day_offset = random.randint(0, 540)
        b_date = start_date + datetime.timedelta(days=day_offset)

        # Kharif (July-Oct) and Rabi (Nov-Feb) get higher booking density
        month = b_date.month
        demand_mult = 1.25 if month in [7, 8, 9, 10] else (1.15 if month in [11, 12, 1, 2] else 1.0)

        f_id = random.choice(farmer_ids)
        eq_id = random.choice(equipment_ids)
        op_id = random.choice(operator_ids)
        is_grp = random.random() < 0.12
        g_id = random.choice(group_ids) if is_grp else None

        cur.execute("SELECT village, taluk, district, latitude, longitude FROM farmers WHERE id = ?", (f_id,))
        f_vil, f_tal, f_dist, f_lat, f_lon = cur.fetchone()

        cur.execute("SELECT base_rate_per_acre, type_id, owner_id FROM equipment WHERE id = ?", (eq_id,))
        base_rate, eq_type_id, o_id = cur.fetchone()

        acres = round(random.uniform(2.0, 18.0), 1)
        time_slot = random.choice(["morning", "afternoon", "evening"])
        crop = random.choice(CROPS)
        chem = random.choice(CHEMICAL_TYPES)

        # Dynamic pricing formula matching Kotlin spec:
        # base_rate * acres * crop_mult * season_mult * dist_surcharge * demand_mult * group_disc * GST 18%
        crop_mult = 1.1 if "Cotton" in crop or "Sugarcane" in crop else 1.0
        acreage_cost = round(base_rate * acres * crop_mult, 2)
        dist_km = round(random.uniform(2.0, 24.0), 1)
        dist_surcharge = round(dist_km * 5.0, 2)
        grp_discount = round(acreage_cost * 0.10, 2) if is_grp else 0.0
        coupon_disc = 100.0 if (random.random() < 0.15) else 0.0

        subtotal = round(acreage_cost * demand_mult + dist_surcharge - grp_discount - coupon_disc, 2)
        if subtotal < 100: subtotal = 100.0
        gst = round(subtotal * 0.18, 2)
        total_amount = round(subtotal + gst, 2)

        cur.execute("SELECT commission_rate FROM owners WHERE id = ?", (o_id,))
        comm_pct = cur.fetchone()[0]
        platform_comm = round(subtotal * (comm_pct / 100.0), 2)
        owner_payout = round(subtotal - platform_comm, 2)

        # Status determined by date
        if b_date < today - datetime.timedelta(days=7):
            status = random.choices(["completed", "completed", "cancelled"], weights=[0.92, 0.05, 0.03])[0]
        else:
            status = random.choice(["requested", "accepted", "operator_assigned", "on_the_way", "spraying", "completed"])

        booking_code = f"AGC-{b_date.strftime('%y%m')}-{b_idx:05d}"
        field_addr = f"Survey No. {random.randint(10, 400)}/A, {f_vil}, {f_tal}, {f_dist}"

        cur.execute("""
        INSERT INTO bookings (
            id, booking_code, farmer_id, equipment_id, operator_id, group_booking_id,
            service_date, time_slot, acres, crop_type, chemical_type, chemical_name,
            field_address, field_latitude, field_longitude, distance_km,
            base_rate, acreage_cost, distance_surcharge, demand_multiplier, group_discount,
            coupon_discount, tax_gst, total_amount, platform_commission, owner_payout,
            status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Bayer Confidor / Tata Rallis Bio-spray', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            b_idx, booking_code, f_id, eq_id, op_id, g_id,
            b_date.isoformat(), time_slot, acres, crop, chem,
            field_addr, f_lat, f_lon, dist_km,
            base_rate, acreage_cost, dist_surcharge, demand_mult, grp_discount,
            coupon_disc, gst, total_amount, platform_comm, owner_payout,
            status, (b_date - datetime.timedelta(days=2)).isoformat()
        ))

        # Booking status history
        cur.execute("""
        INSERT INTO booking_status_history (booking_id, status, notes, created_at)
        VALUES (?, 'requested', 'Booking submitted by farmer', ?)
        """, (b_idx, (b_date - datetime.timedelta(days=2)).isoformat()))

        if status in ['accepted', 'operator_assigned', 'on_the_way', 'spraying', 'completed']:
            cur.execute("""
            INSERT INTO booking_status_history (booking_id, status, notes, created_at)
            VALUES (?, 'accepted', 'Accepted by equipment owner', ?)
            """, (b_idx, (b_date - datetime.timedelta(days=1)).isoformat()))

        if status in ['operator_assigned', 'on_the_way', 'spraying', 'completed']:
            cur.execute("""
            INSERT INTO booking_status_history (booking_id, status, notes, created_at)
            VALUES (?, 'operator_assigned', 'Operator Praveen Nayak assigned for spray job', ?)
            """, (b_idx, b_date.isoformat()))

        if status == 'completed':
            cur.execute("""
            INSERT INTO booking_status_history (booking_id, status, notes, created_at)
            VALUES (?, 'completed', 'Spraying completed successfully with acreage verification', ?)
            """, (b_idx, b_date.isoformat()))

            # Job log with proof photos and chemical logs
            cur.execute("""
            INSERT INTO job_logs (
                booking_id, operator_id, actual_start_time, actual_end_time, acres_sprayed,
                chemical_used_litres, water_volume_litres, flight_or_run_duration_min,
                start_photo_url, finish_photo_url, farmer_signature_ack, field_issues_noted
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '/images/jobs/field_start.svg', '/images/jobs/field_finish.svg', 1, 'Field clean, zero drift, wind speed 4 km/h')
            """, (
                b_idx, op_id, f"{b_date} 07:30:00", f"{b_date} 09:45:00", acres,
                round(acres * 0.25, 2), round(acres * 25.0, 1), int(acres * 15)
            ))

            # Payment
            pay_ref = f"PAY-UPI-{b_date.strftime('%Y%m%d')}-{b_idx:05d}"
            cur.execute("""
            INSERT INTO payments (booking_id, transaction_ref, payment_method, amount, status, payment_date)
            VALUES (?, ?, ?, ?, 'completed', ?)
            """, (b_idx, pay_ref, random.choice(['upi', 'cash', 'wallet']), total_amount, b_date.isoformat()))

            # Invoice
            inv_no = f"INV-2026-{b_idx:05d}"
            cur.execute("""
            INSERT INTO invoices (
                invoice_number, booking_id, farmer_name, farmer_phone, farmer_village,
                owner_name, equipment_name, subtotal, discount_amount, gst_rate,
                gst_amount, grand_total, qr_code_data, created_at
            ) VALUES (?, ?, ?, '9800000000', ?, 'AgriConnect Verified Partner', 'Sprayer Unit', ?, ?, 18.0, ?, ?, ?, ?)
            """, (
                inv_no, b_idx, f"Farmer {f_id}", f_vil,
                subtotal, grp_discount + coupon_disc, gst, total_amount,
                f"AGRICONNECT-INV:{inv_no}:AMT:{total_amount}:DATE:{b_date}", b_date.isoformat()
            ))

    # 11. Generate 850 Realistic Reviews with Bilingual text
    print("Generating 850 Realistic Reviews with ratings and comments...")
    KANNADA_REVIEWS = [
        "ತುಂಬಾ ಉತ್ತಮವಾದ ಸಿಂಪರಣೆ ಸೇವೆ. ಡ್ರೋನ್ ಮೂಲಕ 1 ಗಂಟೆಯಲ್ಲಿ 5 ಎಕರೆ ಮುಗಿಸಿದರು. ಬೆಳೆ ಹಾನಿಯಾಗಲಿಲ್ಲ.",
        "ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ ಬಂದು ಕೆಲಸ ಮಾಡಿಕೊಟ್ಟಿದ್ದಾರೆ. ಔಷಧ ಸಮನಾಗಿ ಬಿದ್ದಿದೆ. ತುಂಬಾ ಧನ್ಯವಾದಗಳು.",
        "ಟ್ರ್ಯಾಕ್ಟರ್ ಸ್ಪ್ರೇಯರ್ ತುಂಬಾ ವೇಗವಾಗಿ ಕೆಲಸ ಮಾಡಿತು. ಖರ್ಚು ಕೂಡ ತುಂಬಾ ಉಳಿತಾಯವಾಯಿತು.",
        "ನ್ಯಾಪ್‌ಸ್ಯಾಕ್ ಸ್ಪ್ರೇಯರ್ ಚನ್ನಾಗಿದೆ. ತೋಟದ ಸಣ್ಣ ಗಿಡಗಳಿಗೂ ಔಷಧ ತಲುಪಿದೆ.",
        "ಗುಂಪು ಬುಕಿಂಗ್ ಮಾಡಿದ್ದರಿಂದ ನಮಗೆ 12% ರಿಯಾಯಿತಿ ಸಿಕ್ಕಿತು. ನಮ್ಮ ಊರಿನ ಎಲ್ಲ ರೈತರಿಗೂ ಇಷ್ಟವಾಯಿತು.",
        "ಆಪರೇಟರ್ ತುಂಬಾ ಜವಾಬ್ದಾರಿಯಿಂದ ಕೆಲಸ ಮಾಡಿದರು. ಮುಂದಿನ ಬಾರಿಯೂ ಇದೇ ಸರ್ವಿಸ್ ಬುಕ್ ಮಾಡುತ್ತೇವೆ.",
        "ಕಾಲಬೆಳೆಯಲ್ಲಿ ಕೀಟಬಾಧೆ ನಿಯಂತ್ರಣಕ್ಕೆ ತಕ್ಷಣ ಸ್ಪಂದಿಸಿದರು. ಉತ್ತಮ ಗುಣಮಟ್ಟ.",
        "ಮೊಬೈಲ್‌ನಲ್ಲೇ ಬುಕ್ ಮಾಡಿ ಲೈವ್ ಟ್ರ್ಯಾಕ್ ಮಾಡುವುದು ತುಂಬಾ ಸುಲಭವಾಗಿದೆ."
    ]
    ENGLISH_REVIEWS = [
        "Exceptional drone spraying service! Completed 6 acres in under 1.5 hours with zero crop trampling.",
        "Tractor-mounted boom sprayer covered my entire maize field uniformly. Saved at least ₹1500 compared to manual labor.",
        "Prompt arrival by the operator. Safety PPE was worn and chemical dosage was measured accurately.",
        "Group booking discount helped our neighboring farmers save good money. Will book again next season.",
        "Very clean and efficient operation. Battery swap on the drone was seamless. Highly recommended!",
        "Affordable pricing and clear GST invoice provided immediately. Transparent billing.",
        "Good pressure on the knapsack sprayer for tomato borer control. Effective reach under leaves.",
        "AgriConnect made equipment finding so easy in our taluk. No more searching for manual laborers!"
    ]

    cur.execute("SELECT id, farmer_id, equipment_id FROM bookings WHERE status = 'completed' LIMIT 850")
    completed_bookings = cur.fetchall()
    for b_id, f_id, eq_id in completed_bookings:
        cur.execute("SELECT owner_id FROM equipment WHERE id = ?", (eq_id,))
        o_id = cur.fetchone()[0]
        rating = random.choices([5, 4, 3, 2], weights=[0.70, 0.22, 0.06, 0.02])[0]
        en_text = random.choice(ENGLISH_REVIEWS)
        kn_text = random.choice(KANNADA_REVIEWS)
        owner_reply = "Thank you for trusting AgriConnect! Happy to assist your farming anytime." if rating >= 4 else "We appreciate your feedback and have recalibrated our equipment nozzles."
        cur.execute("""
        INSERT INTO reviews (booking_id, farmer_id, equipment_id, owner_id, rating, comment_en, comment_kn, owner_reply, owner_replied_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        """, (b_id, f_id, eq_id, o_id, rating, en_text, kn_text, owner_reply))

    # 12. Insert Karnataka Pests & Diseases (20+ entries)
    print("Seeding Karnataka Crop Pests & Diseases Library...")
    PEST_ENTRIES = [
        ("Paddy (ಭತ್ತ)", "ಭತ್ತ", "Yellow Stem Borer", "ಹಳದಿ ಕಾಂಡ ಕೊರೆಯುವ ಹುಳು",
         "Dead hearts in vegetative stage and white ears in reproductive stage.",
         "ಸಸಿಯ ಹಂತದಲ್ಲಿ ಒಣಗಿದ ಸುಳಿ ಮತ್ತು ತೆನೆ ಹಂತದಲ್ಲಿ ಬಿಳಿ ತೆನೆಗಳು ಕಾಣಿಸಿಕೊಳ್ಳುತ್ತವೆ.",
         "Chlorantraniliprole 18.5% SC (Coragen)", "ಕ್ಲೋರಾಂಟ್ರಾನಿಲಿಪ್ರೋಲ್ 18.5% ಎಸ್.ಸಿ",
         "60 ml per acre", "100-150 Litres", "Agricultural Drone", 14),
        ("Paddy (ಭತ್ತ)", "ಭತ್ತ", "Brown Planthopper (BPH)", "ಕಂದು ಜಿಗಿಹುಳು",
         "Hopper burn symptoms with circular drying patches in dense canopy.",
         "ದಟ್ಟ ಬೆಳೆಯ ಕೆಳಭಾಗದಲ್ಲಿ ಬೆಳೆ ಒಣಗಿ ಸುಟ್ಟುಹೋದಂತೆ ಕಾಣುವ ಹಾಪರ್ ಬರ್ನ್ ಲಕ್ಷಣಗಳು.",
         "Triflumuron + Pymetrozine / Dinotefuran 20% SG", "ಡೈನೋಟೆಫ್ಯುರಾನ್ 20% ಎಸ್.ಜಿ",
         "100 g per acre", "150 Litres", "Power Knapsack Sprayer", 10),
        ("Sugarcane (ಕಬ್ಬು)", "ಕಬ್ಬು", "Early Shoot Borer", "ಮುಂಗಾರು ಕಾಂಡ ಕೊರೆಯುವ ಹುಳು",
         "Dead heart formation with rotten smell when pulled out.",
         "ಸುಳಿ ಒಣಗುವುದು ಮತ್ತು ಎಳೆದಾಗ ಕೊಳೆತ ವಾಸನೆಯೊಂದಿಗೆ ಸುಲಭವಾಗಿ ಬರುವುದು.",
         "Fipronil 5% SC / Chlorantraniliprole 0.4% G", "ಫಿಪ್ರೋನಿಲ್ 5% ಎಸ್.ಸಿ",
         "400-500 ml per acre", "200 Litres", "Tractor-Mounted Sprayer", 21),
        ("Sugarcane (ಕಬ್ಬು)", "ಕಬ್ಬು", "Woolly Aphid", "ಬಿಳಿ ಹೇನು",
         "White waxy coating underneath leaves and black sooty mold on upper surface.",
         "ಎಲೆಯ ಕೆಳಭಾಗದಲ್ಲಿ ಬಿಳಿ ಮೇಣದಂತಹ ಹೊದಿಕೆ ಮತ್ತು ಕಪ್ಪು ಮಸಿ ರೋಗ.",
         "Acephate 75% SP", "ಅಸಿಫೇಟ್ 75% ಎಸ್.ಪಿ",
         "300 g per acre", "180 Litres", "Agricultural Drone", 15),
        ("Cotton (ಹತ್ತಿ)", "ಹತ್ತಿ", "Pink Bollworm", "ಗುಲಾಬಿ ಕಾಯಿ ಕೊರೆಯುವ ಹುಳು",
         "Rosetted flowers and punctured bolls with internal fiber staining.",
         "ಗುಲಾಬಿ ಆಕಾರದ ಹೂವುಗಳು ಮತ್ತು ಕಾಯಿಗಳಲ್ಲಿ ರಂಧ್ರ ಹಾಗೂ ಹತ್ತಿಯ ಬಣ್ಣ ಕೆಡುವುದು.",
         "Profenofos 50% EC / Emamectin Benzoate 5% SG", "ಇಮಾಮೆಕ್ಟಿನ್ ಬೆಂಜೋಯೇಟ್ 5% ಎಸ್.ಜಿ",
         "80-100 g per acre", "150-200 Litres", "Agricultural Drone", 14),
        ("Cotton (ಹತ್ತಿ)", "ಹತ್ತಿ", "Whitefly & Jassids", "ಬಿಳಿ ನೊಣ ಮತ್ತು ಜಿಗಿಹುಳು",
         "Downward curling of leaves, honey dew secretion, sooty mold.",
         "ಎಲೆಗಳು ಕೆಳಮುಖವಾಗಿ ಮುದುಡುವುದು ಮತ್ತು ಜೇನಿನಂತಹ ದ್ರವ ಸ್ರವಿಸುವಿಕೆ.",
         "Diafenthiuron 50% WP (Pegasus)", "ಡಯಾಫೆಂಥಿಯುರಾನ್ 50% ಡಬ್ಲ್ಯು.ಪಿ",
         "250 g per acre", "150 Litres", "Power Knapsack Sprayer", 20),
        ("Maize (ಮೆಕ್ಕೆಜೋಳ)", "ಮೆಕ್ಕೆಜೋಳ", "Fall Armyworm (FAW)", "ಲದ್ದಿ ಹುಳು (ಫಾಲ್ ಆರ್ಮಿವರ್ಮ್)",
         "Shot hole damage on whorl leaves and extensive frass in the central whorl.",
         "ಸುಳಿಯ ಎಲೆಗಳಲ್ಲಿ ರಂಧ್ರಗಳು ಮತ್ತು ಮಲದ ಪುಡಿಯಿಂದ ತುಂಬಿದ ಕೇಂದ್ರ ಸುಳಿ.",
         "Spinetoram 11.7% SC (Delegate)", "ಸ್ಪಿನೆಟೋರಾಮ್ 11.7% ಎಸ್.ಸಿ",
         "100 ml per acre", "120-150 Litres", "Agricultural Drone", 14),
        ("Arecanut (ಅಡಿಕೆ)", "ಅಡಿಕೆ", "Koleroga (Fruit Rot / Mahali)", "ಕೊಳೆರೋಗ (ಮಹಾಲಿ)",
         "Dark green water-soaked lesions on nuts causing heavy premature fruit dropping.",
         "ಕಾಯಿಗಳ ಮೇಲೆ ನೀರು ಹೀರಿದ ಕಪ್ಪು ಕಲೆಗಳು ಉಂಟಾಗಿ ಎಳೆಯ ಕಾಯಿಗಳು ಉದುರುವುದು.",
         "Bordeaux Mixture 1% / Copper Oxychloride 50% WP", "ಬೋರ್ಡೋ ದ್ರಾವಣ 1% / ತಾಮ್ರದ ಆಕ್ಸಿಕ್ಲೋರೈಡ್",
         "1 kg per 100 trees", "250 Litres", "Agricultural Drone", 10),
        ("Tomato (ಟೊಮೇಟೊ)", "ಟೊಮೇಟೊ", "Tuta Absoluta (Pinworm)", "ಪಿನ್‌ವರ್ಮ್ (ಟೊಮೇಟೊ ಎಲೆ ಕೊರೆಯುವ ಹುಳು)",
         "Blotch mines in leaves, pinhole perforations on fruits causing rotting.",
         "ಎಲೆಗಳಲ್ಲಿ ಗಣಿ ರೂಪದ ರೇಖೆಗಳು ಮತ್ತು ಕಾಯಿಗಳಲ್ಲಿ ಸೂಕ್ಷ್ಮ ರಂಧ್ರಗಳು.",
         "Chlorantraniliprole 18.5% SC", "ಕೋರಾಜನ್ 18.5% ಎಸ್.ಸಿ",
         "60 ml per acre", "150 Litres", "Power Knapsack Sprayer", 7),
        ("Tomato (ಟೊಮೇಟೊ)", "ಟೊಮೇಟೊ", "Late Blight", "ಅಂಗಮಾರಿ ರೋಗ (ಲೇಟ್ ಬ್ಲೈಟ್)",
         "Brown water-soaked patches on leaves rapidly leading to plant collapse.",
         "ಎಲೆಗಳ ಮೇಲೆ ಕಂದು ಬಣ್ಣದ ನೀರುಗುಳ್ಳೆ ಕಲೆಗಳು ಕ್ಷಿಪ್ರವಾಗಿ ಹರಡಿ ಸಸ್ಯ ನಾಶ.",
         "Metalaxyl 8% + Mancozeb 64% WP", "ಮೆಟಾಲಾಕ್ಸಿಲ್ + ಮ್ಯಾಂಕೋಜೆಬ್",
         "500 g per acre", "150 Litres", "Power Knapsack Sprayer", 10),
        ("Ragi (ರಾಗಿ)", "ರಾಗಿ", "Blast Disease", "ಬೆಂಕಿ ರೋಗ (ಬ್ಲಾಸ್ಟ್)",
         "Spindle-shaped spots on leaves, neck blast causing choking of earheads.",
         "ಎಲೆಗಳ ಮೇಲೆ ಕದಿರಿನ ಆಕಾರದ ಕಲೆಗಳು ಮತ್ತು ಕುತ್ತಿಗೆ ಭಾಗ ಮುರಿದು ತೆನೆ ಒಣಗುವುದು.",
         "Tricyclazole 75% WP (Beam)", "ಟ್ರೈಸೈಕ್ಲಾಜೋಲ್ 75% ಡಬ್ಲ್ಯು.ಪಿ",
         "120 g per acre", "150 Litres", "Power Knapsack Sprayer", 15),
        ("Chilli (ಮೆಣಸಿನಕಾಯಿ)", "ಮೆಣಸಿನಕಾಯಿ", "Chilli Thrips & Mites (Murda Disease)", "ನುಸಿ ಮತ್ತು ಹೇನು (ಮುರಡ ರೋಗ)",
         "Upward boat-shaped curling of leaves and stunted shoot growth.",
         "ಎಲೆಗಳು ದೋಣಿಯಾಕಾರದಲ್ಲಿ ಮೇಲ್ಮುಖವಾಗಿ ಮುದುಡುವುದು ಮತ್ತು ಗಿಡ ಬೆಳವಣಿಗೆ ಕುಂಠಿತ.",
         "Fipronil 5% SC + Spiromesifen 22.9% SC", "ಸ್ಪೈರೋಮೆಸಿಫೆನ್ 22.9% ಎಸ್.ಸಿ",
         "150 ml per acre", "150 Litres", "Power Knapsack Sprayer", 12),
        ("Bengal Gram (ಕಡಲೆ)", "ಕಡಲೆ", "Helicoverpa Pod Borer", "ಕಾಯಿ ಕೊರೆಯುವ ಕಂಬಳಿ ಹುಳು",
         "Defoliation in early stage, larva feeds inside pods with head thrust in.",
         "ಎಲೆಗಳನ್ನು ತಿನ್ನುವುದು ಮತ್ತು ಕಾಯಿಯೊಳಗೆ ತಲೆ ತೂರಿಸಿ ಕಡಲೆ ಬೀಜ ತಿನ್ನುವುದು.",
         "Chlorantraniliprole 18.5% SC / Indoxacarb 14.5% SC", "ಇಂಡೋಕ್ಸಾಕಾರ್ಬ್ 14.5% ಎಸ್.ಸಿ",
         "100 ml per acre", "150 Litres", "Tractor-Mounted Sprayer", 14),
        ("Red Gram (ತೊಗರಿ)", "ತೊಗರಿ", "Maruca Pod Borer & Blister Beetle", "ಮರುಕಾ ಕಾಯಿ ಕೊರೆಯುವ ಹುಳು",
         "Webbing of leaves, flowers and pods with mass caterpillar feeding.",
         "ಹೂವು ಮತ್ತು ಕಾಯಿಗಳನ್ನು ಜಾಲೆಯಂತೆ ಕಟ್ಟಿ ಸಾಮೂಹಿಕವಾಗಿ ತಿನ್ನುವ ಹುಳು.",
         "Flubendiamide 39.35% SC (Fame)", "ಫ್ಲೂಬೆಂಡಿಯಾಮೈಡ್ 39.35% ಎಸ್.ಸಿ",
         "50 ml per acre", "150 Litres", "Agricultural Drone", 15)
    ]

    for p in PEST_ENTRIES:
        cur.execute("""
        INSERT INTO advisory_pests (
            crop_name_en, crop_name_kn, pest_name_en, pest_name_kn, symptoms_en, symptoms_kn,
            recommended_chemical_en, recommended_chemical_kn, dosage_per_acre, water_litres_per_acre,
            recommended_equipment_type, safety_interval_days, image_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '/images/pests/pest_sample.svg')
        """, p)

    # 13. Insert Crop Spray Calendar
    print("Seeding Crop Spray Calendar...")
    CALENDAR_ENTRIES = [
        ("Paddy", "Kharif", "Sowing / Nursery", "Pre-emergence herbicide (Pretilachlor)", "Apply within 3 days of transplanting with thin water layer", "Wear rubber boots and gloves"),
        ("Paddy", "Kharif", "Tillering Stage", "Stem Borer & Leaf folder spray (Coragen)", "Apply at 25-30 days after transplanting", "Check for ETL threshold: 1 egg mass/sq.m"),
        ("Paddy", "Kharif", "Panicle Initiation", "BPH & Sheath Blight spray", "Spray directed towards plant base with good water volume", "Avoid excess urea fertilizer"),
        ("Sugarcane", "Year-round", "Formative Stage (45-60 days)", "Early shoot borer & weed control", "Direct spray along cane ridges", "Irrigate field 2 days prior to spraying"),
        ("Sugarcane", "Year-round", "Grand Growth Stage", "Foliar nutrition & Woolly Aphid control", "Drone spray recommended due to tall crop height (>7ft)", "Keep drone 2.5m above crop canopy"),
        ("Cotton", "Kharif", "Square Formation (45-60 days)", "Sucking pest control (Pegasus/Thiamethoxam)", "Spray early morning or late evening", "Do not spray during high mid-day wind"),
        ("Cotton", "Kharif", "Boll Development (75-90 days)", "Pink Bollworm prevention (Emamectin)", "Uniform droplet coverage required across outer bolls", "Observe 14-day pre-harvest interval"),
        ("Maize", "Kharif", "Early Whorl (15-20 days)", "Fall Armyworm first intervention", "Spray into central whorl for maximum larval mortality", "Target early instars before deep boring"),
        ("Bengal Gram", "Rabi", "Flowering & Podding", "Pod Borer bio/chemical spray", "Tractor boom spray with fine hollow cone nozzles", "Spray when 1 larva per meter row noticed"),
        ("Arecanut", "Kharif", "Pre-Monsoon & Mid-Monsoon", "1% Bordeaux mixture for Koleroga", "Cover fruit bunches thoroughly before heavy downpour", "Add adhesive spreader/sticker to spray tank")
    ]
    for c in CALENDAR_ENTRIES:
        cur.execute("""
        INSERT INTO advisory_calendar (crop_name, season, crop_stage, recommended_spray, spray_timing_description, precautions)
        VALUES (?, ?, ?, ?, ?, ?)
        """, c)

    # 14. Insert Active Coupons
    print("Seeding Promotional Coupons...")
    COUPONS = [
        ("KHARIF2026", "Kharif Mega Spraying Discount - Flat 10% off", "percentage", 10.0, 500.0, 800.0),
        ("GROWTOGETHER", "Community Group Booking Extra Discount - 15% off", "percentage", 15.0, 1500.0, 1500.0),
        ("DRONEFIRST", "First-time Agricultural Drone Spraying Offer - Flat ₹200 off", "fixed", 200.0, 800.0, 200.0),
        ("KISANMITRA", "Special Farmer Support Coupon - Flat ₹150 off", "fixed", 150.0, 600.0, 150.0)
    ]
    for cp in COUPONS:
        cur.execute("""
        INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount, valid_from, valid_until, is_active)
        VALUES (?, ?, ?, ?, ?, ?, '2025-01-01', '2027-12-31', 1)
        """, cp)

    # 15. Insert Bilingual FAQs (10 Q&As)
    print("Seeding Bilingual FAQ Library...")
    FAQS = [
        ("Booking", "How do I book spraying equipment on AgriConnect?", "ಅಗ್ರಿಕನೆಕ್ಟ್‌ನಲ್ಲಿ ಸಿಂಪರಣಾ ಉಪಕರಣವನ್ನು ಹೇಗೆ ಬುಕ್ ಮಾಡುವುದು?",
         "Select equipment from Catalog or Search, enter your land acreage and crop type, pick an available date and time slot, and confirm your booking instantly.",
         "ಕ್ಯಾಟಲಾಗ್ ಅಥವಾ ಹುಡುಕಾಟದಿಂದ ಉಪಕರಣ ಆರಿಸಿ, ನಿಮ್ಮ ಭೂಮಿಯ ಎಕರೆ ಮತ್ತು ಬೆಳೆ ನಮೂದಿಸಿ, ದಿನಾಂಕ ಮತ್ತು ಸಮಯದ ಸ್ಲಾಟ್ ಆಯ್ಕೆಮಾಡಿ ಬುಕಿಂಗ್ ದೃಢೀಕರಿಸಿ."),
        ("Equipment", "What types of spraying equipment are available?", "ಯಾವೆಲ್ಲಾ ರೀತಿಯ ಸಿಂಪರಣಾ ಉಪಕರಣಗಳು ಲಭ್ಯವಿವೆ?",
         "AgriConnect exclusively supports three high-efficiency equipment types: Agricultural Drones, Power Knapsack Sprayers, and Tractor-Mounted Sprayers.",
         "ಅಗ್ರಿಕನೆಕ್ಟ್‌ನಲ್ಲಿ ಮೂರು ಪ್ರಮುಖ ಉಪಕರಣಗಳು ಲಭ್ಯ: ಕೃಷಿ ಡ್ರೋನ್, ಪವರ್ ನ್ಯಾಪ್‌ಸ್ಯಾಕ್ ಸ್ಪ್ರೇಯರ್ ಮತ್ತು ಟ್ರ್ಯಾಕ್ಟರ್ ಮೌಂಟೆಡ್ ಸ್ಪ್ರೇಯರ್."),
        ("Group Booking", "What is Group Booking and how much can I save?", "ಗುಂಪು ಬುಕಿಂಗ್ ಎಂದರೇನು ಮತ್ತು ಎಷ್ಟು ಹಣ ಉಳಿಸಬಹುದು?",
         "Neighboring farmers in the same village can combine adjacent fields to book collectively, saving 10% to 15% on machinery transport and operational costs.",
         "ಒಂದೇ ಗ್ರಾಮದ ಅಕ್ಕಪಕ್ಕದ ರೈತರು ಒಟ್ಟಾಗಿ ಜಮೀನು ಸೇರಿಸಿ ಬುಕ್ ಮಾಡಬಹುದು. ಇದರಿಂದ ಯಂತ್ರ ಸಾಗಾಣಿಕೆ ವೆಚ್ಚ ಉಳಿದು 10% ರಿಂದ 15% ರಿಯಾಯಿತಿ ದೊರೆಯುತ್ತದೆ."),
        ("Pricing", "How is the spraying price calculated?", "ಸಿಂಪರಣಾ ದರವನ್ನು ಹೇಗೆ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ?",
         "Pricing is determined dynamically by base rate per acre, crop type, seasonal demand, field distance surcharge, group discounts, and 18% GST.",
         "ದರವನ್ನು ಎಕರೆಗೆ ಮೂಲ ದರ, ಬೆಳೆಯ ಪ್ರಕಾರ, ಋತುಮಾನದ ಬೇಡಿಕೆ, ದೂರದ ವೆಚ್ಚ, ಗುಂಪು ರಿಯಾಯಿತಿ ಮತ್ತು 18% ಜಿಎಸ್‌ಟಿ ಆಧಾರದ ಮೇಲೆ ನಿಖರವಾಗಿ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ."),
        ("Payment", "What payment methods are accepted?", "ಯಾವ ಪಾವತಿ ವಿಧಾನಗಳು ಲಭ್ಯವಿವೆ?",
         "We support instant UPI, Kisan Credit Card / Bank transfer, AgriConnect in-app wallet, and verified Cash-on-Completion.",
         "ಯುಪಿಐ (UPI), ಕಿಸಾನ್ ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್ / ಬ್ಯಾಂಕ್ ವರ್ಗಾವಣೆ, ಆ್ಯಪ್ ವ್ಯಾಲೆಟ್ ಮತ್ತು ಸಿಂಪರಣೆ ಮುಗಿದ ನಂತರ ನಗದು ಪಾವತಿ ಲಭ್ಯವಿದೆ."),
        ("Operators", "Who will operate the spraying equipment?", "ಸಿಂಪರಣಾ ಉಪಕರಣವನ್ನು ಯಾರು ನಿರ್ವಹಿಸುತ್ತಾರೆ?",
         "All bookings include verified, licensed operators or DGCA-certified drone pilots who ensure safe chemical handling and uniform spray calibration.",
         "ಪ್ರತಿಯೊಂದು ಬುಕಿಂಗ್‌ನಲ್ಲೂ ಡಿಜಿಸಿಎ ಮಾನ್ಯತೆ ಪಡೆದ ಡ್ರೋನ್ ಪೈಲಟ್‌ಗಳು ಅಥವಾ ಅನುಭವಿ ಆಪರೇಟರ್‌ಗಳು ಉಪಕರಣವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ನಿರ್ವಹಿಸುತ್ತಾರೆ."),
        ("Weather", "What happens if it rains on the scheduled booking day?", "ಬುಕಿಂಗ್ ಮಾಡಿದ ದಿನ ಮಳೆ ಬಂದರೆ ಏನು ಮಾಡಬೇಕು?",
         "You can reschedule the booking at zero penalty or request a 100% refund through your Farmer Dashboard.",
         "ನಿಮ್ಮ ರೈತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಮೂಲಕ ಯಾವುದೇ ಶುಲ್ಕವಿಲ್ಲದೆ ಬೇರೆ ದಿನಾಂಕಕ್ಕೆ ಬದಲಾಯಿಸಬಹುದು ಅಥವಾ ಪೂರ್ಣ ಹಣ ಮರುಪಾವತಿ ಪಡೆಯಬಹುದು."),
        ("Owners", "How can equipment owners list their machinery?", "ಉಪಕರಣ ಮಾಲೀಕರು ತಮ್ಮ ಯಂತ್ರಗಳನ್ನು ಹೇಗೆ ನೋಂದಾಯಿಸಬಹುದು?",
         "Register via Owner Portal, upload equipment specifications and bank details, set your acre/hourly rates, and start receiving bookings once verified.",
         "ಮಾಲೀಕರ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ನೋಂದಾಯಿಸಿ, ಯಂತ್ರದ ವಿವರಗಳು ಮತ್ತು ಬ್ಯಾಂಕ್ ಖಾತೆ ನೀಡಿ, ನಿಮ್ಮ ದರ ನಿಗದಿಪಡಿಸಿ ಪರಿಶೀಲನೆಯ ನಂತರ ಬುಕಿಂಗ್ ಪಡೆಯಿರಿ."),
        ("Safety", "Are the chemicals provided by AgriConnect?", "ರಾಸಾಯನಿಕ ಔಷಧಿಗಳನ್ನು ಅಗ್ರಿಕನೆಕ್ಟ್ ಒದಗಿಸುತ್ತದೆಯೇ?",
         "Farmers generally provide their desired agro-chemicals, while our operators handle accurate water dilution, calibration, and protective application.",
         "ರೈತರು ತಮಗೆ ಬೇಕಾದ ಕೃಷಿ ಔಷಧ ಒದಗಿಸುತ್ತಾರೆ. ನಮ್ಮ ಆಪರೇಟರ್‌ಗಳು ನಿಖರ ನೀರಿನ ಅಳತೆ, ಕಲಬೆರಕೆ ರಹಿತ ಸಿಂಪರಣೆ ಮತ್ತು ಸುರಕ್ಷತೆ ನೋಡಿಕೊಳ್ಳುತ್ತಾರೆ."),
        ("Kannada Support", "Is the AgriConnect platform available in Kannada?", "ಅಗ್ರಿಕನೆಕ್ಟ್ ವೇದಿಕೆ ಕನ್ನಡದಲ್ಲಿ ಲಭ್ಯವಿದೆಯೇ?",
         "Yes, AgriConnect offers full bilingual support. You can switch between English and Kannada anytime with a single click in the top menu.",
         "ಹೌದು, ಅಗ್ರಿಕನೆಕ್ಟ್ ಸಂಪೂರ್ಣ ಕನ್ನಡ ಬೆಂಬಲ ಹೊಂದಿದೆ. ಮೇಲಿನ ಮೆನುವಿನಲ್ಲಿ ಒಂದೇ ಕ್ಲಿಕ್ ಮೂಲಕ ಇಂಗ್ಲಿಷ್ ಅಥವಾ ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಬಹುದು.")
    ]

    for order, (cat, q_en, q_kn, a_en, a_kn) in enumerate(FAQS, 1):
        cur.execute("""
        INSERT INTO faq (category, question_en, question_kn, answer_en, answer_kn, display_order)
        VALUES (?, ?, ?, ?, ?, ?)
        """, (cat, q_en, q_kn, a_en, a_kn, order))

    # 16. Insert Platform Settings
    print("Seeding System Settings & Audit Logs...")
    cur.execute("""
    INSERT INTO settings (key_name, value, description) VALUES
    ('platform_name', 'AgriConnect', 'Platform Title'),
    ('support_phone', '+91 80000 55444', 'Toll-free Kisan Helpline'),
    ('support_email', 'support@agriconnect.in', 'Customer Support Email'),
    ('default_commission_rate', '10.0', 'Standard Owner Platform Commission %'),
    ('gst_rate', '18.0', 'Applicable GST Percentage'),
    ('developer_credit', 'Varsha Patil', 'Developer Credit'),
    ('project_tagline', 'Connect • Book • Grow | Digital Solution for Smart Farming', 'Tagline')
    """)

    # 17. Seed Initial Notifications for Farmer 1 and Owner 1
    cur.execute("""
    INSERT INTO notifications (user_id, title_en, title_kn, message_en, message_kn, type, link_url, is_read) VALUES
    (2, 'Welcome to AgriConnect!', 'ಅಗ್ರಿಕನೆಕ್ಟ್‌ಗೆ ಸುಸ್ವಾಗತ!', 'Your farmer account is ready. Search equipment or try group booking to save 15%.', 'ನಿಮ್ಮ ಖಾತೆ ಸಿದ್ಧವಾಗಿದೆ. 15% ಉಳಿಸಲು ಸಮೀಪದ ಸಿಂಪರಣಾ ಉಪಕರಣ ಹುಡುಕಿ ಅಥವಾ ಗುಂಪು ಬುಕಿಂಗ್ ಮಾಡಿ.', 'system', '/equipment', 0),
    (2, 'Kharif Spray Advisory', 'ಖಾರಿಫ್ ಬೆಳೆ ಸಲಹೆ', 'Early stem borer alerts detected in Kalaburagi/Raichur paddy belts. Book drone spraying early.', 'ಕಲಬುರಗಿ ಮತ್ತು ರಾಯಚೂರು ಭತ್ತದ ಗದ್ದೆಗಳಲ್ಲಿ ಕಾಂಡಕೊರೆಯುವ ಹುಳು ಎಚ್ಚರಿಕೆ. ಡ್ರೋನ್ ಸಿಂಪರಣೆ ಬುಕ್ ಮಾಡಿ.', 'advisory', '/advisory', 0),
    (3, 'New Equipment Listing Approved', 'ಉಪಕರಣ ಅನುಮೋದನೆಗೊಂಡಿದೆ', 'Your DJI Agras T40 drone has been verified and is now live for farmer bookings.', 'ನಿಮ್ಮ ಡಿಜೆಐ ಆಗ್ರಾಸ್ ಟಿ40 ಡ್ರೋನ್ ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಂಡಿದ್ದು, ರೈತರ ಬುಕಿಂಗ್‌ಗೆ ಲಭ್ಯವಿದೆ.', 'system', '/portal/owner', 0)
    """)

    conn.commit()

    # Integrity verification
    cur.execute("SELECT COUNT(*) FROM users")
    u_cnt = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM farmers")
    f_cnt = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM owners")
    o_cnt = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM operators")
    op_cnt = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM equipment")
    eq_cnt = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM bookings")
    bk_cnt = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM reviews")
    rv_cnt = cur.fetchone()[0]

    print("\n================ DATASET VERIFICATION ================")
    print(f" Total Users:       {u_cnt}")
    print(f" Farmers:           {f_cnt} (Requirement: 300+)")
    print(f" Owners:            {o_cnt} (Requirement: 80+)")
    print(f" Operators:         {op_cnt} (Requirement: 60+)")
    print(f" Equipment Units:   {eq_cnt} (Requirement: 250+)")
    print(f" Bookings:          {bk_cnt} (Requirement: 2,000+)")
    print(f" Reviews:           {rv_cnt}")
    print("=======================================================")

    # Generate seed.sql dump as well
    print("Exporting database/seed.sql...")
    seed_sql_path = os.path.join(os.path.dirname(__file__), "seed.sql")
    with open(seed_sql_path, "w", encoding="utf-8") as f:
        for line in conn.iterdump():
            f.write(f"{line}\n")
    print(f"Exported seed.sql ({os.path.getsize(seed_sql_path) / (1024*1024):.2f} MB)")

    conn.close()
    print("Database seeding completed cleanly!")

if __name__ == "__main__":
    generate_data()
