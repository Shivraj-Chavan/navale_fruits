
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const { initDatabase, getPool } = require("./db");

const app = express();
const PORT = process.env.PORT || 5001;

// Frontend production build: ../frontend/dist
const frontendDistPath = path.join(__dirname, "..", "frontend", "dist");
const frontendIndexPath = path.join(frontendDistPath, "index.html");

// Uploads directory
const uploadsDir = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded product images
app.use("/uploads", express.static(uploadsDir));

// Serve original static assets
app.use(
  "/assets",
  express.static(path.join(__dirname, "..", "assets"))
);

// Configure Multer for product image uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },

  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";

    const safeName = path
      .basename(file.originalname, path.extname(file.originalname))
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .slice(0, 40);

    cb(null, `${Date.now()}-${safeName}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 8 * 1024 * 1024, // 8 MB maximum
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith("image/")) {
      return cb(null, true);
    }

    cb(new Error("Only image files are allowed."));
  },
});

// Delete locally uploaded image files
function deleteLocalFileIfUploaded(imagePath) {
  if (!imagePath || typeof imagePath !== "string") {
    return;
  }

  const match = imagePath.match(/\/uploads\/([^/?#]+)$/);

  if (!match || !match[1]) {
    return;
  }

  const filePath = path.join(uploadsDir, match[1]);

  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.warn("Could not delete old image file:", err.message);
    }
  }
}

function calcDiscountPercent(actualPrice, sellingPrice) {
  const act = Number(actualPrice) || 0;
  const sell = Number(sellingPrice) || 0;
  if (act > sell && act > 0) {
    return Math.round(((act - sell) / act) * 100);
  }
  return 0;
}

// Build default variants when a product has no stored variants JSON yet
function buildDefaultVariants(price, unit, actualPrice) {
  const basePrice = Number(price) || 0;
  const baseActual =
    actualPrice !== undefined && actualPrice !== null && Number(actualPrice) > 0
      ? Number(actualPrice)
      : basePrice;
  const cleanUnit = (unit || "per kg").trim();
  const isKg =
    cleanUnit.toLowerCase() === "per kg" ||
    cleanUnit.toLowerCase() === "1 kg" ||
    cleanUnit.toLowerCase() === "1kg" ||
    cleanUnit.toLowerCase() === "kg";

  if (isKg) {
    const p250 = Math.max(1, Math.round(basePrice * 0.25));
    const a250 = Math.max(p250, Math.round(baseActual * 0.25));
    const p500 = Math.max(1, Math.round(basePrice * 0.5));
    const a500 = Math.max(p500, Math.round(baseActual * 0.5));

    return [
      {
        unit: "250 gm",
        actual_price: a250,
        price: p250,
        discount_percent: calcDiscountPercent(a250, p250),
        enabled: true,
      },
      {
        unit: "500 gm",
        actual_price: a500,
        price: p500,
        discount_percent: calcDiscountPercent(a500, p500),
        enabled: true,
      },
      {
        unit: "1 kg",
        actual_price: baseActual,
        price: basePrice,
        discount_percent: calcDiscountPercent(baseActual, basePrice),
        enabled: true,
      },
    ];
  }

  const p250 = Math.max(1, Math.round(basePrice * 0.25));
  const a250 = Math.max(p250, Math.round(baseActual * 0.25));
  const p500 = Math.max(1, Math.round(basePrice * 0.5));
  const a500 = Math.max(p500, Math.round(baseActual * 0.5));

  return [
    {
      unit: "250 gm",
      actual_price: a250,
      price: p250,
      discount_percent: calcDiscountPercent(a250, p250),
      enabled: false,
    },
    {
      unit: "500 gm",
      actual_price: a500,
      price: p500,
      discount_percent: calcDiscountPercent(a500, p500),
      enabled: false,
    },
    {
      unit: "1 kg",
      actual_price: baseActual,
      price: basePrice,
      discount_percent: calcDiscountPercent(baseActual, basePrice),
      enabled: false,
    },
    {
      unit: cleanUnit,
      actual_price: baseActual,
      price: basePrice,
      discount_percent: calcDiscountPercent(baseActual, basePrice),
      enabled: true,
    },
  ];
}

function normalizeVariants(
  rawVariants,
  fallbackPrice,
  fallbackUnit,
  fallbackActualPrice
) {
  let list = rawVariants;
  if (typeof rawVariants === "string" && rawVariants.trim()) {
    try {
      list = JSON.parse(rawVariants);
    } catch {
      list = null;
    }
  }

  if (!Array.isArray(list) || list.length === 0) {
    return buildDefaultVariants(
      fallbackPrice,
      fallbackUnit,
      fallbackActualPrice
    );
  }

  const sanitized = list
    .map((item) => {
      if (!item || !item.unit) return null;
      const sellPrice = Number(item.price ?? item.selling_price);
      const safeSell =
        Number.isFinite(sellPrice) && sellPrice >= 0 ? sellPrice : 0;
      const actPrice = Number(item.actual_price);
      const safeActual =
        Number.isFinite(actPrice) && actPrice > 0 ? actPrice : safeSell;
      return {
        unit: String(item.unit).trim(),
        actual_price: safeActual,
        price: safeSell,
        discount_percent: calcDiscountPercent(safeActual, safeSell),
        enabled:
          item.enabled === true ||
          item.enabled === "true" ||
          item.enabled === 1 ||
          item.enabled === "1",
      };
    })
    .filter(Boolean);

  return sanitized.length > 0
    ? sanitized
    : buildDefaultVariants(fallbackPrice, fallbackUnit, fallbackActualPrice);
}

// Format product database rows
function formatProductRow(row) {
  const stockQty =
    row.stock_quantity !== undefined && row.stock_quantity !== null
      ? Number(row.stock_quantity)
      : 50;

  const variants = normalizeVariants(
    row.variants,
    row.price,
    row.unit,
    row.actual_price
  );
  const enabledVariants = variants.filter((v) => v.enabled);
  const primaryVariant = enabledVariants[0] || variants[0] || {
    unit: row.unit || "per kg",
    actual_price: Number(row.actual_price || row.price) || 0,
    price: Number(row.price) || 0,
  };

  const finalPrice = Number(primaryVariant.price ?? row.price) || 0;
  const finalActualPrice =
    Number(primaryVariant.actual_price ?? row.actual_price ?? finalPrice) ||
    finalPrice;

  return {
    id: row.id,
    name: row.name,
    category: row.category,
    label: row.label || "Fresh pick",
    desc: row.description || "",
    description: row.description || "",
    actual_price: finalActualPrice,
    price: finalPrice,
    discount_percent: calcDiscountPercent(finalActualPrice, finalPrice),
    unit: primaryVariant.unit || row.unit || "per kg",
    variants,
    stock_quantity: stockQty,
    image: row.image || "",
    is_available:
      Boolean(row.is_available) && stockQty > 0 && enabledVariants.length > 0,
  };
}

// =====================================================
// API ROUTES
// =====================================================

// Admin login
app.post("/api/admin/login", (req, res) => {
  const { password } = req.body;
  const expected = (process.env.ADMIN_PASSWORD || "navalestore@123").trim();

  if (String(password || "").trim() === expected) {
    return res.json({
      success: true,
      token: "navale-admin-authenticated",
    });
  }

  return res.status(401).json({
    success: false,
    message: "Invalid admin password.",
  });
});

// Get all products
app.get("/api/products", async (_req, res) => {
  try {
    const pool = getPool();

    const [rows] = await pool.query(
      "SELECT * FROM products ORDER BY id DESC"
    );

    res.json(rows.map(formatProductRow));
  } catch (err) {
    console.error("Error fetching products:", err);

    res.status(500).json({
      message: "Failed to fetch products",
      error: err.message,
    });
  }
});

// Create a product
app.post("/api/products", upload.single("imageFile"), async (req, res) => {
  try {
    const pool = getPool();

    const {
      name,
      category,
      label = "Fresh pick",
      description = "",
      desc = "",
      actual_price,
      price,
      unit = "1 kg",
      variants: rawVariants,
      stock_quantity = 50,
      imageUrl = "",
      is_available = "true",
    } = req.body;

    if (!name || !category) {
      return res.status(400).json({
        message: "Name and category are required.",
      });
    }

    const normalizedVariants = normalizeVariants(
      rawVariants,
      price !== undefined && price !== "" ? Number(price) : 0,
      unit,
      actual_price !== undefined && actual_price !== ""
        ? Number(actual_price)
        : undefined
    );
    const firstActive =
      normalizedVariants.find((v) => v.enabled) || normalizedVariants[0];

    const parsedPrice =
      price !== undefined && price !== ""
        ? Number(price)
        : Number(firstActive?.price ?? 0);
    const parsedActualPrice =
      actual_price !== undefined && actual_price !== ""
        ? Number(actual_price)
        : Number(firstActive?.actual_price ?? parsedPrice);
    const finalUnit = (firstActive?.unit || unit || "1 kg").trim();
    const parsedQty = Number(stock_quantity);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({
        message: "Price must be a valid non-negative number.",
      });
    }

    if (!Number.isFinite(parsedQty) || parsedQty < 0) {
      return res.status(400).json({
        message: "Stock quantity must be a valid non-negative number.",
      });
    }

    let finalImage = imageUrl ? imageUrl.trim() : "";

    if (req.file) {
      finalImage = `/uploads/${req.file.filename}`;
    }

    const availableFlag =
      parsedQty > 0 &&
      (is_available === true ||
        is_available === "true" ||
        is_available === "1" ||
        is_available === 1)
        ? 1
        : 0;

    const finalDesc = description || desc || "";

    const [result] = await pool.query(
      `INSERT INTO products
       (name, category, label, description, price, actual_price, unit,
        stock_quantity, variants, image, is_available)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        category.trim(),
        label.trim(),
        finalDesc.trim(),
        parsedPrice,
        parsedActualPrice,
        finalUnit,
        parsedQty,
        JSON.stringify(normalizedVariants),
        finalImage,
        availableFlag,
      ]
    );

    const [rows] = await pool.query(
      "SELECT * FROM products WHERE id = ?",
      [result.insertId]
    );

    res.status(201).json(formatProductRow(rows[0]));
  } catch (err) {
    console.error("Error creating product:", err);

    res.status(500).json({
      message: "Failed to create product",
      error: err.message,
    });
  }
});

// Update a product
app.put(
  "/api/products/:id",
  upload.single("imageFile"),
  async (req, res) => {
    try {
      const pool = getPool();
      const { id } = req.params;

      const [existingRows] = await pool.query(
        "SELECT * FROM products WHERE id = ?",
        [id]
      );

      if (existingRows.length === 0) {
        return res.status(404).json({
          message: "Product not found.",
        });
      }

      const existing = existingRows[0];

      const {
        name = existing.name,
        category = existing.category,
        label = existing.label,
        description,
        desc,
        actual_price,
        price = existing.price,
        unit = existing.unit,
        variants: rawVariants,
        stock_quantity,
        imageUrl,
        removeImage,
        is_available,
      } = req.body;

      const normalizedVariants =
        rawVariants !== undefined
          ? normalizeVariants(rawVariants, price, unit, actual_price)
          : normalizeVariants(
              existing.variants,
              price,
              unit,
              actual_price ?? existing.actual_price
            );

      const firstActive =
        normalizedVariants.find((v) => v.enabled) || normalizedVariants[0];

      const parsedPrice =
        rawVariants !== undefined && firstActive
          ? Number(firstActive.price)
          : Number(price);
      const parsedActualPrice =
        rawVariants !== undefined && firstActive
          ? Number(firstActive.actual_price ?? parsedPrice)
          : Number(actual_price ?? existing.actual_price ?? parsedPrice);
      const finalUnit =
        rawVariants !== undefined && firstActive
          ? String(firstActive.unit).trim()
          : String(unit).trim();

      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({
          message: "Price must be a valid non-negative number.",
        });
      }

      let finalImage = existing.image || "";

      const shouldRemoveImage =
        removeImage === true || removeImage === "true";

      // Remove the existing image when explicitly requested
      if (shouldRemoveImage) {
        deleteLocalFileIfUploaded(existing.image);
        finalImage = "";
      }

      // Update image URL when provided
      if (imageUrl !== undefined && !shouldRemoveImage) {
        const nextImageUrl = String(imageUrl).trim();

        if (nextImageUrl !== existing.image) {
          deleteLocalFileIfUploaded(existing.image);
        }

        finalImage = nextImageUrl;
      }

      // Uploaded image takes priority
      if (req.file) {
        deleteLocalFileIfUploaded(existing.image);
        finalImage = `/uploads/${req.file.filename}`;
      }

      const parsedQty =
        stock_quantity !== undefined && stock_quantity !== ""
          ? Number(stock_quantity)
          : Number(existing.stock_quantity ?? 50);

      if (!Number.isFinite(parsedQty) || parsedQty < 0) {
        return res.status(400).json({
          message: "Stock quantity must be a valid non-negative number.",
        });
      }

      let availableFlag =
        is_available === undefined
          ? Number(existing.is_available)
          : is_available === true ||
              is_available === "true" ||
              is_available === "1" ||
              is_available === 1
            ? 1
            : 0;

      if (parsedQty <= 0) {
        availableFlag = 0;
      }

      const finalDesc =
        description !== undefined
          ? description
          : desc !== undefined
            ? desc
            : existing.description || "";

      await pool.query(
        `UPDATE products
         SET name = ?, category = ?, label = ?, description = ?,
             price = ?, actual_price = ?, unit = ?, stock_quantity = ?, variants = ?, image = ?,
             is_available = ?
         WHERE id = ?`,
        [
          String(name).trim(),
          String(category).trim(),
          String(label).trim(),
          String(finalDesc).trim(),
          parsedPrice,
          parsedActualPrice,
          finalUnit,
          parsedQty,
          JSON.stringify(normalizedVariants),
          finalImage,
          availableFlag,
          id,
        ]
      );

      const [updatedRows] = await pool.query(
        "SELECT * FROM products WHERE id = ?",
        [id]
      );

      res.json(formatProductRow(updatedRows[0]));
    } catch (err) {
      console.error("Error updating product:", err);

      res.status(500).json({
        message: "Failed to update product",
        error: err.message,
      });
    }
  }
);

// Quick stock quantity update
const updateStockQuantityHandler = async (req, res) => {
  try {
    const pool = getPool();
    const { id } = req.params;
    const { stock_quantity } = req.body;

    const [existingRows] = await pool.query(
      "SELECT * FROM products WHERE id = ?",
      [id]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    const parsed = Number(stock_quantity);

    if (!Number.isFinite(parsed) || parsed < 0) {
      return res.status(400).json({
        message: "Stock quantity must be a valid non-negative number.",
      });
    }

    const newQty = Math.floor(parsed);
    const newAvail = newQty > 0 ? 1 : 0;

    await pool.query(
      `UPDATE products
       SET stock_quantity = ?, is_available = ?
       WHERE id = ?`,
      [newQty, newAvail, id]
    );

    const [updatedRows] = await pool.query(
      "SELECT * FROM products WHERE id = ?",
      [id]
    );

    res.json(formatProductRow(updatedRows[0]));
  } catch (err) {
    console.error("Error updating stock quantity:", err);

    res.status(500).json({
      message: "Failed to update stock quantity",
      error: err.message,
    });
  }
};

app.patch("/api/products/:id/quantity", updateStockQuantityHandler);
app.put("/api/products/:id/quantity", updateStockQuantityHandler);
app.post("/api/products/:id/quantity", updateStockQuantityHandler);

// Quick update for product variants (toggle 250gm / 500gm / 1kg ON or OFF, or update variant prices)
const updateVariantsHandler = async (req, res) => {
  try {
    const pool = getPool();
    const { id } = req.params;
    const { variants } = req.body;

    const [existingRows] = await pool.query(
      "SELECT * FROM products WHERE id = ?",
      [id]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    const existing = existingRows[0];
    const normalized = normalizeVariants(
      variants,
      existing.price,
      existing.unit,
      existing.actual_price
    );
    const firstActive = normalized.find((v) => v.enabled) || normalized[0];
    const nextPrice = firstActive
      ? Number(firstActive.price)
      : Number(existing.price);
    const nextActualPrice = firstActive
      ? Number(firstActive.actual_price ?? nextPrice)
      : Number(existing.actual_price ?? nextPrice);
    const nextUnit = firstActive
      ? String(firstActive.unit)
      : String(existing.unit);

    await pool.query(
      `UPDATE products
       SET variants = ?, price = ?, actual_price = ?, unit = ?
       WHERE id = ?`,
      [JSON.stringify(normalized), nextPrice, nextActualPrice, nextUnit, id]
    );

    const [updatedRows] = await pool.query(
      "SELECT * FROM products WHERE id = ?",
      [id]
    );

    res.json(formatProductRow(updatedRows[0]));
  } catch (err) {
    console.error("Error updating product variants:", err);
    res.status(500).json({
      message: "Failed to update product variants",
      error: err.message,
    });
  }
};

app.patch("/api/products/:id/variants", updateVariantsHandler);
app.put("/api/products/:id/variants", updateVariantsHandler);
app.post("/api/products/:id/variants", updateVariantsHandler);

// Toggle product availability
app.patch("/api/products/:id/availability", async (req, res) => {
  try {
    const pool = getPool();
    const { id } = req.params;
    const { is_available } = req.body;

    const [existingRows] = await pool.query(
      "SELECT * FROM products WHERE id = ?",
      [id]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    const existing = existingRows[0];

    const availableFlag =
      is_available === true ||
      is_available === "true" ||
      is_available === "1" ||
      is_available === 1
        ? 1
        : 0;

    const nextQty =
      availableFlag === 1 && Number(existing.stock_quantity) <= 0
        ? 10
        : Number(existing.stock_quantity);

    await pool.query(
      `UPDATE products
       SET is_available = ?, stock_quantity = ?
       WHERE id = ?`,
      [availableFlag, nextQty, id]
    );

    const [updatedRows] = await pool.query(
      "SELECT * FROM products WHERE id = ?",
      [id]
    );

    res.json(formatProductRow(updatedRows[0]));
  } catch (err) {
    console.error("Error toggling availability:", err);

    res.status(500).json({
      message: "Failed to update availability",
      error: err.message,
    });
  }
});

// Deduct stock quantities at checkout
app.post("/api/orders/checkout", async (req, res) => {
  try {
    const pool = getPool();
    const { items } = req.body;

    if (!Array.isArray(items)) {
      return res.status(400).json({
        message: "Items must be an array.",
      });
    }

    for (const item of items) {
      const qty = Number(item.qty);

      if (!item.id || !Number.isFinite(qty) || qty <= 0) {
        continue;
      }

      await pool.query(
        `UPDATE products
         SET stock_quantity = GREATEST(0, stock_quantity - ?),
             is_available =
               CASE
                 WHEN GREATEST(0, stock_quantity - ?) <= 0 THEN 0
                 ELSE is_available
               END
         WHERE id = ?`,
        [qty, qty, item.id]
      );
    }

    const [rows] = await pool.query(
      "SELECT * FROM products ORDER BY id DESC"
    );

    res.json({
      success: true,
      products: rows.map(formatProductRow),
    });
  } catch (err) {
    console.error("Error processing order stock deduction:", err);

    res.status(500).json({
      message: "Failed to update stock for order",
      error: err.message,
    });
  }
});

// Delete only a product image
app.delete("/api/products/:id/image", async (req, res) => {
  try {
    const pool = getPool();
    const { id } = req.params;

    const [existingRows] = await pool.query(
      "SELECT * FROM products WHERE id = ?",
      [id]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    deleteLocalFileIfUploaded(existingRows[0].image);

    await pool.query(
      "UPDATE products SET image = '' WHERE id = ?",
      [id]
    );

    const [updatedRows] = await pool.query(
      "SELECT * FROM products WHERE id = ?",
      [id]
    );

    res.json(formatProductRow(updatedRows[0]));
  } catch (err) {
    console.error("Error deleting product image:", err);

    res.status(500).json({
      message: "Failed to delete product image",
      error: err.message,
    });
  }
});

// Delete a product completely
app.delete("/api/products/:id", async (req, res) => {
  try {
    const pool = getPool();
    const { id } = req.params;

    const [existingRows] = await pool.query(
      "SELECT * FROM products WHERE id = ?",
      [id]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    deleteLocalFileIfUploaded(existingRows[0].image);

    await pool.query(
      "DELETE FROM products WHERE id = ?",
      [id]
    );

    res.json({
      success: true,
      id: Number(id),
    });
  } catch (err) {
    console.error("Error deleting product:", err);

    res.status(500).json({
      message: "Failed to delete product",
      error: err.message,
    });
  }
});

// =====================================================
// FRONTEND PRODUCTION BUILD
// Keep this AFTER all API routes.
// =====================================================

// Serve built frontend assets
app.use(express.static(frontendDistPath));

// SPA fallback: works with Express 4 and Express 5
app.use((req, res, next) => {
  // Unknown API endpoints must not return the frontend HTML
  if (req.path.startsWith("/api")) {
    return res.status(404).json({
      success: false,
      message: "API endpoint not found.",
    });
  }

  // Only serve the frontend if its build exists
  if (!fs.existsSync(frontendIndexPath)) {
    return res.status(503).send(
      "Frontend build not found. Run npm run build inside the frontend directory."
    );
  }

  res.sendFile(frontendIndexPath, (err) => {
    if (err) {
      next(err);
    }
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error("Request error:", err);

  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      message: err.message,
    });
  }

  if (err.message === "Only image files are allowed.") {
    return res.status(400).json({
      message: err.message,
    });
  }

  res.status(500).json({
    message: "Internal server error.",
  });
});

// =====================================================
// DATABASE INITIALIZATION AND SERVER START
// =====================================================

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(
        `Navale Fruits & Vegetables Backend running on http://localhost:${PORT}`
      );

      console.log(`Frontend build directory: ${frontendDistPath}`);

      if (!fs.existsSync(frontendIndexPath)) {
        console.warn(
          "WARNING: Frontend build not found. Run npm run build inside frontend."
        );
      }
    });
  })
  .catch((err) => {
    console.error("Failed to initialize MySQL database:", err);
    process.exit(1);
  });
