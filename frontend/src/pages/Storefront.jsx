import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import api, { API_BASE_URL } from "../api/axiosInstance";

const WHATSAPP_NUMBER = "918329155157";

const categoryNames = {
  fruits: "Fruits",
  vegetables: "Vegetables",
  grains: "Grains",
  rice: "Rice",
  bakery: "Amrut Bakery",
};

const SHELF_CATEGORIES = [
  {
    id: "fruits",
    title: "Fresh Fruits",
    subtitle: "Crisp, seasonal & handpicked daily",
    icon: "🍎",
  },
  {
    id: "vegetables",
    title: "Fresh Vegetables",
    subtitle: "Farm-fresh everyday kitchen essentials",
    icon: "🥦",
  },
  {
    id: "grains",
    title: "Wholesome Grains",
    subtitle: "Selected wheat, jowar & bajra for your pantry",
    icon: "🌾",
  },
  {
    id: "rice",
    title: "Everyday & Premium Rice",
    subtitle: "Fragrant Indrayani, Wadkolam & Tukda rice",
    icon: "🍚",
  },
  {
    id: "bakery",
    title: "Amrut Bakery Specials",
    subtitle: "Traditional Supe-style favourites made without maida",
    icon: "🥐",
  },
];

const fallbackProducts = [
  { id: 1, name: "Fresh Apples", category: "fruits", label: "Fresh pick", desc: "Crisp, juicy everyday fruit.", price: 180, unit: "per kg", image: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=800&q=85", is_available: true },
  { id: 2, name: "Fresh Bananas", category: "fruits", label: "Daily favourite", desc: "A handy fruit for every day.", price: 60, unit: "per dozen", image: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=85", is_available: true },
  { id: 3, name: "Fresh Tomatoes", category: "vegetables", label: "Kitchen essential", desc: "A staple for everyday cooking.", price: 40, unit: "per kg", image: "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=800&q=85", is_available: true },
  { id: 4, name: "Seasonal Vegetables", category: "vegetables", label: "Seasonal", desc: "Ask us what is fresh today.", price: 80, unit: "per pack", image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=85", is_available: true },
  { id: 5, name: "Jowar", category: "grains", label: "Selected grain", desc: "A versatile grain for your pantry.", price: 70, unit: "per kg", image: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=85", is_available: true },
  { id: 6, name: "Bajra", category: "grains", label: "Selected grain", desc: "A traditional kitchen staple.", price: 60, unit: "per kg", image: "https://images.unsplash.com/photo-1601593768790-9d6c6c0b8f1c?auto=format&fit=crop&w=800&q=85", is_available: true },
  { id: 7, name: "Wheat", category: "grains", label: "Everyday staple", desc: "A pantry essential for home cooking.", price: 45, unit: "per kg", image: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=85", is_available: true },
  { id: 8, name: "Indrayani Rice", category: "rice", label: "Premium quality", desc: "Selected rice for everyday meals.", price: 80, unit: "per kg", image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=85", is_available: true },
  { id: 9, name: "Wadkolam Rice", category: "rice", label: "Quality rice", desc: "A familiar favourite for the family table.", price: 90, unit: "per kg", image: "https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=800&q=85", is_available: true },
  { id: 10, name: "Tukda Rice", category: "rice", label: "Everyday value", desc: "A versatile rice choice for daily cooking.", price: 45, unit: "per kg", image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=85", is_available: true },
  { id: 11, name: "Amrut Bakery Special", category: "bakery", label: "No maida", desc: "Traditional recipe with jaggery, pure ghee and wheat.", price: 180, unit: "per pack", image: "/assets/navale-banner.png", is_available: true },
  { id: 12, name: "Amrut Bakery Favourites", category: "bakery", label: "Traditional taste", desc: "Ask the store about today's available varieties.", price: 200, unit: "per pack", image: "/assets/navale-banner.png", is_available: true },
];

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

export function resolveImageUrl(img) {
  if (!img || !String(img).trim()) return "/assets/navale-banner.png";
  const trimmed = String(img).trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  // Prepend VITE_API_BASE_URL for backend-served uploaded images
  if (normalizedPath.startsWith("/uploads/") && API_BASE_URL) {
    return `${API_BASE_URL}${normalizedPath}`;
  }
  return normalizedPath;
}

const INITIAL_BATCH = 10;
const BATCH_STEP = 10;

export default function Storefront() {
  const [products, setProducts] = useState([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);
  const [shelfLimits, setShelfLimits] = useState({});
  const scrollContainerRef = useRef(null);
  const sentinelRef = useRef(null);
  const shelfRefs = useRef({});

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem("navale_cart_v1");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [selectedUnits, setSelectedUnits] = useState(() => {
    try {
      const saved = localStorage.getItem("navale_selected_units_v1");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [detailProductId, setDetailProductId] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [isToastVisible, setIsToastVisible] = useState(false);
  const toastTimerRef = useRef(null);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerNote, setCustomerNote] = useState("");

  useEffect(() => {
    async function loadProducts() {
      try {
        const { data } = await api.get("/api/products");
        setProducts(
          Array.isArray(data) && data.length > 0 ? data : fallbackProducts
        );
      } catch (err) {
        console.warn("Using fallback products list:", err.normalizedMessage || err.message);
        setProducts(fallbackProducts);
      }
    }
    loadProducts();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("navale_cart_v1", JSON.stringify(cart));
    } catch (err) {
      console.warn("Could not save cart to localStorage:", err);
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "navale_selected_units_v1",
        JSON.stringify(selectedUnits)
      );
    } catch (err) {
      console.warn("Could not save selected units to localStorage:", err);
    }
  }, [selectedUnits]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsCartOpen(false);
        setIsCheckoutOpen(false);
        setDetailProductId(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isCartOpen]);

  const showToast = (message) => {
    setToastMessage(message);
    setIsToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setIsToastVisible(false);
    }, 2200);
  };

  const filteredProducts = products.filter((p) => {
    const matchesCategory =
      activeCategory === "all" || p.category === activeCategory;
    const term = searchTerm.trim().toLowerCase();
    const searchable = [p.name, p.desc || p.description, p.category, p.label]
      .join(" ")
      .toLowerCase();
    return matchesCategory && searchable.includes(term);
  });

  useEffect(() => {
    setVisibleCount(INITIAL_BATCH);
  }, [activeCategory, searchTerm]);

  const scrollShelf = (catId, direction) => {
    const el = shelfRefs.current[catId];
    if (!el) return;
    const scrollAmount = Math.max(280, el.clientWidth * 0.75);
    el.scrollBy({
      left: direction * scrollAmount,
      behavior: "smooth",
    });
  };

  const handleShelfHorizontalScroll = (catId, totalCatItems, e) => {
    const el = e.currentTarget;
    if (el.scrollWidth - el.scrollLeft - el.clientWidth < 160) {
      setShelfLimits((prev) => {
        const current = prev[catId] || 10;
        if (current >= totalCatItems) return prev;
        return { ...prev, [catId]: Math.min(totalCatItems, current + 10) };
      });
    }
  };

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) =>
            prev < filteredProducts.length
              ? Math.min(filteredProducts.length, prev + BATCH_STEP)
              : prev
          );
        }
      },
      {
        root: null,
        rootMargin: "260px",
        threshold: 0.05,
      }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [filteredProducts.length, visibleCount]);

  const calcDiscountPercent = (actualPrice, sellingPrice) => {
    const actual = Number(actualPrice) || 0;
    const selling = Number(sellingPrice) || 0;
    if (actual <= 0 || selling <= 0 || actual <= selling) return 0;
    return Math.round(((actual - selling) / actual) * 100);
  };

  const getEnabledVariants = (product) => {
    if (Array.isArray(product.variants) && product.variants.length > 0) {
      return product.variants
        .filter((v) => v.enabled)
        .map((v) => {
          const price = Number(v.price || 0);
          const actual_price =
            v.actual_price !== undefined &&
            v.actual_price !== null &&
            Number(v.actual_price) > 0
              ? Number(v.actual_price)
              : price;
          return {
            ...v,
            price,
            actual_price,
            discount_percent: calcDiscountPercent(actual_price, price),
          };
        });
    }
    const price = Number(product.price || 0);
    const actual_price =
      product.actual_price !== undefined &&
      product.actual_price !== null &&
      Number(product.actual_price) > 0
        ? Number(product.actual_price)
        : price;
    return [
      {
        unit: product.unit || "per kg",
        price,
        actual_price,
        discount_percent: calcDiscountPercent(actual_price, price),
        enabled: true,
      },
    ];
  };

  const getActiveVariant = (product) => {
    const enabled = getEnabledVariants(product);
    if (enabled.length === 0) {
      const price = Number(product.price || 0);
      const actual_price =
        product.actual_price !== undefined &&
        product.actual_price !== null &&
        Number(product.actual_price) > 0
          ? Number(product.actual_price)
          : price;
      return {
        unit: product.unit || "per kg",
        price,
        actual_price,
        discount_percent: calcDiscountPercent(actual_price, price),
        enabled: false,
      };
    }
    const chosenUnit = selectedUnits[product.id];
    return enabled.find((v) => v.unit === chosenUnit) || enabled[0];
  };

  const handleAddToCart = (product) => {
    const activeVariant = getActiveVariant(product);
    const maxStock =
      product.stock_quantity !== undefined && product.stock_quantity !== null
        ? Number(product.stock_quantity)
        : 999;
    if (
      product.is_available === false ||
      maxStock <= 0 ||
      !activeVariant.enabled
    ) {
      showToast(`${product.name} is currently out of stock`);
      return;
    }
    const cartKey = `${product.id}__${activeVariant.unit}`;
    const currentInCart = cart[cartKey] || 0;
    if (currentInCart + 1 > maxStock) {
      showToast(`Only ${maxStock} (${activeVariant.unit}) available in stock`);
      return;
    }
    setCart((prev) => ({
      ...prev,
      [cartKey]: (prev[cartKey] || 0) + 1,
    }));
    showToast(`${product.name} (${activeVariant.unit}) added to cart`);
  };

  const handleQtyChange = (cartKey, delta) => {
    const [prodId] = String(cartKey).split("__");
    const product = products.find((p) => String(p.id) === String(prodId));
    const maxStock =
      product &&
      product.stock_quantity !== undefined &&
      product.stock_quantity !== null
        ? Number(product.stock_quantity)
        : 999;
    const currentInCart = cart[cartKey] || 0;
    if (delta > 0 && currentInCart + delta > maxStock) {
      showToast(`Only ${maxStock} available in stock`);
      return;
    }
    setCart((prev) => {
      const next = { ...prev };
      const updated = (next[cartKey] || 0) + delta;
      if (updated <= 0) {
        delete next[cartKey];
      } else {
        next[cartKey] = updated;
      }
      return next;
    });
  };

  const handleRemoveCartItem = (cartKey, itemName = "Product") => {
    setCart((prev) => {
      const next = { ...prev };
      delete next[cartKey];
      return next;
    });
    showToast(`${itemName} removed from cart`);
  };

  const handleRemoveProductFromCart = (product) => {
    setCart((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((key) => {
        const [prodId] = String(key).split("__");
        if (String(prodId) === String(product.id)) {
          delete next[key];
        }
      });
      return next;
    });
    showToast(`${product.name} removed from cart`);
  };

  const cartEntries = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([cartKey, qty]) => {
      const [prodId, unitFromKey] = String(cartKey).split("__");
      const product = products.find((p) => String(p.id) === String(prodId));
      if (!product) return null;
      const enabled = getEnabledVariants(product);
      const matchedVariant =
        enabled.find((v) => v.unit === unitFromKey) ||
        (Array.isArray(product.variants)
          ? product.variants.find((v) => v.unit === unitFromKey)
          : null);
      const unitPrice = matchedVariant
        ? Number(matchedVariant.price)
        : Number(product.price);
      const unitLabel = unitFromKey || product.unit;
      return {
        cartKey,
        product,
        unit: unitLabel,
        price: unitPrice,
        qty,
      };
    })
    .filter(Boolean);

  const totalCount = cartEntries.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cartEntries.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );

  const handleOpenCheckout = () => {
    if (cartEntries.length === 0) {
      showToast("Add products to your cart first.");
      return;
    }
    setIsCheckoutOpen(true);
  };

  const buildOrderMessage = (data) => {
    const lines = cartEntries.map(
      ({ product, unit, price, qty }) =>
        `• ${product.name} (${unit}) — ${qty} × ${money(price)} = ${money(
          price * qty
        )}`
    );
    return `Hello Navale Fruits & Vegetables! I'd like to place an order.\n\n*ORDER ITEMS*\n${lines.join(
      "\n"
    )}\n\n*Estimated subtotal: ${money(
      subtotal
    )}*\nPayment: Cash on Delivery\n\n*CUSTOMER DETAILS*\nName: ${data.name}\nMobile: ${
      data.phone
    }\nAddress: ${data.address}\n${
      data.note ? `Order note: ${data.note}\n` : ""
    }\nPlease confirm availability, final price and delivery details. Thank you!`;
  };

  const handleCheckoutSubmit = (e) => {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;

    const data = {
      name: customerName.trim(),
      phone: customerPhone.trim(),
      address: customerAddress.trim(),
      note: customerNote.trim(),
    };

    if (!/^[0-9+\-\s]{10,15}$/.test(data.phone)) {
      showToast("Please enter a valid mobile number.");
      return;
    }

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      buildOrderMessage(data)
    )}`;
    window.open(url, "_blank", "noopener");

    // Deduct ordered quantities from MySQL stock
    const orderedItems = cartEntries.map(({ product, qty }) => ({
      id: product.id,
      qty,
    }));
    api
      .post("/api/orders/checkout", { items: orderedItems })
      .then(({ data: resData }) => {
        if (resData && Array.isArray(resData.products)) {
          setProducts(resData.products);
        }
      })
      .catch(() => {});

    setCart({});
    setIsCheckoutOpen(false);
    setIsCartOpen(false);
    showToast("Order message prepared. Send it in WhatsApp to confirm.");
  };

  const handleJumpCategory = (category) => {
    setActiveCategory(category);
  };

  const renderProductCard = (p) => {
    const enabledVariants = getEnabledVariants(p);
    const activeVariant = getActiveVariant(p);
    const isAvailable =
      p.is_available !== false &&
      p.is_available !== 0 &&
      enabledVariants.length > 0;

    const totalProductQtyInCart = Object.entries(cart)
      .filter(([key, qty]) => {
        const [prodId] = String(key).split("__");
        return String(prodId) === String(p.id) && qty > 0;
      })
      .reduce((sum, [, qty]) => sum + qty, 0);

    return (
      <article
        className={`product-card ${!isAvailable ? "opacity-75" : ""}`}
        key={p.id}
        onClick={() => isAvailable && setDetailProductId(p.id)}
        style={{ cursor: isAvailable ? "pointer" : "default" }}
      >
        <div className="product-image">
          <img
            src={resolveImageUrl(p.image)}
            alt={p.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/assets/navale-banner.png";
            }}
          />
          <span
            className="product-tag"
            style={
              !isAvailable
                ? { background: "#b82025", color: "#ffffff" }
                : undefined
            }
          >
            {isAvailable ? p.label : "Out of Stock"}
          </span>
          {isAvailable && activeVariant.discount_percent > 0 && (
            <span
              style={{
                position: "absolute",
                top: "10px",
                right: "10px",
                background: "#b82025",
                color: "#ffffff",
                fontSize: "10px",
                fontWeight: 800,
                padding: "3px 8px",
                borderRadius: "999px",
                boxShadow: "0 3px 8px rgba(184, 32, 37, 0.25)",
                zIndex: 2,
              }}
            >
              {activeVariant.discount_percent}% OFF
            </span>
          )}
          {isAvailable && enabledVariants.length > 1 && (
            <span className="product-sizes-pill">
              {enabledVariants.length} sizes
            </span>
          )}
        </div>
        <div className="product-body">
          <div className="product-category">
            {categoryNames[p.category] || p.category}
          </div>
          <h3>{p.name}</h3>

          <div className="product-bottom">
            <div className="product-price-block">
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: "6px",
                  flexWrap: "wrap",
                }}
              >
                <div className="product-price">
                  {money(activeVariant.price)}
                </div>
                {activeVariant.discount_percent > 0 && (
                  <span
                    style={{
                      fontSize: "11px",
                      color: "#8a938a",
                      textDecoration: "line-through",
                      fontWeight: 700,
                    }}
                  >
                    {money(activeVariant.actual_price)}
                  </span>
                )}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  flexWrap: "wrap",
                }}
              >
                <span className="product-unit-pill">{activeVariant.unit}</span>
                {activeVariant.discount_percent > 0 && (
                  <span
                    style={{
                      fontSize: "9.5px",
                      fontWeight: 800,
                      color: "#b82025",
                      background: "#ffe8e8",
                      padding: "1px 6px",
                      borderRadius: "999px",
                    }}
                  >
                    {activeVariant.discount_percent}% OFF
                  </span>
                )}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              <button
                type="button"
                className={`add-btn ${
                  totalProductQtyInCart > 0 ? "in-cart" : ""
                }`}
                disabled={!isAvailable}
                onClick={(e) => {
                  e.stopPropagation();
                  setDetailProductId(p.id);
                }}
              >
                {!isAvailable
                  ? "Unavailable"
                  : totalProductQtyInCart > 0
                  ? `✓ Added (${totalProductQtyInCart})`
                  : "＋ Add"}
              </button>
              {isAvailable && totalProductQtyInCart > 0 && (
                <button
                  type="button"
                  title={`Remove ${p.name} from cart`}
                  aria-label={`Remove ${p.name} from cart`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveProductFromCart(p);
                  }}
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "8px",
                    border: "1px solid #f5c2c4",
                    background: "#fff1f2",
                    color: "#b82025",
                    fontSize: "13px",
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  🗑
                </button>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  };

  const isShelfView = activeCategory === "all" && !searchTerm.trim();

  return (
    <>
      <div className="topline">
        <span>Fresh picks. Honest quality. Local love.</span>
        <span>Serving Ulwe, Navi Mumbai</span>
      </div>

      <header className="site-header">
        <a
          className="brand"
          href="#home"
          aria-label="Navale Fruits and Vegetables home"
        >
          <img
            src="/assets/update_logo.png"
            alt="Navale Fruits and Vegetables logo"
          />
        </a>
        <button
          className="menu-toggle"
          id="menuToggle"
          aria-label="Open navigation"
          aria-expanded={isMobileMenuOpen}
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
        >
          ☰
        </button>
        <nav id="mainNav" className={isMobileMenuOpen ? "open" : ""}>
          <a href="#shop" onClick={() => setIsMobileMenuOpen(false)}>
            Shop
          </a>
          <a href="#our-story" onClick={() => setIsMobileMenuOpen(false)}>
            Our Story
          </a>
          <a href="#amrut" onClick={() => setIsMobileMenuOpen(false)}>
            Amrut Bakery
          </a>
          <a href="#contact" onClick={() => setIsMobileMenuOpen(false)}>
            Contact
          </a>
        </nav>
        <button
          className="cart-button"
          id="openCart"
          aria-label="Open shopping cart"
          onClick={() => setIsCartOpen(true)}
        >
          <span>Cart</span>
          <span className="cart-count" id="cartCount">
            {totalCount}
          </span>
        </button>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-copy">
            <div className="eyebrow hero-live-pill">
              <span className="eyebrow-dot"></span> Your neighbourhood fresh
              store · Ulwe
            </div>
            <h1>
              Good food starts
              <br />
              with <em>good choices.</em>
            </h1>
            <p>
              Step into Ulwe’s favourite neighbourhood market! Handpicked fresh
              fruits &amp; vegetables, wholesome grains, fragrant Indrayani &amp;
              Wadkolam rice, and traditional Amrut Bakery treats.
            </p>

            {/* Interactive Cartoon Category Quick-Pills */}
            <div className="hero-cartoon-pills">
              {[
                { id: "fruits", icon: "🍎", text: "Fresh Fruits" },
                { id: "vegetables", icon: "🥦", text: "Farm Veggies" },
                { id: "rice", icon: "🍚", text: "Premium Rice" },
                { id: "grains", icon: "🌾", text: "Pure Grains" },
                { id: "bakery", icon: "🥐", text: "Amrut Bakery" },
              ].map((chip) => (
                <a
                  key={chip.id}
                  href="#shop"
                  className="hero-mini-chip"
                  onClick={() => setActiveCategory(chip.id)}
                >
                  <span className="chip-bounce">{chip.icon}</span>
                  <span>{chip.text}</span>
                </a>
              ))}
            </div>

            <div className="hero-actions">
              <a className="btn btn-primary" href="#shop">
                Explore products <span>↗</span>
              </a>
              <a className="text-link" href="#amrut">
                Discover Amrut Bakery <span>→</span>
              </a>
            </div>
            {/* <div className="hero-proof">
              <div className="proof-icon">✳</div>
              <div>
                <strong>Fresh • Clean • Carefully selected</strong>
                <small>Order on WhatsApp · Cash on Delivery in Ulwe</small>
              </div>
            </div> */}
          </div>

          {/* Animated Cartoon Storefront Showcase */}
          <div className="hero-art">
            <div className="cartoon-stage">
              {/* Animated Sky, Sun & Clouds */}
              <div className="cartoon-sun" aria-hidden="true"></div>
              <div className="cartoon-cloud cloud-1" aria-hidden="true">☁️</div>
              <div className="cartoon-cloud cloud-2" aria-hidden="true">☁️</div>

              {/* Floating Orbiting Cartoon Mascot Badges */}
              <a
                href="#shop"
                onClick={() => setActiveCategory("fruits")}
                className="mascot-float mascot-top-left"
              >
                <span className="mascot-emoji">🍎</span>
                <div>
                  <strong>100% Farm Fresh</strong>
                  <small>Daily Morning Picks</small>
                </div>
              </a>

              <a
                href="#shop"
                onClick={() => setActiveCategory("bakery")}
                className="mascot-float mascot-top-right"
              >
                <span className="mascot-emoji">🥐</span>
                <div>
                  <strong>Amrut Bakery</strong>
                  <small>No Maida · Pure Ghee</small>
                </div>
              </a>

              {/* Main Cartoon Shop Building */}
              <div className="cartoon-shop">
                {/* Roof Signboard with Store Logo */}
                <div className="shop-roof-board">
                  <div className="roof-logo-box">
                    <img
                      src="/assets/update_logo.png"
                      alt="Navale Fruits & Vegetables"
                    />
                  </div>
                  <div className="roof-open-tag">
                    <span className="open-dot"></span> OPEN
                  </div>
                </div>

                {/* Striped Animated Fluttering Awning */}
                <div className="shop-awning" aria-hidden="true">
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                </div>

                {/* Shop Interior Window: Cartoon Shopkeeper + Speech Bubble */}
                <div className="shop-interior">
                  <div className="shopkeeper-bubble">
                    <span>👋 Welcome to Navale Store!</span>
                    <small>Tap any item below for fresh delivery!</small>
                  </div>

                  {/* Animated SVG Cartoon Shopkeeper & Shelves */}
                  <svg
                    viewBox="0 0 360 135"
                    className="shopkeeper-svg"
                    aria-label="Cartoon illustration of Navale storekeeper with fresh fruits, vegetables, rice and bakery items"
                  >
                    {/* Back Shelf */}
                    <rect
                      x="18"
                      y="24"
                      width="115"
                      height="8"
                      rx="4"
                      fill="#d9b382"
                    />
                    <rect
                      x="18"
                      y="58"
                      width="115"
                      height="8"
                      rx="4"
                      fill="#d9b382"
                    />
                    {/* Bakery Jars on Shelf */}
                    <rect
                      x="28"
                      y="6"
                      width="24"
                      height="18"
                      rx="5"
                      fill="#fff3d1"
                      stroke="#d49b35"
                      strokeWidth="2"
                    />
                    <circle cx="36" cy="16" r="4" fill="#c97a2b" />
                    <circle cx="44" cy="15" r="4" fill="#c97a2b" />
                    <rect
                      x="62"
                      y="6"
                      width="24"
                      height="18"
                      rx="5"
                      fill="#ffe8c2"
                      stroke="#d49b35"
                      strokeWidth="2"
                    />
                    <circle cx="70" cy="15" r="4" fill="#b8651b" />
                    <circle cx="78" cy="16" r="4" fill="#b8651b" />
                    <rect
                      x="96"
                      y="8"
                      width="26"
                      height="16"
                      rx="4"
                      fill="#e4f0c6"
                      stroke="#5b8c2a"
                      strokeWidth="2"
                    />

                    {/* Hanging Bananas */}
                    <path
                      d="M285 12 Q295 28 278 36 Q290 24 285 12 Z"
                      fill="#facc15"
                      stroke="#ca8a04"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M294 12 Q306 28 289 38 Q300 24 294 12 Z"
                      fill="#fde047"
                      stroke="#ca8a04"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M303 12 Q315 28 300 37 Q309 24 303 12 Z"
                      fill="#facc15"
                      stroke="#ca8a04"
                      strokeWidth="1.5"
                    />

                    {/* Cartoon Shopkeeper Character */}
                    <g className="cartoon-keeper">
                      {/* Body / Green Apron */}
                      <path
                        d="M158 76 Q185 68 212 76 L218 128 L152 128 Z"
                        fill="#ffffff"
                        stroke="#123d2b"
                        strokeWidth="2.5"
                      />
                      <path
                        d="M167 78 L203 78 L207 128 L163 128 Z"
                        fill="#1d573b"
                      />
                      <circle cx="185" cy="96" r="6" fill="#f3c943" />

                      {/* Waving Right Arm */}
                      <g className="keeper-wave-arm">
                        <path
                          d="M208 82 Q232 68 238 48"
                          fill="none"
                          stroke="#f5b882"
                          strokeWidth="10"
                          strokeLinecap="round"
                        />
                        <circle cx="240" cy="45" r="7" fill="#f5b882" />
                      </g>

                      {/* Left Arm holding Apple */}
                      <path
                        d="M162 84 Q142 92 138 78"
                        fill="none"
                        stroke="#f5b882"
                        strokeWidth="10"
                        strokeLinecap="round"
                      />
                      <circle cx="136" cy="72" r="8" fill="#ef4444" />
                      <path
                        d="M136 63 Q140 59 143 63"
                        fill="none"
                        stroke="#15803d"
                        strokeWidth="2.5"
                      />

                      {/* Head & Friendly Smile */}
                      <circle
                        cx="185"
                        cy="46"
                        r="22"
                        fill="#f5b882"
                        stroke="#123d2b"
                        strokeWidth="2.5"
                      />
                      {/* Cap / Topi */}
                      <path
                        d="M163 38 Q185 20 207 38 Z"
                        fill="#123d2b"
                      />
                      <path
                        d="M165 36 Q185 30 205 36"
                        stroke="#f3c943"
                        strokeWidth="3.5"
                        fill="none"
                      />
                      {/* Eyes */}
                      <circle cx="177" cy="45" r="2.8" fill="#18251d" />
                      <circle cx="193" cy="45" r="2.8" fill="#18251d" />
                      {/* Rosy Cheeks */}
                      <circle cx="171" cy="51" r="3.5" fill="#f87171" opacity="0.55" />
                      <circle cx="199" cy="51" r="3.5" fill="#f87171" opacity="0.55" />
                      {/* Mustache & Happy Smile */}
                      <path
                        d="M175 53 Q185 49 195 53"
                        fill="none"
                        stroke="#292524"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M178 56 Q185 63 192 56"
                        fill="none"
                        stroke="#b82025"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </g>

                    {/* Counter Table */}
                    <rect
                      x="10"
                      y="112"
                      width="340"
                      height="22"
                      rx="6"
                      fill="#e6b87d"
                      stroke="#123d2b"
                      strokeWidth="2"
                    />
                  </svg>
                </div>

                {/* 3 Interactive Cartoon Display Crates Outside Shop */}
                <div className="shop-crates-row">
                  <a
                    href="#shop"
                    onClick={() => setActiveCategory("fruits")}
                    className="cartoon-crate crate-produce"
                  >
                    <div className="crate-items">
                      <span>🍎</span>
                      <span>🍌</span>
                      <span>🥦</span>
                      <span>🍅</span>
                    </div>
                    <div className="crate-label">Fruits &amp; Veggies</div>
                  </a>

                  <a
                    href="#shop"
                    onClick={() => setActiveCategory("rice")}
                    className="cartoon-crate crate-grains"
                  >
                    <div className="crate-items">
                      <span>🌾</span>
                      <span>🍚</span>
                      <span>🌽</span>
                    </div>
                    <div className="crate-label">Indrayani &amp; Grains</div>
                  </a>

                  <a
                    href="#shop"
                    onClick={() => setActiveCategory("bakery")}
                    className="cartoon-crate crate-bakery"
                  >
                    <div className="crate-items">
                      <span>🥐</span>
                      <span>🍪</span>
                      <span>🥖</span>
                    </div>
                    <div className="crate-label">Amrut Bakery</div>
                  </a>
                </div>

                {/* Animated Delivery Scooter Track at Bottom of Shop */}
                <div className="scooter-road">
                  <div className="road-line"></div>
                  <div className="scooter-rider">
                    <span className="scooter-puff">💨</span>
                    <span className="scooter-icon">🛵</span>
                    <span className="scooter-tag">
                      Fast WhatsApp Order · COD in Ulwe!
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="hero-orb orb-one"></div>
          <div className="hero-orb orb-two"></div>
        </section>

        <section className="shop-section section-pad" id="shop">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-dot"></span> The neighbourhood market
              </div>
              <h2>
                Shop what you <em>love.</em>
              </h2>
              <p>
                Freshly picked essentials — tap any item to select pack size
                &amp; quantity.
              </p>
            </div>
            <div className="search-box">
              <span className="search-icon">⌕</span>
              <input
                id="searchInput"
                type="search"
                placeholder="Search fruits, vegetables, rice, bakery..."
                aria-label="Search products"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear search"
                  onClick={() => setSearchTerm("")}
                >
                  ×
                </button>
              )}
            </div>
          </div>

          <div className="category-tabs" id="categoryTabs">
            {[
              { id: "all", label: "All Products", icon: "🛍️" },
              { id: "fruits", label: "Fruits", icon: "🍎" },
              { id: "vegetables", label: "Vegetables", icon: "🥦" },
              { id: "grains", label: "Grains", icon: "🌾" },
              { id: "rice", label: "Rice", icon: "🍚" },
              { id: "bakery", label: "Amrut Bakery", icon: "🥐" },
            ].map((tab) => {
              const count =
                tab.id === "all"
                  ? products.length
                  : products.filter((p) => p.category === tab.id).length;
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`category-tab ${isActive ? "active" : ""}`}
                  data-category={tab.id}
                  onClick={() => setActiveCategory(tab.id)}
                >
                  <span className="cat-tab-icon">{tab.icon}</span>
                  <span>{tab.label}</span>
                  <span className="cat-tab-count">{count}</span>
                </button>
              );
            })}
          </div>

          {isShelfView ? (
            <div className="shelves-container" aria-live="polite">
              {SHELF_CATEGORIES.map((shelf) => {
                const shelfItems = products.filter(
                  (p) => p.category === shelf.id
                );
                if (shelfItems.length === 0) return null;
                const limit = shelfLimits[shelf.id] || 10;

                return (
                  <div className="category-shelf" key={shelf.id}>
                    <div className="shelf-header">
                      <div className="shelf-title-wrap">
                        <span className="shelf-icon">{shelf.icon}</span>
                        <div>
                          <div className="shelf-title-row">
                            <h3>{shelf.title}</h3>
                            <span className="shelf-count">
                              {shelfItems.length} items
                            </span>
                          </div>
                          <p>{shelf.subtitle}</p>
                        </div>
                      </div>

                      <div className="shelf-actions">
                        <div className="shelf-arrows">
                          <button
                            type="button"
                            className="shelf-arrow-btn"
                            aria-label={`Scroll ${shelf.title} left`}
                            onClick={() => scrollShelf(shelf.id, -1)}
                          >
                            ‹
                          </button>
                          <button
                            type="button"
                            className="shelf-arrow-btn"
                            aria-label={`Scroll ${shelf.title} right`}
                            onClick={() => scrollShelf(shelf.id, 1)}
                          >
                            ›
                          </button>
                        </div>
                        <button
                          type="button"
                          className="shelf-see-all"
                          onClick={() => setActiveCategory(shelf.id)}
                        >
                          See all <span>→</span>
                        </button>
                      </div>
                    </div>

                    <div
                      className="shelf-track"
                      ref={(el) => {
                        shelfRefs.current[shelf.id] = el;
                      }}
                      onScroll={(e) =>
                        handleShelfHorizontalScroll(
                          shelf.id,
                          shelfItems.length,
                          e
                        )
                      }
                    >
                      {shelfItems
                        .slice(0, limit)
                        .map((p) => renderProductCard(p))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="product-scroll-viewport" ref={scrollContainerRef}>
              <div className="active-filter-banner">
                <span>
                  Showing{" "}
                  <strong>
                    {activeCategory === "all"
                      ? `Search results for "${searchTerm}"`
                      : categoryNames[activeCategory] || activeCategory}
                  </strong>{" "}
                  ({filteredProducts.length} items)
                </span>
                <button
                  type="button"
                  className="back-to-shelves-btn"
                  onClick={() => {
                    setActiveCategory("all");
                    setSearchTerm("");
                  }}
                >
                  ← Back to all categories
                </button>
              </div>

              <div className="product-grid" id="productGrid" aria-live="polite">
                {filteredProducts
                  .slice(0, visibleCount)
                  .map((p) => renderProductCard(p))}
              </div>

              {filteredProducts.length > visibleCount && (
                <div ref={sentinelRef} className="scroll-load-sentinel">
                  <span>
                    Showing {Math.min(visibleCount, filteredProducts.length)} of{" "}
                    {filteredProducts.length} products · Loading more as you
                    scroll ↓
                  </span>
                </div>
              )}

              {filteredProducts.length === 0 && (
                <div className="empty-state" id="emptyState">
                  No products found. Try another search.
                </div>
              )}
            </div>
          )}
        </section>

        <section className="benefits" aria-label="Store benefits">
          <div className="benefit">
            <span className="benefit-icon">❋</span>
            <div>
              <strong>Fresh produce</strong>
              <small>Daily fresh selection</small>
            </div>
          </div>
          <div className="benefit">
            <span className="benefit-icon">♧</span>
            <div>
              <strong>Quality grains &amp; rice</strong>
              <small>Selected with care</small>
            </div>
          </div>
          <div className="benefit">
            <span className="benefit-icon">♡</span>
            <div>
              <strong>Traditional bakery</strong>
              <small>Amrut Bakery favourites</small>
            </div>
          </div>
          <div className="benefit">
            <span className="benefit-icon">↗</span>
            <div>
              <strong>Easy WhatsApp orders</strong>
              <small>Cash on Delivery available</small>
            </div>
          </div>
        </section>

        <section className="feature-band" id="our-story">
          <div className="feature-copy">
            <div className="eyebrow light">From our store to your home</div>
            <h2>
              Everyday essentials.
              <br />
              <em>Chosen with care.</em>
            </h2>
            <p>
              At Navale Fruits &amp; Vegetables, we bring together fresh
              produce, selected grains and rice, and much-loved traditional
              bakery products — making everyday shopping simpler for families in
              Ulwe.
            </p>
            <a href="#shop" className="btn btn-light">
              Shop the range <span>→</span>
            </a>
          </div>
          <div className="feature-stats">
            <div className="stat">
              <span>01</span>
              <strong>Fresh produce</strong>
              <small>Fruit &amp; vegetable favourites</small>
            </div>
            <div className="stat">
              <span>02</span>
              <strong>Everyday staples</strong>
              <small>Rice, wheat, jowar &amp; bajra</small>
            </div>
            <div className="stat">
              <span>03</span>
              <strong>Traditional taste</strong>
              <small>Amrut Bakery products</small>
            </div>
          </div>
        </section>

        <section className="rice-section section-pad">
          <div className="rice-visual">
            <div className="rice-circle">
              <span className="rice-grain">✳</span>
              <span>Selected grains</span>
              <strong>
                Goodness
                <br />
                in every grain.
              </strong>
              <small>Quality for your everyday kitchen</small>
            </div>
          </div>
          <div className="rice-copy">
            <div className="eyebrow">Pantry essentials</div>
            <h2>
              Rice &amp; grains,
              <br />
              <em>picked for your home.</em>
            </h2>
            <p>
              Explore familiar staples for everyday meals, from fragrant rice
              varieties to wholesome grains.
            </p>
            <div className="grain-pills">
              <span>Indrayani Rice</span>
              <span>Wadkolam Rice</span>
              <span>Tukda Rice</span>
              <span>Wheat</span>
              <span>Jowar</span>
              <span>Bajra</span>
            </div>
            <a
              className="text-link"
              href="#shop"
              onClick={() => handleJumpCategory("rice")}
            >
              Browse rice &amp; grains <span>→</span>
            </a>
          </div>
        </section>

        <section className="amrut-section" id="amrut">
          <div className="amrut-inner">
            <div className="amrut-badge">A special from our store</div>
            <div className="amrut-copy">
              <div className="eyebrow">Traditional goodness</div>
              <h2>
                Meet <em>Amrut Bakery.</em>
              </h2>
              <p>
                Famous Supe-style bakery favourites, made with a simple
                traditional ingredient story.
              </p>
              <div className="ingredient-list">
                <div>
                  <span>01</span>
                  <strong>Jaggery</strong>
                </div>
                <div>
                  <span>02</span>
                  <strong>Pure ghee</strong>
                </div>
                <div>
                  <span>03</span>
                  <strong>Wheat</strong>
                </div>
              </div>
              <p className="no-maida">
                <span>✓</span> Made without maida
              </p>
              <a
                className="btn btn-primary"
                href="#shop"
                onClick={() => handleJumpCategory("bakery")}
              >
                Shop Amrut Bakery <span>↗</span>
              </a>
            </div>
            <div className="amrut-art amrut-cartoon-ad">
              {/* Top Ad Header with Navale Logo & No Maida Ribbon */}
              <div className="amrut-ad-header">
                <div className="amrut-ad-logo">
                  <img
                    src="/assets/update_logo.png"
                    alt="Navale Fruits & Vegetables"
                  />
                </div>
                <div className="amrut-ad-title">
                  {/* <span>★ SPECIAL ADVERTISEMENT ★</span> */}
                  <strong>AMRUT BAKERY FAVOURITES</strong>
                </div>
                <span className="amrut-no-maida-pill">100% NO MAIDA</span>
              </div>

              {/* Animated Cartoon Ingredients & Cookies Showcase */}
              <div className="amrut-ad-stage">
                {/* 3 Animated Ingredient Mascot Cards: Pure Ghee, Jaggery, Wheat */}
                <div className="amrut-ingredients-orbit">
                  <div className="amrut-ing-card ing-ghee">
                    <div className="ing-cartoon-icon">🥣</div>
                    <div>
                      <strong>Pure Ghee</strong>
                      <small>Rich &amp; Aromatic</small>
                    </div>
                  </div>

                  <div className="amrut-ing-card ing-jaggery">
                    <div className="ing-cartoon-icon">🍯</div>
                    <div>
                      <strong>Natural Jaggery</strong>
                      <small>Healthy Sweetness</small>
                    </div>
                  </div>

                  <div className="amrut-ing-card ing-wheat">
                    <div className="ing-cartoon-icon">🌾</div>
                    <div>
                      <strong>100% Wheat</strong>
                      <small>Wholesome Grain</small>
                    </div>
                  </div>
                </div>

                {/* Center Cartoon Bakery Platter SVG: Steaming Cookies, Nankhatai & Toast */}
                <div className="amrut-platter-wrap">
                  <svg
                    viewBox="0 0 360 125"
                    className="amrut-bakery-svg"
                    aria-label="Cartoon advertisement of Amrut Bakery cookies, rusks, pure ghee, jaggery and wheat"
                  >
                    {/* Rising Aroma Steam Lines */}
                    <g className="bakery-steam">
                      <path
                        d="M115 28 Q110 16 118 8"
                        fill="none"
                        stroke="#d97706"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M180 22 Q175 10 183 2"
                        fill="none"
                        stroke="#d97706"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M245 28 Q240 16 248 8"
                        fill="none"
                        stroke="#d97706"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </g>

                    {/* Sparkles */}
                    <text x="58" y="34" fontSize="14" className="ad-sparkle">
                      ✨
                    </text>
                    <text x="292" y="34" fontSize="14" className="ad-sparkle">
                      ✨
                    </text>

                    {/* Serving Platter / Wooden Tray */}
                    <ellipse
                      cx="180"
                      cy="102"
                      rx="145"
                      ry="16"
                      fill="#b45309"
                    />
                    <ellipse
                      cx="180"
                      cy="98"
                      rx="138"
                      ry="14"
                      fill="#fde68a"
                      stroke="#d97706"
                      strokeWidth="2"
                    />

                    {/* Left: Crunchy Golden Bakery Toast / Rusk */}
                    <g className="cartoon-cookie-bounce">
                      <rect
                        x="72"
                        y="52"
                        width="56"
                        height="42"
                        rx="12"
                        fill="#d97706"
                        stroke="#78350f"
                        strokeWidth="2.5"
                      />
                      <rect
                        x="78"
                        y="57"
                        width="44"
                        height="32"
                        rx="8"
                        fill="#fbbf24"
                      />
                      {/* Cute Smile on Toast */}
                      <circle cx="93" cy="70" r="2.5" fill="#451a03" />
                      <circle cx="107" cy="70" r="2.5" fill="#451a03" />
                      <path
                        d="M95 76 Q100 81 105 76"
                        fill="none"
                        stroke="#451a03"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </g>

                    {/* Center: Hero Cartoon Jaggery-Ghee Cookie / Nankhatai */}
                    <g className="cartoon-cookie-main">
                      <circle
                        cx="180"
                        cy="66"
                        r="34"
                        fill="#f59e0b"
                        stroke="#78350f"
                        strokeWidth="2.8"
                      />
                      <circle cx="180" cy="64" r="28" fill="#fcd34d" />
                      {/* Pistachio / Almond Topping & Choco/Jaggery Dots */}
                      <ellipse
                        cx="180"
                        cy="48"
                        rx="6"
                        ry="3.5"
                        fill="#65a30d"
                      />
                      <circle cx="164" cy="58" r="3" fill="#b45309" />
                      <circle cx="196" cy="58" r="3" fill="#b45309" />
                      <circle cx="166" cy="78" r="2.5" fill="#b45309" />
                      <circle cx="194" cy="78" r="2.5" fill="#b45309" />
                      {/* Happy Cartoon Cookie Face */}
                      <circle cx="171" cy="65" r="3" fill="#451a03" />
                      <circle cx="189" cy="65" r="3" fill="#451a03" />
                      <circle
                        cx="165"
                        cy="70"
                        r="3.5"
                        fill="#f87171"
                        opacity="0.6"
                      />
                      <circle
                        cx="195"
                        cy="70"
                        r="3.5"
                        fill="#f87171"
                        opacity="0.6"
                      />
                      <path
                        d="M174 72 Q180 79 186 72"
                        fill="none"
                        stroke="#451a03"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </g>

                    {/* Right: Spiced Wheat Biscuit / Cookie */}
                    <g className="cartoon-cookie-bounce-delay">
                      <circle
                        cx="256"
                        cy="72"
                        r="25"
                        fill="#d97706"
                        stroke="#78350f"
                        strokeWidth="2.5"
                      />
                      <circle cx="256" cy="70" r="20" fill="#fbbf24" />
                      <circle cx="249" cy="68" r="2.3" fill="#451a03" />
                      <circle cx="263" cy="68" r="2.3" fill="#451a03" />
                      <path
                        d="M251 74 Q256 79 261 74"
                        fill="none"
                        stroke="#451a03"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </g>
                  </svg>
                </div>

                {/* Bottom Bakery Highlights Strip */}
                <div className="amrut-ad-footer-strip">
                  <span>🍪 Ghee Cookies</span>
                  <span>•</span>
                  <span>🥖 Crispy Toast</span>
                  <span>•</span>
                  <span>🍯 Jaggery Sweetened</span>
                  <span>•</span>
                  <span>🌾 100% Whole Wheat</span>
                </div>
              </div>

              <div className="amrut-stamp">
                TRADITIONAL
                <br />
                <b>GOODNESS</b>
              </div>
            </div>
          </div>
        </section>

        <section className="how-section section-pad">
          <div className="section-heading centered">
            <div className="eyebrow">Simple as that</div>
            <h2>From cart to doorstep.</h2>
            <p>Ordering your favourites is quick and easy.</p>
          </div>
          <div className="steps">
            <div className="step">
              <div className="step-number">1</div>
              <h3>Choose your products</h3>
              <p>Browse the range and add items to your cart.</p>
            </div>
            <div className="step">
              <div className="step-number">2</div>
              <h3>Send your order</h3>
              <p>Share your details and order through WhatsApp.</p>
            </div>
            <div className="step">
              <div className="step-number">3</div>
              <h3>Pay on delivery</h3>
              <p>
                Cash on Delivery. We’ll confirm your order and delivery details.
              </p>
            </div>
          </div>
        </section>

        <section className="contact-section" id="contact">
          <div>
            <div className="eyebrow light">We’re close by</div>
            <h2>
              Your local store
              <br />
              is just a message away.
            </h2>
            <p>Shop fresh, shop local — get in touch to place your order.</p>
          </div>
          <div className="contact-card">
            <div className="contact-line">
              <span className="contact-symbol">⌖</span>
              <div>
                <small>Visit us</small>
                <strong>
                  Shop No. 17, Platinum Escaso,
                  <br />
                  Opposite SNG School, Sector 21, Ulwe
                </strong>
              </div>
            </div>
            <div className="contact-line">
              <span className="contact-symbol">◉</span>
              <div>
                <small>Call or WhatsApp</small>
                <strong>83291 55157</strong>
              </div>
            </div>
            <a
              className="btn btn-light"
              href="https://wa.me/918329155157?text=Hello%20Navale%20Fruits%20%26%20Vegetables%2C%20I%20would%20like%20to%20place%20an%20order."
              target="_blank"
              rel="noopener noreferrer"
            >
              Message us on WhatsApp ↗
            </a>
          </div>
        </section>
      </main>

      <footer className="footer">
        <a href="#home" className="footer-brand">
          <img src="/assets/update_logo.png" alt="" />{" "}
          <span>Navale Fruits &amp; Vegetables</span>
        </a>
        <span>Freshness, quality and local care.</span>
        <span>
          © <span id="year">{new Date().getFullYear()}</span> Navale Fruits &amp;
          Vegetables ·{" "}
          <Link to="/admin" style={{ textDecoration: "underline" }}>
            Admin
          </Link>
        </span>
      </footer>

      {isCartOpen && (
        <div
          className="cart-overlay"
          id="cartOverlay"
          onClick={() => setIsCartOpen(false)}
        ></div>
      )}

      <aside
        className="cart-drawer"
        id="cartDrawer"
        aria-label="Shopping cart"
        aria-modal="true"
        role="dialog"
        hidden={!isCartOpen}
      >
        <div className="drawer-head">
          <div>
            <span className="eyebrow">Your selection</span>
            <h2>
              Your cart <span id="drawerCount">({totalCount})</span>
            </h2>
          </div>
          <button
            id="closeCart"
            className="icon-button"
            aria-label="Close cart"
            onClick={() => setIsCartOpen(false)}
          >
            ×
          </button>
        </div>

        <div className="cart-items" id="cartItems">
          {cartEntries.map(({ cartKey, product, unit, price, qty }) => (
            <div className="cart-row" key={cartKey}>
              <div className="cart-thumb">
                <img
                  src={resolveImageUrl(product.image)}
                  alt=""
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/assets/navale-banner.png";
                  }}
                />
              </div>
              <div>
                <h3>
                  {product.name}{" "}
                  <span style={{ fontWeight: 600, color: "var(--muted)" }}>
                    ({unit})
                  </span>
                </h3>
                <small>
                  {money(price)} {unit}
                </small>
                <div className="qty-control">
                  <button
                    aria-label={`Decrease ${product.name} quantity`}
                    onClick={() => handleQtyChange(cartKey, -1)}
                  >
                    −
                  </button>
                  <span>{qty}</span>
                  <button
                    aria-label={`Increase ${product.name} quantity`}
                    onClick={() => handleQtyChange(cartKey, 1)}
                  >
                    ＋
                  </button>
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-end",
                  gap: "6px",
                }}
              >
                <div className="cart-row-price">{money(price * qty)}</div>
                <button
                  type="button"
                  title="Remove item from cart"
                  aria-label={`Remove ${product.name} (${unit}) from cart`}
                  onClick={() =>
                    handleRemoveCartItem(cartKey, `${product.name} (${unit})`)
                  }
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "8px",
                    border: "1px solid #f5c2c4",
                    background: "#fff1f2",
                    color: "#b82025",
                    fontSize: "13px",
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer",
                  }}
                >
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>

        {cartEntries.length === 0 && (
          <div className="cart-empty" id="cartEmpty">
            <span>🛒</span>
            <h3>Your cart is waiting</h3>
            <p>Add a few favourites to get started.</p>
            <button
              className="btn btn-primary"
              id="continueShopping"
              onClick={() => setIsCartOpen(false)}
            >
              Continue shopping
            </button>
          </div>
        )}

        {cartEntries.length > 0 && (
          <div className="cart-bottom" id="cartBottom">
            <div className="subtotal">
              <span>Estimated subtotal</span>
              <strong id="cartSubtotal">{money(subtotal)}</strong>
            </div>
            <small className="cart-disclaimer">
              Final availability, weight-based pricing and delivery details will
              be confirmed by the store on WhatsApp.
            </small>
            <button
              className="btn btn-primary checkout-btn"
              id="checkoutBtn"
              onClick={handleOpenCheckout}
            >
              Checkout on WhatsApp <span>↗</span>
            </button>
            <div className="cod-note">
              ✓ Cash on Delivery · No online payment needed
            </div>
          </div>
        )}
      </aside>

      {/* Product Details & Weight/Quantity Selection Popup */}
      {(() => {
        const detailProduct = products.find(
          (p) => String(p.id) === String(detailProductId)
        );
        if (!detailProduct) return null;

        const enabledVariants = getEnabledVariants(detailProduct);
        const activeVariant = getActiveVariant(detailProduct);
        const cartKey = `${detailProduct.id}__${activeVariant.unit}`;
        const currentQtyInCart = cart[cartKey] || 0;

        return (
          <div className="checkout-modal" id="productDetailModal">
            <div
              className="modal-backdrop"
              onClick={() => setDetailProductId(null)}
            ></div>
            <div
              className="checkout-card"
              style={{ maxWidth: "460px", padding: "26px" }}
            >
              <button
                type="button"
                className="icon-button modal-close"
                aria-label="Close product details"
                onClick={() => setDetailProductId(null)}
              >
                ×
              </button>

              <div
                style={{
                  height: "210px",
                  background: "#ffffff",
                  border: "1px solid var(--line)",
                  borderRadius: "18px",
                  padding: "18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                  marginBottom: "18px",
                }}
              >
                <img
                  src={resolveImageUrl(detailProduct.image)}
                  alt={detailProduct.name}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                  }}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/assets/navale-banner.png";
                  }}
                />
                <span className="product-tag">{detailProduct.label}</span>
                {activeVariant.discount_percent > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: "12px",
                      right: "12px",
                      background: "#b82025",
                      color: "#ffffff",
                      fontSize: "11px",
                      fontWeight: 800,
                      padding: "4px 10px",
                      borderRadius: "999px",
                      boxShadow: "0 4px 10px rgba(184, 32, 37, 0.25)",
                    }}
                  >
                    {activeVariant.discount_percent}% OFF
                  </span>
                )}
              </div>

              <div className="product-category" style={{ marginBottom: "4px" }}>
                {categoryNames[detailProduct.category] ||
                  detailProduct.category}
              </div>

              <h2
                style={{
                  fontSize: "24px",
                  fontWeight: 800,
                  color: "var(--green)",
                  background: "#f4f8ec",
                  padding: "8px 12px",
                  borderRadius: "12px",
                  marginBottom: "14px",
                }}
              >
                {detailProduct.name}
              </h2>

              {enabledVariants.length > 0 && (
                <div style={{ marginBottom: "14px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 800,
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                      color: "var(--green)",
                      marginBottom: "8px",
                    }}
                  >
                    Select Weight / Pack Size
                  </label>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "8px",
                    }}
                  >
                    {enabledVariants.map((v) => {
                      const isSelected = activeVariant.unit === v.unit;
                      const variantKey = `${detailProduct.id}__${v.unit}`;
                      const vQty = cart[variantKey] || 0;
                      const vDiscount = v.discount_percent || 0;
                      return (
                        <button
                          key={v.unit}
                          type="button"
                          onClick={() =>
                            setSelectedUnits((prev) => ({
                              ...prev,
                              [detailProduct.id]: v.unit,
                            }))
                          }
                          style={{
                            padding: "9px 14px",
                            borderRadius: "12px",
                            fontSize: "12px",
                            fontWeight: 800,
                            cursor: "pointer",
                            border: isSelected
                              ? "2px solid var(--green)"
                              : "1px solid var(--line)",
                            background: isSelected ? "var(--green)" : "#ffffff",
                            color: isSelected ? "#ffffff" : "var(--ink)",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            minWidth: "90px",
                            transition: "all 0.15s",
                            position: "relative",
                          }}
                        >
                          {vDiscount > 0 && (
                            <span
                              style={{
                                fontSize: "9px",
                                fontWeight: 800,
                                background: isSelected ? "#d8ef9a" : "#ffe8e8",
                                color: isSelected ? "#123d2b" : "#b82025",
                                padding: "1px 6px",
                                borderRadius: "999px",
                                marginBottom: "3px",
                              }}
                            >
                              {vDiscount}% OFF
                            </span>
                          )}
                          <span>{v.unit}</span>
                          <span
                            style={{
                              fontSize: "11px",
                              opacity: isSelected ? 0.95 : 0.85,
                              marginTop: "2px",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <strong>{money(v.price)}</strong>
                            {vDiscount > 0 && (
                              <span
                                style={{
                                  textDecoration: "line-through",
                                  opacity: 0.7,
                                  fontSize: "10px",
                                }}
                              >
                                {money(v.actual_price)}
                              </span>
                            )}
                            {vQty > 0 ? ` (${vQty})` : ""}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Description & Freshness Note below gm/units */}
              <div
                style={{
                  background: "#f8faf3",
                  border: "1px solid #e3ecd6",
                  borderRadius: "13px",
                  padding: "11px 13px",
                  marginBottom: "18px",
                }}
              >
                <p
                  style={{
                    fontSize: "12.5px",
                    color: "var(--ink)",
                    fontWeight: 600,
                    lineHeight: 1.55,
                    marginBottom: "8px",
                  }}
                >
                  {detailProduct.desc ||
                    detailProduct.description ||
                    "Freshly selected quality product from Navale Fruits & Vegetables."}
                </p>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "6px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 800,
                      color: "var(--green)",
                      background: "#e6f2ce",
                      padding: "3px 8px",
                      borderRadius: "999px",
                    }}
                  >
                    ✓ {detailProduct.label || "100% Fresh"}
                  </span>
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 700,
                      color: "#4b594e",
                      background: "#ffffff",
                      border: "1px solid #dfe7d4",
                      padding: "3px 8px",
                      borderRadius: "999px",
                    }}
                  >
                    ✦ Handpicked Quality
                  </span>
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 700,
                      color: "#4b594e",
                      background: "#ffffff",
                      border: "1px solid #dfe7d4",
                      padding: "3px 8px",
                      borderRadius: "999px",
                    }}
                  >
                    ✦ Hygienically Packed
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "14px",
                  paddingTop: "16px",
                  borderTop: "1px solid var(--line)",
                }}
              >
                <div>
                  <span
                    style={{
                      display: "block",
                      fontSize: "11px",
                      color: "var(--muted)",
                    }}
                  >
                    Price ({activeVariant.unit})
                  </span>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      gap: "8px",
                      flexWrap: "wrap",
                    }}
                  >
                    <strong
                      style={{
                        fontSize: "22px",
                        fontWeight: 800,
                        color: "var(--green)",
                      }}
                    >
                      {money(
                        currentQtyInCart > 0
                          ? activeVariant.price * currentQtyInCart
                          : activeVariant.price
                      )}
                    </strong>
                    {activeVariant.discount_percent > 0 && (
                      <>
                        <span
                          style={{
                            fontSize: "13px",
                            color: "#8a938a",
                            textDecoration: "line-through",
                            fontWeight: 700,
                          }}
                        >
                          {money(
                            currentQtyInCart > 0
                              ? activeVariant.actual_price * currentQtyInCart
                              : activeVariant.actual_price
                          )}
                        </span>
                        <span
                          style={{
                            fontSize: "10.5px",
                            fontWeight: 800,
                            color: "#b82025",
                            background: "#ffe8e8",
                            padding: "2px 8px",
                            borderRadius: "999px",
                          }}
                        >
                          {activeVariant.discount_percent}% OFF
                        </span>
                      </>
                    )}
                  </div>
                  {activeVariant.discount_percent > 0 && (
                    <small
                      style={{
                        display: "block",
                        fontSize: "10.5px",
                        fontWeight: 700,
                        color: "#15803d",
                        marginTop: "2px",
                      }}
                    >
                      You save{" "}
                      {money(
                        (activeVariant.actual_price - activeVariant.price) *
                          (currentQtyInCart > 0 ? currentQtyInCart : 1)
                      )}
                    </small>
                  )}
                  {currentQtyInCart > 0 && (
                    <small
                      style={{
                        display: "block",
                        fontSize: "10px",
                        color: "var(--muted)",
                      }}
                    >
                      {currentQtyInCart} × {money(activeVariant.price)}
                    </small>
                  )}
                </div>

                {currentQtyInCart > 0 ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <div
                      className="qty-control"
                      style={{
                        marginTop: 0,
                        background: "#f0f5e5",
                        padding: "5px 8px",
                        borderRadius: "12px",
                      }}
                    >
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => handleQtyChange(cartKey, -1)}
                        style={{
                          width: "30px",
                          height: "30px",
                          fontSize: "16px",
                          fontWeight: 800,
                        }}
                      >
                        −
                      </button>
                      <span
                        style={{
                          fontSize: "14px",
                          minWidth: "22px",
                          textAlign: "center",
                        }}
                      >
                        {currentQtyInCart}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => handleQtyChange(cartKey, 1)}
                        style={{
                          width: "30px",
                          height: "30px",
                          fontSize: "16px",
                          fontWeight: 800,
                        }}
                      >
                        ＋
                      </button>
                    </div>
                    <button
                      type="button"
                      title="Remove from cart"
                      aria-label={`Remove ${detailProduct.name} (${activeVariant.unit}) from cart`}
                      onClick={() =>
                        handleRemoveCartItem(
                          cartKey,
                          `${detailProduct.name} (${activeVariant.unit})`
                        )
                      }
                      style={{
                        width: "38px",
                        height: "38px",
                        borderRadius: "12px",
                        border: "1px solid #f5c2c4",
                        background: "#fff1f2",
                        color: "#b82025",
                        fontSize: "15px",
                        display: "grid",
                        placeItems: "center",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      🗑
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ padding: "10px 16px", fontSize: "12px" }}
                      onClick={() => {
                        setDetailProductId(null);
                        setIsCartOpen(true);
                      }}
                    >
                      View Cart ↗
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleAddToCart(detailProduct)}
                  >
                    ＋ Add to Cart
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      <div className="checkout-modal" id="checkoutModal" hidden={!isCheckoutOpen}>
        <div
          className="modal-backdrop"
          id="modalBackdrop"
          onClick={() => setIsCheckoutOpen(false)}
        ></div>
        <form
          className="checkout-card"
          id="checkoutForm"
          onSubmit={handleCheckoutSubmit}
        >
          <button
            type="button"
            className="icon-button modal-close"
            id="closeCheckout"
            aria-label="Close checkout"
            onClick={() => setIsCheckoutOpen(false)}
          >
            ×
          </button>
          <div className="eyebrow">Almost there</div>
          <h2>Delivery details</h2>
          <p>
            Fill in your details. Your order will open as a WhatsApp message for
            confirmation.
          </p>
          <label htmlFor="customerName">Your name *</label>
          <input
            id="customerName"
            name="customerName"
            required
            placeholder="Enter full name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
          <label htmlFor="customerPhone">Mobile number *</label>
          <input
            id="customerPhone"
            name="customerPhone"
            required
            inputMode="tel"
            pattern="[0-9+\-\s]{10,15}"
            placeholder="10-digit mobile number"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
          />
          <label htmlFor="customerAddress">Delivery address *</label>
          <textarea
            id="customerAddress"
            name="customerAddress"
            required
            rows="3"
            placeholder="Building, sector, street, Ulwe"
            value={customerAddress}
            onChange={(e) => setCustomerAddress(e.target.value)}
          ></textarea>
          <label htmlFor="customerNote">
            Order note <span>(optional)</span>
          </label>
          <textarea
            id="customerNote"
            name="customerNote"
            rows="2"
            placeholder="Preferred delivery time or product notes"
            value={customerNote}
            onChange={(e) => setCustomerNote(e.target.value)}
          ></textarea>
          <div className="payment-option">
            <span className="payment-check">✓</span>
            <div>
              <strong>Cash on Delivery</strong>
              <small>Pay in cash when your order arrives.</small>
            </div>
          </div>
          <button type="submit" className="btn btn-primary checkout-btn">
            Send order on WhatsApp ↗
          </button>
          <small className="privacy-note">
            Your details are used to prepare this order message. No online
            payment is collected on this website.
          </small>
        </form>
      </div>

      {/* Floating WhatsApp Button (Bottom Right Corner) */}
      <a
        href="https://wa.me/918329155157?text=Hello%20Navale%20Fruits%20%26%20Vegetables%2C%20I%20would%20like%20to%20place%20an%20order."
        target="_blank"
        rel="noopener noreferrer"
        className="whatsapp-float"
        aria-label="Order on WhatsApp"
        title="Chat & Order on WhatsApp"
      >
        <svg
          viewBox="0 0 32 32"
          width="28"
          height="28"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M16.004 3.2c-7.07 0-12.8 5.73-12.8 12.8 0 2.257.59 4.46 1.71 6.404L3.09 28.8l6.554-1.718a12.74 12.74 0 0 0 6.36 1.698h.005c7.068 0 12.795-5.73 12.795-12.8 0-3.42-1.332-6.635-3.75-9.053A12.716 12.716 0 0 0 16.004 3.2zm0 23.38h-.004a10.59 10.59 0 0 1-5.402-1.48l-.387-.23-4.018 1.053 1.072-3.917-.252-.402a10.583 10.583 0 0 1-1.625-5.64c0-5.853 4.763-10.616 10.62-10.616 2.836 0 5.502 1.106 7.506 3.112a10.548 10.548 0 0 1 3.108 7.508c0 5.855-4.763 10.612-10.618 10.612zm5.824-7.947c-.318-.16-1.888-.932-2.18-.103-.292-.106-.505-.16-.718.16-.212.318-.824 1.038-1.01 1.25-.186.213-.372.24-.69.08-.318-.16-1.345-.496-2.562-1.58-.947-.844-1.586-1.887-1.772-2.206-.186-.318-.02-.49.14-.65.143-.142.318-.372.478-.558.16-.186.212-.318.318-.53.106-.213.053-.4-.027-.558-.08-.16-.718-1.73-.983-2.368-.258-.62-.522-.536-.718-.546l-.61-.01c-.213 0-.558.08-.85.4-.292.318-1.116 1.09-1.116 2.658s1.143 3.084 1.302 3.297c.16.212 2.248 3.433 5.447 4.814.76.328 1.354.524 1.817.67.764.243 1.46.208 2.01.126.613-.092 1.888-.772 2.153-1.516.266-.744.266-1.382.186-1.516-.08-.133-.292-.212-.61-.372z" />
        </svg>
      </a>

      <div
        className={`toast ${isToastVisible ? "show" : ""}`}
        id="toast"
        role="status"
        aria-live="polite"
      >
        {toastMessage}
      </div>
    </>
  );
}
