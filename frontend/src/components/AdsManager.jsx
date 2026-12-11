import React, { useState, useEffect, useRef } from "react";
import api from "../api/axiosInstance";
import { resolveImageUrl } from "../pages/Storefront";
import { AD_THEMES, DEFAULT_ADS, GOOGLE_REVIEW_URL } from "../constants/adThemes";

const REDIRECT_PRESETS = [
  { label: "All Products", value: "#shop" },
  { label: "Fruits", value: "#category:fruits" },
  { label: "Vegetables", value: "#category:vegetables" },
  { label: "Grains", value: "#category:grains" },
  { label: "Rice", value: "#category:rice" },
  { label: "Amrut Bakery", value: "#category:bakery" },
  { label: "QR Review Section", value: "#review" },
  { label: "Google Review Link", value: GOOGLE_REVIEW_URL },
];

const QUICK_TEMPLATES = [
  {
    name: "₹499 Shopping Discount",
    badge: "MEGA CART OFFER",
    title: "Flat ₹50 OFF on ₹499+ Shopping",
    subtitle: "Order fresh fruits, vegetables & groceries in Ulwe and save instantly.",
    price_text: "Flat ₹50 OFF",
    actual_price: "499",
    offer_price: "449",
    cta_text: "Shop & Save",
    redirect_url: "#shop",
    theme: "berry",
  },
  {
    name: "Seasonal Discount",
    badge: "SEASONAL SALE",
    title: "Seasonal Fresh Fruits & Veggies",
    subtitle: "Handpicked seasonal harvest at unbeatable neighbourhood prices.",
    price_text: "Up to 25% OFF",
    actual_price: "200",
    offer_price: "149",
    cta_text: "Explore Deals",
    redirect_url: "#category:fruits",
    theme: "coral",
  },
  {
    name: "Amrut Bakery Deal",
    badge: "NO MAIDA SPECIAL",
    title: "Amrut Bakery Pure Ghee Cookies",
    subtitle: "Made with pure ghee, natural jaggery & whole wheat — zero maida.",
    price_text: "Starting ₹140",
    actual_price: "180",
    offer_price: "140",
    cta_text: "Order Bakery",
    redirect_url: "#category:bakery",
    theme: "indigo",
  },
];

const emptyAdForm = {
  title: "",
  subtitle: "",
  badge: "MEGA OFFER",
  price_text: "",
  offer_price: "",
  actual_price: "",
  cta_text: "Shop Now",
  redirect_url: "#shop",
  imageUrl: "",
  theme: "berry",
  display_order: 0,
  is_active: true,
};

function calcDiscount(actual, offer) {
  const a = Number(actual) || 0;
  const o = Number(offer) || 0;
  if (a <= 0 || o <= 0 || a <= o) return 0;
  return Math.round(((a - o) / a) * 100);
}

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

export default function AdsManager({ showToast, externalOpenAddSignal }) {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAd, setEditingAd] = useState(null);
  const [formData, setFormData] = useState(emptyAdForm);
  const [imageMode, setImageMode] = useState("upload");
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState("");
  const [removeCurrentImage, setRemoveCurrentImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [seedingDefaults, setSeedingDefaults] = useState(false);
  const [loadError, setLoadError] = useState("");
  const fileInputRef = useRef(null);

  const fetchAds = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const { data } = await api.get("/api/advertisements");
      setAds(Array.isArray(data) ? data : []);
    } catch (err) {
      const msg = err.normalizedMessage || err.message || "Failed to load offers";
      setLoadError(msg);
      showToast("Failed to load offers: " + msg);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadStarterOffers = async () => {
    setSeedingDefaults(true);
    try {
      const created = [];
      for (const tpl of DEFAULT_ADS) {
        const payload = new FormData();
        payload.append("title", tpl.title);
        payload.append("subtitle", tpl.subtitle);
        payload.append("badge", tpl.badge);
        payload.append("price_text", tpl.price_text);
        payload.append("offer_price", String(tpl.offer_price ?? ""));
        payload.append("actual_price", String(tpl.actual_price ?? ""));
        payload.append("cta_text", tpl.cta_text);
        payload.append("redirect_url", tpl.redirect_url);
        payload.append("imageUrl", tpl.image || "");
        payload.append("theme", tpl.theme || "berry");
        payload.append("display_order", String(tpl.display_order || 1));
        payload.append("is_active", "true");

        const { data: saved } = await api.post("/api/advertisements", payload);
        created.push(saved);
      }
      setAds(created);
      showToast(`Loaded ${created.length} starter offers into database — click Edit on any card to customize!`);
    } catch (err) {
      showToast(err.normalizedMessage || err.message || "Failed to load starter offers");
    } finally {
      setSeedingDefaults(false);
    }
  };

  useEffect(() => {
    fetchAds();
  }, []);

  useEffect(() => {
    if (externalOpenAddSignal > 0) {
      openAddModal();
    }
  }, [externalOpenAddSignal]);

  const openAddModal = () => {
    setEditingAd(null);
    setFormData({
      ...emptyAdForm,
      display_order: ads.length + 1,
    });
    setSelectedFile(null);
    setFilePreview("");
    setRemoveCurrentImage(false);
    setImageMode("upload");
    setIsModalOpen(true);
  };

  const openEditModal = (ad) => {
    setEditingAd(ad);
    setFormData({
      title: ad.title || "",
      subtitle: ad.subtitle || "",
      badge: ad.badge || "SPECIAL OFFER",
      price_text: ad.price_text || "",
      offer_price:
        ad.offer_price !== null && ad.offer_price !== undefined
          ? String(ad.offer_price)
          : "",
      actual_price:
        ad.actual_price !== null && ad.actual_price !== undefined
          ? String(ad.actual_price)
          : "",
      cta_text: ad.cta_text || "Shop Now",
      redirect_url: ad.redirect_url || "#shop",
      imageUrl: ad.image || "",
      theme: ad.theme || "berry",
      display_order: Number(ad.display_order || 0),
      is_active: Boolean(ad.is_active),
    });
    setSelectedFile(null);
    setFilePreview("");
    setRemoveCurrentImage(false);
    setImageMode(ad.image && ad.image.startsWith("http") ? "url" : "upload");
    setIsModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setRemoveCurrentImage(false);
    setFilePreview(URL.createObjectURL(file));
  };

  const handleClearImage = () => {
    setSelectedFile(null);
    setFilePreview("");
    setFormData((prev) => ({ ...prev, imageUrl: "" }));
    setRemoveCurrentImage(true);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      showToast("Please enter an offer title.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append("title", formData.title.trim());
      payload.append("subtitle", formData.subtitle.trim());
      payload.append("badge", formData.badge.trim() || "SPECIAL OFFER");
      payload.append("price_text", formData.price_text.trim());
      payload.append("offer_price", formData.offer_price);
      payload.append("actual_price", formData.actual_price);
      payload.append("cta_text", formData.cta_text.trim() || "Shop Now");
      payload.append("redirect_url", formData.redirect_url.trim() || "#shop");
      payload.append("theme", formData.theme || "berry");
      payload.append("display_order", String(formData.display_order ?? 0));
      payload.append("is_active", String(formData.is_active));

      if (removeCurrentImage) {
        payload.append("removeImage", "true");
      }
      if (selectedFile) {
        payload.append("imageFile", selectedFile);
      } else if (!removeCurrentImage) {
        payload.append("imageUrl", formData.imageUrl || "");
      }

      const { data: saved } = editingAd
        ? await api.put(`/api/advertisements/${editingAd.id}`, payload)
        : await api.post("/api/advertisements", payload);

      if (editingAd) {
        setAds((prev) => prev.map((a) => (a.id === saved.id ? saved : a)));
        showToast(`Updated offer "${saved.title}"`);
      } else {
        setAds((prev) => [saved, ...prev]);
        showToast(`Created offer "${saved.title}"`);
      }
      setIsModalOpen(false);
    } catch (err) {
      showToast(err.normalizedMessage || err.message || "Failed to save offer");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (ad) => {
    const nextActive = !ad.is_active;
    setAds((prev) =>
      prev.map((a) => (a.id === ad.id ? { ...a, is_active: nextActive } : a))
    );
    try {
      const { data: updated } = await api.post(
        `/api/advertisements/${ad.id}/status`,
        { is_active: nextActive }
      );
      setAds((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      showToast(
        `"${updated.title}" is now ${updated.is_active ? "Active" : "Hidden"}`
      );
    } catch (err) {
      showToast(err.normalizedMessage || err.message);
      fetchAds();
    }
  };

  const handleDelete = async (ad) => {
    if (!window.confirm(`Delete advertisement "${ad.title}"?`)) return;
    try {
      await api.delete(`/api/advertisements/${ad.id}`);
      setAds((prev) => prev.filter((a) => a.id !== ad.id));
      showToast(`Deleted "${ad.title}"`);
    } catch (err) {
      showToast(err.normalizedMessage || err.message);
    }
  };

  const activeAdsCount = ads.filter((a) => a.is_active).length;
  const currentPreviewImg =
    filePreview ||
    (!removeCurrentImage && formData.imageUrl
      ? resolveImageUrl(formData.imageUrl)
      : "");
  const previewTheme = AD_THEMES[formData.theme] || AD_THEMES.berry;
  const previewDiscount = calcDiscount(
    formData.actual_price,
    formData.offer_price
  );

  return (
    <div className="space-y-4">
      {/* Compact Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
        <div className="bg-white rounded-xl p-3 border border-[#f1e6e8] flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold text-[#64748b] uppercase tracking-wider">
              Total Offers
            </span>
            <p className="text-xl font-extrabold text-[#e23744] m-0">
              {ads.length}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#fff1f2] text-[#e23744] grid place-items-center text-base">
            📢
          </div>
        </div>

        <div className="bg-white rounded-xl p-3 border border-[#f1e6e8] flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold text-[#64748b] uppercase tracking-wider">
              Live on Hero
            </span>
            <p className="text-xl font-extrabold text-[#1b8e3e] m-0">
              {activeAdsCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#dcfce7] text-[#1b8e3e] grid place-items-center text-base font-bold">
            ✓
          </div>
        </div>

        <div className="col-span-2 lg:col-span-1 bg-white rounded-xl p-3 border border-[#f1e6e8] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-extrabold text-[#64748b] uppercase tracking-wider block">
              Fallback Mode
            </span>
            <p className="text-[11px] font-bold text-[#334155] m-0 mt-0.5 leading-snug">
              {activeAdsCount > 0
                ? "Showing your custom offers live"
                : "No active offers — showing 3 default hero deals"}
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="px-3 py-1.5 rounded-full bg-[#e23744] hover:bg-[#c81e2b] text-white text-[11px] font-extrabold border-0 cursor-pointer shrink-0"
          >
            ＋ New Offer
          </button>
        </div>
      </div>

      {/* Offer Cards Grid */}
      <div className="bg-white rounded-2xl border border-[#e5e7eb] p-3.5 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[#1f2937] m-0">
              Hero Advertisements &amp; Promotional Offers
            </h2>
            <p className="text-[11px] text-[#6b7280] m-0">
              Add discounts (e.g., ₹499+ cart offers, seasonal deals), images, pricing &amp; redirect links.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchAds}
              className="px-3 py-1.5 rounded-full bg-[#f3f4f6] hover:bg-[#e5e7eb] text-[#1f2937] text-xs font-bold border-0 cursor-pointer"
            >
              ↻ Refresh
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="px-3.5 py-1.5 rounded-full bg-[#e23744] hover:bg-[#c81e2b] text-white text-xs font-extrabold border-0 cursor-pointer"
            >
              ＋ Add Offer Card
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-[#6b7280]">
            Loading offers from MySQL database...
          </div>
        ) : loadError ? (
          <div className="py-8 px-4 text-center rounded-2xl bg-[#fff1f2] border border-[#fecdd3]">
            <div className="text-2xl mb-1.5">⚠️</div>
            <h3 className="text-sm font-extrabold text-[#9f1239] m-0">
              Could not reach Offers &amp; Ads API
            </h3>
            <p className="text-xs text-[#be123c] mt-1 mb-3 max-w-md mx-auto">
              {loadError}. Make sure your live server has pulled the latest backend code and restarted (`pm2 restart all`).
            </p>
            <button
              type="button"
              onClick={fetchAds}
              className="px-4 py-1.5 rounded-full bg-[#e23744] text-white text-xs font-extrabold border-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : ads.length === 0 ? (
          <div className="py-10 px-4 text-center rounded-2xl bg-[#f9fafb] border border-dashed border-[#d1d5db]">
            <div className="text-3xl mb-2">🎉</div>
            <h3 className="text-sm font-extrabold text-[#1f2937] mb-1">
              No Custom Advertisements Added Yet
            </h3>
            <p className="text-xs text-[#6b7280] max-w-md mx-auto mb-4">
              Your storefront automatically displays <strong>3 default offers</strong> (₹499+ shopping deal, seasonal fruits, and Amrut Bakery) until you add your own custom banners here.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={openAddModal}
                className="px-4 py-2 rounded-full bg-[#e23744] hover:bg-[#c81e2b] text-white text-xs font-extrabold border-0 cursor-pointer"
              >
                ＋ Create Your First Offer
              </button>
              <button
                type="button"
                disabled={seedingDefaults}
                onClick={handleLoadStarterOffers}
                className="px-4 py-2 rounded-full bg-[#1f2937] hover:bg-[#111827] text-white text-xs font-extrabold border-0 cursor-pointer disabled:opacity-50"
              >
                {seedingDefaults ? "Loading..." : "⚡ Load 3 Starter Offers to Edit"}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {ads.map((ad) => {
              const theme = AD_THEMES[ad.theme] || AD_THEMES.berry;
              const pct = calcDiscount(ad.actual_price, ad.offer_price);
              return (
                <div
                  key={ad.id}
                  className={`rounded-2xl border overflow-hidden flex flex-col transition ${
                    ad.is_active
                      ? "border-[#cbd5e1] bg-white shadow-xs"
                      : "border-[#e2e8f0] bg-[#f8fafc] opacity-75"
                  }`}
                >
                  {/* Visual Offer Preview */}
                  <div
                    className="p-4 text-white relative min-h-[148px] flex items-center justify-between gap-3"
                    style={{ background: theme.gradient }}
                  >
                    <div className="min-w-0 flex-1 z-10">
                      <span
                        className="inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider mb-1.5"
                        style={{
                          background: theme.badgeBg,
                          color: theme.badgeText,
                        }}
                      >
                        {ad.badge || "SPECIAL OFFER"}
                      </span>
                      <h3 className="text-sm font-extrabold leading-snug m-0 text-white line-clamp-2">
                        {ad.title}
                      </h3>
                      {ad.subtitle && (
                        <p className="text-[11px] text-white/85 mt-1 mb-2 line-clamp-2">
                          {ad.subtitle}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {ad.price_text && (
                          <span className="px-2 py-0.5 rounded-md bg-black/25 text-white text-[10.5px] font-extrabold">
                            {ad.price_text}
                          </span>
                        )}
                        {ad.offer_price !== null && (
                          <span className="text-xs font-extrabold text-yellow-200">
                            {money(ad.offer_price)}
                            {ad.actual_price && ad.actual_price > ad.offer_price && (
                              <span className="line-through text-white/70 text-[10px] ml-1">
                                {money(ad.actual_price)}
                              </span>
                            )}
                          </span>
                        )}
                        {pct > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-white text-[#e11d48] text-[9px] font-extrabold">
                            {pct}% OFF
                          </span>
                        )}
                      </div>
                    </div>

                    {ad.image && (
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-white/15 border border-white/25 shrink-0">
                        <img
                          src={resolveImageUrl(ad.image)}
                          alt={ad.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = "/assets/navale-banner.png";
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Metadata & Actions Footer */}
                  <div className="p-3 bg-white flex flex-col gap-2 text-xs">
                    <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#64748b]">
                      <span className="truncate">
                        <strong>Link:</strong> {ad.redirect_url || "#shop"}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#f1f5f9] text-[#334155] font-bold shrink-0">
                        Order #{ad.display_order}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f1f5f9]">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={ad.is_active}
                          onClick={() => handleToggleStatus(ad)}
                          className={`relative inline-flex h-5 w-9 items-center rounded-full transition cursor-pointer border-0 ${
                            ad.is_active ? "bg-[#1b8e3e]" : "bg-gray-300"
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                              ad.is_active ? "translate-x-4" : "translate-x-1"
                            }`}
                          />
                        </button>
                        <span
                          className={`text-[11px] font-extrabold ${
                            ad.is_active ? "text-[#1b8e3e]" : "text-[#6b7280]"
                          }`}
                        >
                          {ad.is_active ? "Live" : "Hidden"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(ad)}
                          className="px-2.5 py-1 rounded-lg bg-[#f3f4f6] hover:bg-[#1f2937] text-[#1f2937] hover:text-white text-[11px] font-extrabold border-0 cursor-pointer transition"
                        >
                          ✎ Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(ad)}
                          className="px-2.5 py-1 rounded-lg bg-[#fff1f2] hover:bg-[#e23744] text-[#e23744] hover:text-white text-[11px] font-extrabold border-0 cursor-pointer transition"
                        >
                          🗑 Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Advertisement Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#091b10]/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-[#f3f4f6] text-[#1f2937] text-lg font-bold grid place-items-center cursor-pointer border-0"
            >
              ×
            </button>

            <span className="text-[9.5px] uppercase tracking-widest font-extrabold text-[#e23744]">
              {editingAd ? "Update Offer Banner" : "New Hero Offer"}
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0f172a] mt-0.5 mb-3 pr-8">
              {editingAd ? `Edit "${editingAd.title}"` : "Create Advertisement Card"}
            </h2>

            {/* Live Visual Preview */}
            <div
              className="rounded-2xl p-4 text-white mb-4 flex items-center justify-between gap-3 shadow-md"
              style={{ background: previewTheme.gradient }}
            >
              <div className="min-w-0 flex-1">
                <span
                  className="inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider mb-1"
                  style={{
                    background: previewTheme.badgeBg,
                    color: previewTheme.badgeText,
                  }}
                >
                  {formData.badge || "MEGA OFFER"}
                </span>
                <div className="text-sm sm:text-base font-extrabold leading-tight">
                  {formData.title || "Flat ₹50 OFF on ₹499+ Shopping"}
                </div>
                <div className="text-[11px] text-white/85 mt-1 line-clamp-2">
                  {formData.subtitle ||
                    "Your offer description preview appears right here."}
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-2.5">
                  <span
                    className="px-3 py-1 rounded-full text-[10.5px] font-extrabold"
                    style={{
                      background: previewTheme.ctaBg,
                      color: previewTheme.ctaText,
                    }}
                  >
                    {formData.cta_text || "Shop Now"} →
                  </span>
                  {formData.price_text && (
                    <span className="text-[11px] font-extrabold bg-black/25 px-2 py-0.5 rounded-md">
                      {formData.price_text}
                    </span>
                  )}
                  {previewDiscount > 0 && (
                    <span className="text-[10px] font-extrabold bg-yellow-300 text-[#0f172a] px-2 py-0.5 rounded-full">
                      {previewDiscount}% OFF
                    </span>
                  )}
                </div>
              </div>
              {currentPreviewImg && (
                <img
                  src={currentPreviewImg}
                  alt="Ad preview"
                  className="w-20 h-20 rounded-xl object-cover border border-white/30 shrink-0 bg-white/10"
                />
              )}
            </div>

            {/* Quick Starter Templates */}
            {!editingAd && (
              <div className="mb-3.5">
                <span className="block text-[10px] font-extrabold text-[#64748b] uppercase tracking-wider mb-1.5">
                  Quick Templates:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.name}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          badge: tpl.badge,
                          title: tpl.title,
                          subtitle: tpl.subtitle,
                          price_text: tpl.price_text,
                          actual_price: tpl.actual_price,
                          offer_price: tpl.offer_price,
                          cta_text: tpl.cta_text,
                          redirect_url: tpl.redirect_url,
                          theme: tpl.theme,
                        }))
                      }
                      className="px-2.5 py-1 rounded-full bg-[#fff1f2] hover:bg-[#e23744] text-[#e23744] hover:text-white border border-[#fecdd3] text-[10.5px] font-bold cursor-pointer transition"
                    >
                      ✨ {tpl.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold mb-1">
                    Offer Headline / Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Flat ₹50 OFF on ₹499+"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#cbd5e1] rounded-xl bg-[#f8fafc] focus:outline-none focus:border-[#e23744]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold mb-1">
                    Top Badge Label
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. MEGA OFFER / SEASONAL"
                    value={formData.badge}
                    onChange={(e) =>
                      setFormData({ ...formData, badge: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#cbd5e1] rounded-xl bg-[#f8fafc] focus:outline-none focus:border-[#e23744]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold mb-1">
                  Offer Subtitle / Description
                </label>
                <textarea
                  rows="2"
                  placeholder="Short catchy offer details shown on the hero card..."
                  value={formData.subtitle}
                  onChange={(e) =>
                    setFormData({ ...formData, subtitle: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs border border-[#cbd5e1] rounded-xl bg-[#f8fafc] focus:outline-none focus:border-[#0f766e]"
                />
              </div>

              {/* Pricing & Discount Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-extrabold mb-1">
                    Price / Offer Tag
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Save ₹50 / Up to 30% OFF"
                    value={formData.price_text}
                    onChange={(e) =>
                      setFormData({ ...formData, price_text: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#cbd5e1] rounded-xl bg-[#f8fafc] focus:outline-none focus:border-[#e23744]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold mb-1">
                    Actual Price (MRP ₹)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Optional e.g. 499"
                    value={formData.actual_price}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        actual_price: e.target.value.replace(/[^0-9.]/g, ""),
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#cbd5e1] rounded-xl bg-[#f8fafc] focus:outline-none focus:border-[#e23744]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold mb-1">
                    Offer Price (₹)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Optional e.g. 449"
                    value={formData.offer_price}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        offer_price: e.target.value.replace(/[^0-9.]/g, ""),
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#e23744] rounded-xl bg-[#f8fafc] focus:outline-none"
                  />
                </div>
              </div>

              {/* Redirection & CTA */}
              <div className="p-3 rounded-2xl bg-[#f8fafc] border border-[#e2e8f0] space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-extrabold mb-1">
                      Button Text (CTA)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Shop Now"
                      value={formData.cta_text}
                      onChange={(e) =>
                        setFormData({ ...formData, cta_text: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs border border-[#cbd5e1] rounded-xl bg-white focus:outline-none focus:border-[#e23744]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold mb-1">
                      Redirect Link / Target
                    </label>
                    <input
                      type="text"
                      placeholder="#shop, #category:fruits, or https://..."
                      value={formData.redirect_url}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          redirect_url: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 text-xs border border-[#cbd5e1] rounded-xl bg-white focus:outline-none focus:border-[#e23744]"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold text-[#64748b]">
                    Quick redirect:
                  </span>
                  {REDIRECT_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() =>
                        setFormData({ ...formData, redirect_url: preset.value })
                      }
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer transition ${
                        formData.redirect_url === preset.value
                          ? "bg-[#e23744] text-white border-[#e23744]"
                          : "bg-white text-[#334155] border-[#cbd5e1] hover:border-[#e23744]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme Swatch Picker & Display Order */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-extrabold mb-1.5">
                    Card Color Theme
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {Object.values(AD_THEMES).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, theme: t.id })}
                        className={`px-2.5 py-1.5 rounded-xl text-[10.5px] font-extrabold text-white border-2 cursor-pointer transition ${
                          formData.theme === t.id
                            ? "border-[#0f172a] scale-105 shadow-sm"
                            : "border-transparent opacity-80 hover:opacity-100"
                        }`}
                        style={{ background: t.gradient }}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.display_order}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        display_order: Number(e.target.value || 0),
                      })
                    }
                    className="w-full px-3 py-2 text-xs font-bold border border-[#cbd5e1] rounded-xl bg-[#f8fafc] focus:outline-none focus:border-[#e23744]"
                  />
                </div>
              </div>

              {/* Image Upload / URL */}
              <div className="p-3 rounded-2xl bg-[#f8fafc] border border-[#e2e8f0] space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-extrabold text-[#0f172a]">
                    Offer Banner Image{" "}
                    <span className="font-semibold text-[#64748b]">
                      (Recommended: 600 × 600 px square, 1:1)
                    </span>
                  </label>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setImageMode("upload")}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border-0 cursor-pointer ${
                        imageMode === "upload"
                          ? "bg-[#e23744] text-white"
                          : "bg-white text-[#64748b]"
                      }`}
                    >
                      Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageMode("url")}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border-0 cursor-pointer ${
                        imageMode === "url"
                          ? "bg-[#e23744] text-white"
                          : "bg-white text-[#64748b]"
                      }`}
                    >
                      Image URL
                    </button>
                  </div>
                </div>

                {imageMode === "upload" ? (
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="w-full text-xs text-[#64748b] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#fff1f2] file:text-[#e23744] file:cursor-pointer"
                  />
                ) : (
                  <input
                    type="text"
                    placeholder="https://example.com/offer-image.jpg"
                    value={formData.imageUrl}
                    onChange={(e) => {
                      setRemoveCurrentImage(false);
                      setSelectedFile(null);
                      setFilePreview("");
                      setFormData({ ...formData, imageUrl: e.target.value });
                    }}
                    className="w-full px-3 py-2 text-xs border border-[#cbd5e1] rounded-xl bg-white focus:outline-none focus:border-[#0f766e]"
                  />
                )}

                {currentPreviewImg && (
                  <div className="flex items-center justify-between gap-2 bg-white p-2 rounded-xl border border-[#e2e8f0]">
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={currentPreviewImg}
                        alt="Offer"
                        className="w-11 h-11 rounded-lg object-cover shrink-0"
                      />
                      <span className="text-[11px] font-bold text-[#334155] truncate">
                        {selectedFile ? selectedFile.name : "Selected Image"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearImage}
                      className="px-2.5 py-1 rounded-lg bg-red-50 text-[#e11d48] text-[10.5px] font-bold border-0 cursor-pointer shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {/* Active Toggle */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#fff1f2] border border-[#fecdd3]">
                <div>
                  <strong className="text-xs font-extrabold text-[#1f2937] block">
                    Show Live on Website Hero
                  </strong>
                  <small className="text-[10.5px] text-[#4b5563]">
                    Turn off to hide this offer without deleting it
                  </small>
                </div>
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) =>
                    setFormData({ ...formData, is_active: e.target.checked })
                  }
                  className="w-5 h-5 accent-[#e23744] cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-full bg-[#f1f5f9] text-[#475569] text-xs font-bold border-0 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-full bg-[#e23744] hover:bg-[#c81e2b] text-white text-xs font-extrabold border-0 cursor-pointer disabled:opacity-50"
                >
                  {submitting
                    ? "Saving..."
                    : editingAd
                    ? "Save Offer"
                    : "Publish Offer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
