# CodeAlpha_RestaurantManagement

**CodeAlpha Backend Internship — Task 3: Restaurant Management System**

A backend API for managing restaurant operations including menu, orders, tables, reservations, inventory, and reporting.

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** SQLite (via `better-sqlite3`)

## Features

- Menu management (view & add items)
- Table status tracking (available / occupied / reserved)
- Order placement with automatic inventory deduction
- Table reservations with conflict checking
- Inventory management and restocking
- Daily sales reports
- Low stock alerts
- Sample data seeded on first run

## Project Structure

```
CodeAlpha_RestaurantManagement/
├── db/
│   └── database.js           # SQLite schema & seed data
├── routes/
│   ├── menu.js
│   ├── tables.js
│   ├── orders.js
│   ├── reservations.js
│   ├── inventory.js
│   └── reports.js
├── data/                     # SQLite database (auto-created)
├── server.js
└── package.json
```

## Setup & Run

### Prerequisites

- Node.js 18+ installed

### Installation

```bash
cd CodeAlpha_RestaurantManagement
npm install
```

### Start server

```bash
npm start
```

Server runs at **http://localhost:3003**

For development with auto-reload:

```bash
npm run dev
```

## API Endpoints

### Menu

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/menu` | List all menu items |
| POST | `/api/menu` | Add a menu item |

### Tables

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tables` | List all tables |
| PATCH | `/api/tables/:id` | Update table status |

### Orders

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/orders` | List all orders |
| POST | `/api/orders` | Place a new order |
| PATCH | `/api/orders/:id/status` | Update order status |

### Reservations

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reservations` | List reservations |
| POST | `/api/reservations` | Create a reservation |
| DELETE | `/api/reservations/:id` | Cancel a reservation |

### Inventory

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/inventory` | List inventory items |
| PATCH | `/api/inventory/:id` | Update stock quantity |
| POST | `/api/inventory/restock` | Add stock to an item |

### Reports

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reports/daily-sales` | Daily sales summary |
| GET | `/api/reports/low-stock` | Items below minimum stock |

### Health

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |

## Example Requests

### View menu

```http
GET /api/menu
```

### Place an order

```http
POST /api/orders
Content-Type: application/json

{
  "table_id": 1,
  "items": [
    { "menu_item_id": 1, "quantity": 2 },
    { "menu_item_id": 2, "quantity": 1 }
  ]
}
```

Inventory is automatically reduced based on menu–ingredient links.

### Update order status

```http
PATCH /api/orders/1/status
Content-Type: application/json

{
  "status": "paid"
}
```

Valid statuses: `pending`, `preparing`, `served`, `paid`, `cancelled`

When status is `paid`, the table is marked available again.

### Reserve a table

```http
POST /api/reservations
Content-Type: application/json

{
  "table_id": 2,
  "customer_name": "Jane Smith",
  "phone": "9876543210",
  "reservation_date": "2026-06-20",
  "reservation_time": "19:00",
  "party_size": 4
}
```

### Daily sales report

```http
GET /api/reports/daily-sales?date=2026-06-17
```

### Low stock alert

```http
GET /api/reports/low-stock
```

## Sample Data

Seeded on first run:

- **6 menu items** (pizza, salad, chicken, pasta, cake, lemonade)
- **5 tables** (capacities 2–8)
- **5 inventory items** (tomatoes, chicken, pasta, cheese, flour)

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3003` | Server port |

## Author

CodeAlpha Backend Development Internship — M1
