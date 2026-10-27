import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";

const WHATSAPP_NUMBER = "918329155157";

const categoryNames = {
  fruits: "Fruits",
  vegetables: "Vegetables",
  grains: "Grains",
  rice: "Rice",
  bakery: "Amrut Bakery",
};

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
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/")) {
    return trimmed;
  }
  return `/${trimmed}`;
}

export default function Storefront() {
  const [products, setProducts] = useState([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 8;
  const [cart, setCart] = useState({});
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
        const res = await fetch("/api/products");
        if (!res.ok) throw new Error("Failed to fetch products");
        const data = await res.json();
        setProducts(Array.isArray(data) && data.length > 0 ? data : fallbackProducts);
      } catch (err) {
        console.warn("Using fallback products list:", err.message);
        setProducts(fallbackProducts);
      }
    }
    loadProducts();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsCartOpen(false);
        setIsCheckoutOpen(false);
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
    const matchesCategory = activeCategory === "all" || p.category === activeCategory;
    const term = searchTerm.trim().toLowerCase();
    const searchable = [p.name, p.desc || p.description, p.category, p.label]
      .join(" ")
      .toLowerCase();
    return matchesCategory && searchable.includes(term);
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const handleAddToCart = (product) => {
    const maxStock =
      product.stock_quantity !== undefined && product.stock_quantity !== null
        ? Number(product.stock_quantity)
        : 999;
    if (product.is_available === false || maxStock <= 0) {
      showToast(`${product.name} is currently out of stock`);
      return;
    }
    const currentInCart = cart[product.id] || 0;
    if (currentInCart + 1 > maxStock) {
      showToast(`Only ${maxStock} (${product.unit}) available in stock`);
      return;
    }
    setCart((prev) => ({
      ...prev,
      [product.id]: (prev[product.id] || 0) + 1,
    }));
    showToast(`${product.name} added to cart`);
  };

  const handleQtyChange = (productId, delta) => {
    const product = products.find((p) => String(p.id) === String(productId));
    const maxStock =
      product && product.stock_quantity !== undefined && product.stock_quantity !== null
        ? Number(product.stock_quantity)
        : 999;
    const currentInCart = cart[productId] || 0;
    if (delta > 0 && currentInCart + delta > maxStock) {
      showToast(`Only ${maxStock} available in stock`);
      return;
    }
    setCart((prev) => {
      const next = { ...prev };
      const updated = (next[productId] || 0) + delta;
      if (updated <= 0) {
        delete next[productId];
      } else {
        next[productId] = updated;
      }
      return next;
    });
  };

  const cartEntries = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => {
      const product = products.find((p) => String(p.id) === String(id));
      return product ? { product, qty } : null;
    })
    .filter(Boolean);

  const totalCount = cartEntries.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cartEntries.reduce((sum, item) => sum + item.product.price * item.qty, 0);

  const handleOpenCheckout = () => {
    if (cartEntries.length === 0) {
      showToast("Add products to your cart first.");
      return;
    }
    setIsCheckoutOpen(true);
  };

  const buildOrderMessage = (data) => {
    const lines = cartEntries.map(
      ({ product, qty }) =>
        `• ${product.name} — ${qty} × ${money(product.price)} (${product.unit}) = ${money(
          product.price * qty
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
    fetch("/api/orders/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: orderedItems }),
    })
      .then((res) => res.json())
      .then((resData) => {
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

  return (
    <>
      <div className="topline">
        <span>Fresh picks. Honest quality. Local love.</span>
        <span>Serving Ulwe, Navi Mumbai</span>
      </div>

      <header className="site-header">
        <a className="brand" href="#home" aria-label="Navale Fruits and Vegetables home">
          <img src="/assets/navale-logo.png" alt="Navale Fruits and Vegetables logo" />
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
            <div className="eyebrow">
              <span className="eyebrow-dot"></span> Your neighbourhood fresh store
            </div>
            <h1>
              Good food starts
              <br />
              with <em>good choices.</em>
            </h1>
            <p>
              Fresh fruits and vegetables, quality grains, everyday rice and traditional Amrut
              Bakery favourites — all in one place.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#shop">
                Explore products <span>↗</span>
              </a>
              <a className="text-link" href="#amrut">
                Discover Amrut Bakery <span>→</span>
              </a>
            </div>
            <div className="hero-proof">
              <div className="proof-icon">✳</div>
              <div>
                <strong>Fresh • Clean • Carefully selected</strong>
                <small>Quality you can feel good about</small>
              </div>
            </div>
          </div>
          <div className="hero-art">
            <div className="hero-image-wrap">
              <img 
                src="/assets/navale-banner.png"
                alt="Navale store range: fresh fruits and vegetables, Amrut Bakery, premium grains and rice"
              />
            </div>
            <div className="floating-note">
              <span className="note-icon">⌂</span>
              <span>
                <strong>Local store, easy ordering</strong>
                <small>Order conveniently on WhatsApp</small>
              </span>
            </div>
          </div>
          <div className="hero-orb orb-one"></div>
          <div className="hero-orb orb-two"></div>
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

        <section className="shop-section section-pad" id="shop">
          <div className="section-heading">
            <div>
              <div className="eyebrow">The neighbourhood market</div>
              <h2>
                Shop what you <em>love.</em>
              </h2>
              <p>Browse the range and add your favourites to the cart.</p>
            </div>
            <div className="search-box">
              <span>⌕</span>
              <input
                id="searchInput"
                type="search"
                placeholder="Search products..."
                aria-label="Search products"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="category-tabs" id="categoryTabs">
            <button
              className={`category-tab ${activeCategory === "all" ? "active" : ""}`}
              data-category="all"
              onClick={() => setActiveCategory("all")}
            >
              All products
            </button>
            <button
              className={`category-tab ${activeCategory === "fruits" ? "active" : ""}`}
              data-category="fruits"
              onClick={() => setActiveCategory("fruits")}
            >
              Fruits
            </button>
            <button
              className={`category-tab ${activeCategory === "vegetables" ? "active" : ""}`}
              data-category="vegetables"
              onClick={() => setActiveCategory("vegetables")}
            >
              Vegetables
            </button>
            <button
              className={`category-tab ${activeCategory === "grains" ? "active" : ""}`}
              data-category="grains"
              onClick={() => setActiveCategory("grains")}
            >
              Grains
            </button>
            <button
              className={`category-tab ${activeCategory === "rice" ? "active" : ""}`}
              data-category="rice"
              onClick={() => setActiveCategory("rice")}
            >
              Rice
            </button>
            <button
              className={`category-tab ${activeCategory === "bakery" ? "active" : ""}`}
              data-category="bakery"
              onClick={() => setActiveCategory("bakery")}
            >
              Amrut Bakery
            </button>
          </div>

          <div className="product-grid" id="productGrid" aria-live="polite">
            {paginatedProducts.map((p) => {
              const isAvailable = p.is_available !== false && p.is_available !== 0;
              return (
                <article
                  className={`product-card ${!isAvailable ? "opacity-75" : ""}`}
                  key={p.id}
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
                  </div>
                  <div className="product-body">
                    <div className="product-category">
                      {categoryNames[p.category] || p.category}
                    </div>
                    <h3>{p.name}</h3>
                    <p className="product-desc">{p.desc || p.description}</p>
                    <div className="product-bottom">
                      <div className="product-price">
                        {money(p.price)} <small>{p.unit}</small>
                      </div>
                      <button
                        className="add-btn"
                        disabled={!isAvailable}
                        onClick={() => handleAddToCart(p)}
                      >
                        {isAvailable ? "＋ Add" : "Unavailable"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {filteredProducts.length > ITEMS_PER_PAGE && (
            <div
              className="pagination-bar"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                marginTop: "28px",
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                className="category-tab"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                style={
                  safePage <= 1
                    ? { opacity: 0.45, cursor: "not-allowed" }
                    : undefined
                }
              >
                ← Prev
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  className={`category-tab ${safePage === page ? "active" : ""}`}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                className="category-tab"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                style={
                  safePage >= totalPages
                    ? { opacity: 0.45, cursor: "not-allowed" }
                    : undefined
                }
              >
                Next →
              </button>
            </div>
          )}

          {filteredProducts.length === 0 && (
            <div className="empty-state" id="emptyState">
              No products found. Try another search.
            </div>
          )}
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
              At Navale Fruits &amp; Vegetables, we bring together fresh produce, selected grains
              and rice, and much-loved traditional bakery products — making everyday shopping
              simpler for families in Ulwe.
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
              Explore familiar staples for everyday meals, from fragrant rice varieties to wholesome
              grains.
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
                Famous Supe-style bakery favourites, made with a simple traditional ingredient
                story.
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
            <div className="amrut-art">
              <img
                src="/assets/navale-banner.png"
                alt="Amrut Bakery and traditional products featured on the Navale store banner"
              />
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
              <p>Cash on Delivery. We’ll confirm your order and delivery details.</p>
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
          <img src="/assets/navale-logo.png" alt="" /> <span>Navale Fruits &amp; Vegetables</span>
        </a>
        <span>Freshness, quality and local care.</span>
        <span>
          © <span id="year">{new Date().getFullYear()}</span> Navale Fruits &amp; Vegetables ·{" "}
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
          {cartEntries.map(({ product, qty }) => (
            <div className="cart-row" key={product.id}>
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
                <h3>{product.name}</h3>
                <small>
                  {money(product.price)} {product.unit}
                </small>
                <div className="qty-control">
                  <button
                    aria-label={`Decrease ${product.name} quantity`}
                    onClick={() => handleQtyChange(product.id, -1)}
                  >
                    −
                  </button>
                  <span>{qty}</span>
                  <button
                    aria-label={`Increase ${product.name} quantity`}
                    onClick={() => handleQtyChange(product.id, 1)}
                  >
                    ＋
                  </button>
                </div>
              </div>
              <div className="cart-row-price">{money(product.price * qty)}</div>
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
              Final availability, weight-based pricing and delivery details will be confirmed by the
              store on WhatsApp.
            </small>
            <button
              className="btn btn-primary checkout-btn"
              id="checkoutBtn"
              onClick={handleOpenCheckout}
            >
              Checkout on WhatsApp <span>↗</span>
            </button>
            <div className="cod-note">✓ Cash on Delivery · No online payment needed</div>
          </div>
        )}
      </aside>

      <div className="checkout-modal" id="checkoutModal" hidden={!isCheckoutOpen}>
        <div
          className="modal-backdrop"
          id="modalBackdrop"
          onClick={() => setIsCheckoutOpen(false)}
        ></div>
        <form className="checkout-card" id="checkoutForm" onSubmit={handleCheckoutSubmit}>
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
            Fill in your details. Your order will open as a WhatsApp message for confirmation.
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
            Your details are used to prepare this order message. No online payment is collected on
            this website.
          </small>
        </form>
      </div>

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
