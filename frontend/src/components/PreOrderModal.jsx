import React, { useState, useEffect, useMemo } from "react";
import api from "../api/axiosInstance";

export const MORNING_SLOTS = [
  "7-8 AM",
  "8-9 AM",
  "9-10 AM",
  "10-11 AM",
  "11-12 PM",
];

export const EVENING_SLOTS = [
  "6-7 PM",
  "7-8 PM",
  "8-9 PM",
  "9-10 PM",
];

export const ALL_DELIVERY_SLOTS = [...MORNING_SLOTS, ...EVENING_SLOTS];

export function DeliverySlotPicker({ value, onChange, label = "Preferred delivery time slot *" }) {
  return (
    <div className="slot-picker-wrap">
      <div className="slot-picker-label">{label}</div>

      <div className="slot-group">
        <span className="slot-group-title">🌅 Morning Slots</span>
        <div className="slot-pills">
          {MORNING_SLOTS.map((slot) => {
            const active = value === slot;
            return (
              <button
                key={slot}
                type="button"
                className={`slot-pill ${active ? "active" : ""}`}
                onClick={() => onChange(slot)}
              >
                {slot}
              </button>
            );
          })}
        </div>
      </div>

      <div className="slot-group">
        <span className="slot-group-title">🌆 Evening Slots</span>
        <div className="slot-pills">
          {EVENING_SLOTS.map((slot) => {
            const active = value === slot;
            return (
              <button
                key={slot}
                type="button"
                className={`slot-pill ${active ? "active" : ""}`}
                onClick={() => onChange(slot)}
              >
                {slot}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const getOffsetDateStr = (daysOffset) => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatReadableDate = (dateStr) => {
  if (!dateStr) return "";
  try {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
};

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

export default function PreOrderModal({
  isOpen,
  onClose,
  products = [],
  initialProductId = null,
  customerName,
  setCustomerName,
  customerPhone,
  setCustomerPhone,
  customerAddress,
  setCustomerAddress,
  resolveImageUrl,
  whatsappNumber = "918329155157",
  showToast,
  onPreOrderSaved,
}) {
  const todayStr = getOffsetDateStr(0);
  const tomorrowStr = getOffsetDateStr(1);
  const dayAfterStr = getOffsetDateStr(2);

  const [selectedItems, setSelectedItems] = useState({}); // { [productId]: { qty, unit, price } }
  const [searchText, setSearchText] = useState("");
  const [onlyOutOfStock, setOnlyOutOfStock] = useState(false);
  const [customItemNote, setCustomItemNote] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(tomorrowStr);
  const [deliverySlot, setDeliverySlot] = useState(MORNING_SLOTS[0]);
  const [orderNote, setOrderNote] = useState("");

  // Pre-select product when opened from an out-of-stock product card
  useEffect(() => {
    if (!isOpen) return;
    setDeliveryDate(getOffsetDateStr(1));
    setSearchText("");
    setOnlyOutOfStock(false);
    if (initialProductId) {
      const prod = products.find((p) => String(p.id) === String(initialProductId));
      if (prod) {
        const firstVariant =
          Array.isArray(prod.variants) && prod.variants.length > 0
            ? prod.variants.find((v) => v.enabled) || prod.variants[0]
            : { unit: prod.unit || "1 kg", price: Number(prod.price || 0) };
        setSelectedItems((prev) => ({
          ...prev,
          [prod.id]: {
            qty: prev[prod.id]?.qty || 1,
            unit: firstVariant.unit || prod.unit || "1 kg",
            price: Number(firstVariant.price ?? prod.price ?? 0),
          },
        }));
      }
    }
  }, [isOpen, initialProductId, products]);

  const outOfStockCount = useMemo(
    () =>
      products.filter(
        (p) =>
          p.is_available === false ||
          p.is_available === 0 ||
          Number(p.stock_quantity ?? 50) <= 0
      ).length,
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return products.filter((p) => {
      const isOos =
        p.is_available === false ||
        p.is_available === 0 ||
        Number(p.stock_quantity ?? 50) <= 0;
      if (onlyOutOfStock && !isOos) return false;
      if (!q) return true;
      return [p.name, p.category, p.label, p.desc || p.description]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [products, searchText, onlyOutOfStock]);

  const selectedEntries = useMemo(() => {
    return Object.entries(selectedItems)
      .filter(([, meta]) => meta && meta.qty > 0)
      .map(([pid, meta]) => {
        const product = products.find((p) => String(p.id) === String(pid));
        if (!product) return null;
        return {
          product,
          qty: meta.qty,
          unit: meta.unit,
          price: meta.price,
        };
      })
      .filter(Boolean);
  }, [selectedItems, products]);

  const totalQty = selectedEntries.reduce((sum, item) => sum + item.qty, 0);
  const totalAmount = selectedEntries.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );

  if (!isOpen) return null;

  const getProductDefaultMeta = (p) => {
    const variants = Array.isArray(p.variants) && p.variants.length > 0 ? p.variants : null;
    const picked = variants ? variants.find((v) => v.enabled) || variants[0] : null;
    return {
      unit: picked?.unit || p.unit || "1 kg",
      price: Number(picked?.price ?? p.price ?? 0),
    };
  };

  const adjustPreOrderQty = (p, delta) => {
    setSelectedItems((prev) => {
      const current = prev[p.id];
      const base = current || { ...getProductDefaultMeta(p), qty: 0 };
      const nextQty = Math.max(0, base.qty + delta);
      if (nextQty === 0) {
        const copy = { ...prev };
        delete copy[p.id];
        return copy;
      }
      return {
        ...prev,
        [p.id]: { ...base, qty: nextQty },
      };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;

    if (selectedEntries.length === 0 && !customItemNote.trim()) {
      showToast("Please select at least 1 product (or enter an item name) to pre-order.");
      return;
    }

    if (!deliveryDate) {
      showToast("Please select a delivery date.");
      return;
    }

    if (!deliverySlot) {
      showToast("Please select a delivery time slot.");
      return;
    }

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    const cleanAddress = customerAddress.trim();

    if (!/^[0-9+\-\s]{10,15}$/.test(cleanPhone)) {
      showToast("Please enter a valid 10-digit mobile number.");
      return;
    }

    const orderedItems = selectedEntries.map(({ product, unit, price, qty }) => ({
      id: product.id,
      name: product.name,
      unit,
      price,
      qty,
      image: product.image || "",
    }));

    if (customItemNote.trim()) {
      orderedItems.push({
        id: null,
        name: `Custom Pre-Order: ${customItemNote.trim()}`,
        unit: "as requested",
        price: 0,
        qty: 1,
        image: "",
      });
    }

    const lines = orderedItems.map((it) =>
      it.price > 0
        ? `• ${it.name} (${it.unit}) — ${it.qty} × ${money(it.price)} = ${money(
            it.price * it.qty
          )}`
        : `• ${it.name}`
    );

    const readableDate = formatReadableDate(deliveryDate);
    const waText = `Hello Navale Fruits & Vegetables! I would like to schedule a *FRESH PRE-ORDER*.\n\n*PRE-ORDER SCHEDULE*\nDate: ${readableDate}\nTime Slot: ${deliverySlot}\n\n*PRE-ORDER ITEMS*\n${lines.join(
      "\n"
    )}\n${
      totalAmount > 0 ? `\n*Estimated total: ${money(totalAmount)}*` : ""
    }\nPayment: Cash on Delivery (FREE Delivery)\n\n*CUSTOMER DETAILS*\nName: ${cleanName}\nMobile: ${cleanPhone}\nAddress: ${cleanAddress}\n${
      orderNote.trim() ? `Note: ${orderNote.trim()}\n` : ""
    }\nPlease confirm my fresh pre-order slot. Thank you!`;

    const waUrl = `https://api.whatsapp.com/send?phone=${whatsappNumber}&text=${encodeURIComponent(
      waText
    )}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");

    // Save pre-order into MySQL orders table (does NOT deduct live stock)
    const combinedNote = [
      customItemNote.trim() ? `Special request: ${customItemNote.trim()}` : "",
      orderNote.trim(),
    ]
      .filter(Boolean)
      .join(" | ");

    api
      .post("/api/orders/checkout", {
        items: orderedItems,
        customer_name: cleanName,
        customer_phone: cleanPhone,
        customer_address: cleanAddress,
        order_note: combinedNote,
        subtotal: totalAmount,
        total_items: totalQty || orderedItems.length,
        order_type: "preorder",
        delivery_date: deliveryDate,
        delivery_slot: deliverySlot,
      })
      .catch(() => {});

    try {
      localStorage.setItem(
        "navale_customer_details_v1",
        JSON.stringify({
          name: cleanName,
          phone: cleanPhone,
          address: cleanAddress,
        })
      );
    } catch {}

    if (typeof onPreOrderSaved === "function") {
      onPreOrderSaved({
        items: orderedItems.map((it) => ({
          productId: it.id,
          name: it.name,
          unit: it.unit,
          price: it.price,
          qty: it.qty,
          image: it.image || "",
        })),
        subtotal: totalAmount,
        totalCount: totalQty || orderedItems.length,
        deliveryDate,
        deliverySlot,
        readableDate,
      });
    }

    setSelectedItems({});
    setCustomItemNote("");
    setOrderNote("");
    onClose();
    showToast(`Pre-order prepared for ${readableDate} (${deliverySlot})!`);
  };

  return (
    <div className="checkout-modal preorder-modal" id="preorderModal">
      <div className="modal-backdrop" onClick={onClose}></div>
      <form className="checkout-card preorder-card" onSubmit={handleSubmit}>
        <button
          type="button"
          className="icon-button modal-close"
          aria-label="Close pre-order popup"
          onClick={onClose}
        >
          ×
        </button>

        <div className="eyebrow" style={{ color: "#1b8e3e" }}>
          📅 Fresh Harvest Pre-Order
        </div>
        <h2 style={{ marginBottom: "6px" }}>Schedule a Pre-Order</h2>

        {/* Catchy Pickup Line Banner */}
        <div className="preorder-pickup-banner">
          <span className="preorder-pickup-ico">🌿</span>
          <span>
            <strong>Want farm-fresh morning fruits &amp; vegetables — or an out-of-stock favourite?</strong>{" "}
            Pre-order now &amp; we&apos;ll handpick the freshest harvest right for your chosen date &amp; time slot!
          </span>
        </div>

        {/* Step 1: Select Products */}
        <div className="preorder-section">
          <div className="preorder-section-head">
            <span>1. Select Products ({selectedEntries.length} selected)</span>
            {outOfStockCount > 0 && (
              <div className="preorder-filter-pills">
                <button
                  type="button"
                  className={!onlyOutOfStock ? "active" : ""}
                  onClick={() => setOnlyOutOfStock(false)}
                >
                  All ({products.length})
                </button>
                <button
                  type="button"
                  className={onlyOutOfStock ? "active" : ""}
                  onClick={() => setOnlyOutOfStock(true)}
                >
                  Out of Stock ({outOfStockCount})
                </button>
              </div>
            )}
          </div>

          <input
            type="search"
            placeholder="Search fruits, vegetables, rice, bakery..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="preorder-search-input"
          />

          {/* Selected Product Chips Summary */}
          {selectedEntries.length > 0 && (
            <div className="preorder-selected-chips">
              {selectedEntries.map(({ product, unit, qty }) => (
                <span key={product.id} className="preorder-sel-chip">
                  {product.name} ({unit}) × {qty}
                  <button
                    type="button"
                    aria-label={`Remove ${product.name}`}
                    onClick={() => adjustPreOrderQty(product, -qty)}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="preorder-product-list">
            {filteredProducts.map((p) => {
              const isOos =
                p.is_available === false ||
                p.is_available === 0 ||
                Number(p.stock_quantity ?? 50) <= 0;
              const meta = getProductDefaultMeta(p);
              const qty = selectedItems[p.id]?.qty || 0;

              return (
                <div
                  key={p.id}
                  className={`preorder-prod-row ${qty > 0 ? "selected" : ""}`}
                >
                  <img
                    src={resolveImageUrl(p.image)}
                    alt={p.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/assets/navale-banner.png";
                    }}
                  />
                  <div className="preorder-prod-info">
                    <div className="preorder-prod-name">
                      <strong>{p.name}</strong>
                      {isOos && (
                        <span className="preorder-oos-tag">Out of Stock</span>
                      )}
                    </div>
                    <small>
                      {meta.unit} · <b>{money(meta.price)}</b>
                    </small>
                  </div>
                  {qty > 0 ? (
                    <div className="preorder-qty-ctrl">
                      <button
                        type="button"
                        onClick={() => adjustPreOrderQty(p, -1)}
                      >
                        −
                      </button>
                      <span>{qty}</span>
                      <button
                        type="button"
                        onClick={() => adjustPreOrderQty(p, 1)}
                      >
                        ＋
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="preorder-add-btn"
                      onClick={() => adjustPreOrderQty(p, 1)}
                    >
                      + Add
                    </button>
                  )}
                </div>
              );
            })}
            {filteredProducts.length === 0 && (
              <div className="preorder-empty-list">
                No matching items found. Type your item below!
              </div>
            )}
          </div>

          <input
            type="text"
            placeholder="Special / unlisted fresh item? (e.g. Ratnagiri Alphonso, Fresh Methi)"
            value={customItemNote}
            onChange={(e) => setCustomItemNote(e.target.value)}
            style={{ marginTop: "6px" }}
          />
        </div>

        {/* Step 2: Date & Delivery Time Slot */}
        <div className="preorder-section">
          <div className="preorder-section-head">
            <span>2. Choose Delivery Date &amp; Time Slot</span>
          </div>

          <div className="preorder-date-row">
            <div className="preorder-quick-dates">
              <button
                type="button"
                className={`slot-pill ${deliveryDate === tomorrowStr ? "active" : ""}`}
                onClick={() => setDeliveryDate(tomorrowStr)}
              >
                Tomorrow
              </button>
              <button
                type="button"
                className={`slot-pill ${deliveryDate === dayAfterStr ? "active" : ""}`}
                onClick={() => setDeliveryDate(dayAfterStr)}
              >
                Day After
              </button>
            </div>
            <input
              type="date"
              required
              min={todayStr}
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="preorder-date-input"
              aria-label="Pre-order delivery date"
            />
          </div>

          <DeliverySlotPicker
            value={deliverySlot}
            onChange={setDeliverySlot}
            label="Select your delivery slot *"
          />
        </div>

        {/* Step 3: Customer Details */}
        <div className="preorder-section">
          <div className="preorder-section-head">
            <span>3. Your Delivery Details</span>
          </div>
          <div className="preorder-details-grid">
            <div>
              <label htmlFor="preOrderName">Your name *</label>
              <input
                id="preOrderName"
                required
                placeholder="Enter full name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="preOrderPhone">Mobile number *</label>
              <input
                id="preOrderPhone"
                required
                inputMode="tel"
                pattern="[0-9+\-\s]{10,15}"
                placeholder="10-digit mobile number"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
          </div>

          <label htmlFor="preOrderAddress">Delivery address *</label>
          <textarea
            id="preOrderAddress"
            required
            rows="2"
            placeholder="Building, sector, street, Ulwe"
            value={customerAddress}
            onChange={(e) => setCustomerAddress(e.target.value)}
          ></textarea>

          <label htmlFor="preOrderNote">
            Extra note <span>(optional)</span>
          </label>
          <input
            id="preOrderNote"
            placeholder="Ripeness preference, pack size notes..."
            value={orderNote}
            onChange={(e) => setOrderNote(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary checkout-btn">
          📅 Send Pre-Order on WhatsApp
          {totalAmount > 0 ? ` · ${money(totalAmount)}` : ""} ↗
        </button>
        <small className="privacy-note">
          ✓ FREE Home Delivery · Pay Cash on Delivery when your fresh pre-order arrives.
        </small>
      </form>
    </div>
  );
}
