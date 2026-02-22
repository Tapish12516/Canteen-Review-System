const express = require('express');
const bcrypt = require('bcryptjs');
const { queryAll, queryOne, runSql } = require('../db');
const { generateToken, requireAuth } = require('../auth');

const router = express.Router();

const ALLOWED_DOMAIN = '@nitj.ac.in';

// POST /api/auth/signup
router.post('/signup', (req, res) => {
    try {
        const { name, email, password, rollNo } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Name, email, and password are required' });
        }

        if (!email.toLowerCase().endsWith(ALLOWED_DOMAIN)) {
            return res.status(400).json({ error: `Only ${ALLOWED_DOMAIN} email addresses are allowed` });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }

        const existing = queryOne('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
        if (existing) {
            return res.status(400).json({ error: 'An account with this email already exists' });
        }

        const passwordHash = bcrypt.hashSync(password, 10);
        const result = runSql(
            'INSERT INTO users (name, email, password_hash, roll_no, is_admin) VALUES (?, ?, ?, ?, 0)',
            [name.trim(), email.toLowerCase().trim(), passwordHash, (rollNo || '').trim()]
        );

        const user = queryOne('SELECT id, name, email, roll_no, is_admin FROM users WHERE id = ?', [result.lastInsertRowid]);
        const token = generateToken(user);

        res.status(201).json({
            message: 'Account created successfully!',
            token,
            user: { id: user.id, name: user.name, email: user.email, rollNo: user.roll_no, isAdmin: !!user.is_admin }
        });
    } catch (err) {
        console.error('Signup error:', err);
        res.status(500).json({ error: 'Failed to create account' });
    }
});

// POST /api/auth/login
router.post('/login', (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const user = queryOne('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        if (!bcrypt.compareSync(password, user.password_hash)) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const token = generateToken(user);

        res.json({
            message: 'Login successful!',
            token,
            user: { id: user.id, name: user.name, email: user.email, rollNo: user.roll_no, isAdmin: !!user.is_admin }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Login failed' });
    }
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
    try {
        const user = queryOne('SELECT id, name, email, roll_no, is_admin FROM users WHERE id = ?', [req.user.id]);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({
            user: { id: user.id, name: user.name, email: user.email, rollNo: user.roll_no, isAdmin: !!user.is_admin }
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to get user info' });
    }
});

module.exports = router;
