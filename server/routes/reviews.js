const express = require('express');
const { queryAll, queryOne, runSql } = require('../db');
const { requireAuth } = require('../auth');

const router = express.Router();

// GET /api/reviews/count - Total review count
router.get('/count', (req, res) => {
    try {
        const result = queryOne('SELECT COUNT(*) as count FROM reviews');
        res.json({ count: result.count });
    } catch (err) {
        res.status(500).json({ error: 'Failed to get review count' });
    }
});

// GET /api/reviews/:canteenId/:itemId - Get reviews for an item
router.get('/:canteenId/:itemId', (req, res) => {
    try {
        const reviews = queryAll(
            'SELECT * FROM reviews WHERE canteen_id = ? AND item_id = ? ORDER BY created_at DESC',
            [req.params.canteenId, parseInt(req.params.itemId)]
        );
        res.json(reviews);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch reviews' });
    }
});

// GET /api/reviews/:canteenId/:itemId/avg - Get average rating
router.get('/:canteenId/:itemId/avg', (req, res) => {
    try {
        const result = queryOne(
            'SELECT AVG(rating) as avg, COUNT(*) as count FROM reviews WHERE canteen_id = ? AND item_id = ?',
            [req.params.canteenId, parseInt(req.params.itemId)]
        );
        res.json({
            avg: result.avg ? Number(Number(result.avg).toFixed(1)) : 0,
            count: result.count
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to get average rating' });
    }
});

// POST /api/reviews/:canteenId - Submit review
router.post('/:canteenId', requireAuth, (req, res) => {
    try {
        const { itemId, rating, comment } = req.body;

        if (!itemId || !rating || !comment) {
            return res.status(400).json({ error: 'Item ID, rating, and comment are required' });
        }

        if (rating < 1 || rating > 5) {
            return res.status(400).json({ error: 'Rating must be between 1 and 5' });
        }

        const user = queryOne('SELECT name FROM users WHERE id = ?', [req.user.id]);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const result = runSql(
            'INSERT INTO reviews (item_id, canteen_id, user_id, user_name, rating, comment) VALUES (?, ?, ?, ?, ?, ?)',
            [itemId, req.params.canteenId, req.user.id, user.name, rating, comment]
        );

        const review = queryOne('SELECT * FROM reviews WHERE id = ?', [result.lastInsertRowid]);
        res.status(201).json(review);
    } catch (err) {
        console.error('Review error:', err);
        res.status(500).json({ error: 'Failed to submit review' });
    }
});

module.exports = router;
