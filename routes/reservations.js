const express = require('express');
const db = require('../db/database');

const router = express.Router();

router.get('/', (_req, res) => {
  const reservations = db.prepare(`
    SELECT r.*, t.table_number, t.capacity
    FROM reservations r
    JOIN tables t ON t.id = r.table_id
    ORDER BY r.reservation_date, r.reservation_time
  `).all();
  res.json(reservations);
});

router.post('/', (req, res) => {
  const { table_id, customer_name, phone, reservation_date, reservation_time, party_size } = req.body;

  if (!table_id || !customer_name || !phone || !reservation_date || !reservation_time || !party_size) {
    return res.status(400).json({
      error: 'table_id, customer_name, phone, reservation_date, reservation_time, and party_size are required',
    });
  }

  const table = db.prepare('SELECT * FROM tables WHERE id = ?').get(table_id);
  if (!table) return res.status(404).json({ error: 'Table not found' });

  if (party_size > table.capacity) {
    return res.status(400).json({ error: `Table capacity is ${table.capacity}` });
  }

  const conflict = db.prepare(`
    SELECT id FROM reservations
    WHERE table_id = ? AND reservation_date = ? AND reservation_time = ? AND status = 'confirmed'
  `).get(table_id, reservation_date, reservation_time);

  if (conflict) {
    return res.status(409).json({ error: 'Table is already reserved for this time slot' });
  }

  const result = db.prepare(`
    INSERT INTO reservations (table_id, customer_name, phone, reservation_date, reservation_time, party_size)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(table_id, customer_name, phone, reservation_date, reservation_time, party_size);

  db.prepare("UPDATE tables SET status = 'reserved' WHERE id = ?").run(table_id);

  const reservation = db.prepare(`
    SELECT r.*, t.table_number FROM reservations r
    JOIN tables t ON t.id = r.table_id WHERE r.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json(reservation);
});

router.delete('/:id', (req, res) => {
  const reservation = db.prepare('SELECT * FROM reservations WHERE id = ?').get(req.params.id);
  if (!reservation) return res.status(404).json({ error: 'Reservation not found' });

  db.prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ?").run(req.params.id);
  db.prepare("UPDATE tables SET status = 'available' WHERE id = ?").run(reservation.table_id);

  res.json({ message: 'Reservation cancelled', id: reservation.id });
});

module.exports = router;
