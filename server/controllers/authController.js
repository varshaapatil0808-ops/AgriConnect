// AgriConnect - Authentication Controller
// Developer: Varsha Patil

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { JWT_SECRET } = require('../middleware/auth');

function hashPassword(password) {
  const salt = "agri_salt_2026_";
  return crypto.createHash('sha256').update(salt + password).digest('hex');
}

function verifyPassword(inputPassword, storedHash) {
  return hashPassword(inputPassword) === storedHash;
}

// Demo credentials list for UI helper
const DEMO_ACCOUNTS = [
  { role: 'farmer', username: 'farmer1', password: 'Farmer@123', label: 'Farmer (Basavaraj Patil)', desc: 'Book equipment, group bookings, tracking' },
  { role: 'owner', username: 'owner1', password: 'Owner@123', label: 'Owner (Mallikarjun Biradar)', desc: 'List equipment, rate calendar, earnings' },
  { role: 'operator', username: 'operator1', password: 'Operator@123', label: 'Operator (Praveen Nayak)', desc: 'Job execution, photo proof, spray log' },
  { role: 'dealer', username: 'dealer1', password: 'Dealer@123', label: 'Agri-Dealer (Sharanappa Pujari)', desc: 'Krishi Kendra shop, spray chemicals & nozzles' },
  { role: 'officer', username: 'officer1', password: 'Officer@123', label: 'Extension Officer (Dr. Ramesh Gowda)', desc: 'Quality audit, drone compliance, subsidy approvals' },
  { role: 'admin', username: 'admin', password: 'Admin@123', label: 'Administrator (Varsha Patil)', desc: 'Full system monitor, users, health, disputes' }
];

async function login(req, res) {
  try {
    const { username, password, expectedRole, rememberMe } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'Username/phone and password are required' });
    }

    const user = db.queryOne(
      `SELECT u.*, r.name as role_name 
       FROM users u JOIN roles r ON u.role_id = r.id 
       WHERE u.username = ? OR u.phone = ? OR u.email = ?`,
      [username.trim(), username.trim(), username.trim()]
    );

    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    // Check account lockout
    if (user.status === 'locked' && user.lock_until && new Date(user.lock_until) > new Date()) {
      return res.status(403).json({
        success: false,
        error: `Account is temporarily locked due to 5 consecutive failed attempts. Please try again after ${new Date(user.lock_until).toLocaleTimeString()}.`
      });
    }

    // Check role match if expectedRole provided
    if (expectedRole && user.role_name !== expectedRole && user.role_name !== 'admin') {
      return res.status(403).json({
        success: false,
        error: `This portal login is for '${expectedRole}' role. Your account has the '${user.role_name}' role.`
      });
    }

    // Verify password
    if (!verifyPassword(password, user.password_hash)) {
      const attempts = (user.failed_attempts || 0) + 1;
      if (attempts >= 5) {
        const lockUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        db.run("UPDATE users SET status = 'active', failed_attempts = ?, lock_until = ? WHERE id = ?", [attempts, lockUntil, user.id]);
        return res.status(403).json({
          success: false,
          error: 'Account locked for 15 minutes due to 5 failed login attempts.'
        });
      } else {
        db.run('UPDATE users SET failed_attempts = ? WHERE id = ?', [attempts, user.id]);
        return res.status(401).json({
          success: false,
          error: `Invalid password. ${5 - attempts} attempt(s) remaining before account lockout.`
        });
      }
    }

    // Reset failed attempts on success
    db.run('UPDATE users SET failed_attempts = 0, lock_until = NULL WHERE id = ?', [user.id]);

    // Fetch role-specific profile ID (farmer_id, owner_id, or operator_id)
    let roleProfileId = null;
    if (user.role_name === 'farmer') {
      const f = db.queryOne('SELECT id FROM farmers WHERE user_id = ?', [user.id]);
      roleProfileId = f ? f.id : null;
    } else if (user.role_name === 'owner') {
      const o = db.queryOne('SELECT id FROM owners WHERE user_id = ?', [user.id]);
      roleProfileId = o ? o.id : null;
    } else if (user.role_name === 'operator') {
      const op = db.queryOne('SELECT id FROM operators WHERE user_id = ?', [user.id]);
      roleProfileId = op ? op.id : null;
    } else if (user.role_name === 'dealer') {
      const d = db.queryOne('SELECT id FROM dealers WHERE user_id = ?', [user.id]);
      roleProfileId = d ? d.id : null;
    } else if (user.role_name === 'officer') {
      const off = db.queryOne('SELECT id FROM officers WHERE user_id = ?', [user.id]);
      roleProfileId = off ? off.id : null;
    }

    // Generate JWT
    const expiresIn = rememberMe ? '30d' : '24h';
    const token = jwt.sign(
      {
        userId: user.id,
        username: user.username,
        roleId: user.role_id,
        roleName: user.role_name,
        roleProfileId: roleProfileId,
        fullName: user.full_name,
        preferredLanguage: user.preferred_language || 'en'
      },
      JWT_SECRET,
      { expiresIn }
    );

    // Set HTTP-only Cookie
    res.cookie('agriconnect_token', token, {
      httpOnly: true,
      secure: false, // Localhost dev
      sameSite: 'lax',
      maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000
    });

    // Audit log
    db.run(
      "INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details) VALUES (?, 'USER_LOGIN', 'users', ?, ?)",
      [user.id, user.id, `User ${user.username} logged into role ${user.role_name}`]
    );

    return res.json({
      success: true,
      token,
      user: {
        id: user.id,
        userId: user.id,
        username: user.username,
        fullName: user.full_name,
        role: user.role_name,
        roleName: user.role_name,
        roleProfileId: roleProfileId,
        phone: user.phone,
        email: user.email,
        preferredLanguage: user.preferred_language
      },
      redirectUrl: `/portal/${user.role_name}`
    });
  } catch (err) {
    console.error('[AUTH LOGIN ERROR]', err);
    return res.status(500).json({ success: false, error: 'Internal server error during login' });
  }
}

async function register(req, res) {
  try {
    const {
      role, username, password, fullName, phone, email,
      village, taluk, district, pincode, landAcres, crops,
      businessName
    } = req.body;

    if (!role || !username || !password || !fullName || !phone) {
      return res.status(400).json({ success: false, error: 'Role, username, password, name, and phone are required.' });
    }

    // Check existing
    const existing = db.queryOne('SELECT id FROM users WHERE username = ? OR phone = ?', [username.trim(), phone.trim()]);
    if (existing) {
      return res.status(409).json({ success: false, error: 'Username or phone number is already registered.' });
    }

    const roleMap = { farmer: 1, owner: 2, operator: 3 };
    const roleId = roleMap[role] || 1;

    const pwHash = hashPassword(password);
    const result = db.run(
      `INSERT INTO users (role_id, username, email, phone, password_hash, full_name, status, preferred_language)
       VALUES (?, ?, ?, ?, ?, ?, 'active', 'en')`,
      [roleId, username.trim(), email || null, phone.trim(), pwHash, fullName.trim()]
    );

    const newUserId = Number(result.lastInsertRowid);
    let roleProfileId = null;

    if (role === 'farmer') {
      const fRes = db.run(
        `INSERT INTO farmers (user_id, village, taluk, district, pincode, land_acres, primary_crops)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [newUserId, village || 'Sample Village', taluk || 'Hubballi', district || 'Dharwad', pincode || '580020', parseFloat(landAcres) || 4.0, crops || 'Paddy, Maize']
      );
      roleProfileId = Number(fRes.lastInsertRowid);
    } else if (role === 'owner') {
      const oRes = db.run(
        `INSERT INTO owners (user_id, business_name, village, taluk, district, pincode, kyc_status, subscription_plan)
         VALUES (?, ?, ?, ?, ?, ?, 'verified', 'free')`,
        [newUserId, businessName || `${fullName} Agro Services`, village || 'Sample Town', taluk || 'Hubballi', district || 'Dharwad', pincode || '580020']
      );
      roleProfileId = Number(oRes.lastInsertRowid);
    } else if (role === 'operator') {
      const opRes = db.run(
        `INSERT INTO operators (user_id, license_number, village, taluk, district)
         VALUES (?, ?, ?, ?, ?)`,
        [newUserId, `KA-${Math.floor(100000 + Math.random()*900000)}`, village || 'Station Road', taluk || 'Hubballi', district || 'Dharwad']
      );
      roleProfileId = Number(opRes.lastInsertRowid);
    } else if (role === 'dealer') {
      const dRes = db.run(
        `INSERT INTO dealers (user_id, shop_name, license_number, village, taluk, district)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [newUserId, businessName || `${fullName} Krishi Seva Kendra`, `KA-PEST-${Math.floor(1000 + Math.random()*9000)}`, village || 'APMC Road', taluk || 'Mandya', district || 'Mandya']
      );
      roleProfileId = Number(dRes.lastInsertRowid);
    } else if (role === 'officer') {
      const offRes = db.run(
        `INSERT INTO officers (user_id, designation, department, employee_code, assigned_district, assigned_taluks)
         VALUES (?, 'Agricultural Extension Officer', 'Department of Agriculture, Govt of Karnataka', ?, ?, ?)`,
        [newUserId, `KA-OFF-${Math.floor(100 + Math.random()*900)}`, district || 'Mandya', taluk || 'Mandya, Maddur']
      );
      roleProfileId = Number(offRes.lastInsertRowid);
    }

    // Auto-login token
    const token = jwt.sign(
      {
        userId: newUserId,
        username,
        roleId,
        roleName: role,
        roleProfileId,
        fullName,
        preferredLanguage: 'en'
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.cookie('agriconnect_token', token, { httpOnly: true, sameSite: 'lax', maxAge: 24*3600*1000 });

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully!',
      user: { id: newUserId, username, fullName, role, roleProfileId },
      redirectUrl: `/portal/${role}`
    });
  } catch (err) {
    console.error('[AUTH REGISTER ERROR]', err);
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function logout(req, res) {
  res.clearCookie('agriconnect_token');
  return res.json({ success: true, message: 'Logged out successfully' });
}

async function me(req, res) {
  if (!req.user) {
    return res.json({ success: true, user: null });
  }
  return res.json({
    success: true,
    user: {
      id: req.user.userId || req.user.id,
      userId: req.user.userId || req.user.id,
      username: req.user.username,
      fullName: req.user.fullName,
      role: req.user.roleName || req.user.role,
      roleName: req.user.roleName || req.user.role,
      roleProfileId: req.user.roleProfileId,
      preferredLanguage: req.user.preferredLanguage || 'en'
    }
  });
}

async function getDemoAccounts(req, res) {
  return res.json({ success: true, accounts: DEMO_ACCOUNTS });
}

async function forgotPasswordSimulate(req, res) {
  const { phone, username } = req.body;
  if (!phone && !username) return res.status(400).json({ success: false, error: 'Phone number or username is required' });

  const user = phone
    ? db.queryOne('SELECT id, username, phone FROM users WHERE phone = ?', [phone.trim()])
    : db.queryOne('SELECT id, username, phone FROM users WHERE username = ?', [username.trim()]);

  if (!user) {
    return res.status(404).json({ success: false, error: 'No account registered with this credential.' });
  }

  // Simulated OTP on screen (no SMS dependency)
  const simulatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
  return res.json({
    success: true,
    message: 'OTP generated for screen verification (simulation mode)',
    simulatedOtp,
    phone: user.phone
  });
}

async function resetPassword(req, res) {
  const { phone, newPassword } = req.body;
  if (!phone || !newPassword) {
    return res.status(400).json({ success: false, error: 'Phone and new password are required' });
  }

  const user = db.queryOne('SELECT id FROM users WHERE phone = ?', [phone.trim()]);
  if (!user) return res.status(404).json({ success: false, error: 'User not found' });

  const pwHash = hashPassword(newPassword);
  db.run('UPDATE users SET password_hash = ?, failed_attempts = 0, status = "active", lock_until = NULL WHERE id = ?', [pwHash, user.id]);

  return res.json({ success: true, message: 'Password has been successfully updated. You may now log in.' });
}

module.exports = {
  login,
  register,
  logout,
  me,
  getDemoAccounts,
  forgotPasswordSimulate,
  resetPassword
};
