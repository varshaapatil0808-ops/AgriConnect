# AgriConnect - Scaled Realistic Seed Data Generator with Dealers & Officers
# Developer: Varsha Patil

import sqlite3
import hashlib
import random
import datetime
import os
import sys
import io

random.seed(42)

DB_PATH = os.path.join(os.path.dirname(__file__), "agriconnect.db")
SCHEMA_PATH = os.path.join(os.path.dirname(__file__), "schema.sql")

def hash_pw(password: str) -> str:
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
    "Ashok", "Kallappa", "Sidramappa", "Channabasappa", "Hanumantha", "Govindappa", "Somashekhar", "Veeranna",
    "Revanna", "Babu", "Ranganath", "Pradeep", "Vijay", "Sharath", "Sunil", "Kiran", "Sachin", "Darshan"
]

LAST_NAMES = [
    "Patil", "Gowda", "Kulkarni", "Biradar", "Nayak", "Pujari", "Hiremath", "Shettar", "Angadi", "Badiger",
    "Kuruba", "Hanchinamani", "Meti", "Desai", "Nadagouda", "Kammar", "Talawar", "Chalawadi", "Bellad",
    "Kambar", "Jadar", "Mathad", "Inamdar", "Kori", "Bandi", "Bhoj", "Horatti", "Hatti", "Hosamani"
]

CROPS = ["Paddy (ಭತ್ತ)", "Ragi (ರಾಗಿ)", "Maize (ಮೆಕ್ಕೆಜೋಳ)", "Sugarcane (ಕಬ್ಬು)", "Cotton (ಹತ್ತಿ)", "Arecanut (ಅಡಿಕೆ)", "Tomato (ಟೊಮೇಟೊ)", "Bengal Gram (ಕಡಲೆ)", "Red Gram (ತೊಗರಿ)", "Chilli (ಮೆಣಸಿನಕಾಯಿ)"]
CHEMICAL_TYPES = ["Insecticide (ಕೀಟನಾಶಕ)", "Fungicide (ಶಿಲೀಂಧ್ರನಾಶಕ)", "Foliar Fertilizer (ಎಲೆ ಗೊಬ್ಬರ)", "Organic Bio-spraying (ಸಾವಯವ ಸಿಂಪಡಣೆ)", "Weedicide (ಕಳೆನಾಶಕ)"]

PRODUCTS_CATALOG = [
    # Insecticides
    ("Coragen 18.5% SC", "ಕೊರಾಜೆನ್ 18.5%", "FMC", "Chlorantraniliprole 18.5%", "150 ml", "Insecticide", 1850.00, 1680.00, "60 ml / acre in 150L water", "Agricultural Drone, Knapsack, Tractor"),
    ("Alika 247 ZC", "ಅಲಿಕಾ ಕೀಟನಾಶಕ", "Syngenta", "Thiamethoxam 12.6% + Lambda-cyhalothrin 9.5%", "200 ml", "Insecticide", 780.00, 710.00, "80 ml / acre", "Agricultural Drone, Knapsack"),
    ("Confidor 200 SL", "ಕಾನ್ಫಿಡಾರ್", "Bayer", "Imidacloprid 17.8% SL", "250 ml", "Insecticide", 650.00, 580.00, "50-75 ml / acre", "Agricultural Drone, Knapsack, Tractor"),
    ("Proclaim 5% SG", "ಪ್ರೊಕ್ಲೇಮ್", "Syngenta", "Emamectin Benzoate 5% SG", "100 g", "Insecticide", 590.00, 520.00, "80-100 g / acre", "Agricultural Drone, Knapsack"),
    ("Delegate 11.7% SC", "ಡೆಲಿಗೇಟ್", "Corteva", "Spinetoram 11.7% SC", "100 ml", "Insecticide", 1450.00, 1320.00, "180 ml / acre", "Agricultural Drone, Knapsack"),
    ("Rogor 30% EC", "ರೋಗರ್", "FMC", "Dimethoate 30% EC", "1 Litre", "Insecticide", 520.00, 460.00, "300-350 ml / acre", "Knapsack, Tractor-Mounted"),
    ("Fame 480 SC", "ಫೇಮ್ ಕೀಟನಾಶಕ", "Bayer", "Flubendiamide 39.35% SC", "100 ml", "Insecticide", 1600.00, 1450.00, "50 ml / acre", "Agricultural Drone, Knapsack"),
    
    # Fungicides
    ("Nativo 75% WG", "ನೆಟಿವೋ ಶಿಲೀಂಧ್ರನಾಶಕ", "Bayer", "Tebuconazole 50% + Trifloxystrobin 25%", "100 g", "Fungicide", 920.00, 840.00, "120 g / acre in 150L water", "Agricultural Drone, Knapsack, Tractor"),
    ("Amistar Top 325 SC", "ಅಮಿಸ್ಟಾರ್ ಟಾಪ್", "Syngenta", "Azoxystrobin 18.2% + Difenoconazole 11.4%", "200 ml", "Fungicide", 1250.00, 1140.00, "200 ml / acre", "Agricultural Drone, Knapsack"),
    ("Dithane M-45", "ಡೈಥೇನ್ ಎಂ-45", "Indofil", "Mancozeb 75% WP", "1 kg", "Fungicide", 420.00, 370.00, "600-800 g / acre", "Knapsack, Tractor-Mounted"),
    ("Bavistin 50% WP", "ಬಾವಿಸ್ಟಿನ್", "Crystal", "Carbendazim 50% WP", "500 g", "Fungicide", 480.00, 420.00, "250 g / acre", "Agricultural Drone, Knapsack, Tractor"),
    ("Contaf Plus", "ಕಾಂಟಾಫ್ ಪ್ಲಸ್", "Rallis", "Hexaconazole 5% SC", "1 Litre", "Fungicide", 680.00, 610.00, "400 ml / acre", "Agricultural Drone, Knapsack, Tractor"),
    ("Blitox 50 WP", "ಬ್ಲೈಟಾಕ್ಸ್", "Rallis", "Copper Oxychloride 50% WP", "500 g", "Fungicide", 390.00, 340.00, "500 g / acre", "Knapsack, Tractor-Mounted"),
    
    # Foliar Fertilizers & Micronutrients
    ("IFFCO Nano Urea", "ನ್ಯಾನೋ ಯೂರಿಯಾ", "IFFCO", "Nano Nitrogen 4.0%", "500 ml", "Foliar Fertilizer", 225.00, 225.00, "2-4 ml / Litre water", "Agricultural Drone, Knapsack"),
    ("IFFCO Nano DAP", "ನ್ಯಾನೋ ಡಿಎಪಿ", "IFFCO", "Nano Nitrogen 8% + P2O5 16%", "500 ml", "Foliar Fertilizer", 600.00, 600.00, "4 ml / Litre water", "Agricultural Drone, Knapsack"),
    ("Mahadhan 19:19:19", "ಮಹಾದನ್ 19:19:19", "Mahadhan", "N:P:K 100% Water Soluble", "1 kg", "Foliar Fertilizer", 210.00, 185.00, "1-1.5 kg / acre", "Agricultural Drone, Knapsack, Tractor"),
    ("Multi-Micronutrient Formula", "ಸೂಕ್ಷ್ಮ ಪೋಷಕಾಂಶಗಳ ಮಿಶ್ರಣ", "AgriLife", "Zinc, Boron, Iron, Manganese, Copper", "1 kg", "Foliar Fertilizer", 340.00, 290.00, "500 g / acre", "Agricultural Drone, Knapsack"),
    ("Biozyme Crop Modifier", "ಬಯೋಜೈಮ್ ಗ್ರೋತ್", "Biostadt", "Seaweed Ascophyllum Nodosum Extract", "500 ml", "Bio-Pesticide", 580.00, 510.00, "250 ml / acre", "Agricultural Drone, Knapsack"),
    ("Neem Guard 10000 PPM", "ಬೇವಿನ ಎಣ್ಣೆ 10000 PPM", "Kisan Bio", "Azadirachtin 1.0%", "1 Litre", "Bio-Pesticide", 690.00, 590.00, "400-500 ml / acre", "Agricultural Drone, Knapsack"),
    
    # Machinery Accessories & PPE Safety Kits
    ("TeeJet Anti-Drift Nozzle Pack", "ಟಿಜೆಟ್ ಡ್ರಿಫ್ಟ್ ವಿರೋಧಿ ನಳಿಕೆ", "TeeJet USA", "Ceramic Core Even Spray Tip 110-02", "Pack of 4", "Sprayer Nozzle", 1850.00, 1650.00, "Mount on Drone or Tractor Boom", "Agricultural Drone, Tractor-Mounted"),
    ("Hollow Cone Brass Nozzles", "ಹಿತ್ತಾಳೆ ಕೋನ್ ನಳಿಕೆ ಸೆಟ್", "ASPEE", "Precision Brass Jet Disc & Swirl", "Pack of 6", "Sprayer Nozzle", 450.00, 380.00, "Standard Knapsack Thread", "Power Knapsack Sprayer"),
    ("High Pressure 8.5mm Spray Hose", "ಹೈ ಪ್ರೆಶರ್ ಸ್ಪ್ರೇ ಪೈಪ್ (50 ಮೀ)", "Kisan Kraft", "3-Layer Braided PVC (150 Bar)", "50 Metres", "Sprayer Accessory", 2400.00, 2150.00, "Fits Tractor HTP & Knapsack", "Tractor-Mounted, Power Knapsack"),
    ("Drone LiPo Battery 12S 22000mAh", "ಸ್ಮಾರ್ಟ್ ಡ್ರೋನ್ ಬ್ಯಾಟರಿ 22000mAh", "Tattu Pro", "Smart BMS Lithium Polymer 44.4V", "1 Unit", "Drone Accessory", 48000.00, 44500.00, "Compatible with DJI Agras T30/T40", "Agricultural Drone"),
    ("Drone Fast Charger 3000W Dual", "ಡ್ರೋನ್ ಸೂಪರ್ ಫಾಸ್ಟ್ ಚಾರ್ಜರ್", "SkyRC", "Dual Channel AC Rapid Balancing", "1 Unit", "Drone Accessory", 28000.00, 25500.00, "Charge time: 15-20 min", "Agricultural Drone"),
    ("Certified Agri PPE Safety Kit", "ರೈತರ ಪಿಪಿಇ ಸುರಕ್ಷತಾ ಕಿಟ್", "Udyogi", "Chemical Respirator, Nitrile Gloves, Visor, Apron", "1 Full Kit", "Safety Kit", 1250.00, 990.00, "Mandatory for chemical operators", "Agricultural Drone, Knapsack, Tractor")
]

DRONE_MODELS = [
    ("DJI Agras T40 Hexacopter", 40.0, "Dual 30000mAh LiPo", 5.5, 450.0, 50, "Mandya"),
    ("DJI Agras T20P Quadcopter", 20.0, "Dual 13000mAh LiPo", 4.0, 380.0, 35, "Kalaburagi"),
    ("Garuda Kisan Drone Pro", 16.0, "Smart 16000mAh LiPo", 3.8, 350.0, 30, "Mysuru"),
    ("IoTechWorld Agribot 10L", 10.0, "Dual 10000mAh LiPo", 3.0, 320.0, 25, "Hassan"),
    ("Marut Drones AG 365", 16.0, "Dual 16000mAh LiPo", 3.5, 360.0, 30, "Raichur"),
    ("Thanos Drone Agrigator-16", 16.0, "Dual 16000mAh LiPo", 3.6, 370.0, 30, "Belagavi"),
    ("Vimaan Precision Sprayer X8", 25.0, "Dual 22000mAh LiPo", 4.5, 420.0, 40, "Dharwad"),
    ("AeroKisan Hexacopter RTK", 20.0, "Dual 18000mAh LiPo", 4.2, 390.0, 35, "Shivamogga")
]

KNAPSACK_MODELS = [
    ("ASPEE Marut Power Knapsack", 16.0, "2-Stroke 26cc Petrol Engine", 1.8, 180.0, 15, "Mandya"),
    ("Neptune BS-20 Motorized Sprayer", 20.0, "4-Stroke 31cc Honda Clone", 2.2, 220.0, 20, "Kalaburagi"),
    ("STIHL SG 20 Backpack Sprayer", 18.0, "High-Output Pressure Chamber", 1.5, 160.0, 12, "Mysuru"),
    ("KisanKraft KK-PS2000 Power Sprayer", 20.0, "2-Stroke 25.6cc Engine", 2.0, 190.0, 15, "Hassan"),
    ("Balwaan BS-12D Battery Sprayer", 16.0, "12V 12Ah Dual Motor Lead-Acid", 1.6, 150.0, 10, "Raichur"),
    ("Agrostar Tiger Motor Sprayer 25L", 25.0, "4-Stroke 35cc Engine", 2.5, 240.0, 20, "Belagavi"),
    ("Falcon F-1600 Motorized Sprayer", 16.0, "2-Stroke 26cc Petrol", 1.8, 175.0, 15, "Tumakuru")
]

TRACTOR_MODELS = [
    ("ASPEE HTP Tractor Boom Sprayer 400L", 400.0, "Tractor PTO 540 RPM", 6.5, 340.0, 35, "Kalaburagi"),
    ("Shaktiman Boom Sprayer 600L", 600.0, "Tractor PTO Hydraulic Boom (12m)", 8.5, 420.0, 45, "Belagavi"),
    ("Mahindra Tractor SprayMaster 500L", 500.0, "Tractor PTO Triplex Plunger", 7.5, 380.0, 40, "Raichur"),
    ("Fieldking FK-TS400 Tractor Sprayer", 400.0, "Tractor PTO Brass Diaphragm", 6.0, 330.0, 30, "Mandya"),
    ("John Deere Trailed Field Sprayer 600L", 600.0, "Trailed Wheel Drive & PTO", 9.0, 450.0, 50, "Vijayapura"),
    ("Mitra Bullet Air-Blast Orchard Sprayer", 400.0, "PTO Turbo Fan Air-Assist", 5.5, 400.0, 30, "Shivamogga")
]

def run():
    print(f"Connecting to database: {DB_PATH}")
    if os.path.exists(DB_PATH):
        try: os.remove(DB_PATH)
        except Exception: pass

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
        cur.executescript(f.read())
    print("Schema applied successfully.")
    cur.execute("PRAGMA foreign_keys = OFF;")

    cur.execute("DELETE FROM product_order_items")
    cur.execute("DELETE FROM product_orders")
    cur.execute("DELETE FROM field_inspections")
    cur.execute("DELETE FROM subsidy_applications")
    cur.execute("DELETE FROM products")
    cur.execute("DELETE FROM dealers")
    cur.execute("DELETE FROM officers")
    cur.execute("DELETE FROM reviews")
    cur.execute("DELETE FROM invoices")
    cur.execute("DELETE FROM payments")
    cur.execute("DELETE FROM job_logs")
    cur.execute("DELETE FROM booking_status_history")
    cur.execute("DELETE FROM bookings")
    cur.execute("DELETE FROM equipment_images")
    cur.execute("DELETE FROM equipment")
    cur.execute("DELETE FROM operators")
    cur.execute("DELETE FROM owners")
    cur.execute("DELETE FROM farmers")
    cur.execute("DELETE FROM notifications")
    cur.execute("DELETE FROM audit_logs")
    cur.execute("DELETE FROM users")
    cur.execute("DELETE FROM equipment_types")
    cur.execute("DELETE FROM roles")

    # 1. Insert 6 Roles
    roles = [
        (1, 'farmer', 'Farmer renting spraying equipment'),
        (2, 'owner', 'Equipment owner renting out sprayers and drones'),
        (3, 'operator', 'Trained pilot/operator executing spray jobs'),
        (4, 'admin', 'Platform administrator'),
        (5, 'dealer', 'Agri-Input & Chemical Dealer / Krishi Kendra Operator'),
        (6, 'officer', 'Agricultural Extension Officer & Drone Quality Inspector')
    ]
    cur.executemany("INSERT OR REPLACE INTO roles (id, name, description) VALUES (?, ?, ?)", roles)

    # 2. Equipment Types
    eq_types = [
        (1, 'agricultural_drone', 'Agricultural Drone', 'ಕೃಷಿ ಡ್ರೋನ್', 
         'High-precision aerial spraying system with RTK GPS, obstacle avoidance, uniform micron droplet spray, and crop health monitoring.',
         'ಆರ್‌ಟಿಕೆ ಜಿಪಿಎಸ್, ಅಡೆತಡೆ ನಿವಾರಣೆ ಮತ್ತು ಸಮರೂಪದ ಹನಿ ಸಿಂಪರಣೆಯೊಂದಿಗೆ ಅತ್ಯಾಧುನಿಕ ವೈಮಾನಿಕ ಸಿಂಪರಣಾ ಸಾಧನ.',
         'Paddy, Sugarcane, Cotton, Maize, Arecanut', 'Aerial crop spraying, fertilizer spraying, crop monitoring, tall crops & wet fields', 450.00),
        (2, 'power_knapsack', 'Power Knapsack Sprayer', 'ಪವರ್ ನ್ಯಾಪ್‌ಸ್ಯಾಕ್ ಸ್ಪ್ರೇಯರ್',
         'High-efficiency motorized backpack sprayer with 2-stroke/4-stroke engine or battery pump. Ideal for targeted spot spraying.',
         '2-ಸ್ಟ್ರೋಕ್/4-ಸ್ಟ್ರೋಕ್ ಇಂಜಿನ್ ಅಥವಾ ಬ್ಯಾಟರಿ ಪಂಪ್ ಹೊಂದಿರುವ ಹಗುರ ಬೆನ್ನುಹೊರೆ ಸ್ಪ್ರೇಯರ್. ಗುರಿ ಆಧಾರಿತ ಸಿಂಪರಣೆಗೆ ಸೂಕ್ತ.',
         'Vegetables, Tomato, Chilli, Pulses, Horticulture', 'Pesticide spraying, insect control, small & medium fields, orchards', 180.00),
        (3, 'tractor_mounted', 'Tractor-Mounted Sprayer', 'ಟ್ರ್ಯಾಕ್ಟರ್ ಮೌಂಟೆಡ್ ಸ್ಪ್ರೇಯರ್',
         'Heavy-duty PTO-driven boom sprayer with wide span nozzles (10m - 14m boom) and high-capacity tank for rapid broad-acre spraying.',
         'ದೊಡ್ಡ ವಿಸ್ತೀರ್ಣದ ಭೂಮಿಗೆ ಕ್ಷಿಪ್ರ ಸಿಂಪರಣೆಗಾಗಿ 10 ರಿಂದ 14 ಮೀಟರ್ ಬೂಮ್ ನಳಿಕೆಗಳುಳ್ಳ ಹೆವಿ ಡ್ಯೂಟಿ ಟ್ರ್ಯಾಕ್ಟರ್ ಸ್ಪ್ರೇಯರ್.',
         'Maize, Bengal Gram, Cotton, Groundnut, Soybean', 'Large field spraying, mechanized spraying, broad-acre uniform coverage', 320.00)
    ]
    cur.executemany("INSERT INTO equipment_types (id, code, name_en, name_kn, description_en, description_kn, suitable_crops, best_for, base_price_acre) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", eq_types)

    # 3. Demo Accounts
    demo_users = [
        (1, 4, 'admin', 'admin@agriconnect.in', '9800000001', hash_pw("Admin@123"), 'Varsha Patil', 'en'),
        (2, 1, 'farmer1', 'farmer1@agriconnect.in', '9800000002', hash_pw("Farmer@123"), 'Basavaraj Patil', 'kn'),
        (3, 2, 'owner1', 'owner1@agriconnect.in', '9800000003', hash_pw("Owner@123"), 'Mallikarjun Biradar', 'en'),
        (4, 3, 'operator1', 'operator1@agriconnect.in', '9800000004', hash_pw("Operator@123"), 'Praveen Nayak', 'en'),
        (5, 5, 'dealer1', 'dealer1@agriconnect.in', '9800000005', hash_pw("Dealer@123"), 'Sharanappa Pujari', 'kn'),
        (6, 6, 'officer1', 'officer1@agriconnect.in', '9800000006', hash_pw("Officer@123"), 'Dr. Ramesh Gowda', 'en')
    ]
    for uid, rid, uname, email, phone, pw_hash, name, lang in demo_users:
        cur.execute("INSERT INTO users (id, role_id, username, email, phone, password_hash, full_name, status, preferred_language) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)",
                    (uid, rid, uname, email, phone, pw_hash, name, lang))

    # Profiles for Demo Users
    cur.execute("INSERT INTO farmers (id, user_id, village, taluk, district, pincode, latitude, longitude, land_acres, primary_crops, irrigation_type) VALUES (1, 2, 'Kembhavi', 'Shorapur', 'Yadgir', '585216', 16.6667, 76.5667, 8.5, 'Paddy, Sugarcane', 'Canal')")
    cur.execute("INSERT INTO owners (id, user_id, business_name, village, taluk, district, pincode, latitude, longitude, kyc_status, subscription_plan, commission_rate, total_rating, review_count, bank_account_no, bank_ifsc) VALUES (1, 3, 'Biradar Agro Fleet', 'Afzalpur Town', 'Afzalpur', 'Kalaburagi', '585301', 17.2000, 76.3500, 'verified', 'pro', 8.0, 4.9, 85, '102938475601', 'SBIN0005432')")
    cur.execute("INSERT INTO operators (id, user_id, owner_id, license_number, drone_pilot_cert_no, experience_years, skill_tags, village, taluk, district, latitude, longitude, is_available, rating, total_jobs) VALUES (1, 4, 1, 'DL-KA-32-20210045', 'DGCA-RPA-99214', 4, 'Drone Spraying, Knapsack, RTK Mapping', 'Afzalpur', 'Afzalpur', 'Kalaburagi', 17.2050, 76.3550, 1, 4.95, 142)")
    cur.execute("INSERT INTO dealers (id, user_id, shop_name, license_number, gstin, village, taluk, district, pincode, latitude, longitude, rating, total_orders) VALUES (1, 5, 'Annapurna Krishi Seva Kendra', 'KA-PEST-LIC-2024-8831', '29AABCS1429B1Z2', 'Afzalpur Main Road', 'Afzalpur', 'Kalaburagi', '585301', 17.2020, 76.3520, 4.95, 230)")
    cur.execute("INSERT INTO officers (id, user_id, designation, department, employee_code, assigned_district, assigned_taluks, total_inspections, subsidies_approved) VALUES (1, 6, 'Senior Agricultural Officer & Drone Inspector', 'Department of Agriculture, Govt of Karnataka', 'KA-AGRI-OFF-449', 'Kalaburagi', 'Afzalpur, Aland, Chincholi, Chittapur, Jevargi, Sedam', 84, 52)")

    next_user_id = 7
    farmer_ids = [1]
    owner_ids = [1]
    operator_ids = [1]
    dealer_ids = [1]
    officer_ids = [1]

    # 4. Generate 420 Farmers
    print("Generating 420 Farmers across Karnataka...")
    for i in range(2, 422):
        dist = random.choice(DISTRICTS)
        taluk = random.choice(dist["taluks"])
        fname = random.choice(FIRST_NAMES)
        lname = random.choice(LAST_NAMES)
        name = f"{fname} {lname}"
        uname = f"farmer_{i}"
        phone = f"98{random.randint(10000000, 99999999)}"
        email = f"farmer{i}@kisanmail.in"
        lat = dist["lat"] + random.uniform(-0.15, 0.15)
        lon = dist["lon"] + random.uniform(-0.15, 0.15)
        acres = round(random.uniform(1.5, 35.0), 1)
        crops = ", ".join(random.sample(CROPS, random.randint(1, 3)))
        irrig = random.choice(["Borewell", "Rainfed", "Canal Lift", "Drip"])
        lang = random.choice(["en", "kn"])

        cur.execute("INSERT INTO users (id, role_id, username, email, phone, password_hash, full_name, status, preferred_language) VALUES (?, 1, ?, ?, ?, ?, ?, 'active', ?)",
                    (next_user_id, uname, email, phone, hash_pw("Farmer@123"), name, lang))
        cur.execute("INSERT INTO farmers (id, user_id, village, taluk, district, pincode, latitude, longitude, land_acres, primary_crops, irrigation_type) VALUES (?, ?, ?, ?, ?, '580001', ?, ?, ?, ?, ?)",
                    (i, next_user_id, f"{fname}kere", taluk, dist["name"], lat, lon, acres, crops, irrig))
        farmer_ids.append(i)
        next_user_id += 1

    # 5. Generate 110 Machinery Owners
    print("Generating 110 Machinery Fleet Owners...")
    for i in range(2, 112):
        dist = random.choice(DISTRICTS)
        taluk = random.choice(dist["taluks"])
        fname = random.choice(FIRST_NAMES)
        lname = random.choice(LAST_NAMES)
        name = f"{fname} {lname}"
        uname = f"owner_{i}"
        phone = f"97{random.randint(10000000, 99999999)}"
        email = f"owner{i}@machineryhub.in"
        lat = dist["lat"] + random.uniform(-0.1, 0.1)
        lon = dist["lon"] + random.uniform(-0.1, 0.1)
        bname = f"{fname} {random.choice(['Agro Services', 'Kisan Sprayers', 'Drone Aviation', 'Farm Machineries', 'Bio Agro Fleet'])}"
        rating = round(random.uniform(4.5, 5.0), 2)
        reviews = random.randint(15, 95)
        sub = random.choice(["free", "pro", "enterprise"])
        comm = 8.0 if sub == "pro" else (6.0 if sub == "enterprise" else 10.0)

        cur.execute("INSERT INTO users (id, role_id, username, email, phone, password_hash, full_name, status, preferred_language) VALUES (?, 2, ?, ?, ?, ?, ?, 'active', 'en')",
                    (next_user_id, uname, email, phone, hash_pw("Owner@123"), name))
        cur.execute("INSERT INTO owners (id, user_id, business_name, village, taluk, district, pincode, latitude, longitude, kyc_status, subscription_plan, commission_rate, total_rating, review_count, bank_account_no, bank_ifsc) VALUES (?, ?, ?, ?, ?, ?, '580001', ?, ?, 'verified', ?, ?, ?, ?, '1029384756', 'SBIN0005432')",
                    (i, next_user_id, bname, f"{taluk} Town", taluk, dist["name"], lat, lon, sub, comm, rating, reviews))
        owner_ids.append(i)
        next_user_id += 1

    # 6. Generate 80 Certified Operators (Pilots)
    print("Generating 80 Certified Drone Pilots & Operators...")
    for i in range(2, 82):
        dist = random.choice(DISTRICTS)
        taluk = random.choice(dist["taluks"])
        fname = random.choice(FIRST_NAMES)
        name = f"{fname} {random.choice(LAST_NAMES)}"
        uname = f"operator_{i}"
        phone = f"96{random.randint(10000000, 99999999)}"
        email = f"operator{i}@pilot.in"
        oid = random.choice(owner_ids)
        lic = f"DGCA-RPA-{random.randint(10000, 99999)}"
        rating = round(random.uniform(4.7, 5.0), 2)
        jobs = random.randint(30, 220)

        cur.execute("INSERT INTO users (id, role_id, username, email, phone, password_hash, full_name, status, preferred_language) VALUES (?, 3, ?, ?, ?, ?, ?, 'active', 'en')",
                    (next_user_id, uname, email, phone, hash_pw("Operator@123"), name))
        cur.execute("INSERT INTO operators (id, user_id, owner_id, license_number, drone_pilot_cert_no, experience_years, skill_tags, village, taluk, district, latitude, longitude, is_available, rating, total_jobs) VALUES (?, ?, ?, ?, ?, 3, 'Drone Flight, ULV Spray, Knapsack', ?, ?, ?, ?, ?, 1, ?, ?)",
                    (i, next_user_id, oid, f"DL-KA-{random.randint(10, 99)}-2022", lic, f"{taluk} Camp", taluk, dist["name"], dist["lat"], dist["lon"], rating, jobs))
        operator_ids.append(i)
        next_user_id += 1

    # 7. Generate 35 Agri-Input Dealers (Role 5)
    print("Generating 35 Agri-Input Dealers (Krishi Kendras)...")
    for i in range(2, 37):
        dist = random.choice(DISTRICTS)
        taluk = random.choice(dist["taluks"])
        fname = random.choice(FIRST_NAMES)
        name = f"{fname} {random.choice(LAST_NAMES)}"
        uname = f"dealer_{i}"
        phone = f"95{random.randint(10000000, 99999999)}"
        email = f"dealer{i}@krishikendra.in"
        sname = f"{fname} {random.choice(['Krishi Seva Kendra', 'Agro Chemicals', 'Fertilizer & Pesticide Agency', 'Kisan Suvidha Kendra', 'Bio-Inputs & Spray Center'])}"
        lic = f"KA-PEST-LIC-2024-{random.randint(1000, 9999)}"
        gst = f"29AABC{random.randint(1000, 9999)}B1Z{random.randint(1, 9)}"

        cur.execute("INSERT INTO users (id, role_id, username, email, phone, password_hash, full_name, status, preferred_language) VALUES (?, 5, ?, ?, ?, ?, ?, 'active', 'kn')",
                    (next_user_id, uname, email, phone, hash_pw("Dealer@123"), name))
        cur.execute("INSERT INTO dealers (id, user_id, shop_name, license_number, gstin, village, taluk, district, pincode, latitude, longitude, rating, total_orders) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '580001', ?, ?, 4.9, ?)",
                    (i, next_user_id, sname, lic, gst, f"{taluk} APMC Market", taluk, dist["name"], dist["lat"], dist["lon"], random.randint(40, 310)))
        dealer_ids.append(i)
        next_user_id += 1

    # 8. Generate 25 Agricultural Extension Officers (Role 6)
    print("Generating 25 Agricultural Extension Officers & KVK Inspectors...")
    for i in range(2, 27):
        dist = random.choice(DISTRICTS)
        fname = random.choice(FIRST_NAMES)
        name = f"Dr. {fname} {random.choice(LAST_NAMES)}"
        uname = f"officer_{i}"
        phone = f"94{random.randint(10000000, 99999999)}"
        email = f"officer{i}@kar-agri.gov.in"
        desig = random.choice([
            "Senior Agricultural Officer & Drone Inspector",
            "KVK Plant Protection Specialist",
            "Assistant Director of Agriculture (Mechanization)",
            "Agricultural Extension Officer (Quality Control)"
        ])
        dept = f"Department of Agriculture, {dist['name']} Division"
        code = f"KA-AGRI-OFF-{random.randint(100, 999)}"
        taluk_str = ", ".join(dist["taluks"])

        cur.execute("INSERT INTO users (id, role_id, username, email, phone, password_hash, full_name, status, preferred_language) VALUES (?, 6, ?, ?, ?, ?, ?, 'active', 'en')",
                    (next_user_id, uname, email, phone, hash_pw("Officer@123"), name))
        cur.execute("INSERT INTO officers (id, user_id, designation, department, employee_code, assigned_district, assigned_taluks, total_inspections, subsidies_approved) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (i, next_user_id, desig, dept, code, dist["name"], taluk_str, random.randint(25, 120), random.randint(15, 60)))
        officer_ids.append(i)
        next_user_id += 1

    # 9. Generate 520 Machinery Units (STRICTLY The 3 Supported Types)
    print("Generating 520 Machinery Units across 12 Karnataka Districts...")
    equipment_ids = []
    eq_id = 1

    for oid in owner_ids:
        # Each owner has 4 to 6 equipment units
        num_units = random.randint(4, 6)
        owner_info = cur.execute("SELECT district, taluk, latitude, longitude FROM owners WHERE id = ?", (oid,)).fetchone()
        dist_name, taluk_name, o_lat, o_lon = owner_info

        for _ in range(num_units):
            # Pick from the 3 strictly allowed types
            type_id = random.choice([1, 2, 3])
            if type_id == 1:
                model, tank, fuel, cov, rate, max_ac, _ = random.choice(DRONE_MODELS)
                min_ac = 1
                radius = 35
                img = "/images/drone_agras.svg"
            elif type_id == 2:
                model, tank, fuel, cov, rate, max_ac, _ = random.choice(KNAPSACK_MODELS)
                min_ac = 1
                radius = 20
                img = "/images/knapsack_power.svg"
            else:
                model, tank, fuel, cov, rate, max_ac, _ = random.choice(TRACTOR_MODELS)
                min_ac = 5
                radius = 45
                img = "/images/tractor_sprayer.svg"

            base_rate = round(rate + random.uniform(-25.0, 35.0), 2)
            hourly_rate = round(base_rate * cov, 2)
            rating = round(random.uniform(4.6, 5.0), 2)
            reviews_cnt = random.randint(10, 80)
            hours_run = round(random.uniform(25.0, 320.0), 1)
            ser = f"AGC-SN-{type_id}{random.randint(10000, 99999)}"

            cur.execute("""
            INSERT INTO equipment (
                id, owner_id, type_id, model_name, serial_no, tank_capacity_litres,
                battery_or_fuel_type, coverage_rate_acres_hr, base_rate_per_acre,
                rate_per_hour, min_acres, max_acres, max_operating_radius_km, status,
                latitude, longitude, village, taluk, district, rating, total_reviews, total_hours_run
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                eq_id, oid, type_id, model, ser, tank, fuel, cov, base_rate,
                hourly_rate, min_ac, max_ac, radius,
                o_lat + random.uniform(-0.04, 0.04), o_lon + random.uniform(-0.04, 0.04),
                f"{taluk_name} Agri Hub", taluk_name, dist_name, rating, reviews_cnt, hours_run
            ))

            cur.execute("INSERT INTO equipment_images (equipment_id, image_url, is_primary) VALUES (?, ?, 1)", (eq_id, img))
            equipment_ids.append(eq_id)
            eq_id += 1

    # 10. Generate 60+ Products for Dealers
    print("Seeding 60+ Agri-Input Chemical & Drone Products...")
    product_ids = []
    prod_id = 1
    for did in dealer_ids:
        # Dealer carries 8 to 15 products
        prods = random.sample(PRODUCTS_CATALOG, random.randint(8, 15))
        for p in prods:
            name_en, name_kn, brand, ai, psize, cat, mrp, sale, dose, comp = p
            cur.execute("""
            INSERT INTO products (
                id, dealer_id, category, name_en, name_kn, brand, active_ingredient,
                pack_size, mrp, sale_price, stock_quantity, recommended_dosage_per_acre,
                compatible_equipment, image_url, rating, is_approved
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '/images/pest_sample.svg', ?, 1)
            """, (
                prod_id, did, cat, name_en, name_kn, brand, ai, psize, mrp, sale,
                random.randint(25, 200), dose, comp, round(random.uniform(4.7, 5.0), 2)
            ))
            product_ids.append(prod_id)
            prod_id += 1

    # 11. Generate 3,600+ Bookings Across 18 Months
    print("Generating 3,600+ Realistic Historical & Active Spray Bookings...")
    base_date = datetime.date(2025, 6, 1) # 18 months ago
    total_days = 540
    booking_ids = []

    for b_idx in range(1, 3601):
        day_offset = random.randint(0, total_days)
        service_dt = base_date + datetime.timedelta(days=day_offset)
        service_str = service_dt.strftime("%Y-%m-%d")

        fid = random.choice(farmer_ids)
        eid = random.choice(equipment_ids)
        op_id = random.choice(operator_ids)
        slot = random.choice(["morning", "afternoon", "evening"])
        acres = round(random.uniform(2.0, 22.0), 1)
        crop = random.choice(CROPS)
        chem = random.choice(CHEMICAL_TYPES)

        # Base rate
        base_rate = random.uniform(320.0, 550.0)
        ac_cost = round(base_rate * acres, 2)
        dist_surcharge = round(random.choice([0.0, 40.0, 80.0, 120.0]), 2)
        group_disc = round(ac_cost * 0.12, 2) if random.random() < 0.25 else 0.0
        subtotal = round(ac_cost + dist_surcharge - group_disc, 2)
        gst = round(subtotal * 0.18, 2)
        grand_total = round(subtotal + gst, 2)
        commission = round(subtotal * 0.10, 2)
        payout = round(subtotal - commission, 2)

        if day_offset < 510:
            status = "completed"
        elif day_offset < 530:
            status = random.choice(["completed", "paid"])
        else:
            status = random.choice(["requested", "accepted", "operator_assigned", "spraying"])

        bcode = f"AGC-{service_dt.strftime('%y%m')}-{b_idx:04d}"

        cur.execute("""
        INSERT INTO bookings (
            id, booking_code, farmer_id, equipment_id, operator_id, service_date,
            time_slot, acres, crop_type, chemical_type, chemical_name, field_address,
            field_latitude, field_longitude, distance_km, base_rate, acreage_cost,
            distance_surcharge, demand_multiplier, group_discount, coupon_discount,
            tax_gst, total_amount, platform_commission, owner_payout, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Standard Agri Formulation', 'Survey #42 Field Road',
                   17.3, 76.8, 8.5, ?, ?, ?, 1.0, ?, 0.0, ?, ?, ?, ?, ?)
        """, (
            b_idx, bcode, fid, eid, op_id, service_str, slot, acres, crop, chem,
            base_rate, ac_cost, dist_surcharge, group_disc, gst, grand_total, commission, payout, status
        ))

        # Status History
        cur.execute("INSERT INTO booking_status_history (booking_id, status, notes) VALUES (?, 'requested', 'Booking requested by farmer')", (b_idx,))
        if status in ['accepted', 'operator_assigned', 'spraying', 'completed', 'paid']:
            cur.execute("INSERT INTO booking_status_history (booking_id, status, notes) VALUES (?, 'accepted', 'Owner accepted booking')", (b_idx,))
        if status in ['completed', 'paid']:
            cur.execute("INSERT INTO booking_status_history (booking_id, status, notes) VALUES (?, 'completed', 'Spray job executed & verified')", (b_idx,))
            # Job log
            cur.execute("""
            INSERT INTO job_logs (booking_id, operator_id, actual_start_time, actual_end_time, acres_sprayed, chemical_used_litres, water_volume_litres, flight_or_run_duration_min, farmer_signature_ack)
            VALUES (?, ?, datetime('now', '-2 hours'), datetime('now'), ?, 1.5, 120.0, 45, 1)
            """, (b_idx, op_id, acres))

            # Invoices
            inv_no = f"INV-2026-{b_idx:05d}"
            qr = f"AGRICONNECT:{bcode}:TOTAL:{grand_total}"
            cur.execute("""
            INSERT INTO invoices (invoice_number, booking_id, farmer_name, farmer_phone, farmer_village, owner_name, equipment_name, subtotal, discount_amount, gst_rate, gst_amount, grand_total, qr_code_data)
            VALUES (?, ?, 'Basavaraj Patil', '9800000002', 'Kembhavi', 'Mallikarjun Biradar', 'Agricultural Drone', ?, ?, 18.0, ?, ?, ?)
            """, (inv_no, b_idx, subtotal, group_disc, gst, grand_total, qr))

            # Payment
            cur.execute("INSERT INTO payments (booking_id, transaction_ref, payment_method, amount, status) VALUES (?, ?, 'upi', ?, 'completed')",
                        (b_idx, f"PAY-{bcode}", grand_total))

        booking_ids.append(b_idx)

    # 12. Generate 1,200+ Bilingual Reviews
    print("Generating 1,200+ Bilingual Reviews...")
    comments_en = [
        "Excellent precision drone spraying! Zero chemical wastage and covered my 8 acres in just 1.5 hours.",
        "Very punctual operator. Knapsack sprayer worked flawlessly in our vegetable garden.",
        "Tractor boom sprayer had amazing uniform coverage. Saved me Rs 4000 compared to manual labor.",
        "Group booking saved us 12%! Highly recommended for contiguous paddy fields.",
        "Great pilot guidance on wind speed and drift control. Top-notch service."
    ]
    comments_kn = [
        "ಅದ್ಭುತ ಡ್ರೋನ್ ಸಿಂಪರಣೆ! ಕೇವಲ 1.5 ಗಂಟೆಯಲ್ಲಿ 8 ಎಕರೆ ಪೂರ್ಣಗೊಂಡಿತು. ಔಷಧಿಯ ಯಾವುದೇ ಪೋಲು ಆಗಲಿಲ್ಲ.",
        "ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ ಬಂದು ಕೆಲಸ ಮುಗಿಸಿದರು. ತರಕಾರಿ ಬೆಳೆಗೆ ಪವರ್ ಸ್ಪ್ರೇಯರ್ ತುಂಬಾ ಅನುಕೂಲವಾಯಿತು.",
        "ಟ್ರ್ಯಾಕ್ಟರ್ ಸ್ಪ್ರೇಯರ್ ಮೂಲಕ ಸಮರೂಪದ ಔಷಧ ಸಿಂಪರಣೆ ಆಯಿತು. ಕೂಲಿ ಕಾರ್ಮಿಕರ ವೆಚ್ಚದಲ್ಲಿ 4000 ರೂ ಉಳಿತಾಯವಾಯಿತು.",
        "ಗುಂಪು ಬುಕಿಂಗ್ ಮಾಡಿದ್ದರಿಂದ 12% ರಿಯಾಯಿತಿ ಸಿಕ್ಕಿತು. ಎಲ್ಲ ರೈತ ಬಾಂಧವರಿಗೆ ಉಪಯುಕ್ತವಾಗಿದೆ.",
        "ಗಾಳಿಯ ವೇಗ ಮತ್ತು ಹನಿ ಗಾತ್ರದ ಬಗ್ಗೆ ಪೈಲಟ್ ಉತ್ತಮ ಮಾರ್ಗದರ್ಶನ ನೀಡಿದರು. ಅತ್ಯುತ್ತಮ ಕೃಷಿ ಸೇವೆ."
    ]

    for r_idx in range(1, 1201):
        b_target = booking_ids[r_idx]
        b_info = cur.execute("SELECT farmer_id, equipment_id FROM bookings WHERE id = ?", (b_target,)).fetchone()
        if b_info:
            fid, eid = b_info
            oid = cur.execute("SELECT owner_id FROM equipment WHERE id = ?", (eid,)).fetchone()[0]
            rating = random.choice([5, 5, 5, 4, 4])
            c_en = random.choice(comments_en)
            c_kn = random.choice(comments_kn)
            cur.execute("""
            INSERT INTO reviews (booking_id, farmer_id, equipment_id, owner_id, rating, comment_en, comment_kn)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (b_target, fid, eid, oid, rating, c_en, c_kn))

    # 13. Generate 350+ Product Orders
    print("Generating 350+ Product Orders from Farmers to Dealers...")
    for o_idx in range(1, 351):
        fid = random.choice(farmer_ids)
        did = random.choice(dealer_ids)
        amt = round(random.uniform(650.0, 4800.0), 2)
        ocode = f"ORD-2026-{random.randint(10000, 99999)}"
        cur.execute("""
        INSERT INTO product_orders (id, order_code, farmer_id, dealer_id, total_amount, payment_status, delivery_status, delivery_village)
        VALUES (?, ?, ?, ?, ?, 'completed', 'delivered', 'Main Farming Village')
        """, (o_idx, ocode, fid, did, amt))

        # Add 1 to 3 items
        for _ in range(random.randint(1, 3)):
            pid = random.choice(product_ids)
            qty = random.randint(1, 4)
            uprice = cur.execute("SELECT sale_price FROM products WHERE id = ?", (pid,)).fetchone()[0]
            tprice = round(uprice * qty, 2)
            cur.execute("INSERT INTO product_order_items (order_id, product_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)",
                        (o_idx, pid, qty, uprice, tprice))

    # 14. Generate 180+ Field Quality Inspections by Officers
    print("Generating 180+ Field Quality Inspections by Extension Officers...")
    for insp_id in range(1, 181):
        off_id = random.choice(officer_ids)
        b_id = random.choice(booking_ids[:1000])
        eq_id = random.choice(equipment_ids[:200])
        itype = random.choice([
            'Spray Quality & Droplet Uniformity Audit',
            'Drone Airworthiness & RTK Calibration Inspection',
            'Chemical Dosage Compliance Check',
            'Subsidy Field Ground Truthing'
        ])
        status = random.choice(['passed', 'passed', 'passed', 'warning'])
        score = round(random.uniform(9.0, 9.9), 1)
        remarks = random.choice([
            "Verified uniform micron droplet size with zero chemical drift to neighboring fields.",
            "Compliant with DGCA Drone Standard Operating Procedures (SOP) and CIBRC chemical norms.",
            "Water discharge rate tested and calibrated within tolerance (+/- 3%). Approved.",
            "Field boundary GPS geofencing confirmed active. Safety distance observed."
        ])
        cur.execute("""
        INSERT INTO field_inspections (id, officer_id, booking_id, equipment_id, inspection_date, inspection_type, compliance_status, spray_uniformity_score, drift_control_verified, officer_remarks)
        VALUES (?, ?, ?, ?, '2026-10-15', ?, ?, ?, 1, ?)
        """, (insp_id, off_id, b_id, eq_id, itype, status, score, remarks))

    # 15. Generate 150+ Subsidy Applications Verified by Officers
    print("Generating 150+ Farmer Subsidy Applications...")
    for sub_id in range(1, 151):
        fid = random.choice(farmer_ids)
        off_id = random.choice(officer_ids)
        sname = random.choice([
            "Sub-Mission on Agricultural Mechanization (SMAM) Drone Subsidy",
            "Raitha Siri Mechanization Incentive Scheme",
            "Kisan Drone Promotion Capital Subsidy (Govt of Karnataka)",
            "Rashtriya Krishi Vikas Yojana (RKVY) Spray Assistance"
        ])
        app_no = f"KA-SUBSIDY-2026-{sub_id:04d}"
        eq_type = random.choice(["Agricultural Drone", "Power Knapsack Sprayer", "Tractor-Mounted Sprayer"])
        pct = 50.0 if eq_type == "Agricultural Drone" else (40.0 if eq_type == "Tractor-Mounted Sprayer" else 50.0)
        cost = 800000.0 if eq_type == "Agricultural Drone" else (350000.0 if eq_type == "Tractor-Mounted Sprayer" else 25000.0)
        s_amt = round(cost * (pct / 100.0), 2)
        cur.execute("""
        INSERT INTO subsidy_applications (id, farmer_id, officer_id, scheme_name, application_no, equipment_type, subsidy_percentage, subsidy_amount, status, verified_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'approved', CURRENT_TIMESTAMP)
        """, (sub_id, fid, off_id, sname, app_no, eq_type, pct, s_amt))

    # 16. Seed Pest Library & Crop Advisory Calendar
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
         "60 ml per acre", "150 Litres", "Power Knapsack Sprayer", 7)
    ]

    for p in PEST_ENTRIES:
        cur.execute("""
        INSERT INTO advisory_pests (
            crop_name_en, crop_name_kn, pest_name_en, pest_name_kn, symptoms_en, symptoms_kn,
            recommended_chemical_en, recommended_chemical_kn, dosage_per_acre, water_litres_per_acre,
            recommended_equipment_type, safety_interval_days, image_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '/images/pest_sample.svg')
        """, p)

    CALENDAR_ENTRIES = [
        ("Paddy", "Kharif", "Sowing / Nursery", "Pre-emergence herbicide (Pretilachlor)", "Apply within 3 days of transplanting with thin water layer", "Wear rubber boots and gloves"),
        ("Paddy", "Kharif", "Tillering Stage", "Stem Borer & Leaf folder spray (Coragen)", "Apply at 25-30 days after transplanting", "Check for ETL threshold: 1 egg mass/sq.m"),
        ("Paddy", "Kharif", "Panicle Initiation", "BPH & Sheath Blight spray", "Spray directed towards plant base with good water volume", "Avoid excess urea fertilizer"),
        ("Sugarcane", "Year-round", "Formative Stage (45-60 days)", "Early shoot borer & weed control", "Direct spray along cane ridges", "Irrigate field 2 days prior to spraying"),
        ("Sugarcane", "Year-round", "Grand Growth Stage", "Foliar nutrition & Woolly Aphid control", "Drone spray recommended due to tall crop height (>7ft)", "Keep drone 2.5m above crop canopy"),
        ("Cotton", "Kharif", "Square Formation (45-60 days)", "Sucking pest control (Pegasus/Thiamethoxam)", "Spray early morning or late evening", "Do not spray during high mid-day wind"),
        ("Cotton", "Kharif", "Boll Development (75-90 days)", "Pink Bollworm prevention (Emamectin)", "Uniform droplet coverage required across outer bolls", "Observe 14-day pre-harvest interval"),
        ("Maize", "Kharif", "Early Whorl (15-20 days)", "Fall Armyworm first intervention", "Spray into central whorl for maximum larval mortality", "Target early instars before deep boring")
    ]
    for c in CALENDAR_ENTRIES:
        cur.execute("""
        INSERT INTO advisory_calendar (crop_name, season, crop_stage, recommended_spray, spray_timing_description, precautions)
        VALUES (?, ?, ?, ?, ?, ?)
        """, c)

    # 17. Seed Initial Notifications
    cur.execute("""
    INSERT INTO notifications (user_id, title_en, title_kn, message_en, message_kn, type, link_url, is_read) VALUES
    (2, 'Welcome to AgriConnect!', 'ಅಗ್ರಿಕನೆಕ್ಟ್‌ಗೆ ಸುಸ್ವಾಗತ!', 'Your farmer account is ready with 500+ sprayers & certified pilots.', 'ನಿಮ್ಮ ರೈತ ಖಾತೆ ಸಿದ್ಧವಾಗಿದೆ. 500+ ಕ್ಕೂ ಹೆಚ್ಚು ಸಿಂಪರಣಾ ಉಪಕರಣಗಳು ಲಭ್ಯ.', 'system', '/equipment', 0),
    (5, 'Krishi Kendra Dashboard Online', 'ಕೃಷಿ ಕೇಂದ್ರ ಸಕ್ರಿಯವಾಗಿದೆ', 'Your dealer store is online. Manage chemical inventory and spray kits.', 'ನಿಮ್ಮ ರಸಗೊಬ್ಬರ ಮತ್ತು ಔಷಧ ಅಂಗಡಿ ಸಕ್ರಿಯವಾಗಿದೆ.', 'system', '/portal/dealer', 0),
    (6, 'Drone Quality Inspection Queue', 'ಡ್ರೋನ್ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ', '5 new drone spray missions are ready for quality certification.', '5 ಹೊಸ ಡ್ರೋನ್ ಸಿಂಪರಣಾ ಕಾರ್ಯಗಳು ಪರಿಶೀಲನೆಗೆ ಸಿದ್ಧವಾಗಿವೆ.', 'inspection', '/portal/officer', 0)
    """)

    conn.commit()

    # Verification counts
    u_cnt = cur.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    f_cnt = cur.execute("SELECT COUNT(*) FROM farmers").fetchone()[0]
    o_cnt = cur.execute("SELECT COUNT(*) FROM owners").fetchone()[0]
    op_cnt = cur.execute("SELECT COUNT(*) FROM operators").fetchone()[0]
    d_cnt = cur.execute("SELECT COUNT(*) FROM dealers").fetchone()[0]
    off_cnt = cur.execute("SELECT COUNT(*) FROM officers").fetchone()[0]
    eq_cnt = cur.execute("SELECT COUNT(*) FROM equipment").fetchone()[0]
    prod_cnt = cur.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    bk_cnt = cur.execute("SELECT COUNT(*) FROM bookings").fetchone()[0]
    rv_cnt = cur.execute("SELECT COUNT(*) FROM reviews").fetchone()[0]
    ord_cnt = cur.execute("SELECT COUNT(*) FROM product_orders").fetchone()[0]
    insp_cnt = cur.execute("SELECT COUNT(*) FROM field_inspections").fetchone()[0]
    sub_cnt = cur.execute("SELECT COUNT(*) FROM subsidy_applications").fetchone()[0]

    print("\n================ EXPANDED DATASET VERIFICATION ================")
    print(f" Total Users:             {u_cnt}")
    print(f"   - Farmers:             {f_cnt}")
    print(f"   - Machinery Owners:    {o_cnt}")
    print(f"   - Drone Operators:     {op_cnt}")
    print(f"   - Agri-Input Dealers:  {d_cnt} [NEW ROLE 5]")
    print(f"   - Extension Officers:  {off_cnt} [NEW ROLE 6]")
    print(f" Total Equipment Units:   {eq_cnt} (Strictly 3 Types)")
    print(f" Total Agri Products:     {prod_cnt}")
    print(f" Total Bookings:          {bk_cnt}")
    print(f" Total Reviews:           {rv_cnt}")
    print(f" Product Orders:          {ord_cnt}")
    print(f" Field Inspections:       {insp_cnt}")
    print(f" Subsidy Applications:    {sub_cnt}")
    print("=================================================================\n")

    # Export seed.sql dump
    print("Exporting database/seed.sql...")
    seed_sql_path = os.path.join(os.path.dirname(__file__), "seed.sql")
    with open(seed_sql_path, "w", encoding="utf-8") as f:
        for line in conn.iterdump():
            f.write(f"{line}\n")
    print(f"Exported seed.sql ({os.path.getsize(seed_sql_path) / (1024*1024):.2f} MB)")

    conn.close()
    print("Expanded database generation successfully finished!")

if __name__ == "__main__":
    run()
