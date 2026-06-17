const express = require('express');
const db = require('../db/database');

const router = express.Router();

router.get('/', (_req, res) => {
  const tables = db.prepare('SELECT * FROM tables ORDER BY table_number').all();
  res.json(tables);
});

router.patch('/:id', (req, res) => {
  const { status } = req.body;
  const valid = ['available', 'occupied', 'reserved'];

  if (!valid.includes(status)) {
    return res.status(400).json({ error: 'status must be available, occupied, or reserved' });
  }

  const table = db.prepare('SELECT * FROM tables WHERE id = ?').get(req.params.id);
  if (!table) {
    return res.status(404).json({ error: 'Table not found' });
  }

  db.prepare('UPDATE tables SET status = ? WHERE id = ?').run(status, req.params.id);
  const updated = db.prepare('SELECT * FROM tables WHERE id = ?').get(req.params.id);
  res.json(updated);
});

module.exports = router;
