const mysql = require("mysql2/promise");
require("dotenv").config();

const dbConfig = {
  host: process.env.DB_HOST || "69.62.84.113",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "vwt2025",
};

const DB_NAME = process.env.DB_NAME || "navaleFruits";

let pool;

const initialProducts = [
  {
    name: "Fresh Apples",
    category: "fruits",
    label: "Fresh pick",
    description: "Crisp, juicy everyday fruit.",
    price: 180,
    unit: "per kg",
    stock_quantity: 50,
    image: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=800&q=85",
    is_available: 1,
  },
  {
    name: "Fresh Bananas",
    category: "fruits",
    label: "Daily favourite",
    description: "A handy fruit for every day.",
    price: 60,
    unit: "per dozen",
    stock_quantity: 40,
    image: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=85",
    is_available: 1,
  },
  {
    name: "Fresh Tomatoes",
    category: "vegetables",
    label: "Kitchen essential",
    description: "A staple for everyday cooking.",
    price: 40,
    unit: "per kg",
    stock_quantity: 60,
    image: "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=800&q=85",
    is_available: 1,
  },
  {
    name: "Seasonal Vegetables",
    category: "vegetables",
    label: "Seasonal",
    description: "Ask us what is fresh today.",
    price: 80,
    unit: "per pack",
    stock_quantity: 35,
    image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=85",
    is_available: 1,
  },
  {
    name: "Jowar",
    category: "grains",
    label: "Selected grain",
    description: "A versatile grain for your pantry.",
    price: 70,
    unit: "per kg",
    stock_quantity: 80,
    image: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=85",
    is_available: 1,
  },
  {
    name: "Bajra",
    category: "grains",
    label: "Selected grain",
    description: "A traditional kitchen staple.",
    price: 60,
    unit: "per kg",
    stock_quantity: 75,
    image: "https://images.unsplash.com/photo-1601593768790-9d6c6c0b8f1c?auto=format&fit=crop&w=800&q=85",
    is_available: 1,
  },
  {
    name: "Wheat",
    category: "grains",
    label: "Everyday staple",
    description: "A pantry essential for home cooking.",
    price: 45,
    unit: "per kg",
    stock_quantity: 100,
    image: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=85",
    is_available: 1,
  },
  {
    name: "Indrayani Rice",
    category: "rice",
    label: "Premium quality",
    description: "Selected rice for everyday meals.",
    price: 80,
    unit: "per kg",
    stock_quantity: 90,
    image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=85",
    is_available: 1,
  },
  {
    name: "Wadkolam Rice",
    category: "rice",
    label: "Quality rice",
    description: "A familiar favourite for the family table.",
    price: 90,
    unit: "per kg",
    stock_quantity: 85,
    image: "https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=800&q=85",
    is_available: 1,
  },
  {
    name: "Tukda Rice",
    category: "rice",
    label: "Everyday value",
    description: "A versatile rice choice for daily cooking.",
    price: 45,
    unit: "per kg",
    stock_quantity: 100,
    image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=85",
    is_available: 1,
  },
  {
    name: "Amrut Bakery Special",
    category: "bakery",
    label: "No maida",
    description: "Traditional recipe with jaggery, pure ghee and wheat.",
    price: 180,
    unit: "per pack",
    stock_quantity: 25,
    image: "/assets/navale-banner.png",
    is_available: 1,
  },
  {
    name: "Amrut Bakery Favourites",
    category: "bakery",
    label: "Traditional taste",
    description: "Ask the store about today's available varieties.",
    price: 200,
    unit: "per pack",
    stock_quantity: 20,
    image: "/assets/navale-banner.png",
    is_available: 1,
  },
];

async function initDatabase() {
  const connection = await mysql.createConnection(dbConfig);
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`;`);
  await connection.end();

  pool = mysql.createPool({
    ...dbConfig,
    database: DB_NAME,
    timezone: "Z",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      category VARCHAR(50) NOT NULL,
      label VARCHAR(100) DEFAULT 'Fresh pick',
      description TEXT,
      price DECIMAL(10, 2) NOT NULL,
      unit VARCHAR(50) NOT NULL DEFAULT 'per kg',
      stock_quantity INT NOT NULL DEFAULT 50,
      image TEXT,
      is_available TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  // Ensure stock_quantity column exists if table was created earlier
  const [cols] = await pool.query(`SHOW COLUMNS FROM products LIKE 'stock_quantity'`);
  if (cols.length === 0) {
    await pool.query(
      `ALTER TABLE products ADD COLUMN stock_quantity INT NOT NULL DEFAULT 50 AFTER unit`
    );
    console.log("Added stock_quantity column to products table.");
  }

  // Ensure actual_price column exists for MRP / Actual Price & Discount calculation
  const [actualPriceCols] = await pool.query(`SHOW COLUMNS FROM products LIKE 'actual_price'`);
  if (actualPriceCols.length === 0) {
    await pool.query(
      `ALTER TABLE products ADD COLUMN actual_price DECIMAL(10, 2) NULL AFTER price`
    );
    console.log("Added actual_price column to products table.");
  }

  // Ensure variants JSON column exists for multi-weight/unit options (250gm, 500gm, 1kg, etc.)
  const [variantCols] = await pool.query(`SHOW COLUMNS FROM products LIKE 'variants'`);
  if (variantCols.length === 0) {
    await pool.query(
      `ALTER TABLE products ADD COLUMN variants LONGTEXT NULL AFTER stock_quantity`
    );
    console.log("Added variants column to products table.");
  }

  const [rows] = await pool.query("SELECT COUNT(*) AS count FROM products");
  if (rows[0].count === 0) {
    for (const item of initialProducts) {
      await pool.query(
        `INSERT INTO products (name, category, label, description, price, unit, stock_quantity, image, is_available)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.name,
          item.category,
          item.label,
          item.description,
          item.price,
          item.unit,
          item.stock_quantity,
          item.image,
          item.is_available,
        ]
      );
    }
    console.log("Seeded initial 12 Navale products into MySQL database.");
  }

  // Create advertisements / hero offers table for admin-managed promotional cards
  await pool.query(`
    CREATE TABLE IF NOT EXISTS advertisements (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      subtitle VARCHAR(255) DEFAULT '',
      badge VARCHAR(80) DEFAULT 'MEGA OFFER',
      price_text VARCHAR(120) DEFAULT '',
      offer_price DECIMAL(10, 2) NULL,
      actual_price DECIMAL(10, 2) NULL,
      cta_text VARCHAR(80) DEFAULT 'Shop Now',
      redirect_url VARCHAR(500) DEFAULT '#shop',
      image TEXT,
      theme VARCHAR(40) DEFAULT 'berry',
      display_order INT NOT NULL DEFAULT 0,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  // Create customer WhatsApp orders table so Admin Panel can track all buyers & orders
  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id INT AUTO_INCREMENT PRIMARY KEY,
      customer_name VARCHAR(160) NOT NULL,
      customer_phone VARCHAR(40) NOT NULL,
      customer_address TEXT NOT NULL,
      order_note TEXT,
      items LONGTEXT NOT NULL,
      total_items INT NOT NULL DEFAULT 0,
      subtotal DECIMAL(10, 2) NOT NULL DEFAULT 0,
      order_type VARCHAR(20) NOT NULL DEFAULT 'normal',
      delivery_date VARCHAR(40) DEFAULT '',
      delivery_slot VARCHAR(40) DEFAULT '',
      status VARCHAR(30) NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  // Safe migrations for existing orders table (order_type, delivery_date, delivery_slot)
  const [orderTypeCols] = await pool.query(`SHOW COLUMNS FROM orders LIKE 'order_type'`);
  if (orderTypeCols.length === 0) {
    await pool.query(
      `ALTER TABLE orders ADD COLUMN order_type VARCHAR(20) NOT NULL DEFAULT 'normal' AFTER subtotal`
    );
  }
  const [deliveryDateCols] = await pool.query(`SHOW COLUMNS FROM orders LIKE 'delivery_date'`);
  if (deliveryDateCols.length === 0) {
    await pool.query(
      `ALTER TABLE orders ADD COLUMN delivery_date VARCHAR(40) DEFAULT '' AFTER order_type`
    );
  }
  const [deliverySlotCols] = await pool.query(`SHOW COLUMNS FROM orders LIKE 'delivery_slot'`);
  if (deliverySlotCols.length === 0) {
    await pool.query(
      `ALTER TABLE orders ADD COLUMN delivery_slot VARCHAR(40) DEFAULT '' AFTER delivery_date`
    );
  }

  return pool;
}

function getPool() {
  if (!pool) {
    throw new Error("Database pool not initialized. Call initDatabase() first.");
  }
  return pool;
}

module.exports = {
  initDatabase,
  getPool,
};
