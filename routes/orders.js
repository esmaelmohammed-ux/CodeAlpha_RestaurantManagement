const express = require('express');
const db = require('../db/database');

const router = express.Router();

function deductInventory(menuItemId, quantity) {
  const ingredients = db.prepare(`
    SELECT mi.inventory_id, mi.amount_used, i.item_name, i.quantity
    FROM menu_inventory mi
    JOIN inventory i ON i.id = mi.inventory_id
    WHERE mi.menu_item_id = ?
  `).all(menuItemId);

  for (const ing of ingredients) {
    const needed = ing.amount_used * quantity;
    if (ing.quantity < needed) {
      throw new Error(`Insufficient stock for ${ing.item_name}`);
    }
  }

  const update = db.prepare('UPDATE inventory SET quantity = quantity - ? WHERE id = ?');
  ingredients.forEach((ing) => update.run(ing.amount_used * quantity, ing.inventory_id));
}

router.get('/', (_req, res) => {
  const orders = db.prepare(`
    SELECT o.*, t.table_number
    FROM orders o
    LEFT JOIN tables t ON t.id = o.table_id
    ORDER BY o.created_at DESC
  `).all();

  const withItems = orders.map((order) => {
    const items = db.prepare(`
      SELECT oi.*, m.name as item_name
      FROM order_items oi
      JOIN menu_items m ON m.id = oi.menu_item_id
      WHERE oi.order_id = ?
    `).all(order.id);
    return { ...order, items };
  });

  res.json(withItems);
});

router.post('/', (req, res) => {
  const { table_id, items } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'items array is required' });
  }

  if (table_id) {
    const table = db.prepare('SELECT * FROM tables WHERE id = ?').get(table_id);
    if (!table) return res.status(404).json({ error: 'Table not found' });
    if (table.status === 'reserved') {
      return res.status(409).json({ error: 'Table is reserved' });
    }
  }

  const createOrder = db.transaction(() => {
    let total = 0;
    const lineItems = [];

    for (const item of items) {
      const menuItem = db.prepare('SELECT * FROM menu_items WHERE id = ? AND available = 1').get(item.menu_item_id);
      if (!menuItem) {
        throw new Error(`Menu item ${item.menu_item_id} not found or unavailable`);
      }

      const qty = item.quantity || 1;
      deductInventory(menuItem.id, qty);
      total += menuItem.price * qty;
      lineItems.push({ menuItem, qty });
    }

    const orderResult = db.prepare('INSERT INTO orders (table_id, total, status) VALUES (?, ?, ?)').run(
      table_id || null,
      total,
      'pending'
    );

    const orderId = orderResult.lastInsertRowid;
    const insertItem = db.prepare('INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price) VALUES (?, ?, ?, ?)');

    lineItems.forEach(({ menuItem, qty }) => {
      insertItem.run(orderId, menuItem.id, qty, menuItem.price);
    });

    if (table_id) {
      db.prepare("UPDATE tables SET status = 'occupied' WHERE id = ?").run(table_id);
    }

    return orderId;
  });

  try {
    const orderId = createOrder();
    const order = db.prepare(`
      SELECT o.*, t.table_number FROM orders o
      LEFT JOIN tables t ON t.id = o.table_id WHERE o.id = ?
    `).get(orderId);

    const orderItems = db.prepare(`
      SELECT oi.*, m.name as item_name FROM order_items oi
      JOIN menu_items m ON m.id = oi.menu_item_id WHERE oi.order_id = ?
    `).all(orderId);

    res.status(201).json({ ...order, items: orderItems });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/:id/status', (req, res) => {
  const { status } = req.body;
  const valid = ['pending', 'preparing', 'served', 'paid', 'cancelled'];

  if (!valid.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${valid.join(', ')}` });
  }

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);

  if (status === 'paid' && order.table_id) {
    db.prepare("UPDATE tables SET status = 'available' WHERE id = ?").run(order.table_id);
  }

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  res.json(updated);
});

module.exports = router;
