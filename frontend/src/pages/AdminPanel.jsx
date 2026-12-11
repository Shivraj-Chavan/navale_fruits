import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { resolveImageUrl } from "./Storefront";
import api from "../api/axiosInstance";
import AdsManager from "../components/AdsManager";
import OrdersCustomersManager from "../components/OrdersCustomersManager";

const CATEGORIES = [
  { id: "fruits", label: "Fruits" },
  { id: "vegetables", label: "Vegetables" },
  { id: "grains", label: "Grains" },
  { id: "rice", label: "Rice" },
  { id: "bakery", label: "Amrut Bakery" },
];

const SIDEBAR_ITEMS = [
  { id: "products", label: "Products & Inventory", icon: "📦", badge: "Active" },
  { id: "orders", label: "Orders & Customers", icon: "🛒", badge: "Active" },
  { id: "ads", label: "Offers & Ads", icon: "📢", badge: "Active" },
];

const DEFAULT_VARIANTS = [
  { unit: "250 gm", actual_price: "", price: "", enabled: true },
  { unit: "500 gm", actual_price: "", price: "", enabled: true },
  { unit: "1 kg", actual_price: "", price: "", enabled: true },
];

const PRESET_UNITS = [
  "250 gm",
  "500 gm",
  "1 kg",
  "2 kg",
  "5 kg",
  "per dozen",
  "per pack",
  "per piece",
];

function calcDiscountPercent(actualPrice, sellingPrice) {
  const actual = Number(actualPrice) || 0;
  const selling = Number(sellingPrice) || 0;
  if (actual <= 0 || selling <= 0 || actual <= selling) return 0;
  return Math.round(((actual - selling) / actual) * 100);
}

function buildProductVariants(product) {
  if (Array.isArray(product?.variants) && product.variants.length > 0) {
    return product.variants.map((v) => {
      const sellingPrice =
        v.price !== undefined && v.price !== null ? String(v.price) : "";
      const rawActual =
        v.actual_price !== undefined && v.actual_price !== null && v.actual_price !== ""
          ? String(v.actual_price)
          : sellingPrice;
      return {
        unit: String(v.unit || "1 kg"),
        actual_price: rawActual,
        price: sellingPrice,
        discount_percent: calcDiscountPercent(rawActual, sellingPrice),
        enabled: Boolean(v.enabled),
      };
    });
  }
  const basePrice = Number(product?.price) || 0;
  const baseActual =
    product?.actual_price !== undefined && product?.actual_price !== null
      ? Number(product.actual_price)
      : basePrice;
  const unit = (product?.unit || "per kg").trim();
  const isKg =
    unit.toLowerCase() === "per kg" ||
    unit.toLowerCase() === "1 kg" ||
    unit.toLowerCase() === "1kg" ||
    unit.toLowerCase() === "kg";

  if (isKg) {
    const p250 = basePrice ? String(Math.max(1, Math.round(basePrice * 0.25))) : "";
    const a250 = baseActual ? String(Math.max(1, Math.round(baseActual * 0.25))) : p250;
    const p500 = basePrice ? String(Math.max(1, Math.round(basePrice * 0.5))) : "";
    const a500 = baseActual ? String(Math.max(1, Math.round(baseActual * 0.5))) : p500;
    const p1kg = basePrice ? String(basePrice) : "";
    const a1kg = baseActual ? String(baseActual) : p1kg;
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
        actual_price: a1kg,
        price: p1kg,
        discount_percent: calcDiscountPercent(a1kg, p1kg),
        enabled: true,
      },
    ];
  }

  const p250 = basePrice ? String(Math.max(1, Math.round(basePrice * 0.25))) : "";
  const a250 = baseActual ? String(Math.max(1, Math.round(baseActual * 0.25))) : p250;
  const p500 = basePrice ? String(Math.max(1, Math.round(basePrice * 0.5))) : "";
  const a500 = baseActual ? String(Math.max(1, Math.round(baseActual * 0.5))) : p500;
  const pBase = basePrice ? String(basePrice) : "";
  const aBase = baseActual ? String(baseActual) : pBase;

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
      actual_price: aBase,
      price: pBase,
      discount_percent: calcDiscountPercent(aBase, pBase),
      enabled: false,
    },
    {
      unit: unit,
      actual_price: aBase,
      price: pBase,
      discount_percent: calcDiscountPercent(aBase, pBase),
      enabled: true,
    },
  ];
}

const emptyForm = {
  name: "",
  category: "fruits",
  label: "Fresh pick",
  description: "",
  actual_price: "",
  price: "",
  unit: "1 kg",
  variants: DEFAULT_VARIANTS.map((v) => ({ ...v })),
  stock_quantity: 50,
  imageUrl: "",
  is_available: true,
};

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

export default function AdminPanel() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem("navale_admin_auth") === "true";
  });
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [activeNav, setActiveNav] = useState("products");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [openAdModalSignal, setOpenAdModalSignal] = useState(0);

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all"); // 'all' | 'available' | 'low' | 'unavailable'
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(8);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [imageMode, setImageMode] = useState("upload"); // 'upload' | 'url'
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState("");
  const [removeCurrentImage, setRemoveCurrentImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [toastMsg, setToastMsg] = useState("");
  const fileInputRef = useRef(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3000);
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/products");
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      showToast(
        "Error loading products from server: " +
          (err.normalizedMessage || err.message)
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchProducts();
    }
  }, [isAuthenticated]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    try {
      const { data } = await api.post("/api/admin/login", { password });
      if (data?.success) {
        localStorage.setItem("navale_admin_auth", "true");
        setIsAuthenticated(true);
      } else {
        setLoginError(data?.message || "Invalid password");
      }
    } catch (err) {
      if (err.response) {
        setLoginError(err.normalizedMessage || "Invalid password");
      } else if (password === "navalestore@123") {
        localStorage.setItem("navale_admin_auth", "true");
        setIsAuthenticated(true);
      } else {
        setLoginError("Could not connect to server or invalid password.");
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("navale_admin_auth");
    setIsAuthenticated(false);
    setPassword("");
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData({
      ...emptyForm,
      variants: DEFAULT_VARIANTS.map((v) => ({ ...v })),
    });
    setSelectedFile(null);
    setFilePreview("");
    setRemoveCurrentImage(false);
    setImageMode("upload");
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    const productVariants = buildProductVariants(product);
    const firstActive =
      productVariants.find((v) => v.enabled) || productVariants[0];
    setFormData({
      name: product.name || "",
      category: product.category || "fruits",
      label: product.label || "Fresh pick",
      description: product.description || product.desc || "",
      actual_price: firstActive?.actual_price ?? product.actual_price ?? product.price ?? "",
      price: firstActive?.price ?? product.price ?? "",
      unit: firstActive?.unit || product.unit || "1 kg",
      variants: productVariants,
      stock_quantity:
        product.stock_quantity !== undefined && product.stock_quantity !== null
          ? product.stock_quantity
          : 50,
      imageUrl: product.image || "",
      is_available: product.is_available !== false && product.is_available !== 0,
    });
    setSelectedFile(null);
    setFilePreview("");
    setRemoveCurrentImage(false);
    setImageMode(
      product.image && product.image.startsWith("http") ? "url" : "upload"
    );
    setIsModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setRemoveCurrentImage(false);
    const objectUrl = URL.createObjectURL(file);
    setFilePreview(objectUrl);
  };

  const handleClearImageInModal = () => {
    setSelectedFile(null);
    setFilePreview("");
    setFormData((prev) => ({ ...prev, imageUrl: "" }));
    setRemoveCurrentImage(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();

    const cleanedVariants = (formData.variants || [])
      .map((v) => {
        const sellingPrice = Number(v.price || 0);
        const actualPrice =
          v.actual_price !== undefined && v.actual_price !== null && v.actual_price !== ""
            ? Number(v.actual_price)
            : sellingPrice;
        return {
          unit: String(v.unit || "").trim(),
          actual_price: actualPrice > 0 ? actualPrice : sellingPrice,
          price: sellingPrice,
          discount_percent: calcDiscountPercent(actualPrice, sellingPrice),
          enabled: Boolean(v.enabled),
        };
      })
      .filter((v) => v.unit);

    const enabledList = cleanedVariants.filter((v) => v.enabled);
    if (enabledList.length === 0) {
      showToast("Please keep at least one weight/unit option turned ON.");
      return;
    }

    const invalidPriceVariant = enabledList.find(
      (v) => !Number.isFinite(v.price) || v.price <= 0
    );
    if (invalidPriceVariant) {
      showToast(
        `Please enter a valid selling price for "${invalidPriceVariant.unit}".`
      );
      return;
    }

    const primaryVariant = enabledList[0];

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append("name", formData.name);
      payload.append("category", formData.category);
      payload.append("label", formData.label);
      payload.append("description", formData.description);
      payload.append("actual_price", String(primaryVariant.actual_price));
      payload.append("price", String(primaryVariant.price));
      payload.append("unit", primaryVariant.unit);
      payload.append("variants", JSON.stringify(cleanedVariants));
      payload.append("stock_quantity", String(formData.stock_quantity ?? 0));
      payload.append("is_available", String(formData.is_available));

      if (removeCurrentImage) {
        payload.append("removeImage", "true");
      }

      if (selectedFile) {
        payload.append("imageFile", selectedFile);
      } else if (!removeCurrentImage) {
        payload.append("imageUrl", formData.imageUrl || "");
      }

      const url = editingProduct
        ? `/api/products/${editingProduct.id}`
        : "/api/products";

      const { data: saved } = editingProduct
        ? await api.put(url, payload)
        : await api.post(url, payload);

      if (editingProduct) {
        setProducts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
        showToast(`Updated "${saved.name}"`);
      } else {
        setProducts((prev) => [saved, ...prev]);
        setCurrentPage(1);
        showToast(`Added "${saved.name}"`);
      }
      setIsModalOpen(false);
    } catch (err) {
      showToast(err.normalizedMessage || err.message || "Failed to save product");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStockQuantity = async (product, nextQuantity) => {
    const parsed = Number(nextQuantity);
    const clamped = Number.isNaN(parsed) ? 0 : Math.max(0, Math.floor(parsed));

    // Optimistically update UI immediately
    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id
          ? { ...p, stock_quantity: clamped, is_available: clamped > 0 }
          : p
      )
    );

    try {
      let updated;
      try {
        const res = await api.put(`/api/products/${product.id}/quantity`, {
          stock_quantity: clamped,
        });
        updated = res.data;
      } catch (err) {
        // Fallback to main PUT endpoint if older server instance is running
        if (err.response?.status === 404) {
          const fallbackForm = new FormData();
          fallbackForm.append("name", product.name);
          fallbackForm.append("category", product.category);
          fallbackForm.append("label", product.label || "Fresh pick");
          fallbackForm.append(
            "description",
            product.description || product.desc || ""
          );
          fallbackForm.append("price", String(product.price));
          fallbackForm.append("unit", product.unit || "per kg");
          fallbackForm.append("stock_quantity", String(clamped));
          fallbackForm.append("is_available", String(clamped > 0));
          const fallbackRes = await api.put(
            `/api/products/${product.id}`,
            fallbackForm
          );
          updated = fallbackRes.data;
        } else {
          throw err;
        }
      }

      setProducts((prev) =>
        prev.map((p) =>
          p.id === updated.id
            ? {
                ...updated,
                stock_quantity:
                  updated.stock_quantity !== undefined
                    ? Number(updated.stock_quantity)
                    : clamped,
              }
            : p
        )
      );
      showToast(`${product.name} quantity updated to ${clamped}`);
    } catch (err) {
      showToast(
        err.normalizedMessage ||
          err.message ||
          "Failed to update quantity on server"
      );
      fetchProducts();
    }
  };

  const handleToggleVariantInTable = async (product, unitToToggle) => {
    const currentVariants = buildProductVariants(product);
    const updatedVariants = currentVariants.map((v) =>
      v.unit === unitToToggle ? { ...v, enabled: !v.enabled } : v
    );

    const toggledItem = updatedVariants.find((v) => v.unit === unitToToggle);

    // Optimistically update UI
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== product.id) return p;
        const activeList = updatedVariants.filter((v) => v.enabled);
        const firstActive = activeList[0] || updatedVariants[0];
        const nextSelling = Number(firstActive?.price || p.price);
        const nextActual = Number(
          firstActive?.actual_price || p.actual_price || nextSelling
        );
        return {
          ...p,
          variants: updatedVariants.map((v) => ({
            ...v,
            actual_price: Number(v.actual_price || v.price || 0),
            price: Number(v.price || 0),
            discount_percent: calcDiscountPercent(v.actual_price, v.price),
          })),
          actual_price: nextActual,
          price: nextSelling,
          discount_percent: calcDiscountPercent(nextActual, nextSelling),
          unit: firstActive?.unit || p.unit,
          is_available:
            Boolean(p.is_available) &&
            Number(p.stock_quantity ?? 50) > 0 &&
            activeList.length > 0,
        };
      })
    );

    try {
      const { data: saved } = await api.put(
        `/api/products/${product.id}/variants`,
        {
          variants: updatedVariants.map((v) => ({
            unit: v.unit,
            actual_price: Number(v.actual_price || v.price || 0),
            price: Number(v.price || 0),
            discount_percent: calcDiscountPercent(v.actual_price, v.price),
            enabled: Boolean(v.enabled),
          })),
        }
      );
      setProducts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      showToast(
        `${product.name} (${unitToToggle}) turned ${
          toggledItem?.enabled ? "ON" : "OFF"
        }`
      );
    } catch (err) {
      showToast(
        err.normalizedMessage || err.message || "Failed to update weight option"
      );
      fetchProducts();
    }
  };

  const handleToggleAvailability = async (product) => {
    const nextState = !(product.is_available !== false && product.is_available !== 0);
    try {
      const { data: updated } = await api.post(
        `/api/products/${product.id}/availability`,
        { is_available: nextState }
      );
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast(
        `${updated.name} marked as ${
          updated.is_available ? "Available" : "Unavailable"
        }`
      );
    } catch (err) {
      showToast(
        err.normalizedMessage || err.message || "Failed to update availability"
      );
    }
  };

  const handleDeleteProductImage = async (product) => {
    if (!window.confirm(`Remove the image for "${product.name}"?`)) return;
    try {
      const { data: updated } = await api.delete(
        `/api/products/${product.id}/image`
      );
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast(`Image removed for "${product.name}"`);
    } catch (err) {
      showToast(
        err.normalizedMessage || err.message || "Failed to delete image"
      );
    }
  };

  const handleDeleteProduct = async (product) => {
    if (
      !window.confirm(
        `Are you sure you want to permanently delete "${product.name}"?`
      )
    )
      return;
    try {
      await api.delete(`/api/products/${product.id}`);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      showToast(`Deleted "${product.name}"`);
    } catch (err) {
      showToast(
        err.normalizedMessage || err.message || "Failed to delete product"
      );
    }
  };

  const filteredProducts = products
    .filter((p) => {
      const matchesCat = filterCategory === "all" || p.category === filterCategory;
      const qty = Number(p.stock_quantity ?? 50);
      const isAvail = p.is_available !== false && p.is_available !== 0 && qty > 0;
      const isLow = qty > 0 && qty <= 5;
      const matchesAvail =
        availabilityFilter === "all" ||
        (availabilityFilter === "available" && isAvail) ||
        (availabilityFilter === "low" && isLow) ||
        (availabilityFilter === "unavailable" && !isAvail);
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        [p.id, p.name, p.description || p.desc, p.category, p.label]
          .join(" ")
          .toLowerCase()
          .includes(q);
      return matchesCat && matchesAvail && matchesSearch;
    })
    .sort((a, b) => Number(b.id) - Number(a.id));

  useEffect(() => {
    setCurrentPage(1);
  }, [filterCategory, availabilityFilter, searchQuery, itemsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const paginatedProducts = filteredProducts.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const totalProducts = products.length;
  const availableCount = products.filter(
    (p) =>
      p.is_available !== false &&
      p.is_available !== 0 &&
      Number(p.stock_quantity ?? 50) > 0
  ).length;
  const lowStockCount = products.filter((p) => {
    const q = Number(p.stock_quantity ?? 50);
    return q > 0 && q <= 5;
  }).length;
  const unavailableCount = totalProducts - availableCount;

  const currentModalPreview =
    filePreview ||
    (!removeCurrentImage && formData.imageUrl
      ? resolveImageUrl(formData.imageUrl)
      : "");

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#f8f7ef] flex flex-col justify-center items-center px-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-[#e5e8df] p-8">
          <div className="flex flex-col items-center text-center mb-6">
            <img
              src="/assets/update_logo.png"
              alt="Navale Logo"
              className="h-16 object-contain mb-3"
            />
            <span className="text-[10px] uppercase tracking-[0.18em] font-extrabold text-[#1d573b] bg-[#e4f0c6] px-3 py-1 rounded-full">
              Store Management
            </span>
            <h1 className="text-2xl font-extrabold text-[#18251d] mt-3">
              Admin Panel Login
            </h1>
            <p className="text-xs text-[#667168] mt-1">
              Manage products, images, prices, quantities, and stock availability.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#18251d] mb-1.5">
                Admin Password
              </label>
              <input
                type="password"
                required
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#dfe5da] rounded-xl bg-[#fcfdf9] focus:outline-none focus:border-[#123d2b]"
              />
            </div>

            {loginError && (
              <p className="text-xs font-semibold text-[#b82025] bg-red-50 px-3 py-2 rounded-lg">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#123d2b] hover:bg-[#1d573b] text-white font-bold text-xs tracking-wide transition cursor-pointer border-0"
            >
              Sign In to Admin Panel →
            </button>
          </form>

         <div className="mt-6 pt-3 border-t border-[#e5e8df] flex justify-end items-center text-xs text-[#667168]">
  <Link to="/" className="font-bold text-[#123d2b] hover:underline">
    ← Back to Store
  </Link>
</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f7ef] text-[#18251d] flex">
      {/* Mobile Sidebar Backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-56 bg-[#1f2937] text-white flex flex-col transition-transform duration-200 shadow-xl lg:shadow-none ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-white/10">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="bg-white rounded-lg p-1 h-9 w-11 flex items-center justify-center shrink-0">
              <img
                src="/assets/update_logo.png"
                alt="Navale"
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <div>
              <span className="text-xs font-extrabold tracking-tight block leading-none text-white">
                Navale Admin
              </span>
              <span className="text-[9.5px] text-[#d8ef9a] font-semibold mt-0.5 block">
                Ulwe Store Panel
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            className="lg:hidden text-white/80 hover:text-white text-xl bg-transparent border-0 cursor-pointer"
          >
            ×
          </button>
        </div>

        {/* Navigation Links */}
        <div className="p-3 flex-1 space-y-1 overflow-y-auto">
          <div className="px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest text-[#d8ef9a]/75">
            Management
          </div>
          {SIDEBAR_ITEMS.map((item) => {
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id);
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer border-0 text-left ${
                  active
                    ? "bg-[#e23744] text-white shadow-sm"
                    : "bg-transparent text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="text-sm">{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                {item.badge === "Soon" && (
                  <span
                    className={`text-[9px] uppercase px-2 py-0.5 rounded-full font-extrabold ${
                      active
                        ? "bg-[#123d2b]/15 text-[#123d2b]"
                        : "bg-white/10 text-[#d8ef9a]"
                    }`}
                  >
                    Soon
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-white/10 space-y-1.5">
          <Link
            to="/"
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold transition"
          >
            <span>🌐 Live Storefront</span>
            <span>↗</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 text-[11px] font-bold transition cursor-pointer border-0"
          >
            Logout Admin
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="bg-white/95 backdrop-blur-xs border-b border-[#e5e8df] sticky top-0 z-30 h-14 px-3 sm:px-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden w-9 h-9 rounded-xl bg-[#f0f5e5] text-[#123d2b] text-base font-bold border-0 cursor-pointer grid place-items-center shrink-0"
              aria-label="Open sidebar"
            >
              ☰
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-[#18251d] m-0 truncate">
                {SIDEBAR_ITEMS.find((i) => i.id === activeNav)?.label ||
                  "Dashboard"}
              </h1>
              <p className="text-[10.5px] text-[#667168] m-0 hidden sm:block truncate">
                {activeNav === "orders"
                  ? "View all buying customers, delivery addresses, WhatsApp orders, and update delivery status"
                  : activeNav === "ads"
                  ? "Create, edit, reorder, or toggle promotional hero offers and redirect links"
                  : "Manage store inventory, MRP & selling prices, discounts, and stock availability"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#f0f5e5] hover:bg-[#e4f0c6] text-[#123d2b] text-[11px] font-extrabold transition"
            >
              Store ↗
            </Link>
            {activeNav === "products" && (
              <button
                type="button"
                onClick={openAddModal}
                className="px-3.5 py-1.5 rounded-full bg-[#e23744] hover:bg-[#c81e2b] text-white text-[11px] sm:text-xs font-extrabold transition cursor-pointer border-0 shadow-xs whitespace-nowrap"
              >
                ＋ Add Product
              </button>
            )}
            {activeNav === "ads" && (
              <button
                type="button"
                onClick={() => setOpenAdModalSignal((n) => n + 1)}
                className="px-3.5 py-1.5 rounded-full bg-[#e23744] hover:bg-[#c81e2b] text-white text-[11px] sm:text-xs font-extrabold transition cursor-pointer border-0 shadow-xs whitespace-nowrap"
              >
                ＋ Add Offer
              </button>
            )}
          </div>
        </header>

        {/* Body */}
        <main className="p-2.5 sm:p-4 lg:p-5 flex-1 max-w-[1600px] w-full mx-auto">
          {activeNav === "orders" ? (
            <OrdersCustomersManager showToast={showToast} />
          ) : activeNav === "ads" ? (
            <AdsManager
              showToast={showToast}
              externalOpenAddSignal={openAdModalSignal}
            />
          ) : activeNav !== "products" ? (
            <div className="bg-white rounded-2xl border border-[#e5e8df] p-8 text-center max-w-xl mx-auto my-6">
              <div className="w-12 h-12 rounded-2xl bg-[#e4f0c6] text-[#123d2b] text-xl grid place-items-center mx-auto mb-3">
                {SIDEBAR_ITEMS.find((i) => i.id === activeNav)?.icon}
              </div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest bg-[#f0f5e5] text-[#123d2b] px-3 py-1 rounded-full">
                Ready for Future Integration
              </span>
              <h2 className="text-lg font-extrabold text-[#18251d] mt-3 mb-2">
                {SIDEBAR_ITEMS.find((i) => i.id === activeNav)?.label}
              </h2>
              <p className="text-xs text-[#667168] leading-relaxed mb-5">
                {activeNav === "payments"
                  ? "This module is reserved for integrating your online Payment Gateway (Razorpay / PhonePe / Stripe) alongside Cash on Delivery."
                  : "This module is structured in your sidebar so you can seamlessly plug in order tracking, customer management, and store settings."}
              </p>
              <button
                type="button"
                onClick={() => setActiveNav("products")}
                className="px-5 py-2 rounded-full bg-[#123d2b] text-white text-xs font-bold border-0 cursor-pointer"
              >
                ← Back to Products Table
              </button>
            </div>
          ) : (
            <>
              {/* Compact 2x2 Mobile / 4-Col Desktop Stats Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mb-3.5">
                <div
                  onClick={() => setAvailabilityFilter("all")}
                  className={`bg-white rounded-xl p-2.5 sm:p-3.5 border cursor-pointer transition flex items-center justify-between ${
                    availabilityFilter === "all"
                      ? "border-[#123d2b] ring-1 ring-[#123d2b] bg-[#fcfdf9]"
                      : "border-[#e5e8df] hover:border-[#123d2b]/50"
                  }`}
                >
                  <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-extrabold text-[#667168] uppercase tracking-wider block truncate">
                      Total Products
                    </span>
                    <p className="text-lg sm:text-xl font-extrabold text-[#123d2b] mt-0.5 mb-0 leading-tight">
                      {totalProducts}
                    </p>
                  </div>
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#f0f5e5] text-[#123d2b] grid place-items-center text-sm font-bold shrink-0">
                    📦
                  </div>
                </div>

                <div
                  onClick={() => setAvailabilityFilter("available")}
                  className={`bg-white rounded-xl p-2.5 sm:p-3.5 border cursor-pointer transition flex items-center justify-between ${
                    availabilityFilter === "available"
                      ? "border-[#123d2b] ring-1 ring-[#123d2b] bg-[#fcfdf9]"
                      : "border-[#e5e8df] hover:border-[#123d2b]/50"
                  }`}
                >
                  <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-extrabold text-[#667168] uppercase tracking-wider block truncate">
                      In Stock
                    </span>
                    <p className="text-lg sm:text-xl font-extrabold text-[#1d573b] mt-0.5 mb-0 leading-tight">
                      {availableCount}
                    </p>
                  </div>
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#e4f0c6] text-[#123d2b] grid place-items-center text-sm font-bold shrink-0">
                    ✓
                  </div>
                </div>

                <div
                  onClick={() => setAvailabilityFilter("low")}
                  className={`bg-white rounded-xl p-2.5 sm:p-3.5 border cursor-pointer transition flex items-center justify-between ${
                    availabilityFilter === "low"
                      ? "border-amber-500 ring-1 ring-amber-500 bg-amber-50/20"
                      : "border-[#e5e8df] hover:border-amber-500/50"
                  }`}
                >
                  <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-extrabold text-[#667168] uppercase tracking-wider block truncate">
                      Low Stock (≤5)
                    </span>
                    <p className="text-lg sm:text-xl font-extrabold text-amber-600 mt-0.5 mb-0 leading-tight">
                      {lowStockCount}
                    </p>
                  </div>
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-amber-50 text-amber-600 grid place-items-center text-sm font-bold shrink-0">
                    ⚠
                  </div>
                </div>

                <div
                  onClick={() => setAvailabilityFilter("unavailable")}
                  className={`bg-white rounded-xl p-2.5 sm:p-3.5 border cursor-pointer transition flex items-center justify-between ${
                    availabilityFilter === "unavailable"
                      ? "border-[#b82025] ring-1 ring-[#b82025] bg-red-50/20"
                      : "border-[#e5e8df] hover:border-[#b82025]/50"
                  }`}
                >
                  <div className="min-w-0">
                    <span className="text-[9.5px] sm:text-[10px] font-extrabold text-[#667168] uppercase tracking-wider block truncate">
                      Out of Stock
                    </span>
                    <p className="text-lg sm:text-xl font-extrabold text-[#b82025] mt-0.5 mb-0 leading-tight">
                      {unavailableCount}
                    </p>
                  </div>
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-red-50 text-[#b82025] grid place-items-center text-sm font-bold shrink-0">
                    ✕
                  </div>
                </div>
              </div>

              {/* Filter & Search Toolbar */}
              <div className="bg-white rounded-t-2xl p-2.5 sm:px-4 sm:py-3 border border-b-0 border-[#e5e8df] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
                <div
                  className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0"
                  style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                >
                  <button
                    type="button"
                    onClick={() => setFilterCategory("all")}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer border transition whitespace-nowrap shrink-0 ${
                      filterCategory === "all"
                        ? "bg-[#123d2b] text-white border-[#123d2b]"
                        : "bg-white text-[#657067] border-[#e5e8df] hover:border-[#123d2b]"
                    }`}
                  >
                    All ({products.length})
                  </button>
                  {CATEGORIES.map((cat) => {
                    const count = products.filter(
                      (p) => p.category === cat.id
                    ).length;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFilterCategory(cat.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer border transition whitespace-nowrap shrink-0 ${
                          filterCategory === cat.id
                            ? "bg-[#123d2b] text-white border-[#123d2b]"
                            : "bg-white text-[#657067] border-[#e5e8df] hover:border-[#123d2b]"
                        }`}
                      >
                        {cat.label} ({count})
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 border border-[#e5e8df] focus-within:border-[#123d2b] rounded-full px-3 py-1.5 bg-[#fcfdf9] flex-1 lg:w-64">
                    <span className="text-[#667168] text-xs">⌕</span>
                    <input
                      type="search"
                      placeholder="Search product, category..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full text-xs bg-transparent border-0 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Products Container: Mobile Card List (< md) + Compact Desktop Table (>= md) */}
              <div className="bg-white rounded-b-2xl border border-[#e5e8df] overflow-hidden shadow-xs">
                {loading ? (
                  <div className="p-10 text-center text-xs text-[#667168]">
                    Loading products from MySQL database...
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="text-sm font-bold text-[#18251d] mb-1">
                      No matching products found
                    </p>
                    <p className="text-xs text-[#667168] mb-4">
                      Try clearing your search or category filter, or add a new
                      product.
                    </p>
                    <button
                      type="button"
                      onClick={openAddModal}
                      className="px-4 py-2 rounded-full bg-[#123d2b] text-white text-xs font-bold border-0 cursor-pointer"
                    >
                      ＋ Add Product
                    </button>
                  </div>
                ) : (
                  <>
                    {/* MOBILE & SMALL TABLET COMPACT CARDS (< md) */}
                    <div className="md:hidden divide-y divide-[#e5e8df]">
                      {paginatedProducts.map((product, idx) => {
                        const stockQty = Number(product.stock_quantity ?? 50);
                        const isAvailable =
                          product.is_available !== false &&
                          product.is_available !== 0 &&
                          stockQty > 0;
                        const isLowStock = stockQty > 0 && stockQty <= 5;
                        const hasCustomImage =
                          Boolean(product.image) &&
                          product.image !== "/assets/navale-banner.png" &&
                          product.image !== "assets/navale-banner.png";
                        const variantsList = buildProductVariants(product);
                        const activeVariants = variantsList.filter(
                          (v) => v.enabled
                        );
                        const listForDiscount =
                          activeVariants.length > 0
                            ? activeVariants
                            : variantsList;
                        const maxDiscount = Math.max(
                          0,
                          ...listForDiscount.map((v) =>
                            calcDiscountPercent(v.actual_price, v.price)
                          )
                        );

                        return (
                          <div
                            key={product.id}
                            className="p-3 space-y-2.5 bg-white hover:bg-[#fcfdf9]"
                          >
                            {/* Top Row: Thumbnail + Title + Category + Availability Switch */}
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-[#f1f4e8] border border-[#e5e8df] shrink-0">
                                  <img
                                    src={resolveImageUrl(product.image)}
                                    alt={product.name}
                                    className={`w-full h-full object-cover ${
                                      !isAvailable ? "grayscale opacity-60" : ""
                                    }`}
                                    onError={(e) => {
                                      e.currentTarget.onerror = null;
                                      e.currentTarget.src =
                                        "/assets/navale-banner.png";
                                    }}
                                  />
                                  <span className="absolute top-0.5 left-0.5 px-1 py-0.2 rounded bg-black/60 text-white text-[8px] font-bold">
                                    #{startIndex + idx + 1}
                                  </span>
                                </div>

                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-extrabold text-[#18251d] text-xs leading-tight truncate">
                                      {product.name}
                                    </span>
                                    {maxDiscount > 0 ? (
                                      <span className="px-1.5 py-0.5 rounded-full bg-[#ffe8e8] text-[#b82025] border border-[#f5c2c4] text-[9px] font-extrabold">
                                        {maxDiscount}% OFF
                                      </span>
                                    ) : (
                                      <span className="px-1.5 py-0.5 rounded-full bg-[#f4f5f2] text-[#8a938a] text-[9px] font-bold">
                                        0% OFF
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                    <span className="px-2 py-0.5 rounded-full bg-[#f0f5e5] text-[#123d2b] text-[9.5px] font-extrabold">
                                      {CATEGORIES.find(
                                        (c) => c.id === product.category
                                      )?.label || product.category}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded-full border border-[#e5e8df] bg-[#f8f7ef] text-[#667168] text-[9px] font-bold">
                                      {product.label || "Fresh pick"}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Right: Compact Availability Switch */}
                              <div className="flex flex-col items-end gap-1 shrink-0">
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={isAvailable}
                                  onClick={() =>
                                    handleToggleAvailability(product)
                                  }
                                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition cursor-pointer border-0 ${
                                    isAvailable ? "bg-[#123d2b]" : "bg-gray-300"
                                  }`}
                                >
                                  <span
                                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                                      isAvailable
                                        ? "translate-x-4"
                                        : "translate-x-1"
                                    }`}
                                  />
                                </button>
                                <span
                                  className={`text-[9.5px] font-extrabold ${
                                    isAvailable
                                      ? "text-[#1d573b]"
                                      : "text-[#b82025]"
                                  }`}
                                >
                                  {isAvailable ? "In Stock" : "Out"}
                                </span>
                              </div>
                            </div>

                            {/* Middle Row: 1-Click Weight & Price Pills */}
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {variantsList.map((v) => {
                                const hasDiscount =
                                  Number(v.actual_price) > Number(v.price) &&
                                  Number(v.price) > 0;
                                const vPct = calcDiscountPercent(
                                  v.actual_price,
                                  v.price
                                );
                                return (
                                  <button
                                    key={v.unit}
                                    type="button"
                                    onClick={() =>
                                      handleToggleVariantInTable(
                                        product,
                                        v.unit
                                      )
                                    }
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                                      v.enabled
                                        ? "bg-[#e4f0c6] text-[#123d2b] border-[#8ebd35]"
                                        : "bg-[#f4f5f2] text-[#8a938a] border-[#dfe5da] opacity-70"
                                    }`}
                                  >
                                    <span
                                      className={`px-1 py-0.2 rounded text-[8.5px] font-extrabold uppercase ${
                                        v.enabled
                                          ? "bg-[#123d2b] text-white"
                                          : "bg-gray-300 text-gray-700"
                                      }`}
                                    >
                                      {v.enabled ? "ON" : "OFF"}
                                    </span>
                                    <span>{v.unit}:</span>
                                    {hasDiscount && (
                                      <span className="line-through text-[9.5px] opacity-65">
                                        {money(v.actual_price)}
                                      </span>
                                    )}
                                    <span className="font-extrabold">
                                      {money(v.price)}
                                    </span>
                                    {vPct > 0 && (
                                      <span className="text-[8.5px] font-extrabold text-[#b82025]">
                                        (-{vPct}%)
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Bottom Row: Stock Stepper + Edit / Delete Actions */}
                            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#f0f2ec]">
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] font-bold text-[#667168] mr-0.5">
                                  Qty:
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateStockQuantity(
                                      product,
                                      stockQty - 1
                                    )
                                  }
                                  disabled={stockQty <= 0}
                                  className="w-6 h-6 rounded-md border border-[#e5e8df] bg-white text-[#123d2b] font-extrabold text-xs grid place-items-center cursor-pointer disabled:opacity-40"
                                >
                                  −
                                </button>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  value={
                                    product.stock_quantity === ""
                                      ? ""
                                      : stockQty
                                  }
                                  onChange={(e) => {
                                    const raw = e.target.value.replace(
                                      /[^0-9]/g,
                                      ""
                                    );
                                    setProducts((prev) =>
                                      prev.map((p) =>
                                        p.id === product.id
                                          ? {
                                              ...p,
                                              stock_quantity:
                                                raw === "" ? "" : Number(raw),
                                            }
                                          : p
                                      )
                                    );
                                  }}
                                  onBlur={(e) =>
                                    handleUpdateStockQuantity(
                                      product,
                                      e.target.value
                                    )
                                  }
                                  className={`w-11 text-center py-0.5 px-1 rounded-md font-extrabold text-[11px] border border-[#e5e8df] ${
                                    stockQty <= 0
                                      ? "bg-red-50 text-[#b82025]"
                                      : isLowStock
                                      ? "bg-amber-50 text-amber-700"
                                      : "bg-[#f0f5e5] text-[#123d2b]"
                                  }`}
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateStockQuantity(
                                      product,
                                      stockQty + 1
                                    )
                                  }
                                  className="w-6 h-6 rounded-md border border-[#e5e8df] bg-white text-[#123d2b] font-extrabold text-xs grid place-items-center cursor-pointer"
                                >
                                  ＋
                                </button>
                              </div>

                              <div className="flex items-center gap-1.5">
                                {hasCustomImage && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteProductImage(product)
                                    }
                                    className="px-2 py-1 rounded-lg bg-red-50 text-[#b82025] text-[10px] font-bold border-0 cursor-pointer"
                                  >
                                    Del Img
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openEditModal(product)}
                                  className="px-2.5 py-1 rounded-lg bg-[#edf4df] hover:bg-[#123d2b] text-[#123d2b] hover:text-white text-[10.5px] font-extrabold transition cursor-pointer border-0"
                                >
                                  ✎ Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProduct(product)}
                                  className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-[#b82025] text-[#b82025] hover:text-white text-[10.5px] font-extrabold transition cursor-pointer border-0"
                                >
                                  🗑
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* DESKTOP COMPACT TABLE (>= md) */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="bg-[#f8f7ef] border-b border-[#e5e8df] text-[10px] font-extrabold uppercase tracking-wider text-[#667168]">
                            <th className="py-2.5 px-2.5 w-8 text-center">#</th>
                            <th className="py-2.5 px-2.5">Product</th>
                            <th className="py-2.5 px-2.5">Category</th>
                            <th className="py-2.5 px-2.5">
                              Weights &amp; Prices (MRP / Selling)
                            </th>
                            <th className="py-2.5 px-2.5">Discount %</th>
                            <th className="py-2.5 px-2.5">Stock Qty</th>
                            <th className="py-2.5 px-2.5">Status</th>
                            <th className="py-2.5 px-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e5e8df] text-xs">
                          {paginatedProducts.map((product, idx) => {
                            const stockQty = Number(
                              product.stock_quantity ?? 50
                            );
                            const isAvailable =
                              product.is_available !== false &&
                              product.is_available !== 0 &&
                              stockQty > 0;
                            const isLowStock = stockQty > 0 && stockQty <= 5;
                            const hasCustomImage =
                              Boolean(product.image) &&
                              product.image !== "/assets/navale-banner.png" &&
                              product.image !== "assets/navale-banner.png";

                            return (
                              <tr
                                key={product.id}
                                className="hover:bg-[#fcfdf9] transition"
                              >
                                {/* Row Index */}
                                <td className="py-2 px-2.5 font-bold text-[#667168] text-center text-[11px]">
                                  {startIndex + idx + 1}
                                </td>

                                {/* Merged Compact Image + Product Details Cell */}
                                <td className="py-2 px-2.5 max-w-[240px]">
                                  <div className="flex items-center gap-2.5">
                                    <div className="relative group w-10 h-10 rounded-xl overflow-hidden bg-[#f1f4e8] border border-[#e5e8df] shrink-0">
                                      <img
                                        src={resolveImageUrl(product.image)}
                                        alt={product.name}
                                        className={`w-full h-full object-cover ${
                                          !isAvailable
                                            ? "grayscale opacity-60"
                                            : ""
                                        }`}
                                        onError={(e) => {
                                          e.currentTarget.onerror = null;
                                          e.currentTarget.src =
                                            "/assets/navale-banner.png";
                                        }}
                                      />
                                      <button
                                        type="button"
                                        onClick={() => openEditModal(product)}
                                        title="Change Image"
                                        className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 text-white text-[9px] font-extrabold grid place-items-center transition cursor-pointer border-0"
                                      >
                                        {hasCustomImage ? "Edit" : "+Img"}
                                      </button>
                                    </div>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="font-extrabold text-[#18251d] text-xs leading-snug truncate">
                                          {product.name}
                                        </span>
                                        <span className="px-1.5 py-0.2 rounded-full border border-[#e5e8df] bg-[#f8f7ef] text-[#667168] text-[8.5px] font-bold">
                                          {product.label || "Fresh pick"}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5 mt-0.5">
                                        <span className="text-[10.5px] text-[#667168] truncate max-w-[160px]">
                                          {product.description ||
                                            product.desc ||
                                            "—"}
                                        </span>
                                        {hasCustomImage && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleDeleteProductImage(product)
                                            }
                                            className="px-1.5 py-0.2 rounded bg-red-50 hover:bg-[#b82025] text-[#b82025] hover:text-white text-[8.5px] font-bold transition cursor-pointer border-0 shrink-0"
                                            title="Remove Custom Image"
                                          >
                                            ×Img
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                {/* Category */}
                                <td className="py-2 px-2.5 whitespace-nowrap">
                                  <span className="px-2 py-0.5 rounded-full bg-[#f0f5e5] text-[#123d2b] text-[10.5px] font-extrabold">
                                    {CATEGORIES.find(
                                      (c) => c.id === product.category
                                    )?.label || product.category}
                                  </span>
                                </td>

                                {/* Weights & Prices with 1-Click ON/OFF Toggles */}
                                <td className="py-2 px-2.5">
                                  <div className="flex flex-wrap gap-1 min-w-[190px] max-w-[290px]">
                                    {buildProductVariants(product).map((v) => {
                                      const hasDiscount =
                                        Number(v.actual_price) >
                                          Number(v.price) &&
                                        Number(v.price) > 0;
                                      return (
                                        <button
                                          key={v.unit}
                                          type="button"
                                          onClick={() =>
                                            handleToggleVariantInTable(
                                              product,
                                              v.unit
                                            )
                                          }
                                          title={`Click to turn ${v.unit} ${
                                            v.enabled
                                              ? "OFF (Hide)"
                                              : "ON (Show)"
                                          }`}
                                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                                            v.enabled
                                              ? "bg-[#e4f0c6] text-[#123d2b] border-[#8ebd35]"
                                              : "bg-[#f4f5f2] text-[#8a938a] border-[#dfe5da] opacity-65"
                                          }`}
                                        >
                                          <span
                                            className={`px-1 py-0.1 rounded text-[8px] font-extrabold uppercase ${
                                              v.enabled
                                                ? "bg-[#123d2b] text-white"
                                                : "bg-gray-300 text-gray-700"
                                            }`}
                                          >
                                            {v.enabled ? "ON" : "OFF"}
                                          </span>
                                          <span>{v.unit}</span>
                                          {hasDiscount && (
                                            <span className="line-through text-[9.5px] opacity-65 font-semibold">
                                              {money(v.actual_price)}
                                            </span>
                                          )}
                                          <span className="font-extrabold">
                                            {money(v.price)}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </td>

                                {/* Calculated Discount % Column */}
                                <td className="py-2 px-2.5 whitespace-nowrap">
                                  <div className="flex flex-col gap-0.5 items-start">
                                    {(() => {
                                      const allVariants =
                                        buildProductVariants(product);
                                      const activeVariants = allVariants.filter(
                                        (v) => v.enabled
                                      );
                                      const listToShow =
                                        activeVariants.length > 0
                                          ? activeVariants
                                          : allVariants;
                                      const discounted = listToShow.filter(
                                        (v) =>
                                          calcDiscountPercent(
                                            v.actual_price,
                                            v.price
                                          ) > 0
                                      );

                                      if (discounted.length === 0) {
                                        return (
                                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#f4f5f2] text-[#8a938a] border border-[#dfe5da] text-[9.5px] font-bold">
                                            0% OFF
                                          </span>
                                        );
                                      }

                                      const uniquePercents = Array.from(
                                        new Set(
                                          discounted.map((v) =>
                                            calcDiscountPercent(
                                              v.actual_price,
                                              v.price
                                            )
                                          )
                                        )
                                      );

                                      if (uniquePercents.length === 1) {
                                        const pct = uniquePercents[0];
                                        return (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ffe8e8] text-[#b82025] border border-[#f5c2c4] text-[10px] font-extrabold">
                                            🏷️ {pct}% OFF
                                          </span>
                                        );
                                      }

                                      return discounted.map((v) => {
                                        const pct = calcDiscountPercent(
                                          v.actual_price,
                                          v.price
                                        );
                                        return (
                                          <span
                                            key={v.unit}
                                            className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-[#ffe8e8] text-[#b82025] border border-[#f5c2c4] text-[9.5px] font-extrabold"
                                          >
                                            {v.unit}: {pct}% OFF
                                          </span>
                                        );
                                      });
                                    })()}
                                  </div>
                                </td>

                                {/* Stock Quantity Stepper + Direct Input */}
                                <td className="py-2 px-2.5 whitespace-nowrap">
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateStockQuantity(
                                          product,
                                          stockQty - 1
                                        )
                                      }
                                      disabled={stockQty <= 0}
                                      className="w-5 h-5 rounded-md border border-[#e5e8df] bg-white hover:bg-[#f0f5e5] text-[#123d2b] font-extrabold text-xs grid place-items-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                      title="Decrease quantity by 1"
                                    >
                                      −
                                    </button>
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      value={
                                        product.stock_quantity === ""
                                          ? ""
                                          : stockQty
                                      }
                                      onChange={(e) => {
                                        const raw = e.target.value.replace(
                                          /[^0-9]/g,
                                          ""
                                        );
                                        setProducts((prev) =>
                                          prev.map((p) =>
                                            p.id === product.id
                                              ? {
                                                  ...p,
                                                  stock_quantity:
                                                    raw === ""
                                                      ? ""
                                                      : Number(raw),
                                                }
                                              : p
                                          )
                                        );
                                      }}
                                      onBlur={(e) =>
                                        handleUpdateStockQuantity(
                                          product,
                                          e.target.value
                                        )
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          e.currentTarget.blur();
                                        }
                                      }}
                                      className={`w-11 text-center py-0.5 px-1 rounded-md font-extrabold text-[11px] border border-[#e5e8df] focus:outline-none focus:border-[#123d2b] ${
                                        stockQty <= 0
                                          ? "bg-red-50 text-[#b82025]"
                                          : isLowStock
                                          ? "bg-amber-50 text-amber-700"
                                          : "bg-[#f0f5e5] text-[#123d2b]"
                                      }`}
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateStockQuantity(
                                          product,
                                          stockQty + 1
                                        )
                                      }
                                      className="w-5 h-5 rounded-md border border-[#e5e8df] bg-white hover:bg-[#f0f5e5] text-[#123d2b] font-extrabold text-xs grid place-items-center cursor-pointer"
                                      title="Increase quantity by 1"
                                    >
                                      ＋
                                    </button>
                                    {isLowStock && (
                                      <span className="text-[8.5px] font-extrabold uppercase px-1 py-0.2 rounded bg-amber-100 text-amber-800">
                                        Low
                                      </span>
                                    )}
                                  </div>
                                </td>

                                {/* Availability Toggle */}
                                <td className="py-2 px-2.5 whitespace-nowrap">
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      role="switch"
                                      aria-checked={isAvailable}
                                      onClick={() =>
                                        handleToggleAvailability(product)
                                      }
                                      className={`relative inline-flex h-4.5 w-8 items-center rounded-full transition cursor-pointer border-0 shrink-0 ${
                                        isAvailable
                                          ? "bg-[#123d2b]"
                                          : "bg-gray-300"
                                      }`}
                                    >
                                      <span
                                        className={`inline-block h-3 w-3 transform rounded-full bg-white transition ${
                                          isAvailable
                                            ? "translate-x-4"
                                            : "translate-x-1"
                                        }`}
                                      />
                                    </button>
                                    <span
                                      className={`text-[10.5px] font-extrabold ${
                                        isAvailable
                                          ? "text-[#1d573b]"
                                          : "text-[#b82025]"
                                      }`}
                                    >
                                      {isAvailable ? "In Stock" : "Out"}
                                    </span>
                                  </div>
                                </td>

                                {/* Actions */}
                                <td className="py-2 px-3 whitespace-nowrap text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(product)}
                                      className="px-2.5 py-1 rounded-lg bg-[#edf4df] hover:bg-[#123d2b] text-[#123d2b] hover:text-white text-[10.5px] font-extrabold transition cursor-pointer border-0"
                                    >
                                      ✎ Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDeleteProduct(product)
                                      }
                                      className="px-2 py-1 rounded-lg bg-red-50 hover:bg-[#b82025] text-[#b82025] hover:text-white text-[10.5px] font-extrabold transition cursor-pointer border-0"
                                      title="Delete Product"
                                    >
                                      🗑
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                {/* Table Footer Summary & Pagination */}
                <div className="px-4 py-3 bg-[#f8f7ef] border-t border-[#e5e8df] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#667168]">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span>
                      Showing{" "}
                      <strong>
                        {filteredProducts.length === 0 ? 0 : startIndex + 1}–
                        {Math.min(
                          startIndex + itemsPerPage,
                          filteredProducts.length
                        )}
                      </strong>{" "}
                      of <strong>{filteredProducts.length}</strong> products
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span>Rows per page:</span>
                      <select
                        value={itemsPerPage}
                        onChange={(e) =>
                          setItemsPerPage(Number(e.target.value))
                        }
                        className="px-2 py-1 rounded-lg border border-[#dfe5da] bg-white text-[#18251d] font-bold text-[11px] focus:outline-none focus:border-[#123d2b] cursor-pointer"
                      >
                        {[5, 8, 10, 20, 50].map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Pagination Controls */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      disabled={safeCurrentPage <= 1}
                      onClick={() =>
                        setCurrentPage((p) => Math.max(1, p - 1))
                      }
                      className="px-3 py-1.5 rounded-lg border border-[#e5e8df] bg-white hover:bg-[#f0f5e5] text-[#123d2b] font-extrabold text-[11px] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      ← Prev
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (page) => (
                        <button
                          key={page}
                          type="button"
                          onClick={() => setCurrentPage(page)}
                          className={`min-w-[30px] py-1.5 px-2.5 rounded-lg font-extrabold text-[11px] transition cursor-pointer border ${
                            safeCurrentPage === page
                              ? "bg-[#123d2b] text-white border-[#123d2b]"
                              : "bg-white text-[#657067] border-[#e5e8df] hover:border-[#123d2b]"
                          }`}
                        >
                          {page}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      disabled={safeCurrentPage >= totalPages}
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      className="px-3 py-1.5 rounded-lg border border-[#e5e8df] bg-white hover:bg-[#f0f5e5] text-[#123d2b] font-extrabold text-[11px] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Next →
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#091b10]/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-3.5 right-3.5 sm:top-5 sm:right-5 w-8 h-8 rounded-full bg-[#f0f3eb] text-[#123d2b] text-lg font-bold grid place-items-center cursor-pointer border-0"
            >
              ×
            </button>

            <span className="text-[9.5px] uppercase tracking-widest font-extrabold text-[#1d573b]">
              {editingProduct ? "Update Product" : "New Store Item"}
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#18251d] mt-0.5 mb-4 pr-8">
              {editingProduct ? `Edit ${editingProduct.name}` : "Add New Product"}
            </h2>

            <form onSubmit={handleSubmitForm} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Fresh Mangoes"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#dfe5da] rounded-xl bg-[#fcfdf9] focus:outline-none focus:border-[#123d2b]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold mb-1">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#dfe5da] rounded-xl bg-[#fcfdf9] focus:outline-none focus:border-[#123d2b]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Weights / Units & Prices with ON / OFF Toggles */}
              <div className="p-3 sm:p-3.5 rounded-2xl bg-[#f8f7ef] border border-[#e5e8df] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-[11px] font-extrabold text-[#18251d]">
                      Weights / Units, Actual Price (MRP) &amp; Selling Price *
                    </label>
                    <span className="text-[10.5px] text-[#667168]">
                      Enter <strong>Actual Price</strong> &amp;{" "}
                      <strong>Selling Price</strong> to auto-calculate{" "}
                      <strong>Discount %</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const list = formData.variants || [];
                      const kgRow = list.find(
                        (v) =>
                          v.unit.toLowerCase() === "1 kg" ||
                          v.unit.toLowerCase() === "per kg"
                      );
                      const kgPrice = Number(kgRow?.price || 0);
                      const kgActual = Number(
                        kgRow?.actual_price || kgRow?.price || 0
                      );
                      if (!kgPrice && !kgActual) {
                        showToast(
                          "Enter the 1 kg price first to auto-calculate 250g & 500g."
                        );
                        return;
                      }
                      setFormData((prev) => ({
                        ...prev,
                        variants: (prev.variants || []).map((v) => {
                          if (v.unit.toLowerCase() === "250 gm") {
                            return {
                              ...v,
                              actual_price: kgActual
                                ? String(Math.max(1, Math.round(kgActual * 0.25)))
                                : v.actual_price,
                              price: kgPrice
                                ? String(Math.max(1, Math.round(kgPrice * 0.25)))
                                : v.price,
                            };
                          }
                          if (v.unit.toLowerCase() === "500 gm") {
                            return {
                              ...v,
                              actual_price: kgActual
                                ? String(Math.max(1, Math.round(kgActual * 0.5)))
                                : v.actual_price,
                              price: kgPrice
                                ? String(Math.max(1, Math.round(kgPrice * 0.5)))
                                : v.price,
                            };
                          }
                          return v;
                        }),
                      }));
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#e4f0c6] hover:bg-[#d8ef9a] text-[#123d2b] text-[10px] font-extrabold cursor-pointer border-0 transition"
                  >
                    ⚡ Auto-fill 250g &amp; 500g from 1kg
                  </button>
                </div>

                {/* Variant Rows */}
                <div className="space-y-2">
                  {(formData.variants || []).map((variant, idx) => {
                    const rowDiscount = calcDiscountPercent(
                      variant.actual_price,
                      variant.price
                    );
                    return (
                      <div
                        key={idx}
                        className={`p-2 rounded-xl border transition space-y-2 sm:space-y-0 sm:flex sm:items-center sm:gap-2 ${
                          variant.enabled
                            ? "bg-white border-[#8ebd35]"
                            : "bg-[#f1f2ee] border-[#dfe5da] opacity-75"
                        }`}
                      >
                        {/* Top line on mobile / Left group on desktop: Toggle + Unit + Discount (mobile) + Remove (mobile) */}
                        <div className="flex items-center justify-between gap-2 sm:shrink-0">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({
                                  ...prev,
                                  variants: prev.variants.map((item, i) =>
                                    i === idx
                                      ? { ...item, enabled: !item.enabled }
                                      : item
                                  ),
                                }));
                              }}
                              className={`px-2 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer border-0 shrink-0 transition ${
                                variant.enabled
                                  ? "bg-[#123d2b] text-white"
                                  : "bg-gray-300 text-gray-700"
                              }`}
                            >
                              {variant.enabled ? "● ON" : "○ OFF"}
                            </button>

                            <input
                              type="text"
                              placeholder="e.g. 250 gm"
                              value={variant.unit}
                              onChange={(e) => {
                                const val = e.target.value;
                                setFormData((prev) => ({
                                  ...prev,
                                  variants: prev.variants.map((item, i) =>
                                    i === idx ? { ...item, unit: val } : item
                                  ),
                                }));
                              }}
                              className="w-24 sm:w-24 px-2 py-1 text-xs font-bold text-[#18251d] border border-[#dfe5da] rounded-lg bg-[#fcfdf9] focus:outline-none focus:border-[#123d2b]"
                            />
                          </div>

                          {/* Mobile-only discount badge & remove button */}
                          <div className="flex items-center gap-1.5 sm:hidden">
                            {rowDiscount > 0 ? (
                              <span className="px-2 py-0.5 rounded-full bg-[#ffe8e8] text-[#b82025] border border-[#f5c2c4] text-[9.5px] font-extrabold">
                                {rowDiscount}% OFF
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-[#f4f5f2] text-[#8a938a] text-[9.5px] font-bold">
                                0% OFF
                              </span>
                            )}
                            {(formData.variants || []).length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFormData((prev) => ({
                                    ...prev,
                                    variants: prev.variants.filter(
                                      (_, i) => i !== idx
                                    ),
                                  }));
                                }}
                                className="w-6 h-6 rounded-lg bg-red-50 text-[#b82025] text-xs font-bold grid place-items-center cursor-pointer border-0"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Bottom line on mobile / Right group on desktop: MRP + Selling Price + Desktop Discount + Desktop Remove */}
                        <div className="grid grid-cols-2 sm:flex sm:flex-1 items-center gap-2">
                          <div className="flex items-center gap-1 border border-[#dfe5da] rounded-lg bg-[#fcfdf9] px-2 py-1 focus-within:border-[#123d2b] sm:flex-1">
                            <span className="text-[9.5px] font-bold text-[#667168] shrink-0">
                              MRP ₹
                            </span>
                            <input
                              type="text"
                              inputMode="decimal"
                              placeholder="Actual"
                              value={variant.actual_price ?? ""}
                              onChange={(e) => {
                                const cleaned = e.target.value.replace(
                                  /[^0-9.]/g,
                                  ""
                                );
                                setFormData((prev) => ({
                                  ...prev,
                                  variants: prev.variants.map((item, i) =>
                                    i === idx
                                      ? { ...item, actual_price: cleaned }
                                      : item
                                  ),
                                }));
                              }}
                              className="w-full text-xs font-bold text-[#667168] bg-transparent border-0 outline-none"
                            />
                          </div>

                          <div className="flex items-center gap-1 border border-[#8ebd35] rounded-lg bg-[#fcfdf9] px-2 py-1 focus-within:border-[#123d2b] sm:flex-1">
                            <span className="text-[9.5px] font-extrabold text-[#123d2b] shrink-0">
                              Sell ₹
                            </span>
                            <input
                              type="text"
                              inputMode="decimal"
                              placeholder="Selling *"
                              value={variant.price}
                              onChange={(e) => {
                                const cleaned = e.target.value.replace(
                                  /[^0-9.]/g,
                                  ""
                                );
                                setFormData((prev) => ({
                                  ...prev,
                                  variants: prev.variants.map((item, i) =>
                                    i === idx
                                      ? { ...item, price: cleaned }
                                      : item
                                  ),
                                }));
                              }}
                              className="w-full text-xs font-extrabold text-[#18251d] bg-transparent border-0 outline-none"
                            />
                          </div>

                          {/* Desktop Discount Badge */}
                          <div className="hidden sm:block shrink-0 min-w-[60px] text-right">
                            {rowDiscount > 0 ? (
                              <span className="inline-block px-2 py-0.5 rounded-full bg-[#ffe8e8] text-[#b82025] border border-[#f5c2c4] text-[9.5px] font-extrabold">
                                {rowDiscount}% OFF
                              </span>
                            ) : (
                              <span className="inline-block px-2 py-0.5 rounded-full bg-[#f4f5f2] text-[#8a938a] text-[9.5px] font-bold">
                                0% OFF
                              </span>
                            )}
                          </div>

                          {/* Desktop Remove Row Button */}
                          {(formData.variants || []).length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({
                                  ...prev,
                                  variants: prev.variants.filter(
                                    (_, i) => i !== idx
                                  ),
                                }));
                              }}
                              className="hidden sm:grid w-6 h-6 rounded-lg bg-red-50 hover:bg-[#b82025] text-[#b82025] hover:text-white text-xs font-bold place-items-center cursor-pointer border-0 shrink-0"
                              title="Remove this unit option"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Quick Add Unit Pills */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] font-bold text-[#667168] mr-1">
                    Quick add unit:
                  </span>
                  {PRESET_UNITS.map((preset) => {
                    const exists = (formData.variants || []).some(
                      (v) => v.unit.toLowerCase() === preset.toLowerCase()
                    );
                    if (exists) return null;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            variants: [
                              ...(prev.variants || []),
                              {
                                unit: preset,
                                actual_price: "",
                                price: "",
                                enabled: true,
                              },
                            ],
                          }))
                        }
                        className="px-2.5 py-1 rounded-full bg-white hover:bg-[#123d2b] text-[#123d2b] hover:text-white border border-[#dfe5da] text-[10px] font-bold cursor-pointer transition"
                      >
                        + {preset}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        variants: [
                          ...(prev.variants || []),
                          {
                            unit: "",
                            actual_price: "",
                            price: "",
                            enabled: true,
                          },
                        ],
                      }))
                    }
                    className="px-2.5 py-1 rounded-full bg-[#123d2b] text-white text-[10px] font-bold cursor-pointer border-0"
                  >
                    + Custom Unit
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold mb-1.5">
                    Stock Quantity *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    placeholder="e.g. 50"
                    value={formData.stock_quantity}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9]/g, "");
                      if (raw === "") {
                        setFormData((prev) => ({
                          ...prev,
                          stock_quantity: "",
                        }));
                        return;
                      }
                      const num = Math.max(0, Math.floor(Number(raw)));
                      setFormData((prev) => ({
                        ...prev,
                        stock_quantity: num,
                        is_available: num > 0 ? true : false,
                      }));
                    }}
                    className="w-full px-3.5 py-2.5 text-sm font-semibold text-[#18251d] border border-[#dfe5da] rounded-xl bg-[#fcfdf9] focus:outline-none focus:border-[#123d2b]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1.5">
                    Badge Label
                  </label>
                  <input
                    type="text"
                    placeholder="Fresh pick"
                    value={formData.label}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, label: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-xs text-[#18251d] border border-[#dfe5da] rounded-xl bg-[#fcfdf9] focus:outline-none focus:border-[#123d2b]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold mb-1.5">
                  Short Description
                </label>
                <textarea
                  rows="2"
                  placeholder="Crisp, juicy everyday fruit."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full px-3 py-2.5 text-xs border border-[#dfe5da] rounded-xl bg-[#fcfdf9] focus:outline-none focus:border-[#123d2b]"
                />
              </div>

              {/* Image Management Section (Add / Edit / Delete Image) */}
              <div className="p-4 rounded-2xl bg-[#f8f7ef] border border-[#e5e8df] space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-[#18251d]">
                    Product Image
                  </label>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setImageMode("upload")}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer border-0 ${
                        imageMode === "upload"
                          ? "bg-[#123d2b] text-white"
                          : "bg-white text-[#667168]"
                      }`}
                    >
                      Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageMode("url")}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer border-0 ${
                        imageMode === "url"
                          ? "bg-[#123d2b] text-white"
                          : "bg-white text-[#667168]"
                      }`}
                    >
                      Image URL
                    </button>
                  </div>
                </div>

                {imageMode === "upload" ? (
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="w-full text-xs text-[#667168] file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#e4f0c6] file:text-[#123d2b] hover:file:bg-[#d8ef9a] file:cursor-pointer"
                    />
                  </div>
                ) : (
                  <div>
                    <input
                      type="text"
                      placeholder="https://example.com/image.jpg or /assets/navale-banner.png"
                      value={formData.imageUrl}
                      onChange={(e) => {
                        setRemoveCurrentImage(false);
                        setSelectedFile(null);
                        setFilePreview("");
                        setFormData({ ...formData, imageUrl: e.target.value });
                      }}
                      className="w-full px-3 py-2 text-xs border border-[#dfe5da] rounded-xl bg-white focus:outline-none focus:border-[#123d2b]"
                    />
                  </div>
                )}

                {/* Current / Live Image Preview + Delete Image Button */}
                {currentModalPreview ? (
                  <div className="flex items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-[#e5e8df]">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={currentModalPreview}
                        alt="Preview"
                        className="w-14 h-14 rounded-lg object-cover bg-[#f1f4e8] shrink-0"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/assets/navale-banner.png";
                        }}
                      />
                      <div className="truncate">
                        <span className="text-[11px] font-bold text-[#18251d] block">
                          {selectedFile
                            ? selectedFile.name
                            : "Current Product Image"}
                        </span>
                        <span className="text-[10px] text-[#667168] truncate block">
                          {selectedFile
                            ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                            : formData.imageUrl}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearImageInModal}
                      className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-[#b82025] text-[#b82025] hover:text-white text-[11px] font-bold transition shrink-0 cursor-pointer border-0"
                    >
                      Delete Image
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#667168] m-0">
                    No custom image selected (will use default Navale store banner).
                  </p>
                )}
              </div>

              {/* Availability Checkbox */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#f1f6e8]">
                <div>
                  <strong className="text-xs font-extrabold text-[#18251d] block">
                    Product Available for Order
                  </strong>
                  <small className="text-[11px] text-[#667168]">
                    Turn off if this item is currently out of stock
                  </small>
                </div>
                <input
                  type="checkbox"
                  checked={formData.is_available && Number(formData.stock_quantity) > 0}
                  onChange={(e) =>
                    setFormData({ ...formData, is_available: e.target.checked })
                  }
                  className="w-5 h-5 accent-[#123d2b] cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-full bg-[#f1f2ee] text-[#667168] text-xs font-bold cursor-pointer border-0"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-full bg-[#123d2b] hover:bg-[#1d573b] text-white text-xs font-bold cursor-pointer border-0 disabled:opacity-50"
                >
                  {submitting
                    ? "Saving..."
                    : editingProduct
                    ? "Save Changes"
                    : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#123d2b] text-white px-5 py-3 rounded-full text-xs font-bold shadow-lg z-50">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

