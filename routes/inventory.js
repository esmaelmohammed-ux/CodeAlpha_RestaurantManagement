const express = require('express');
const db = require('../db/database');

const router = express.Router();

router.get('/', (_req, res) => {
  const items = db.prepare('SELECT *, (quantity <= min_stock) as low_stock FROM inventory ORDER BY item_name').all();
  res.json(items);
});

router.patch('/:id', (req, res) => {
  const { quantity } = req.body;

  if (quantity == null || quantity < 0) {
    return res.status(400).json({ error: 'quantity must be a non-negative number' });
  }

  const item = db.prepare('SELECT * FROM inventory WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Inventory item not found' });

  db.prepare('UPDATE inventory SET quantity = ? WHERE id = ?').run(quantity, req.params.id);
  const updated = db.prepare('SELECT * FROM inventory WHERE id = ?').get(req.params.id);
  res.json(updated);
});

router.post('/restock', (req, res) => {
  const { item_name, amount } = req.body;

  if (!item_name || !amount || amount <= 0) {
    return res.status(400).json({ error: 'item_name and positive amount are required' });
  }

  const item = db.prepare('SELECT * FROM inventory WHERE item_name = ?').get(item_name);
  if (!item) return res.status(404).json({ error: 'Inventory item not found' });

  db.prepare('UPDATE inventory SET quantity = quantity + ? WHERE id = ?').run(amount, item.id);
  const updated = db.prepare('SELECT * FROM inventory WHERE id = ?').get(item.id);
  res.status(200).json(updated);
});

module.exports = router;
