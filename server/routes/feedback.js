const express = require('express');
const { queryAll, queryOne, runSql } = require('../db');
const { requireAuth } = require('../auth');

const router = express.Router();

// GET /api/feedback - Get all feedback
router.get('/', (req, res) => {
    try {
        const feedback = queryAll('SELECT * FROM feedback ORDER BY created_at DESC');
        res.json(feedback);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch feedback' });
    }
});

// GET /api/feedback/count - Total feedback count
router.get('/count', (req, res) => {
    try {
        const result = queryOne('SELECT COUNT(*) as count FROM feedback');
        res.json({ count: result.count });
    } catch (err) {
        res.status(500).json({ error: 'Failed to get feedback count' });
    }
});

// POST /api/feedback - Submit feedback
router.post('/', requireAuth, (req, res) => {
    try {
        const { rating, topic, message } = req.body;

        if (!rating || !topic || !message) {
            return res.status(400).json({ error: 'Rating, topic, and message are required' });
        }

        const user = queryOne('SELECT name FROM users WHERE id = ?', [req.user.id]);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const result = runSql(
            'INSERT INTO feedback (user_id, user_name, rating, topic, message) VALUES (?, ?, ?, ?, ?)',
            [req.user.id, user.name, rating, topic, message]
        );

        const fb = queryOne('SELECT * FROM feedback WHERE id = ?', [result.lastInsertRowid]);
        res.status(201).json(fb);
    } catch (err) {
        console.error('Feedback error:', err);
        res.status(500).json({ error: 'Failed to submit feedback' });
    }
});

module.exports = router;
