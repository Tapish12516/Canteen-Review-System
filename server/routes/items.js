const express = require('express');
const { queryAll, queryOne, runSql } = require('../db');
const { requireAdmin } = require('../auth');

const router = express.Router();

// GET /api/items - Get all items across all canteens
router.get('/', (req, res) => {
    try {
        const items = queryAll('SELECT * FROM menu_items ORDER BY canteen_id, category, name');
        const grouped = {};
        for (const item of items) {
            if (!grouped[item.canteen_id]) grouped[item.canteen_id] = [];
            grouped[item.canteen_id].push(item);
        }
        res.json(grouped);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch items' });
    }
});

// GET /api/items/:canteenId - Get items for a specific canteen
router.get('/:canteenId', (req, res) => {
    try {
        const items = queryAll(
            'SELECT * FROM menu_items WHERE canteen_id = ? ORDER BY category, name',
            [req.params.canteenId]
        );
        res.json(items);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch items' });
    }
});

// POST /api/items/:canteenId - Add new item (admin only)
router.post('/:canteenId', requireAdmin, (req, res) => {
    try {
        const { name, category, price, description } = req.body;
        if (!name || !category || !price) {
            return res.status(400).json({ error: 'Name, category, and price are required' });
        }

        const result = runSql(
            'INSERT INTO menu_items (canteen_id, name, category, price, description) VALUES (?, ?, ?, ?, ?)',
            [req.params.canteenId, name, category, parseInt(price), description || '']
        );

        const item = queryOne('SELECT * FROM menu_items WHERE id = ?', [result.lastInsertRowid]);
        res.status(201).json(item);
    } catch (err) {
        res.status(500).json({ error: 'Failed to add item' });
    }
});

// PUT /api/items/:id - Update item (admin only)
router.put('/:id', requireAdmin, (req, res) => {
    try {
        const { name, category, price, description } = req.body;
        const item = queryOne('SELECT * FROM menu_items WHERE id = ?', [parseInt(req.params.id)]);
        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }

        runSql(
            'UPDATE menu_items SET name = ?, category = ?, price = ?, description = ? WHERE id = ?',
            [
                name || item.name,
                category || item.category,
                price ? parseInt(price) : item.price,
                description !== undefined ? description : item.description,
                parseInt(req.params.id)
            ]
        );

        const updated = queryOne('SELECT * FROM menu_items WHERE id = ?', [parseInt(req.params.id)]);
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: 'Failed to update item' });
    }
});

// DELETE /api/items/:id - Delete item (admin only)
router.delete('/:id', requireAdmin, (req, res) => {
    try {
        const item = queryOne('SELECT * FROM menu_items WHERE id = ?', [parseInt(req.params.id)]);
        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }

        runSql('DELETE FROM reviews WHERE item_id = ?', [parseInt(req.params.id)]);
        runSql('DELETE FROM wishlists WHERE item_id = ?', [parseInt(req.params.id)]);
        runSql('DELETE FROM menu_items WHERE id = ?', [parseInt(req.params.id)]);

        res.json({ message: 'Item deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete item' });
    }
});

module.exports = router;
