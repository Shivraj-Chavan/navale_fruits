import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import api, { API_BASE_URL } from "../api/axiosInstance";
import HeroOffers from "../components/HeroOffers";
import FeedbackQrSection from "../components/FeedbackQrSection";
import PreOrderModal, {
  DeliverySlotPicker,
  MORNING_SLOTS,
} from "../components/PreOrderModal";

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
  const [advertisements, setAdvertisements] = useState([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);
  const [shelfLimits, setShelfLimits] = useState({});
  const scrollContainerRef = useRef(null);
  const sentinelRef = useRef(null);
  const shelfRefs = useRef({});
  const headerRef = useRef(null);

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
  const [orderHistory, setOrderHistory] = useState(() => {
    try {
      const saved = localStorage.getItem("navale_order_history_v1");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [recentItems, setRecentItems] = useState(() => {
    try {
      const saved = localStorage.getItem("navale_recent_items_v1");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [detailProductId, setDetailProductId] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isPreOrderOpen, setIsPreOrderOpen] = useState(false);
  const [preOrderInitialProductId, setPreOrderInitialProductId] = useState(null);
  const [deliverySlot, setDeliverySlot] = useState(MORNING_SLOTS[0]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [isToastVisible, setIsToastVisible] = useState(false);
  const toastTimerRef = useRef(null);

  const [customerName, setCustomerName] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("navale_customer_details_v1") || "{}"
      );
      return saved.name || "";
    } catch {
      return "";
    }
  });
  const [customerPhone, setCustomerPhone] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("navale_customer_details_v1") || "{}"
      );
      return saved.phone || "";
    } catch {
      return "";
    }
  });
  const [customerAddress, setCustomerAddress] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("navale_customer_details_v1") || "{}"
      );
      return saved.address || "";
    } catch {
      return "";
    }
  });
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
    async function loadAdvertisements() {
      try {
        const { data } = await api.get("/api/advertisements?activeOnly=true");
        if (Array.isArray(data)) {
          setAdvertisements(data);
        }
      } catch (err) {
        console.warn("Using default hero offers:", err.normalizedMessage || err.message);
      }
    }
    loadProducts();
    loadAdvertisements();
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
    try {
      localStorage.setItem(
        "navale_order_history_v1",
        JSON.stringify(orderHistory)
      );
    } catch (err) {
      console.warn("Could not save order history:", err);
    }
  }, [orderHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "navale_recent_items_v1",
        JSON.stringify(recentItems)
      );
    } catch (err) {
      console.warn("Could not save recent items:", err);
    }
  }, [recentItems]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsCartOpen(false);
        setIsCheckoutOpen(false);
        setDetailProductId(null);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Auto-close mobile navbar dropdown on outside touch/click or scroll
  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const handleOutsidePress = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setIsMobileMenuOpen(false);
      }
    };

    const handleScrollClose = () => {
      setIsMobileMenuOpen(false);
    };

    document.addEventListener("mousedown", handleOutsidePress);
    document.addEventListener("touchstart", handleOutsidePress, { passive: true });
    window.addEventListener("scroll", handleScrollClose, { passive: true });

    return () => {
      document.removeEventListener("mousedown", handleOutsidePress);
      document.removeEventListener("touchstart", handleOutsidePress);
      window.removeEventListener("scroll", handleScrollClose);
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    if (isCartOpen || isHistoryOpen || isPreOrderOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isCartOpen, isHistoryOpen, isPreOrderOpen]);

  const showToast = (message) => {
    setToastMessage(message);
    setIsToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setIsToastVisible(false);
    }, 2200);
  };

  const filteredProducts = products.filter((p) => {
    const term = searchTerm.trim().toLowerCase();
    // When searching, search across all categories so results are never hidden by an old category tab
    const matchesCategory =
      term.length > 0 || activeCategory === "all" || p.category === activeCategory;
    const searchable = [p.name, p.desc || p.description, p.category, p.label]
      .join(" ")
      .toLowerCase();
    return matchesCategory && searchable.includes(term);
  });

  useEffect(() => {
    setVisibleCount(INITIAL_BATCH);
  }, [activeCategory, searchTerm]);

  // Clear active search and restore all products when clicking outside search/results or pressing Escape
  useEffect(() => {
    if (!searchTerm.trim()) return;

    const handleOutsideClick = (e) => {
      const target = e.target;
      if (!target || typeof target.closest !== "function") return;
      // Keep search active while interacting with search bars, product cards, cart, or modals
      if (
        target.closest(
          ".z-header-search, .search-box, .product-card, .active-filter-banner, .cart-drawer, .history-drawer, .cart-overlay, .modal-backdrop, .modal-card, .modal, .product-modal, #openCart, #openHistory, #openPreOrder, .z-preorder-strip"
        )
      ) {
        return;
      }
      setSearchTerm("");
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setSearchTerm("");
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [searchTerm]);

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
    // Remember item in customer's quick buy-again history
    setRecentItems((prev) => {
      const entry = {
        cartKey,
        productId: product.id,
        name: product.name,
        unit: activeVariant.unit,
        price: activeVariant.price,
        image: product.image || "",
        lastUsedAt: new Date().toISOString(),
      };
      const deduped = prev.filter((item) => item.cartKey !== cartKey);
      return [entry, ...deduped].slice(0, 10);
    });
    showToast(`${product.name} (${activeVariant.unit}) added to cart`);
  };

  const formatHistoryDate = (isoStr) => {
    try {
      const d = new Date(isoStr);
      if (Number.isNaN(d.getTime())) return "Recent order";
      const now = new Date();
      const isToday = d.toDateString() === now.toDateString();
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const isYesterday = d.toDateString() === yesterday.toDateString();
      const timeStr = d.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
      });
      if (isToday) return `Today, ${timeStr}`;
      if (isYesterday) return `Yesterday, ${timeStr}`;
      return `${d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      })}, ${timeStr}`;
    } catch {
      return "Recent order";
    }
  };

  const handleReorderSingleItem = (histItem) => {
    const liveProduct = products.find(
      (p) => String(p.id) === String(histItem.productId)
    );
    if (!liveProduct) {
      showToast(`${histItem.name} is no longer available`);
      return;
    }
    const enabled = getEnabledVariants(liveProduct);
    const maxStock =
      liveProduct.stock_quantity !== undefined &&
      liveProduct.stock_quantity !== null
        ? Number(liveProduct.stock_quantity)
        : 999;
    if (liveProduct.is_available === false || maxStock <= 0 || enabled.length === 0) {
      showToast(`${liveProduct.name} is currently out of stock`);
      return;
    }
    const matchedVariant =
      enabled.find((v) => v.unit === histItem.unit) || enabled[0];
    const key = `${liveProduct.id}__${matchedVariant.unit}`;
    const currentQty = cart[key] || 0;
    if (currentQty + 1 > maxStock) {
      showToast(`Only ${maxStock} (${matchedVariant.unit}) available in stock`);
      return;
    }
    setCart((prev) => ({
      ...prev,
      [key]: (prev[key] || 0) + 1,
    }));
    showToast(`Added ${liveProduct.name} (${matchedVariant.unit}) to cart`);
  };

  const handleOrderAgain = (order) => {
    if (!order || !Array.isArray(order.items) || order.items.length === 0) return;

    let addedCount = 0;
    let skippedCount = 0;
    const nextCart = { ...cart };

    order.items.forEach((item) => {
      const liveProduct = products.find(
        (p) => String(p.id) === String(item.productId)
      );
      if (!liveProduct) {
        skippedCount += 1;
        return;
      }
      const enabled = getEnabledVariants(liveProduct);
      const maxStock =
        liveProduct.stock_quantity !== undefined &&
        liveProduct.stock_quantity !== null
          ? Number(liveProduct.stock_quantity)
          : 999;
      if (
        liveProduct.is_available === false ||
        maxStock <= 0 ||
        enabled.length === 0
      ) {
        skippedCount += 1;
        return;
      }
      const matchedVariant =
        enabled.find((v) => v.unit === item.unit) || enabled[0];
      const key = `${liveProduct.id}__${matchedVariant.unit}`;
      const existingQty = nextCart[key] || 0;
      const desiredAdd = Math.max(1, Number(item.qty) || 1);
      const finalQty = Math.min(maxStock, existingQty + desiredAdd);
      if (finalQty > existingQty) {
        nextCart[key] = finalQty;
        addedCount += finalQty - existingQty;
      } else {
        skippedCount += 1;
      }
    });

    if (addedCount > 0) {
      setCart(nextCart);
      setIsHistoryOpen(false);
      setIsCartOpen(true);
      showToast(
        skippedCount > 0
          ? `Added ${addedCount} item(s) to cart (${skippedCount} out of stock)`
          : `Added ${addedCount} item(s) from your past order!`
      );
    } else if (order.orderType === "preorder") {
      const firstId = order.items.find((i) => i.productId)?.productId || null;
      openPreOrderPopup(firstId);
      showToast("Opened Pre-Order scheduler for these items.");
    } else {
      showToast("Items from this order are currently out of stock.");
    }
  };

  const handleRemoveOrderFromHistory = (orderId) => {
    setOrderHistory((prev) => prev.filter((o) => o.id !== orderId));
  };

  const handleClearAllHistory = () => {
    setOrderHistory([]);
    setRecentItems([]);
    showToast("Order history cleared");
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
      const unitActualPrice =
        matchedVariant && Number(matchedVariant.actual_price) > unitPrice
          ? Number(matchedVariant.actual_price)
          : Number(product.actual_price) > unitPrice
          ? Number(product.actual_price)
          : unitPrice;
      const unitLabel = unitFromKey || product.unit;
      return {
        cartKey,
        product,
        unit: unitLabel,
        price: unitPrice,
        actual_price: unitActualPrice,
        qty,
      };
    })
    .filter(Boolean);

  const totalCount = cartEntries.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cartEntries.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );
  const totalMrp = cartEntries.reduce(
    (sum, item) => sum + (item.actual_price || item.price) * item.qty,
    0
  );
  const totalSavings = Math.max(0, Math.round(totalMrp - subtotal));

  const saveCurrentCartToHistory = (statusLabel = "Sent on WhatsApp") => {
    if (cartEntries.length === 0) return;

    const itemsSnapshot = cartEntries.map(({ product, unit, price, qty }) => ({
      productId: product.id,
      name: product.name,
      unit,
      price,
      qty,
      image: product.image || "",
    }));

    const signature = itemsSnapshot
      .map((i) => `${i.productId}:${i.unit}:${i.qty}`)
      .sort()
      .join("|");

    setOrderHistory((prev) => {
      const newEntry = {
        id: Date.now(),
        orderedAt: new Date().toISOString(),
        status: statusLabel,
        signature,
        subtotal,
        totalCount,
        items: itemsSnapshot,
      };
      // Avoid duplicate entry if user just clicked Checkout & then Send on WhatsApp for the same cart
      if (prev.length > 0 && prev[0].signature === signature) {
        return [newEntry, ...prev.slice(1)].slice(0, 8);
      }
      return [newEntry, ...prev].slice(0, 15);
    });

    setRecentItems((prev) => {
      const merged = [...prev];
      cartEntries.forEach(({ cartKey, product, unit, price }) => {
        const idx = merged.findIndex((i) => i.cartKey === cartKey);
        if (idx !== -1) merged.splice(idx, 1);
        merged.unshift({
          cartKey,
          productId: product.id,
          name: product.name,
          unit,
          price,
          image: product.image || "",
          lastUsedAt: new Date().toISOString(),
        });
      });
      return merged.slice(0, 20);
    });
  };

  const savePreOrderToHistory = ({
    items = [],
    subtotal: preSubtotal = 0,
    totalCount: preCount = 0,
    deliveryDate = "",
    deliverySlot = "",
    readableDate = "",
  }) => {
    if (!Array.isArray(items) || items.length === 0) return;

    const newEntry = {
      id: Date.now(),
      orderedAt: new Date().toISOString(),
      orderType: "preorder",
      status: "Pre-Ordered",
      deliveryDate,
      deliverySlot,
      readableDate,
      subtotal: preSubtotal,
      totalCount: preCount || items.length,
      items,
    };

    setOrderHistory((prev) => [newEntry, ...prev].slice(0, 15));

    setRecentItems((prev) => {
      const merged = [...prev];
      items.forEach((it) => {
        if (!it.productId) return;
        const cartKey = `${it.productId}__${it.unit}`;
        const idx = merged.findIndex((i) => i.cartKey === cartKey);
        if (idx !== -1) merged.splice(idx, 1);
        merged.unshift({
          cartKey,
          productId: it.productId,
          name: it.name,
          unit: it.unit,
          price: it.price,
          image: it.image || "",
          isPreOrder: true,
          lastUsedAt: new Date().toISOString(),
        });
      });
      return merged.slice(0, 20);
    });
  };

  const openPreOrderPopup = (productId = null) => {
    setIsCheckoutOpen(false);
    setIsCartOpen(false);
    setIsHistoryOpen(false);
    setPreOrderInitialProductId(productId);
    setIsPreOrderOpen(true);
  };

  const handleOpenCheckout = () => {
    if (cartEntries.length === 0) {
      showToast("Add products to your cart first.");
      return;
    }
    saveCurrentCartToHistory("Selected for WhatsApp");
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
    )}*\nDelivery Slot: ${data.slot}\nPayment: Cash on Delivery\n\n*CUSTOMER DETAILS*\nName: ${data.name}\nMobile: ${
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
      slot: deliverySlot || MORNING_SLOTS[0],
    };

    if (!/^[0-9+\-\s]{10,15}$/.test(data.phone)) {
      showToast("Please enter a valid mobile number.");
      return;
    }

    const url = `https://api.whatsapp.com/send?phone=${WHATSAPP_NUMBER}&text=${encodeURIComponent(
      buildOrderMessage(data)
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");

    // Deduct ordered quantities from MySQL stock & save buyer order record
    const orderedItems = cartEntries.map(({ product, unit, price, qty }) => ({
      id: product.id,
      name: product.name,
      unit,
      price,
      qty,
      image: product.image || "",
    }));
    api
      .post("/api/orders/checkout", {
        items: orderedItems,
        customer_name: data.name,
        customer_phone: data.phone,
        customer_address: data.address,
        order_note: data.note,
        subtotal,
        total_items: totalCount,
        order_type: "normal",
        delivery_slot: data.slot,
      })
      .then(({ data: resData }) => {
        if (resData && Array.isArray(resData.products)) {
          setProducts(resData.products);
        }
      })
      .catch(() => {});

    // Remember customer delivery details locally for faster repeat orders
    try {
      localStorage.setItem(
        "navale_customer_details_v1",
        JSON.stringify({
          name: data.name,
          phone: data.phone,
          address: data.address,
        })
      );
    } catch {}

    // Save selected items to customer's WhatsApp history for 1-click Order Again
    saveCurrentCartToHistory("Sent on WhatsApp");

    setCart({});
    setIsCheckoutOpen(false);
    setIsCartOpen(false);
    showToast("Order message prepared. Send it in WhatsApp to confirm.");
  };

  const handleJumpCategory = (category) => {
    setSearchTerm("");
    setActiveCategory(category);
  };

  const handleOfferRedirect = (redirectUrl) => {
    const target = String(redirectUrl || "#shop").trim();
    if (!target) return;

    if (target.startsWith("http://") || target.startsWith("https://")) {
      window.open(target, "_blank", "noopener,noreferrer");
      return;
    }

    if (target.startsWith("#category:")) {
      const cat = target.replace("#category:", "").trim().toLowerCase();
      setActiveCategory(cat || "all");
      setSearchTerm("");
      const shopEl = document.getElementById("shop");
      if (shopEl) shopEl.scrollIntoView({ behavior: "smooth" });
      return;
    }

    if (target.startsWith("#")) {
      const el = document.getElementById(target.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }

    window.location.href = target;
  };

  const renderProductCard = (p) => {
    const enabledVariants = getEnabledVariants(p);
    const activeVariant = getActiveVariant(p);
    const isAvailable =
      p.is_available !== false &&
      p.is_available !== 0 &&
      enabledVariants.length > 0;

    const activeCartKey = `${p.id}__${activeVariant.unit}`;
    const activeVariantQty = cart[activeCartKey] || 0;
    const totalProductQtyInCart = Object.entries(cart)
      .filter(([key, qty]) => {
        const [prodId] = String(key).split("__");
        return String(prodId) === String(p.id) && qty > 0;
      })
      .reduce((sum, [, qty]) => sum + qty, 0);

    const savingsAmount =
      activeVariant.discount_percent > 0
        ? Math.max(0, Math.round(activeVariant.actual_price - activeVariant.price))
        : 0;

    return (
      <article
        className={`product-card z-product-card ${!isAvailable ? "opacity-85" : ""}`}
        key={p.id}
        onClick={() =>
          isAvailable ? setDetailProductId(p.id) : openPreOrderPopup(p.id)
        }
        style={{ cursor: "pointer" }}
      >
        {/* Clean Rounded Square Image with Floating Bottom-Right ADD Button (Exact Zepto Look) */}
        <div className="product-image z-product-image">
          <img
            src={resolveImageUrl(p.image)}
            alt={p.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/assets/navale-banner.png";
            }}
          />

          {!isAvailable && (
            <span className="z-out-badge">Out of Stock</span>
          )}

          {isAvailable && activeVariant.discount_percent > 0 && (
            <span className="z-card-discount-tr">
              {activeVariant.discount_percent}% OFF
            </span>
          )}

          {/* Floating ADD / Qty Stepper tucked in bottom-right corner of image */}
          <div
            className="z-img-action"
            onClick={(e) => e.stopPropagation()}
          >
            {!isAvailable ? (
              <button
                type="button"
                className="z-add-btn z-preorder-card-btn"
                onClick={() => openPreOrderPopup(p.id)}
                title={`Pre-order ${p.name}`}
              >
                PRE-ORDER
              </button>
            ) : totalProductQtyInCart > 0 ? (
              <div className="z-stepper-group">
                {activeVariantQty > 0 ? (
                  <div className="z-card-stepper">
                    <button
                      type="button"
                      aria-label={`Decrease ${p.name}`}
                      onClick={() => handleQtyChange(activeCartKey, -1)}
                    >
                      −
                    </button>
                    <span>{activeVariantQty}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${p.name}`}
                      onClick={() => handleQtyChange(activeCartKey, 1)}
                    >
                      ＋
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="z-add-btn added"
                    onClick={() => setDetailProductId(p.id)}
                  >
                    ✓ {totalProductQtyInCart}
                  </button>
                )}
                <button
                  type="button"
                  className="z-card-del-btn"
                  title={`Remove ${p.name} from cart`}
                  aria-label={`Remove ${p.name} from cart`}
                  onClick={() => handleRemoveProductFromCart(p)}
                >
                  🗑
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="z-add-btn"
                onClick={() => setDetailProductId(p.id)}
              >
                ADD
              </button>
            )}
          </div>
        </div>

        {/* Clean Minimal Body: Single-Line Price -> Title -> Unit */}
        <div className="product-body z-product-body">
          <div className="z-single-price-line">
            <span className="z-green-price-pill">
              {money(activeVariant.price)}
            </span>
            {activeVariant.discount_percent > 0 && (
              <span className="z-mrp-strike">
                {money(activeVariant.actual_price)}
              </span>
            )}
          </div>

          <h3 className="z-card-title" title={p.name}>
            {p.name}
          </h3>

          <div className="z-unit-caption">
            {activeVariant.unit}
            {enabledVariants.length > 1 && (
              <span className="z-more-units">
                {" "}
                · {enabledVariants.length} sizes
              </span>
            )}
          </div>
        </div>
      </article>
    );
  };

  const isShelfView = activeCategory === "all" && !searchTerm.trim();

  return (
    <>
      <div className="topline">
        <span>⚡ Fresh Farm Delivery in Ulwe • Cash on Delivery Available</span>
        <span>Shop No. 17, Sector 21, Ulwe · Navi Mumbai</span>
      </div>

      <header className="site-header z-header" ref={headerRef}>
        <div className="z-header-left">
          <a
            className="brand"
            href="#home"
            aria-label="Navale Fruits and Vegetables home"
            onClick={() => {
              setSearchTerm("");
              setActiveCategory("all");
              setIsMobileMenuOpen(false);
            }}
          >
            <img
              src="/assets/update_logo.png"
              alt="Navale Fruits and Vegetables logo"
            />
          </a>
          <div className="z-delivery-badge">
            <span className="z-del-bolt">⚡</span>
            <div>
              <strong>Fresh in Ulwe</strong>
              <small>Sector 21 · COD Ready</small>
            </div>
          </div>
        </div>

        {/* Zepto-Style Central Instant Search Bar */}
        <div className="z-header-search">
          <span className="z-search-ico">⌕</span>
          <input
            type="search"
            placeholder='Search for "apples", "tomatoes", "indrayani rice", "bakery"...'
            aria-label="Search store products"
            value={searchTerm}
            onChange={(e) => {
              const nextVal = e.target.value;
              setSearchTerm(nextVal);
              if (nextVal.trim()) {
                setActiveCategory("all");
                if (nextVal.trim().length === 1) {
                  const shopEl = document.getElementById("shop");
                  if (shopEl) shopEl.scrollIntoView({ behavior: "smooth" });
                }
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && searchTerm.trim()) {
                const shopEl = document.getElementById("shop");
                if (shopEl) shopEl.scrollIntoView({ behavior: "smooth" });
                e.currentTarget.blur();
              }
            }}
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

        <nav id="mainNav" className={isMobileMenuOpen ? "open" : ""}>
          <a
            href="#home"
            onClick={() => {
              setSearchTerm("");
              setIsMobileMenuOpen(false);
            }}
          >
            Offers
          </a>
          <a
            href="#shop"
            onClick={() => {
              setSearchTerm("");
              setActiveCategory("all");
              setIsMobileMenuOpen(false);
            }}
          >
            Shop
          </a>
          <a
            href="#amrut"
            onClick={() => {
              setSearchTerm("");
              setIsMobileMenuOpen(false);
            }}
          >
            Amrut Bakery
          </a>
          <a
            href="#review"
            onClick={() => {
              setSearchTerm("");
              setIsMobileMenuOpen(false);
            }}
          >
            Reviews
          </a>
          <a
            href="#contact"
            onClick={() => {
              setSearchTerm("");
              setIsMobileMenuOpen(false);
            }}
          >
            Contact
          </a>
        </nav>

        <div className="z-header-right">
          <button
            type="button"
            className="z-preorder-nav-btn"
            id="openPreOrder"
            aria-label="Schedule a fresh pre-order"
            title="Pre-order fresh morning fruits, vegetables & out-of-stock items"
            onClick={() => {
              setIsMobileMenuOpen(false);
              openPreOrderPopup(null);
            }}
          >
            <span className="z-preorder-dot" aria-hidden="true" />
            <span className="z-preorder-ico">📅</span>
            <span className="z-preorder-label">Pre-Order</span>
          </button>

          <button
            type="button"
            className={`z-history-btn ${
              orderHistory.length > 0 || recentItems.length > 0
                ? "has-history"
                : ""
            }`}
            id="openHistory"
            aria-label="Open order history"
            title="View your order history & reorder"
            onClick={() => {
              setIsCartOpen(false);
              setIsMobileMenuOpen(false);
              setIsHistoryOpen(true);
            }}
          >
            <span className="z-history-ico">🕒</span>
            <span className="z-history-label">History</span>
            {(orderHistory.length > 0 || recentItems.length > 0) && (
              <span className="z-history-count">
                {orderHistory.length || recentItems.length}
              </span>
            )}
          </button>

          <button
            className="cart-button z-cart-btn"
            id="openCart"
            aria-label="Open shopping cart"
            onClick={() => {
              setIsHistoryOpen(false);
              setIsCartOpen(true);
            }}
          >
            <span className="z-cart-ico">🛒</span>
            <span className="z-cart-label">
              {totalCount > 0 ? money(subtotal) : "Cart"}
            </span>
            <span className="cart-count" id="cartCount">
              {totalCount}
            </span>
          </button>

          <button
            className="menu-toggle"
            id="menuToggle"
            aria-label={isMobileMenuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={isMobileMenuOpen}
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          >
            {isMobileMenuOpen ? "✕" : "☰"}
          </button>
        </div>
      </header>

      <main>
        {/* Zepto-Style Admin-Managed Hero Offers & Advertisements Showcase */}
        <HeroOffers
          ads={advertisements}
          resolveImageUrl={resolveImageUrl}
          onNavigateRedirect={handleOfferRedirect}
        />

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
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setSearchTerm(nextVal);
                  if (nextVal.trim()) setActiveCategory("all");
                }}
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

          {/* Highlighted Fresh Harvest Pre-Order Strip */}
          <div className="z-preorder-strip">
            <div className="z-preorder-strip-left">
              <span className="z-preorder-strip-badge">🌿 FRESH HARVEST</span>
              <span className="z-preorder-strip-text">
                <strong>Want fresher fruits &amp; vegetables or an out-of-stock item?</strong>{" "}
                Pre-order for your preferred date &amp; delivery slot!
              </span>
            </div>
            <button
              type="button"
              className="z-preorder-strip-btn"
              onClick={() => openPreOrderPopup(null)}
            >
              📅 Schedule Pre-Order →
            </button>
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
                  onClick={() => {
                    setSearchTerm("");
                    setActiveCategory(tab.id);
                  }}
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
                  <p style={{ marginBottom: "10px" }}>
                    No products found{searchTerm.trim() ? ` for "${searchTerm.trim()}"` : ""}.
                  </p>
                  <button
                    type="button"
                    className="back-to-shelves-btn"
                    onClick={() => {
                      setSearchTerm("");
                      setActiveCategory("all");
                    }}
                  >
                    Show All Products
                  </button>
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

        {/* Scannable Google Review QR Feedback Section */}
        <FeedbackQrSection />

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

      {(isCartOpen || isHistoryOpen) && (
        <div
          className="cart-overlay"
          id="cartOverlay"
          onClick={() => {
            setIsCartOpen(false);
            setIsHistoryOpen(false);
          }}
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
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              type="button"
              className={`z-history-btn ${
                orderHistory.length > 0 || recentItems.length > 0
                  ? "has-history"
                  : ""
              }`}
              aria-label="Open order history"
              title="View your order history & reorder"
              style={{ padding: "6px 11px", fontSize: "12.5px" }}
              onClick={() => {
                setIsCartOpen(false);
                setIsHistoryOpen(true);
              }}
            >
              <span className="z-history-ico">🕒</span>
              <span>History</span>
              {(orderHistory.length > 0 || recentItems.length > 0) && (
                <span className="z-history-count">
                  {orderHistory.length || recentItems.length}
                </span>
              )}
            </button>
            <button
              id="closeCart"
              className="icon-button"
              aria-label="Close cart"
              onClick={() => setIsCartOpen(false)}
            >
              ×
            </button>
          </div>
        </div>

        {/* Free Delivery & Cash on Delivery Promise Strip */}
        <div
          style={{
            background: "#edf7f0",
            border: "1px solid #cce7d4",
            color: "#14532d",
            borderRadius: "10px",
            padding: "8px 11px",
            marginTop: "10px",
            marginBottom: "6px",
            fontSize: "12.5px",
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            gap: "7px",
            lineHeight: 1.35,
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: "16px", flexShrink: 0 }}>🚚</span>
          <span>
            Order first &amp; pay <strong>Cash on Delivery</strong> — enjoy{" "}
            <strong style={{ color: "#1b8e3e" }}>FREE Delivery!</strong>
          </span>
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
                    fontSize: "14px",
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
        </div>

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
              ✓ FREE Delivery · Pay Cash on Delivery — No online payment needed
            </div>
          </div>
        )}
      </aside>

      {/* Dedicated Order History & Buy Again Drawer (Opened from Top Navbar History Icon) */}
      <aside
        className="cart-drawer history-drawer"
        id="historyDrawer"
        aria-label="Order history"
        aria-modal="true"
        role="dialog"
        hidden={!isHistoryOpen}
      >
        <div className="drawer-head">
          <div>
            <span className="eyebrow">Quick reorder</span>
            <h2>
              🕒 Order History{" "}
              <span>
                ({orderHistory.length > 0 ? orderHistory.length : recentItems.length})
              </span>
            </h2>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {(orderHistory.length > 0 || recentItems.length > 0) && (
              <button
                type="button"
                className="cart-history-clear"
                onClick={handleClearAllHistory}
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              className="icon-button"
              aria-label="Close order history"
              onClick={() => setIsHistoryOpen(false)}
            >
              ×
            </button>
          </div>
        </div>

        <div className="history-drawer-body">
          {(() => {
            const allRecentItems = recentItems
              .map((item) => {
                const liveProduct = products.find(
                  (p) => String(p.id) === String(item.productId)
                );
                if (!liveProduct) return null;
                const enabled = getEnabledVariants(liveProduct);
                const maxStock =
                  liveProduct.stock_quantity !== undefined &&
                  liveProduct.stock_quantity !== null
                    ? Number(liveProduct.stock_quantity)
                    : 999;
                const isOutOfStock =
                  liveProduct.is_available === false ||
                  maxStock <= 0 ||
                  enabled.length === 0;
                const matchedVariant =
                  enabled.find((v) => v.unit === item.unit) ||
                  enabled[0] || {
                    unit: item.unit || liveProduct.unit || "1 kg",
                    price: Number(liveProduct.price || item.price || 0),
                    actual_price: Number(
                      liveProduct.actual_price || liveProduct.price || item.price || 0
                    ),
                    discount_percent: Number(liveProduct.discount_percent || 0),
                  };
                const liveCartKey = `${liveProduct.id}__${matchedVariant.unit}`;
                return {
                  ...item,
                  cartKey: liveCartKey,
                  inCartQty: cart[liveCartKey] || 0,
                  isOutOfStock,
                  name: liveProduct.name,
                  image: liveProduct.image || item.image,
                  unit: matchedVariant.unit,
                  price: matchedVariant.price,
                  actual_price: matchedVariant.actual_price,
                  discount_percent: matchedVariant.discount_percent,
                };
              })
              .filter(Boolean);

            if (orderHistory.length === 0 && allRecentItems.length === 0) {
              return (
                <div className="cart-empty" style={{ padding: "36px 14px" }}>
                  <span>🕒</span>
                  <h3>No order history yet</h3>
                  <p>
                    Items you select or order on WhatsApp will be saved here so
                    you can reorder them in 1 tap.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setIsHistoryOpen(false)}
                  >
                    Start Shopping
                  </button>
                </div>
              );
            }

            return (
              <div className="history-sections-stack">
                {orderHistory.length > 0 && (
                  <div>
                    <div className="history-section-label">
                      📦 Past Orders &amp; Pre-Orders ({orderHistory.length})
                    </div>
                    <div className="cart-past-orders">
                      {orderHistory.map((order) => {
                        const isPreOrder = order.orderType === "preorder";
                        return (
                          <div
                            className={`cart-order-card ${
                              isPreOrder ? "is-preorder-card" : ""
                            }`}
                            key={order.id}
                          >
                            <div className="cart-order-top">
                              <div>
                                <div className="cart-order-meta-row">
                                  <strong>{formatHistoryDate(order.orderedAt)}</strong>
                                  {isPreOrder ? (
                                    <span className="history-preorder-badge">
                                      📅 Pre-Ordered
                                    </span>
                                  ) : (
                                    <span className="cart-wp-status-tag">
                                      💬 {order.status || "Sent on WhatsApp"}
                                    </span>
                                  )}
                                </div>
                                <small>
                                  {order.totalCount} item
                                  {order.totalCount > 1 ? "s" : ""}
                                  {order.subtotal > 0
                                    ? ` · ${money(order.subtotal)}`
                                    : ""}
                                </small>
                                {isPreOrder &&
                                  (order.readableDate ||
                                    order.deliveryDate ||
                                    order.deliverySlot) && (
                                    <div className="history-slot-tag">
                                      🕒 Slot:{" "}
                                      {order.readableDate || order.deliveryDate}
                                      {order.deliverySlot
                                        ? ` · ${order.deliverySlot}`
                                        : ""}
                                    </div>
                                  )}
                              </div>
                              <div className="cart-order-actions">
                                <button
                                  type="button"
                                  className="cart-reorder-btn"
                                  onClick={() => handleOrderAgain(order)}
                                >
                                  ↻ Order Again
                                </button>
                                <button
                                  type="button"
                                  className="cart-order-del"
                                  title="Remove from history"
                                  aria-label="Remove from history"
                                  onClick={() =>
                                    handleRemoveOrderFromHistory(order.id)
                                  }
                                >
                                  ×
                                </button>
                              </div>
                            </div>

                            <div className="cart-order-chips">
                              {(order.items || []).map((it, i) => (
                                <span className="cart-order-chip" key={i}>
                                  {it.name} ({it.unit}) × {it.qty}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {allRecentItems.length > 0 && (
                  <div className="cart-buy-again-wrap">
                    <div className="history-section-label">
                      ❤️ All Previously Ordered Items ({allRecentItems.length})
                    </div>
                    <div className="cart-buy-again-list">
                      {allRecentItems.map((item) => (
                        <div className="cart-mini-item" key={item.cartKey}>
                          <img
                            src={resolveImageUrl(item.image)}
                            alt={item.name}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = "/assets/navale-banner.png";
                            }}
                          />
                          <div className="cart-mini-info">
                            <strong>
                              {item.name}
                              {item.isPreOrder && (
                                <span className="history-preorder-mini-tag">
                                  Pre-Ordered
                                </span>
                              )}
                            </strong>
                            <small>
                              {item.unit} · <b>{money(item.price)}</b>
                              {item.discount_percent > 0 && (
                                <del>{money(item.actual_price)}</del>
                              )}
                              {item.inCartQty > 0 && (
                                <span className="history-incart-pill">
                                  In Cart ({item.inCartQty})
                                </span>
                              )}
                            </small>
                          </div>
                          {item.isOutOfStock ? (
                            <button
                              type="button"
                              className="cart-mini-add"
                              onClick={() => openPreOrderPopup(item.productId)}
                            >
                              📅 Pre-Order
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="cart-mini-add"
                              onClick={() => handleReorderSingleItem(item)}
                            >
                              ↻ Order Again
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {totalCount > 0 && (
          <div className="cart-bottom">
            <button
              type="button"
              className="btn btn-primary checkout-btn"
              onClick={() => {
                setIsHistoryOpen(false);
                setIsCartOpen(true);
              }}
            >
              🛒 View Cart ({totalCount}) · {money(subtotal)} <span>↗</span>
            </button>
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
              style={{ maxWidth: "450px", padding: "20px 22px 22px" }}
            >
              {/* Clear Top Header Bar with Always-Visible Close Button */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  marginBottom: "12px",
                }}
              >
                <span
                  style={{
                    fontSize: "11.5px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "var(--green)",
                    background: "var(--lime)",
                    padding: "4px 10px",
                    borderRadius: "999px",
                  }}
                >
                  {categoryNames[detailProduct.category] ||
                    detailProduct.category}
                </span>
                <button
                  type="button"
                  aria-label="Close product details"
                  onClick={() => setDetailProductId(null)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "6px 12px",
                    borderRadius: "999px",
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    color: "#0f172a",
                    fontSize: "13px",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  <span>✕</span>
                  <span>Close</span>
                </button>
              </div>

              <div
                style={{
                  height: "195px",
                  background: "#ffffff",
                  border: "1px solid var(--line)",
                  borderRadius: "16px",
                  padding: "14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                  marginBottom: "14px",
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
                      fontSize: "12px",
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
                  fontSize: "25px",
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
                      fontSize: "12px",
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
                            fontSize: "13px",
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
                                fontSize: "10px",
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
                              fontSize: "12px",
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
                                  fontSize: "11px",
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
                    fontSize: "13.5px",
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
                      fontSize: "11px",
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
                      fontSize: "11px",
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
                      fontSize: "11px",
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
                      fontSize: "12px",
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
                        fontSize: "23px",
                        fontWeight: 800,
                        color: "#111827",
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
                            fontSize: "14px",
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
                            fontSize: "11.5px",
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
                        fontSize: "11.5px",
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
                        fontSize: "11px",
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
                          fontSize: "17px",
                          fontWeight: 800,
                        }}
                      >
                        −
                      </button>
                      <span
                        style={{
                          fontSize: "15px",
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
                          fontSize: "17px",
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
                        fontSize: "16px",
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
                      style={{ padding: "10px 16px", fontSize: "13px" }}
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
            Fill in your details — your order opens in WhatsApp for confirmation.
          </p>

          <div className="preorder-details-grid">
            <div>
              <label htmlFor="customerName">Your name *</label>
              <input
                id="customerName"
                name="customerName"
                required
                placeholder="Enter full name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div>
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
            </div>
          </div>

          <label htmlFor="customerAddress">Delivery address *</label>
          <textarea
            id="customerAddress"
            name="customerAddress"
            required
            rows="2"
            placeholder="Building, sector, street, Ulwe"
            value={customerAddress}
            onChange={(e) => setCustomerAddress(e.target.value)}
          ></textarea>

          <label htmlFor="customerNote">
            Order note <span>(optional)</span>
          </label>
          <input
            id="customerNote"
            name="customerNote"
            type="text"
            placeholder="Any special product or delivery note"
            value={customerNote}
            onChange={(e) => setCustomerNote(e.target.value)}
          />

          <DeliverySlotPicker
            value={deliverySlot}
            onChange={setDeliverySlot}
            label="Delivery time slot *"
          />

          <div className="payment-option">
            <span className="payment-check">✓</span>
            <div>
              <strong>Cash on Delivery · FREE Delivery</strong>
              <small>Pay in cash when your fresh order arrives.</small>
            </div>
          </div>
          <button type="submit" className="btn btn-primary checkout-btn">
            Send order on WhatsApp · {money(subtotal)} ↗
          </button>

          {/* Compact Pre-Order Callout inside Checkout Popup */}
          <div className="checkout-preorder-cta">
            <div className="checkout-preorder-copy">
              <strong>🌿 Want fresher morning harvest or out-of-stock items?</strong>
              <small>Schedule a Pre-Order for your preferred date &amp; slot.</small>
            </div>
            <button
              type="button"
              className="checkout-preorder-btn"
              onClick={() => openPreOrderPopup(null)}
            >
              📅 Pre-Order →
            </button>
          </div>

          <small className="privacy-note">
            Your details are used to prepare this order message. No online
            payment is collected on this website.
          </small>
        </form>
      </div>

      {/* Dedicated Pre-Order Scheduling Popup */}
      <PreOrderModal
        isOpen={isPreOrderOpen}
        onClose={() => setIsPreOrderOpen(false)}
        products={products}
        initialProductId={preOrderInitialProductId}
        customerName={customerName}
        setCustomerName={setCustomerName}
        customerPhone={customerPhone}
        setCustomerPhone={setCustomerPhone}
        customerAddress={customerAddress}
        setCustomerAddress={setCustomerAddress}
        resolveImageUrl={resolveImageUrl}
        whatsappNumber={WHATSAPP_NUMBER}
        showToast={showToast}
        onPreOrderSaved={savePreOrderToHistory}
      />

      {/* Zepto-Style Mobile Sticky Bottom Cart Bar */}
      {totalCount > 0 && !isCartOpen && !isCheckoutOpen && (
        <button
          type="button"
          className="z-mobile-cart-bar"
          onClick={() => setIsCartOpen(true)}
          aria-label="View shopping cart"
        >
          <div className="z-mcb-left">
            <span className="z-mcb-count">{totalCount} item{totalCount > 1 ? "s" : ""}</span>
            <strong>{money(subtotal)}</strong>
          </div>
          <span className="z-mcb-cta">View Cart →</span>
        </button>
      )}

      {/* Floating WhatsApp Button (Bottom Right Corner) */}
      <a
        href="https://wa.me/918329155157?text=Hello%20Navale%20Fruits%20%26%20Vegetables%2C%20I%20would%20like%20to%20place%20an%20order."
        target="_blank"
        rel="noopener noreferrer"
        className="whatsapp-float"
        aria-label="Order on WhatsApp"
        title="Chat & Order on WhatsApp"
        onClick={() => {
          if (cartEntries.length > 0) {
            saveCurrentCartToHistory("Opened WhatsApp");
          }
        }}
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
