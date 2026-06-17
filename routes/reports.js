const express = require('express');
const db = require('../db/database');

const router = express.Router();

router.get('/daily-sales', (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);

  const summary = db.prepare(`
    SELECT COUNT(*) as order_count, COALESCE(SUM(total), 0) as total_revenue
    FROM orders
    WHERE date(created_at) = date(?) AND status IN ('served', 'paid')
  `).get(date);

  const byItem = db.prepare(`
    SELECT m.name, SUM(oi.quantity) as quantity_sold, SUM(oi.quantity * oi.unit_price) as revenue
    FROM order_items oi
    JOIN menu_items m ON m.id = oi.menu_item_id
    JOIN orders o ON o.id = oi.order_id
    WHERE date(o.created_at) = date(?) AND o.status IN ('served', 'paid')
    GROUP BY m.id
    ORDER BY revenue DESC
  `).all(date);

  res.json({ date, ...summary, items: byItem });
});

router.get('/low-stock', (_req, res) => {
  const items = db.prepare(`
    SELECT * FROM inventory WHERE quantity <= min_stock ORDER BY quantity ASC
  `).all();
  res.json(items);
});

module.exports = router;
