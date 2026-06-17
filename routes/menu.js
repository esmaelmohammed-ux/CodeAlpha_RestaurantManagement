const express = require('express');
const db = require('../db/database');

const router = express.Router();

router.get('/', (_req, res) => {
  const items = db.prepare('SELECT * FROM menu_items ORDER BY category, name').all();
  res.json(items);
});

router.post('/', (req, res) => {
  const { name, category, price } = req.body;
  if (!name || !category || price == null) {
    return res.status(400).json({ error: 'name, category, and price are required' });
  }

  const result = db.prepare('INSERT INTO menu_items (name, category, price) VALUES (?, ?, ?)').run(name, category, price);
  const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(item);
});

module.exports = router;
