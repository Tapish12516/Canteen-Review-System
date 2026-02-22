const express = require('express');
const path = require('path');
const cors = require('cors');
const { initDB, queryAll, queryOne } = require('./db');
const seed = require('./seed');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from public/
app.use(express.static(path.join(__dirname, '..', 'public')));

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/items', require('./routes/items'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/wishlists', require('./routes/wishlists'));
app.use('/api/feedback', require('./routes/feedback'));

// Stats endpoint
app.get('/api/stats', (req, res) => {
    try {
        const items = queryOne('SELECT COUNT(*) as count FROM menu_items');
        const reviews = queryOne('SELECT COUNT(*) as count FROM reviews');
        const feedback = queryOne('SELECT COUNT(*) as count FROM feedback');
        const categories = queryAll('SELECT DISTINCT category FROM menu_items');
        res.json({
            items: items.count,
            reviews: reviews.count,
            feedback: feedback.count,
            categories: categories.length
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to get stats' });
    }
});

// Fallback: serve index.html for SPA
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Start server (async because sql.js init is async)
async function start() {
    try {
        await initDB();
        console.log('✅ Database initialized');
        seed();
        app.listen(PORT, () => {
            console.log(`\n🚀 Server running at http://localhost:${PORT}\n`);
        });
    } catch (err) {
        console.error('❌ Failed to start server:', err);
        process.exit(1);
    }
}

start();
