const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'restaurant.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL,
    available INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS tables (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    table_number INTEGER NOT NULL UNIQUE,
    capacity INTEGER NOT NULL,
    status TEXT DEFAULT 'available'
  );

  CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_name TEXT NOT NULL UNIQUE,
    quantity REAL NOT NULL DEFAULT 0,
    unit TEXT NOT NULL DEFAULT 'units',
    min_stock REAL NOT NULL DEFAULT 10
  );

  CREATE TABLE IF NOT EXISTS menu_inventory (
    menu_item_id INTEGER NOT NULL,
    inventory_id INTEGER NOT NULL,
    amount_used REAL NOT NULL DEFAULT 1,
    PRIMARY KEY (menu_item_id, inventory_id),
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE,
    FOREIGN KEY (inventory_id) REFERENCES inventory(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    table_id INTEGER,
    status TEXT DEFAULT 'pending',
    total REAL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (table_id) REFERENCES tables(id)
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    menu_item_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price REAL NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
  );

  CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    table_id INTEGER NOT NULL,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    reservation_date TEXT NOT NULL,
    reservation_time TEXT NOT NULL,
    party_size INTEGER NOT NULL,
    status TEXT DEFAULT 'confirmed',
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (table_id) REFERENCES tables(id)
  );
`);

function seedIfEmpty() {
  const menuCount = db.prepare('SELECT COUNT(*) as count FROM menu_items').get().count;
  if (menuCount > 0) return;

  const insertMenu = db.prepare('INSERT INTO menu_items (name, category, price) VALUES (?, ?, ?)');
  const menus = [
    ['Margherita Pizza', 'Main', 12.99],
    ['Caesar Salad', 'Starter', 8.50],
    ['Grilled Chicken', 'Main', 15.99],
    ['Pasta Alfredo', 'Main', 13.50],
    ['Chocolate Cake', 'Dessert', 6.99],
    ['Fresh Lemonade', 'Drink', 3.50],
  ];
  menus.forEach((m) => insertMenu.run(...m));

  const insertTable = db.prepare('INSERT INTO tables (table_number, capacity) VALUES (?, ?)');
  [[1, 2], [2, 4], [3, 4], [4, 6], [5, 8]].forEach((t) => insertTable.run(...t));

  const insertInv = db.prepare('INSERT INTO inventory (item_name, quantity, unit, min_stock) VALUES (?, ?, ?, ?)');
  const inventory = [
    ['Tomatoes', 50, 'kg', 10],
    ['Chicken', 30, 'kg', 8],
    ['Pasta', 40, 'kg', 12],
    ['Cheese', 25, 'kg', 10],
    ['Flour', 60, 'kg', 15],
  ];
  inventory.forEach((i) => insertInv.run(...i));

  const menuItems = db.prepare('SELECT id, name FROM menu_items').all();
  const invItems = db.prepare('SELECT id, item_name FROM inventory').all();
  const link = db.prepare('INSERT INTO menu_inventory (menu_item_id, inventory_id, amount_used) VALUES (?, ?, ?)');

  const links = {
    'Margherita Pizza': ['Tomatoes', 'Cheese', 'Flour'],
    'Caesar Salad': ['Cheese'],
    'Grilled Chicken': ['Chicken'],
    'Pasta Alfredo': ['Pasta', 'Cheese'],
    'Chocolate Cake': ['Flour'],
    'Fresh Lemonade': [],
  };

  menuItems.forEach((menu) => {
    (links[menu.name] || []).forEach((invName) => {
      const inv = invItems.find((i) => i.item_name === invName);
      if (inv) link.run(menu.id, inv.id, 0.5);
    });
  });
}

seedIfEmpty();

module.exports = db;
