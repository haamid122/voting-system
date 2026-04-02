const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const validator = require('validator');
const db = require('../config/database');

// Generate JWT Token
const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
};

// Log audit action
const logAudit = async (userId, action, details, ip) => {
  try {
    await db.query(
      'INSERT INTO audit_logs (user_id, action, details, ip_address) VALUES (?, ?, ?, ?)',
      [userId, action, details, ip]
    );
  } catch (e) { /* non-blocking */ }
};

// ─── REGISTER ────────────────────────────────────────────────────────────────
exports.register = async (req, res) => {
  try {
    const { full_name, email, password, national_id } = req.body;

    // Validation
    if (!full_name || !email || !password || !national_id) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    if (!validator.isEmail(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }
    if (full_name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Full name must be at least 2 characters.' });
    }

    // Check if email/national_id already exists
    const [existing] = await db.query(
      'SELECT id FROM users WHERE email = ? OR national_id = ?',
      [email.toLowerCase(), national_id.toUpperCase()]
    );
    if (existing.length) {
      return res.status(409).json({ success: false, message: 'Email or National ID already registered.' });
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, 12);

    // Insert user
    const [result] = await db.query(
      'INSERT INTO users (full_name, email, password_hash, national_id) VALUES (?, ?, ?, ?)',
      [full_name.trim(), email.toLowerCase(), password_hash, national_id.toUpperCase()]
    );

    const userId = result.insertId;
    await logAudit(userId, 'REGISTER', `New user registered: ${email}`, req.ip);

    const [newUser] = await db.query(
      'SELECT id, full_name, email, role, has_voted FROM users WHERE id = ?',
      [userId]
    );

    const token = generateToken(newUser[0]);
    res.status(201).json({
      success: true,
      message: 'Registration successful!',
      token,
      user: newUser[0],
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
};

// ─── LOGIN ────────────────────────────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const [rows] = await db.query(
      'SELECT * FROM users WHERE email = ? AND is_active = TRUE',
      [email.toLowerCase()]
    );

    if (!rows.length) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      await logAudit(user.id, 'LOGIN_FAILED', `Failed login attempt for ${email}`, req.ip);
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    await logAudit(user.id, 'LOGIN', `User logged in: ${email}`, req.ip);

    const token = generateToken(user);
    res.json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        has_voted: user.has_voted,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
};

// ─── GET CURRENT USER ─────────────────────────────────────────────────────────
exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};