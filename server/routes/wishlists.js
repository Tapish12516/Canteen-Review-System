const express = require('express');
const { queryAll, queryOne, runSql } = require('../db');
const { requireAuth } = require('../auth');

const router = express.Router();

// GET /api/wishlists - Get user's wishlist
router.get('/', requireAuth, (req, res) => {
    try {
        const wishlists = queryAll(
            `SELECT w.*, m.name, m.category, m.price, m.description
             FROM wishlists w
             JOIN menu_items m ON w.item_id = m.id
             WHERE w.user_id = ?
             ORDER BY w.id DESC`,
            [req.user.id]
        );
        res.json(wishlists);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch wishlist' });
    }
});

// POST /api/wishlists/toggle - Add/remove from wishlist
router.post('/toggle', requireAuth, (req, res) => {
    try {
        const { itemId, canteenId } = req.body;

        if (!itemId || !canteenId) {
            return res.status(400).json({ error: 'Item ID and canteen ID are required' });
        }

        const existing = queryOne(
            'SELECT id FROM wishlists WHERE user_id = ? AND item_id = ? AND canteen_id = ?',
            [req.user.id, itemId, canteenId]
        );

        if (existing) {
            runSql('DELETE FROM wishlists WHERE id = ?', [existing.id]);
            res.json({ added: false, message: 'Removed from wishlist' });
        } else {
            runSql(
                'INSERT INTO wishlists (user_id, item_id, canteen_id) VALUES (?, ?, ?)',
                [req.user.id, itemId, canteenId]
            );
            res.json({ added: true, message: 'Added to wishlist' });
        }
    } catch (err) {
        res.status(500).json({ error: 'Failed to toggle wishlist' });
    }
});

// GET /api/wishlists/check/:itemId/:canteenId - Check if item is in wishlist
router.get('/check/:itemId/:canteenId', requireAuth, (req, res) => {
    try {
        const existing = queryOne(
            'SELECT id FROM wishlists WHERE user_id = ? AND item_id = ? AND canteen_id = ?',
            [req.user.id, parseInt(req.params.itemId), req.params.canteenId]
        );
        res.json({ inWishlist: !!existing });
    } catch (err) {
        res.status(500).json({ error: 'Failed to check wishlist' });
    }
});

module.exports = router;
